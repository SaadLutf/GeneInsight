"""
routers/compare.py — POST /api/compare endpoint.

Aligns two sequences, detects point mutations, and provides an AI CRISPR explanation.
"""

from fastapi import APIRouter

from schemas import CompareRequest, CompareResult
from bio_engine import compare_sequences
from ai_engine import explain_mutations

router = APIRouter(prefix="/api/compare", tags=["compare"])


@router.post("", response_model=CompareResult)
def compare_seqs(payload: CompareRequest):
    """
    Accepts reference and target sequences, aligns them to compute similarity,
    extracts point mutations, and returns an AI explanation of the biological impact.
    """
    ref = payload.reference_sequence
    tgt = payload.target_sequence

    # Compute biological comparison
    score, mutations = compare_sequences(ref, tgt)

    # Generate AI explanation
    ai_expl = explain_mutations(mutations)

    return CompareResult(
        score=score,
        mutations=mutations,
        ai_explanation=ai_expl
    )
