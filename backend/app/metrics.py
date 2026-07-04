"""Metrics engine.

Pure functions from database state -> the full Board Report payload.
Everything the frontend renders is computed here on request, so the
dashboard always reflects the current data (seed or AI-extracted).
Conventions: expenses are stored as negative values; all figures EUR.
"""
from datetime import date
from sqlalchemy.orm import Session
from .models import Period, FinancialLine, MonthlyMetric


# ---------------------------------------------------------------- helpers
def _lines(db: Session, period: Period, statement: str) -> dict:
    rows = (db.query(FinancialLine)
            .filter_by(period_id=period.id, statement=statement).all())
    return {r.item: r.value for r in rows}


def _get(d: dict, key: str, default=None):
    return d.get(key, default)


def _pct(numer, denom):
    if numer is None or not denom:
        return None
    return round(100.0 * numer / denom, 1)


def _growth(curr, prev):
    if curr is None or not prev:
        return None
    return round(100.0 * (curr - prev) / abs(prev), 1)


def _annuals(db: Session):
    return (db.query(Period).filter_by(period_type="annual")
            .order_by(Period.start_date).all())


def _latest_with_balance(db: Session):
    """Most recent period that carries a balance sheet."""
    for p in (db.query(Period).order_by(Period.end_date.desc()).all()):
        if _lines(db, p, "balance"):
            return p
    return None


# ---------------------------------------------------------------- sections
def growth_section(db: Session) -> dict:
    annuals = _annuals(db)
    yearly = []
    prev_rev = prev_cust = None
    months = db.query(MonthlyMetric).order_by(MonthlyMetric.month).all()

    for p in annuals:
        inc = _lines(db, p, "income")
        rev = _get(inc, "revenue")
        cust = next((m.customers for m in reversed(months)
                     if m.month <= p.end_date), None)
        yearly.append({
            "period": p.label, "revenue": rev,
            "revenue_growth_pct": _growth(rev, prev_rev),
            "customers": cust,
            "customer_growth_pct": _growth(cust, prev_cust),
            "arpa": round(rev / cust) if rev and cust else None,
            "source": p.source,
        })
        prev_rev, prev_cust = rev, cust

    halves = {p.label: _get(_lines(db, p, "income"), "revenue")
              for p in db.query(Period).filter_by(period_type="half").all()}
    h1_pair = None
    if halves.get("H1 FY2026") and halves.get("H1 FY2025"):
        h1_pair = {"current": halves["H1 FY2026"], "prior": halves["H1 FY2025"],
                   "growth_pct": _growth(halves["H1 FY2026"], halves["H1 FY2025"])}

    monthly = []
    for i, m in enumerate(months):
        mom = _growth(m.revenue, months[i - 1].revenue) if i else None
        monthly.append({"month": m.month.isoformat()[:7], "revenue": m.revenue,
                        "customers": m.customers, "bookings": m.bookings,
                        "mom_growth_pct": mom})

    # Senus 2030: required >= 50% CAGR path off FY2025 actual
    base = next((y["revenue"] for y in yearly if y["period"] == "FY2025"), None)
    trajectory = []
    if base:
        run_rate = sum(m.revenue for m in months[-6:]) * 2 if len(months) >= 6 else None
        for i in range(6):  # FY2025 .. FY2030
            trajectory.append({"period": f"FY{2025 + i}",
                               "required": round(base * (1.5 ** i)),
                               "actual_or_run_rate": base if i == 0 else
                               (run_rate if i == 1 else None)})
    return {"yearly": yearly, "h1_comparison": h1_pair, "monthly": monthly,
            "senus_2030": trajectory}


def profitability_section(db: Session) -> dict:
    rows = []
    for p in (db.query(Period).order_by(Period.start_date).all()):
        inc = _lines(db, p, "income")
        rev = _get(inc, "revenue")
        if not rev:
            continue
        rows.append({
            "period": p.label, "period_type": p.period_type, "revenue": rev,
            "gross_profit": _get(inc, "gross_profit"),
            "gross_margin_pct": _pct(_get(inc, "gross_profit"), rev),
            "ebitda": _get(inc, "ebitda"),
            "ebitda_margin_pct": _pct(_get(inc, "ebitda"), rev),
            "operating_profit": _get(inc, "operating_profit"),
            "operating_margin_pct": _pct(_get(inc, "operating_profit"), rev),
            "cost_breakdown": {k: abs(v) for k, v in inc.items() if k in
                               ("cost_of_sales", "sales_marketing",
                                "rd_expenses", "admin_expenses") and v},
        })
    return {"periods": rows}


