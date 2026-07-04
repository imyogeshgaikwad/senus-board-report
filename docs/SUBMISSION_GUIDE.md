# Submission Guide

The assessment asks for three deliverables: a YouTube demo link, a GitHub repo link, and an optional one-page write-up. This file gets you from working code to submitted.

---

## 1. Push to GitHub

```bash
cd senus-board-report
git init
git add .
git commit -m "Senus PLC AI-native Board Report platform"
```

Create a new repository on github.com (e.g. `senus-board-report`, public), then:

```bash
git remote add origin https://github.com/<your-username>/senus-board-report.git
git branch -M main
git push -u origin main
```

A `.gitignore` is already included (venv, node_modules, .env, senus.db are excluded — **never commit your API key**).

## 2. Record the demo (aim for 4–6 minutes)

Suggested script — practice once, record with OBS / Loom / QuickTime, upload to YouTube as *Unlisted*, submit the link.

1. **(30s) Framing.** "This is an AI-native board reporting platform for Senus PLC — source investor documents in, a computed and AI-annotated board report out, for management, the board, equity investors and credit providers."
2. **(60s) Executive overview.** Walk the KPI row: FY2025 revenue €836,991 up 60.5%, H1 FY2026 +58.8%, 172 accounts, cash and runway post the December 2025 Euronext admission. Point out the demo-data badge and what it means.
3. **(60s) Growth.** Show MoM chart and the Senus 2030 tracker — actual/run-rate vs the required ≥50% CAGR path.
4. **(60s) Profitability + Liquidity.** Margin progression, cost donut, then the EBITDA→FCF waterfall bridge and runway.
5. **(45s) Solvency & Returns.** DSCR/interest cover with the honest "negative EBITDA means debt service is met from cash reserves" note; ROCE improvement trend.
6. **(45s) The AI parts.** Click *Generate* on a commentary panel; then open *Source documents*, upload a Senus PDF, and show the report recalculating and the badge flipping to "AI-extracted data". (If you don't have an API key on camera, explain the fallback design instead.)
7. **(45s) Engineering.** One slide/screen on architecture: long-format canonical data model → deterministic metrics engine → AI at the edges. Mention validation: reconciled seed data, anchor checks, hand-verified ratios.

## 3. One-page write-up (optional) — draft to adapt

> **Senus PLC Board Report — an AI-native reporting platform**
>
> **Problem.** Senus' stakeholders — management, the board, equity investors and credit providers — need one trustworthy view of performance, built from statutory documents rather than spreadsheets that drift.
>
> **Solution.** A full-stack web platform where source PDFs are the input. Claude extracts the financial statements into a long-format database keyed on a small canonical vocabulary; a deterministic Python metrics engine computes growth, margins, an EBITDA→FCF bridge, runway, working capital, DSCR, interest cover and ROCE; a React dashboard presents them as a navigable board report with per-section AI commentary generated from the computed metrics.
>
> **Key decisions.** (1) Long-format canonical data model, chosen specifically so LLM extraction needs no schema changes per document. (2) AI at the edges only — reading documents and writing narrative — with every number produced deterministically, constraining hallucination. (3) Graceful degradation: without an API key the platform still runs, with rules-based commentary. (4) FastAPI + SQLite for a reproducible assessment, Postgres-ready by config.
>
> **Validation.** Seed data is anchored to published figures (FY2025 revenue €836,991; 138 accounts) and fully reconciled — balance sheets balance, cash flows net to the cash movement, equity rolls forward — and headline ratios were recomputed by hand against the engine. Extraction is guarded by a prompt that forbids invented figures and surfaces confidence notes to the user.
>
> **Stack.** FastAPI · SQLAlchemy/SQLite · Anthropic API (Claude Sonnet) · React 18 · Vite · Tailwind · Recharts.
>
> **AI workflow.** Requirements decomposition, data-model design, and code generation were done with Claude under human review; the same model family powers the runtime extraction and commentary. I can detail every step and stand over the outputs.

## 4. Before you submit — checklist

- [ ] `npm run build` passes in `frontend/`
- [ ] Backend starts clean and `/api/report` returns data
- [ ] `.env` is not committed
- [ ] README renders correctly on GitHub
- [ ] Demo video is Unlisted (not Private) and the link plays logged out
- [ ] You can explain every metric formula and every technical decision — the note in the brief says you must stand over the outputs
