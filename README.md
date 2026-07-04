# Senus PLC — AI-Native Board Report Platform

A full-stack web application that prepares an interactive Board Report for the management, board, equity investors and credit providers of **Senus PLC** (Euronext Access Dublin, admitted 22 December 2025). Source financial documents go in one end; a computed, AI-annotated board report comes out the other.

Built for the Assiduous Technology Graduate Assessment (Summer/Autumn 2026).

---

## What it does

- **Executive overview** — headline KPIs (revenue, growth, customers, gross margin, cash, runway) with a monthly revenue/customer trend.
- **Growth & revenue** — YoY and MoM growth, customers, ARPA, bookings vs recognised revenue, and a live tracker of the *Senus 2030* ≥50% CAGR trajectory against actual/run-rate performance.
- **Profitability** — gross / EBITDA / operating margin progression, cost breakdown donut, income statement summary table.
- **Cash & liquidity** — an EBITDA → Free Cash Flow waterfall bridge, cash runway at the current burn rate, working capital and current ratio.
- **Solvency & leverage** — gross/net debt, debt-to-equity, DSCR and interest cover, with honest treatment of what negative coverage means for a pre-profitability company.
- **Returns** — ROCE by period (half-years annualised), capital employed, and the improvement trend.
- **AI board commentary** — every section has a "Generate" button that sends the section's *computed metrics* (never raw guesses) to Claude and returns 3–5 sentences of board-grade narrative.
- **AI document extraction** — upload a Senus PDF (annual report, H1 results, admission document); Claude reads it, maps the statements onto a canonical vocabulary, and the whole report recalculates from the extracted figures.

## Architecture

```
┌────────────────────┐   /api (Vite proxy)   ┌──────────────────────────┐
│  React 18 + Vite   │ ───────────────────►  │  FastAPI (Python 3.12)   │
│  Tailwind, Recharts│ ◄───────────────────  │                          │
│  (frontend/)       │        JSON           │  metrics.py  ── pure     │
└────────────────────┘                       │   computation engine     │
                                             │  ai.py ── Claude:        │
                                             │   · PDF → canonical JSON │
                                             │   · metrics → commentary │
                                             │  SQLAlchemy ORM          │
                                             └───────────┬──────────────┘
                                                         │
                                                   ┌─────▼─────┐
                                                   │  SQLite   │  long-format
                                                   │ senus.db  │  statement lines
                                                   └───────────┘
```

### Key technical decisions

1. **Long-format financial data model.** Statements are stored as `(period, statement, item, value)` lines against a small canonical vocabulary (`revenue`, `ebitda`, `capitalised_development`, …) rather than wide tables. This is what makes AI extraction robust: Claude's only job is to map whatever line items a PDF uses onto that vocabulary, and new periods or documents slot in with **no schema changes**. The metrics engine reads only canonical keys.
2. **Metrics computed server-side, on request, from the database.** `metrics.py` is a set of pure functions from DB state → report payload. The frontend never computes finance; it renders. Seed data and AI-extracted data flow through exactly the same pipeline, so extraction quality is directly visible in the report.
3. **AI at the edges, deterministic in the middle.** Claude does the two things LLMs are genuinely best at here — reading unstructured documents and writing narrative — while every ratio, margin, bridge and runway figure is deterministic Python. Commentary is generated *from the computed metrics JSON*, which constrains hallucination: the model annotates numbers, it doesn't produce them.
4. **Graceful degradation.** Without an `ANTHROPIC_API_KEY` the app still runs end-to-end: extraction explains that a key is needed, and commentary falls back to a deterministic rules-based writer. The demo never breaks.
5. **SQLite by choice, Postgres by config.** `DATABASE_URL` is an env var; the ORM layer is standard SQLAlchemy. SQLite keeps the assessment reproducible with zero services; production would be a one-line swap.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend | FastAPI + Uvicorn | Typed, async, automatic OpenAPI docs at `/docs` |
| ORM / DB | SQLAlchemy 2 + SQLite | Zero-setup, swappable to Postgres |
| AI | Anthropic API (Claude Sonnet) | Native PDF document input for extraction; strong structured-output behaviour |
| Frontend | React 18 + Vite | Fast dev loop, standard modern tooling |
| Styling | Tailwind CSS | Design tokens (palette/type) live in one config |
| Charts | Recharts | Composable enough for a custom waterfall bridge |

## Data: what's real and what's seeded

