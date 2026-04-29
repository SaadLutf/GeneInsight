"""
models.py — SQLAlchemy ORM model for the SequenceAnalysis table.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, JSON
from database import Base


class SequenceAnalysis(Base):
    """Stores every sequence submission and its computed analysis results."""

    __tablename__ = "sequence_analysis"

    id = Column(Integer, primary_key=True, index=True)
    sequence_type = Column(String(16), nullable=False)     # DNA | RNA | Protein
    raw_sequence = Column(Text, nullable=False)
    length = Column(Integer, nullable=False)
    gc_content = Column(Float, nullable=True)              # None for proteins
    molecular_weight = Column(Float, nullable=False)
    nucleotide_counts = Column(JSON, nullable=True)
    translated_protein = Column(Text, nullable=True)
    ai_explanation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