def liquidity_section(db: Session) -> dict:
    # EBITDA -> FCF bridge for the most recent period with a cash flow
    bridge_period, cf = None, {}
    for p in db.query(Period).order_by(Period.end_date.desc()).all():
        cf = _lines(db, p, "cashflow")
        if cf:
            bridge_period = p
            break
    bridge = []
    fcf = None
    if cf:
        steps = [("EBITDA", _get(cf, "ebitda", 0)),
                 ("Working capital", _get(cf, "working_capital_change", 0)),
                 ("Tax received", _get(cf, "tax_received", 0)),
                 ("Capitalised development", _get(cf, "capitalised_development", 0)),
                 ("Capex", _get(cf, "capex", 0)),
                 ("Interest paid", _get(cf, "interest_paid", 0))]
        running = 0
        for name, v in steps:
            bridge.append({"step": name, "value": v, "start": running})
            running += v
        fcf = round(running)
        bridge.append({"step": "Free cash flow", "value": fcf, "start": 0,
                       "is_total": True})

    bal_p = _latest_with_balance(db)
    bal = _lines(db, bal_p, "balance") if bal_p else {}
    cash = _get(bal, "cash")

    # runway: months of cash at the latest period's FCF burn rate
    runway_months = None
    if fcf is not None and cash is not None and bridge_period:
        months_in_period = max(1, round(
            (bridge_period.end_date - bridge_period.start_date).days / 30.4))
        monthly_burn = -fcf / months_in_period if fcf < 0 else 0
        runway_months = round(cash / monthly_burn, 1) if monthly_burn > 0 else None

    current_assets = sum(v for k, v in bal.items() if k in
                         ("cash", "trade_receivables", "other_current_assets"))
    current_liabs = sum(v for k, v in bal.items() if k in
                        ("trade_payables", "deferred_revenue",
                         "borrowings_current", "other_liabilities"))
    working_capital = round(current_assets - current_liabs) if bal else None
    return {"bridge_period": bridge_period.label if bridge_period else None,
            "bridge": bridge, "free_cash_flow": fcf, "cash": cash,
            "cash_as_at": bal_p.end_date.isoformat() if bal_p else None,
            "runway_months": runway_months,
            "runway_note": ("Self-funding at current FCF" if fcf is not None
                            and fcf >= 0 else None),
            "working_capital": working_capital,
            "current_ratio": (round(current_assets / current_liabs, 2)
                              if current_liabs else None)}


def solvency_section(db: Session) -> dict:
    p = _latest_with_balance(db)
    if not p:
        return {}
    bal = _lines(db, p, "balance")
    cf = _lines(db, p, "cashflow")
    inc = _lines(db, p, "income")
    debt = _get(bal, "borrowings_current", 0) + _get(bal, "borrowings_noncurrent", 0)
    cash = _get(bal, "cash", 0)
    ebitda = _get(inc, "ebitda")
    interest = abs(_get(cf, "interest_paid", 0)) or abs(_get(inc, "finance_costs", 0))
    principal = abs(_get(cf, "repayment_of_borrowings", 0))
    debt_service = interest + principal
    dscr = round(ebitda / debt_service, 2) if ebitda is not None and debt_service else None
    return {"as_at": p.end_date.isoformat(), "period": p.label,
            "gross_debt": debt, "cash": cash, "net_debt": round(debt - cash),
            "debt_to_equity": (round(debt / _get(bal, "equity"), 2)
                               if _get(bal, "equity") else None),
            "dscr": dscr, "debt_service": debt_service,
            "interest_cover": (round(ebitda / interest, 2) if interest and
                               ebitda is not None else None),
            "note": ("DSCR is negative while EBITDA is negative: debt service "
                     "is currently met from cash reserves, not operating "
                     "earnings — normal for a pre-profitability growth company."
                     if dscr is not None and dscr < 1 else None)}


def returns_section(db: Session) -> dict:
    rows = []
    for p in db.query(Period).order_by(Period.start_date).all():
        bal = _lines(db, p, "balance")
        inc = _lines(db, p, "income")
        if not bal or _get(inc, "operating_profit") is None:
            continue
        current_liabs = sum(v for k, v in bal.items() if k in
                            ("trade_payables", "deferred_revenue",
                             "borrowings_current", "other_liabilities"))
        capital_employed = _get(bal, "total_assets", 0) - current_liabs
        op = _get(inc, "operating_profit")
        factor = 2 if p.period_type == "half" else 1  # annualise half-years
        rows.append({"period": p.label,
                     "capital_employed": round(capital_employed),
                     "operating_profit": op,
                     "roce_pct": _pct(op * factor, capital_employed),
                     "annualised": p.period_type == "half"})
    return {"periods": rows}


def overview_section(db: Session) -> dict:
    g = growth_section(db)
    pr = profitability_section(db)
    liq = liquidity_section(db)
    latest_year = g["yearly"][-1] if g["yearly"] else {}
    latest_margin = pr["periods"][-1] if pr["periods"] else {}
    months = db.query(MonthlyMetric).order_by(MonthlyMetric.month).all()
    has_extracted = (db.query(Period).filter_by(source="extracted").count() > 0)
    return {
        "company": "Senus PLC",
        "listing": "Euronext Access Dublin · admitted 22 Dec 2025",
        "data_status": "extracted" if has_extracted else "demo",
        "kpis": {
            "latest_revenue": {"label": f"Revenue ({latest_year.get('period')})",
                               "value": latest_year.get("revenue"),
                               "delta_pct": latest_year.get("revenue_growth_pct")},
            "h1_revenue": ({"label": "H1 FY2026 revenue",
                            "value": g["h1_comparison"]["current"],
                            "delta_pct": g["h1_comparison"]["growth_pct"]}
                           if g["h1_comparison"] else None),
            "customers": {"label": "Customer accounts",
                          "value": months[-1].customers if months else None,
                          "delta_pct": latest_year.get("customer_growth_pct")},
            "gross_margin": {"label": f"Gross margin ({latest_margin.get('period')})",
                             "value_pct": latest_margin.get("gross_margin_pct")},
            "cash": {"label": "Cash", "value": liq.get("cash"),
                     "as_at": liq.get("cash_as_at")},
            "runway": {"label": "Cash runway", "months": liq.get("runway_months"),
                       "note": liq.get("runway_note")},
        },
    }


def full_report(db: Session) -> dict:
    return {"overview": overview_section(db),
            "growth": growth_section(db),
            "profitability": profitability_section(db),
            "liquidity": liquidity_section(db),
            "solvency": solvency_section(db),
            "returns": returns_section(db)}
