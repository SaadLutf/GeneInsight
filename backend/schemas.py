"""
schemas.py — Pydantic V2 request/response schemas.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator, ConfigDict


# ---------------------------------------------------------------------------
# Request
# ---------------------------------------------------------------------------

class SequenceRequest(BaseModel):
    """Incoming payload from the frontend (raw sequence string or FASTA text)."""

    sequence: str

    @field_validator("sequence", mode="before")
    @classmethod
    def clean_sequence(cls, v: str) -> str:
        """
        1. Strip outer whitespace.
        2. Remove FASTA header lines (lines starting with '>').
        3. Remove all internal whitespace / newlines from the remaining residues.
        4. Reject empty input after cleaning.
        """
        if not isinstance(v, str):
            raise ValueError("sequence must be a string")

        # Drop FASTA header lines
        lines = [line for line in v.splitlines() if not line.startswith(">")]
        cleaned = re.sub(r"\s+", "", "".join(lines)).upper()

        if not cleaned:
            raise ValueError(
                "sequence is empty after stripping FASTA headers and whitespace"
            )
        return cleaned


# ---------------------------------------------------------------------------
# Response
# ---------------------------------------------------------------------------

class AnalysisResult(BaseModel):
    """Full analysis result returned to the client and stored in the DB."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sequence_type: str
    raw_sequence: str
    length: int
    gc_content: Optional[float]
    molecular_weight: float
    nucleotide_counts: Optional[dict[str, int]] = None
    translated_protein: Optional[str] = None
    ai_explanation: Optional[str]
    created_at: datetime


# ---------------------------------------------------------------------------
# Compare Schemas
# ---------------------------------------------------------------------------

class CompareRequest(BaseModel):
    reference_sequence: str
    target_sequence: str

    @field_validator("reference_sequence", "target_sequence", mode="before")
    @classmethod
    def clean_sequence(cls, v: str) -> str:
        if not isinstance(v, str):
            raise ValueError("sequence must be a string")
        lines = [line for line in v.splitlines() if not line.startswith(">")]
        cleaned = re.sub(r"\s+", "", "".join(lines)).upper()
        if not cleaned:
            raise ValueError("sequence is empty after stripping")
        return cleaned


class CompareResult(BaseModel):
    score: float
    mutations: list[str]
    ai_explanation: str
