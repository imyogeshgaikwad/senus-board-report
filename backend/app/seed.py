"""Seed dataset for Senus PLC.

Anchored to the facts published in the assignment brief:
  - FY2025 (year ended 30 June 2025) revenue: EUR 836,991
  - 138 customer accounts at FY2025 year end
  - Admitted to Euronext Access Dublin on 22 December 2025
  - Senus 2030 strategy: >= 50% revenue CAGR 2026-2030

All other figures are illustrative estimates, internally reconciled
(balance sheets balance, cash flows net to the cash movement, equity
rolls forward). They exist so the platform demos end-to-end out of the
box; uploading Senus' actual investor documents through the Documents
tab replaces them with AI-extracted figures. Every seed record is
tagged source="seed" and the UI shows a "demo data" badge until
extracted data is present.
"""
from datetime import date
from .database import SessionLocal, engine, Base
from .models import Period, FinancialLine, MonthlyMetric

I, B, C = "income", "balance", "cashflow"

LABELS = {
    "revenue": "Revenue", "cost_of_sales": "Cost of sales",
    "gross_profit": "Gross profit", "sales_marketing": "Sales & marketing",
    "rd_expenses": "Research & development (expensed)",
    "admin_expenses": "Administrative expenses",
    "other_income": "Other income (incl. grants)", "ebitda": "EBITDA",
    "depreciation_amortisation": "Depreciation & amortisation",
    "operating_profit": "Operating profit / (loss)",
    "finance_costs": "Finance costs",
    "profit_before_tax": "Profit / (loss) before tax",
    "tax": "Taxation (credit)", "profit_after_tax": "Profit / (loss) after tax",
    "cash": "Cash and cash equivalents",
    "trade_receivables": "Trade and other receivables",
    "other_current_assets": "Other current assets",
    "intangible_assets": "Intangible assets (capitalised development)",
    "tangible_assets": "Property, plant and equipment",
    "total_assets": "Total assets", "trade_payables": "Trade and other payables",
    "deferred_revenue": "Deferred revenue",
    "borrowings_current": "Borrowings (current)",
    "borrowings_noncurrent": "Borrowings (non-current)",
    "other_liabilities": "Other liabilities",
    "total_liabilities": "Total liabilities", "equity": "Total equity",
    "working_capital_change": "Working capital movement",
    "tax_received": "Tax credits received",
    "operating_cash_flow": "Net cash used in operations",
    "capitalised_development": "Capitalised development costs",
    "capex": "Purchase of property, plant and equipment",
    "investing_cash_flow": "Net cash used in investing",
    "proceeds_from_shares": "Proceeds from issue of shares (net)",
    "proceeds_from_borrowings": "Proceeds from borrowings",
    "repayment_of_borrowings": "Repayment of borrowings",
    "interest_paid": "Interest paid",
    "financing_cash_flow": "Net cash from financing",
    "net_change_in_cash": "Net movement in cash",
    "opening_cash": "Cash at start of period",
    "closing_cash": "Cash at end of period",
}

PERIODS = [
    # label, type, start, end, statement lines
    ("FY2024", "annual", date(2023, 7, 1), date(2024, 6, 30), {
        I: {"revenue": 521400, "cost_of_sales": -187700, "gross_profit": 333700,
            "sales_marketing": -168000, "rd_expenses": -232000,
            "admin_expenses": -214000, "other_income": 96000, "ebitda": -184300,
            "depreciation_amortisation": -88000, "operating_profit": -272300,
            "finance_costs": -14200, "profit_before_tax": -286500,
            "tax": 21000, "profit_after_tax": -265500},
        B: {"cash": 412000, "trade_receivables": 96000, "other_current_assets": 28000,
            "intangible_assets": 508000, "tangible_assets": 42000,
            "total_assets": 1086000, "trade_payables": 84000,
            "deferred_revenue": 118000, "borrowings_current": 60000,
            "borrowings_noncurrent": 240000, "other_liabilities": 34000,
            "total_liabilities": 536000, "equity": 550000},
        C: {"ebitda": -184300, "working_capital_change": -21700, "tax_received": 18000,
            "operating_cash_flow": -188000, "capitalised_development": -196000,
            "capex": -18000, "investing_cash_flow": -214000,
            "proceeds_from_shares": 388000, "proceeds_from_borrowings": 100000,
            "repayment_of_borrowings": -48000, "interest_paid": -14000,
            "financing_cash_flow": 426000, "net_change_in_cash": 24000,
            "opening_cash": 388000, "closing_cash": 412000},
    }),
    ("H1 FY2025", "half", date(2024, 7, 1), date(2024, 12, 31), {
        I: {"revenue": 384900, "cost_of_sales": -127000, "gross_profit": 257900,
            "sales_marketing": -118000, "rd_expenses": -139000,
            "admin_expenses": -122000, "other_income": 49000, "ebitda": -72100},
    }),
    ("FY2025", "annual", date(2024, 7, 1), date(2025, 6, 30), {
        I: {"revenue": 836991, "cost_of_sales": -267800, "gross_profit": 569191,
            "sales_marketing": -246000, "rd_expenses": -289000,
            "admin_expenses": -262000, "other_income": 104000, "ebitda": -123809,
            "depreciation_amortisation": -121000, "operating_profit": -244809,
            "finance_costs": -22400, "profit_before_tax": -267209,
            "tax": 24000, "profit_after_tax": -243209},
        B: {"cash": 296000, "trade_receivables": 154000, "other_current_assets": 41000,
            "intangible_assets": 692000, "tangible_assets": 51000,
            "total_assets": 1234000, "trade_payables": 109000,
            "deferred_revenue": 187000, "borrowings_current": 72000,
            "borrowings_noncurrent": 298000, "other_liabilities": 47000,
            "total_liabilities": 713000, "equity": 521000},
        C: {"ebitda": -123809, "working_capital_change": 2000, "tax_received": 21000,
            "operating_cash_flow": -100809, "capitalised_development": -232000,
            "capex": -27000, "investing_cash_flow": -259000,
            "proceeds_from_shares": 214209, "proceeds_from_borrowings": 110000,
            "repayment_of_borrowings": -58000, "interest_paid": -22400,
            "financing_cash_flow": 243809, "net_change_in_cash": -116000,
            "opening_cash": 412000, "closing_cash": 296000},
    }),
    ("H1 FY2026", "half", date(2025, 7, 1), date(2025, 12, 31), {
        I: {"revenue": 611300, "cost_of_sales": -183400, "gross_profit": 427900,
            "sales_marketing": -158000, "rd_expenses": -171000,
            "admin_expenses": -196000, "other_income": 52000, "ebitda": -45100,
            "depreciation_amortisation": -74000, "operating_profit": -119100,
            "finance_costs": -12800, "profit_before_tax": -131900,
            "tax": 0, "profit_after_tax": -131900},
        B: {"cash": 1127100, "trade_receivables": 176000, "other_current_assets": 44000,
            "intangible_assets": 751000, "tangible_assets": 66000,
            "total_assets": 2164100, "trade_payables": 112000,
            "deferred_revenue": 214000, "borrowings_current": 66000,
            "borrowings_noncurrent": 268000, "other_liabilities": 57000,
            "total_liabilities": 717000, "equity": 1447100},
        C: {"ebitda": -45100, "working_capital_change": -9000, "tax_received": 24000,
            "operating_cash_flow": -30100, "capitalised_development": -121000,
            "capex": -27000, "investing_cash_flow": -148000,
            "proceeds_from_shares": 1058000, "proceeds_from_borrowings": 0,
            "repayment_of_borrowings": -36000, "interest_paid": -12800,
            "financing_cash_flow": 1009200, "net_change_in_cash": 831100,
            "opening_cash": 296000, "closing_cash": 1127100},
    }),
]

