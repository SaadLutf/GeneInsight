"""
routers/ncbi.py — GET /api/ncbi/{accession_id} endpoint.

Fetches sequences directly from the NCBI GenBank database.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from bio_engine import fetch_from_ncbi

router = APIRouter(prefix="/api/ncbi", tags=["ncbi"])

class NCBIResponse(BaseModel):
    fasta: str

@router.get("/{accession_id}", response_model=NCBIResponse)
def get_ncbi_sequence(accession_id: str):
    """
    Synchronously fetches a biological sequence in FASTA format 
    from the NCBI database using the provided accession ID.
    """
    try:
        fasta_string = fetch_from_ncbi(accession_id)
        return {"fasta": fasta_string}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
