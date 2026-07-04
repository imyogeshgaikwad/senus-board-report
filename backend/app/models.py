"""Data model.

Design: financial statements are stored as *long-format* lines
(period, statement, item, value) rather than wide tables. This is the
key modelling decision that makes AI extraction robust — Claude maps
whatever line items appear in a source PDF onto a small canonical
vocabulary, and the metrics engine only ever reads canonical keys.
New periods and new documents slot in without schema changes.
"""
from datetime import datetime, date
from sqlalchemy import (Column, Integer, String, Float, Date, DateTime,
                        ForeignKey, Text, UniqueConstraint)
from sqlalchemy.orm import relationship
from .database import Base


class Period(Base):
    """A reporting period: annual (FY = July–June), half-year, or month."""
    __tablename__ = "periods"
    id = Column(Integer, primary_key=True)
    label = Column(String, unique=True, nullable=False)   # e.g. "FY2025", "H1 FY2026"
    period_type = Column(String, nullable=False)           # annual | half
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    source = Column(String, default="seed")                # seed | extracted
    lines = relationship("FinancialLine", back_populates="period",
                         cascade="all, delete-orphan")


class FinancialLine(Base):
    """One statement line for one period, in EUR."""
    __tablename__ = "financial_lines"
    id = Column(Integer, primary_key=True)
    period_id = Column(Integer, ForeignKey("periods.id"), nullable=False)
    statement = Column(String, nullable=False)  # income | balance | cashflow
    item = Column(String, nullable=False)       # canonical key, e.g. "revenue"
    label = Column(String, nullable=False)      # human label as reported
    value = Column(Float, nullable=False)
    period = relationship("Period", back_populates="lines")
    __table_args__ = (UniqueConstraint("period_id", "statement", "item",
                                       name="uq_period_statement_item"),)


class MonthlyMetric(Base):
    """Operational monthly series used for MoM growth and trend charts."""
    __tablename__ = "monthly_metrics"
    id = Column(Integer, primary_key=True)
    month = Column(Date, unique=True, nullable=False)  # first of month
    revenue = Column(Float, nullable=False)
    customers = Column(Integer, nullable=False)
    bookings = Column(Float, nullable=False)  # new contracted value in month
    source = Column(String, default="seed")


class Document(Base):
    """An uploaded source document and the raw JSON Claude extracted."""
    __tablename__ = "documents"
    id = Column(Integer, primary_key=True)
    filename = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="pending")  # pending | extracted | failed
    detail = Column(Text, default="")
    extracted_json = Column(Text, default="")


class Insight(Base):
    """AI-generated board commentary, cached per section."""
    __tablename__ = "insights"
    id = Column(Integer, primary_key=True)
    section = Column(String, nullable=False)   # overview | growth | ...
    content = Column(Text, nullable=False)
    model = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
