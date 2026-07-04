"""Senus Board Report API.

Endpoints:
  GET  /api/health                 liveness
  GET  /api/report                 full computed board report payload
  GET  /api/statements             raw statement lines by period
  POST /api/documents              upload a PDF -> Claude extraction -> DB upsert
  GET  /api/documents              upload/extraction history
  POST /api/insights/{section}     (re)generate AI commentary for a section
  GET  /api/insights               latest cached commentary per section
  POST /api/reset-demo-data        restore the seed dataset
"""
import json
from datetime import datetime, date

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import get_db, Base, engine, SessionLocal
from .models import Period, FinancialLine, MonthlyMetric, Document, Insight
from . import metrics as M
from . import ai
from .seed import seed, LABELS

app = FastAPI(title="Senus Board Report API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"], allow_headers=["*"],
)


@app.on_event("startup")
def _startup():
    Base.metadata.create_all(bind=engine)
    seed()


@app.get("/api/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}


@app.get("/api/report")
def report(db: Session = Depends(get_db)):
    return M.full_report(db)


@app.get("/api/statements")
def statements(db: Session = Depends(get_db)):
    out = []
    for p in db.query(Period).order_by(Period.start_date).all():
        lines = {}
        for line in p.lines:
            lines.setdefault(line.statement, []).append(
                {"item": line.item, "label": line.label, "value": line.value})
        out.append({"label": p.label, "period_type": p.period_type,
                    "start": p.start_date.isoformat(),
                    "end": p.end_date.isoformat(),
                    "source": p.source, "statements": lines})
    return out


def _upsert_extraction(db: Session, extraction: dict) -> list[str]:
    """Write Claude's extraction into the DB. Extracted periods replace
    seed periods with the same label; monthly seed series is left intact
    unless real monthly data is provided (documents are period-level)."""
    applied = []
    for pdata in extraction.get("periods", []):
        label = pdata["label"]
        p = db.query(Period).filter_by(label=label).first()
        if p:
            db.query(FinancialLine).filter_by(period_id=p.id).delete()
        else:
            p = Period(label=label,
                       period_type=pdata.get("period_type", "annual"),
                       start_date=date.fromisoformat(pdata["start_date"]),
                       end_date=date.fromisoformat(pdata["end_date"]))
            db.add(p)
            db.flush()
        p.source = "extracted"
        for stmt, items in pdata.get("statements", {}).items():
            for key, value in (items or {}).items():
                if value is None:
                    continue
                db.add(FinancialLine(period_id=p.id, statement=stmt, item=key,
                                     label=LABELS.get(key, key), value=float(value)))
        applied.append(label)
    db.commit()
    return applied


@app.post("/api/documents")
async def upload_document(file: UploadFile = File(...),
                          db: Session = Depends(get_db)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF documents are supported.")
    data = await file.read()
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(400, "File exceeds the 25 MB limit.")
    doc = Document(filename=file.filename, status="pending")
    db.add(doc)
    db.commit()

    extraction = ai.extract_financials(data, file.filename)
    if "error" in extraction:
        doc.status = "failed"
        doc.detail = extraction["error"]
        db.commit()
        raise HTTPException(422, extraction["error"])

    applied = _upsert_extraction(db, extraction)
    doc.status = "extracted"
    doc.detail = f"Periods updated: {', '.join(applied) or 'none found'}"
    doc.extracted_json = json.dumps(extraction)
    db.commit()
    return {"document_id": doc.id, "periods_updated": applied,
            "confidence_notes": [p.get("confidence_notes")
                                 for p in extraction.get("periods", [])]}


@app.get("/api/documents")
def list_documents(db: Session = Depends(get_db)):
    return [{"id": d.id, "filename": d.filename, "status": d.status,
             "detail": d.detail, "uploaded_at": d.uploaded_at.isoformat()}
            for d in db.query(Document).order_by(Document.uploaded_at.desc())]


@app.post("/api/insights/{section}")
def generate_insight(section: str, db: Session = Depends(get_db)):
    sections = {"overview": M.overview_section, "growth": M.growth_section,
                "profitability": M.profitability_section,
                "liquidity": M.liquidity_section,
                "solvency": M.solvency_section, "returns": M.returns_section}
    if section not in sections:
        raise HTTPException(404, f"Unknown section '{section}'.")
    result = ai.generate_commentary(section, sections[section](db))
    ins = Insight(section=section, content=result["content"],
                  model=result["model"])
    db.add(ins)
    db.commit()
    return {"section": section, "content": result["content"],
            "model": result["model"]}


@app.get("/api/insights")
def latest_insights(db: Session = Depends(get_db)):
    out = {}
    for ins in db.query(Insight).order_by(Insight.created_at).all():
        out[ins.section] = {"content": ins.content, "model": ins.model,
                            "created_at": ins.created_at.isoformat()}
    return out


@app.post("/api/reset-demo-data")
def reset_demo(db: Session = Depends(get_db)):
    seed(force=True)
    return {"status": "demo data restored"}
