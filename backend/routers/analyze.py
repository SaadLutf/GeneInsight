"""
routers/analyze.py — POST /api/analyze endpoint.

Orchestrates: parse → detect type → compute stats → AI explanation → DB save → return.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import SequenceAnalysis
from schemas import SequenceRequest, AnalysisResult
from bio_engine import detect_type, compute_stats
from ai_engine import explain_stats

router = APIRouter(prefix="/api", tags=["analyze"])


@router.post("/analyze", response_model=AnalysisResult, status_code=201)
def analyze_sequence(payload: SequenceRequest, db: Session = Depends(get_db)):
    """
    Accept a raw sequence string (or FASTA text), run biological analysis,
    generate an AI explanation, persist the record, and return the full result.
    """
    # The Pydantic validator already cleaned & upper-cased the sequence.
    sequence = payload.sequence

    # --- Detect type ---
    try:
        seq_type = detect_type(sequence)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    # --- Compute biological statistics ---
    try:
        stats = compute_stats(sequence, seq_type)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    # --- AI explanation (never raises — returns fallback on error) ---
    ai_payload = {
        "sequence_type": seq_type,
        "length": stats["length"],
        "gc_content": stats.get("gc_content"),
        "molecular_weight": stats["molecular_weight"],
    }
    explanation = explain_stats(ai_payload)

    # --- Persist to database ---
    record = SequenceAnalysis(
        sequence_type=seq_type,
        raw_sequence=sequence,
        length=stats["length"],
        gc_content=stats.get("gc_content"),
        molecular_weight=stats["molecular_weight"],
        nucleotide_counts=stats.get("nucleotide_counts"),
        translated_protein=stats.get("translated_protein"),
        ai_explanation=explanation,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return record
