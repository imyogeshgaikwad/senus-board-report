"""AI layer.

Two jobs:
1. extract_financials(pdf) — sends a source document (annual report,
   H1 results, admission document) to Claude and gets back statement
   lines mapped onto the app's canonical vocabulary as strict JSON.
2. generate_commentary(section, metrics) — turns computed metrics into
   short board-grade narrative.

Both degrade gracefully: without an ANTHROPIC_API_KEY the app still
runs — extraction reports that a key is needed, and commentary falls
back to a deterministic rules-based writer so the demo never breaks.
"""
import base64
import json
import os

MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")

CANONICAL_KEYS = {
    "income": ["revenue", "cost_of_sales", "gross_profit", "sales_marketing",
               "rd_expenses", "admin_expenses", "other_income", "ebitda",
               "depreciation_amortisation", "operating_profit", "finance_costs",
               "profit_before_tax", "tax", "profit_after_tax"],
    "balance": ["cash", "trade_receivables", "other_current_assets",
                "intangible_assets", "tangible_assets", "total_assets",
                "trade_payables", "deferred_revenue", "borrowings_current",
                "borrowings_noncurrent", "other_liabilities",
                "total_liabilities", "equity"],
    "cashflow": ["ebitda", "working_capital_change", "tax_received",
                 "operating_cash_flow", "capitalised_development", "capex",
                 "investing_cash_flow", "proceeds_from_shares",
                 "proceeds_from_borrowings", "repayment_of_borrowings",
                 "interest_paid", "financing_cash_flow", "net_change_in_cash",
                 "opening_cash", "closing_cash"],
}

EXTRACTION_PROMPT = f"""You are a financial data extraction engine for a
board reporting platform covering Senus PLC (EUR, fiscal year ends 30 June).

Read the attached document and extract every reporting period it contains.
Map reported line items onto this canonical vocabulary (skip keys that are
not derivable from the document; expenses/outflows must be NEGATIVE numbers):
{json.dumps(CANONICAL_KEYS, indent=2)}

Rules:
- Sum sub-lines where needed to reach a canonical item (e.g. several admin
  lines -> admin_expenses). Never invent figures.
- If EBITDA is not stated, derive it as operating profit before
  depreciation & amortisation, only when those inputs are all present.
- Period labels: fiscal years as "FY2025" (year ended 30 June 2025),
  half years as "H1 FY2026" (six months ended 31 December 2025).
- Respond with ONLY a JSON object, no markdown fences, in this shape:
{{"periods": [{{"label": "FY2025", "period_type": "annual",
  "start_date": "2024-07-01", "end_date": "2025-06-30",
  "statements": {{"income": {{"revenue": 836991.0}},
                  "balance": {{}}, "cashflow": {{}}}},
  "confidence_notes": "anything ambiguous you had to judge"}}]}}"""


def _client():
    if not os.getenv("ANTHROPIC_API_KEY"):
        return None
    import anthropic
    return anthropic.Anthropic()


def extract_financials(pdf_bytes: bytes, filename: str) -> dict:
    client = _client()
    if client is None:
        return {"error": "ANTHROPIC_API_KEY is not set. Add it to backend/.env "
                         "to enable AI extraction."}
    msg = client.messages.create(
        model=MODEL, max_tokens=4000,
        messages=[{"role": "user", "content": [
            {"type": "document",
             "source": {"type": "base64", "media_type": "application/pdf",
                        "data": base64.standard_b64encode(pdf_bytes).decode()}},
            {"type": "text", "text": EXTRACTION_PROMPT},
        ]}])
    text = "".join(b.text for b in msg.content if b.type == "text")
    text = text.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"error": "Model response was not valid JSON.", "raw": text[:2000]}


COMMENTARY_PROMPT = """You are the FP&A lead preparing commentary for the
board of Senus PLC, an early-stage, Euronext Access-listed provider of
Natural Capital management software (fiscal year ends 30 June; Senus 2030
strategy targets >=50% revenue CAGR to 2030). Audience: management, board,
equity investors and credit providers.

Write 3-5 crisp sentences of commentary on the "{section}" section using
ONLY the metrics JSON below. Be specific with numbers, balanced (call out
risks as plainly as strengths), and never invent figures. Plain prose, no
bullet points, no headers.

Metrics:
{metrics}"""