The platform ships with a **seed dataset** so it demos end-to-end out of the box. It is anchored to the figures published in the assessment brief:

- FY2025 (year ended 30 June 2025) revenue: **€836,991** ✔ exact
- **138** customer accounts at FY2025 year end ✔ exact
- Admission to Euronext Access Dublin on **22 December 2025** ✔ (reflected as IPO proceeds in the H1 FY2026 cash flow)
- Senus 2030: **≥50% revenue CAGR** target ✔ (drives the trajectory chart)

All other seed figures (FY2024, H1 comparatives, balance sheets, cash flows, monthly series) are **illustrative estimates**, clearly flagged in the UI with a "Demo data" badge. They are internally reconciled — balance sheets balance, cash flows net exactly to the cash movement, equity rolls forward, and the monthly revenue series sums exactly to each annual anchor — so every downstream metric is consistent.

**To run on real data:** open *Source documents*, upload Senus' actual investor PDFs from the investor-relations site, and the AI pipeline replaces the seed periods. The badge flips to "AI-extracted data".

## AI-assisted development workflow

This project was built AI-natively, as the brief invites:

1. **Requirements decomposition** — the assignment PDF was parsed with Claude to enumerate required metric families and deliverables.
2. **Data modelling** — the canonical-vocabulary/long-format design was chosen specifically to make LLM extraction reliable, then implemented with AI pair-programming.
3. **Code generation with human review** — backend, metrics engine and frontend were generated iteratively with Claude; every financial formula was reviewed by hand (see Validation).
4. **AI in the product** — the same model family powers the runtime extraction and commentary features.

I can walk through every step taken, the prompts used, and stand over each output.

## Validation of outputs

- **Reconciliation tests**: seeded balance sheets balance to the euro; each cash flow statement nets exactly to the opening→closing cash movement; equity rolls forward (opening equity − loss + shares issued = closing equity).
- **Anchor checks**: FY2025 revenue and customer count match the published figures exactly; the monthly series is programmatically scaled so each fiscal window sums to its annual total (verified in an automated smoke test).
- **Metric spot-checks**: FY2025 YoY growth (60.5%), H1 FY2026 vs H1 FY2025 (+58.8%), gross margin, DSCR and ROCE were recomputed by hand from the statement lines and match the engine's output.
- **API smoke tests**: `/api/health`, `/api/report`, `/api/statements`, `/api/insights/*` exercised end-to-end; frontend production build verified.
- **Extraction guardrails**: the extraction prompt forbids inventing figures, requires expenses as negatives, and asks the model to surface `confidence_notes` for anything judged, which are shown to the user after upload.

## Running the project (VS Code)

### Prerequisites
- Python 3.11+ · Node.js 18+ · (optional) an Anthropic API key for the AI features

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then paste your ANTHROPIC_API_KEY into .env (optional)
uvicorn app.main:app --reload --port 8000
```
The database is created and seeded automatically on first start. API docs: http://localhost:8000/docs

### 2. Frontend (second terminal)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The Vite dev server proxies `/api` to the backend.

### Useful extras
- Reset to the demo dataset at any time: *Source documents → Restore demo data* (or `POST /api/reset-demo-data`).
- Reseed from the CLI: `python -m app.seed` inside `backend/` with the venv active.

## Project structure

```
backend/
  app/
    main.py       # FastAPI routes
    metrics.py    # deterministic metrics engine (DB → report payload)
    ai.py         # Claude extraction + commentary (with offline fallback)
    models.py     # long-format data model
    seed.py       # anchored, reconciled demo dataset
    database.py   # SQLAlchemy setup
  requirements.txt
  .env.example
frontend/
  src/
    App.jsx             # shell + contents-style navigation
    sections/           # Overview, Growth, Profitability, Liquidity,
                        # Solvency, Returns, Documents
    components/ui.jsx   # note headers, KPI cards, insight panel, chart theme
    api.js, lib/format.js
docs/
  SUBMISSION_GUIDE.md   # demo script, GitHub + YouTube steps, write-up draft
```

## Assumptions

- Fiscal year ends 30 June; "FY2025" means the year ended 30 June 2025.
- All figures are EUR.
- Expenses/outflows are stored as negative values throughout.
- Half-year ROCE is annualised (×2) for comparability and labelled as such.
- Cash runway uses the latest period's free-cash-flow burn rate; deferred revenue is treated as a current liability in working capital.
- Seed figures other than the published anchors are illustrative and replaceable via document upload (see Data section).