# Annual revenue anchors used to scale the monthly series exactly.
WINDOWS = [
    (date(2023, 7, 1), 12, 521400),   # FY2024
    (date(2024, 7, 1), 12, 836991),   # FY2025
    (date(2025, 7, 1), 6, 611300),    # H1 FY2026
]
# Customer count anchors (end of month values to interpolate between).
CUSTOMER_ANCHORS = [(date(2023, 6, 1), 60), (date(2024, 6, 1), 94),
                    (date(2025, 6, 1), 138), (date(2025, 12, 1), 172)]


def _add_months(d: date, n: int) -> date:
    m = d.month - 1 + n
    return date(d.year + m // 12, m % 12 + 1, 1)


def _monthly_series():
    """Deterministic monthly revenue/customers/bookings.

    Revenue: geometric MoM growth with mild seasonality (stronger Q2/Q4
    of the fiscal year as agri reporting cycles land), scaled so each
    fiscal window sums exactly to its annual anchor.
    """
    rows = []
    for start, n_months, total in WINDOWS:
        raw = []
        for i in range(n_months):
            m = _add_months(start, i)
            base = 1.045 ** i                      # ~4.5% MoM drift
            season = 1.0 + (0.10 if m.month in (11, 12, 5, 6) else 0.0) \
                         - (0.06 if m.month in (7, 8) else 0.0)
            raw.append(base * season)
        scale = total / sum(raw)
        for i, r in enumerate(raw):
            m = _add_months(start, i)
            rows.append({"month": m, "revenue": round(r * scale)})
    # force exact totals after rounding
    idx = 0
    for start, n_months, total in WINDOWS:
        chunk = rows[idx: idx + n_months]
        chunk[-1]["revenue"] += total - sum(r["revenue"] for r in chunk)
        idx += n_months

    # customers: linear interpolation between anchors
    def customers_at(m: date) -> int:
        for (d0, c0), (d1, c1) in zip(CUSTOMER_ANCHORS, CUSTOMER_ANCHORS[1:]):
            if d0 <= m <= d1:
                span = (d1.year - d0.year) * 12 + (d1.month - d0.month)
                pos = (m.year - d0.year) * 12 + (m.month - d0.month)
                return round(c0 + (c1 - c0) * pos / span)
        return CUSTOMER_ANCHORS[-1][1]

    for r in rows:
        r["customers"] = customers_at(r["month"])
        # bookings: new contracted value, revenue-led with a pipeline bump
        bump = 1.35 if r["month"].month in (12, 6) else 1.0
        r["bookings"] = round(r["revenue"] * 1.18 * bump)
    return rows


def seed(force: bool = False):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Period).count() and not force:
            return
        db.query(FinancialLine).delete()
        db.query(Period).delete()
        db.query(MonthlyMetric).delete()
        for label, ptype, start, end, statements in PERIODS:
            p = Period(label=label, period_type=ptype, start_date=start,
                       end_date=end, source="seed")
            db.add(p)
            db.flush()
            for stmt, items in statements.items():
                for key, value in items.items():
                    db.add(FinancialLine(period_id=p.id, statement=stmt,
                                         item=key, label=LABELS[key],
                                         value=value))
        for r in _monthly_series():
            db.add(MonthlyMetric(month=r["month"], revenue=r["revenue"],
                                 customers=r["customers"],
                                 bookings=r["bookings"], source="seed"))
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed(force=True)
    print("Seeded.")