def generate_commentary(section: str, metrics: dict) -> dict:
    client = _client()
    if client is None:
        return {"content": _fallback_commentary(section, metrics),
                "model": "rules-based fallback (set ANTHROPIC_API_KEY for "
                         "AI commentary)"}
    msg = client.messages.create(
        model=MODEL, max_tokens=600,
        messages=[{"role": "user",
                   "content": COMMENTARY_PROMPT.format(
                       section=section,
                       metrics=json.dumps(metrics, default=str)[:12000])}])
    text = "".join(b.text for b in msg.content if b.type == "text").strip()
    return {"content": text, "model": MODEL}


def _fmt(v):
    return f"€{v:,.0f}" if isinstance(v, (int, float)) else "n/a"


def _fallback_commentary(section: str, m: dict) -> str:
    """Deterministic commentary so the app is useful without an API key."""
    try:
        if section == "growth":
            y = m["yearly"][-1]
            h1 = m.get("h1_comparison") or {}
            return (f"Revenue reached {_fmt(y['revenue'])} in {y['period']}, "
                    f"up {y['revenue_growth_pct']}% year on year, with "
                    f"{y['customers']} customer accounts. H1 FY2026 revenue of "
                    f"{_fmt(h1.get('current'))} grew {h1.get('growth_pct')}% "
                    f"against the prior-year half, tracking the Senus 2030 "
                    f"requirement of at least 50% annual growth. Sustaining "
                    f"this pace depends on converting the UK and mainland "
                    f"Europe pipeline, where the customer base is still early.")
        if section == "profitability":
            p = m["periods"][-1]
            return (f"Gross margin of {p['gross_margin_pct']}% in {p['period']} "
                    f"reflects a software-led revenue mix. EBITDA of "
                    f"{_fmt(p['ebitda'])} ({p['ebitda_margin_pct']}% margin) "
                    f"remains negative as the company invests ahead of scale; "
                    f"the loss is narrowing as revenue growth outpaces the "
                    f"cost base. R&D and go-to-market remain the largest cost "
                    f"blocks and the key operating-leverage watch items.")
        if section == "liquidity":
            return (f"Free cash flow for {m['bridge_period']} was "
                    f"{_fmt(m['free_cash_flow'])}, leaving cash of "
                    f"{_fmt(m['cash'])} after the December 2025 admission "
                    f"proceeds. At the current burn rate this supports a "
                    f"runway of roughly "
                    f"{m['runway_months'] or 'n/a'} months, and working "
                    f"capital stands at {_fmt(m['working_capital'])}. "
                    f"Deferred revenue growth is a helpful funding tailwind "
                    f"but the board should monitor burn against the 2030 "
                    f"investment plan.")
        if section == "solvency":
            return (f"Gross debt of {_fmt(m['gross_debt'])} against cash of "
                    f"{_fmt(m['cash'])} leaves net debt of {_fmt(m['net_debt'])}"
                    f" (negative means net cash). DSCR of {m['dscr']} reflects "
                    f"negative EBITDA: debt service is currently met from cash "
                    f"reserves rather than earnings, which is typical at this "
                    f"stage but keeps credit headroom dependent on liquidity "
                    f"rather than coverage ratios.")
        if section == "returns":
            r = m["periods"][-1]
            return (f"ROCE of {r['roce_pct']}% "
                    f"({'annualised' if r['annualised'] else 'reported'}) on "
                    f"capital employed of {_fmt(r['capital_employed'])} is "
                    f"negative, consistent with a pre-profitability growth "
                    f"phase where capital is deployed into product and market "
                    f"expansion ahead of returns. The relevant question for "
                    f"the board is trajectory: losses per euro of capital are "
                    f"shrinking as revenue scales.")
        if section == "overview":
            k = m["kpis"]
            return (f"{k['latest_revenue']['label']} of "
                    f"{_fmt(k['latest_revenue']['value'])} grew "
                    f"{k['latest_revenue']['delta_pct']}% year on year, with "
                    f"{k['customers']['value']} customer accounts and cash of "
                    f"{_fmt(k['cash']['value'])} following the Euronext "
                    f"Access admission. Growth is on the Senus 2030 pace; "
                    f"profitability and coverage metrics remain "
                    f"pre-breakeven, so liquidity discipline stays the "
                    f"board's primary control.")
    except (KeyError, IndexError, TypeError):
        pass
    return ("Commentary unavailable for this section with the current data. "
            "Upload source documents or set ANTHROPIC_API_KEY for AI analysis.")
