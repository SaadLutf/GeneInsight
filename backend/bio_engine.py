"""
bio_engine.py — Biopython-backed sequence parsing, type detection, and stat computation.
Handles plain sequences and single-record FASTA input.
"""

from __future__ import annotations

import re
from typing import Literal

from Bio.Seq import Seq
from Bio import Align
from Bio.SeqUtils import gc_fraction
from Bio.SeqUtils.ProtParam import ProteinAnalysis
from Bio import Entrez

# Required by NCBI to track who is hitting their API
Entrez.email = "dev@example.com"

# ---------------------------------------------------------------------------
# Type alias
# ---------------------------------------------------------------------------

SequenceType = Literal["DNA", "RNA", "Protein"]

# Allowed residue sets (case-insensitive matching; sequence is already upper-cased)
_DNA_CHARS = set("ATGCRYSWKMBDHVN")       # IUPAC DNA including ambiguous bases
_RNA_CHARS = set("AUGCRYSWKMBDHVN")       # IUPAC RNA
_PROTEIN_CHARS = set("ACDEFGHIKLMNPQRSTVWYBZXJUO")  # IUPAC protein


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def parse_sequence(raw: str) -> str:
    """
    Strip FASTA header lines and whitespace, return upper-cased residue string.
    The Pydantic validator in schemas.py already does this, but we repeat it
    here so bio_engine can be used standalone (e.g. in unit tests).
    """
    lines = [line for line in raw.splitlines() if not line.startswith(">")]
    return re.sub(r"\s+", "", "".join(lines)).upper()


def fetch_from_ncbi(accession_id: str) -> str:
    """
    Synchronously fetch a sequence from NCBI GenBank by its accession ID.
    Returns the raw FASTA formatted string.
    Raises ValueError on failure (e.g., invalid ID or network issue).
    """
    try:
        # efetch synchronously downloads from the 'nucleotide' database
        handle = Entrez.efetch(db="nucleotide", id=accession_id, rettype="fasta", retmode="text")
        fasta_text = handle.read()
        handle.close()
        return fasta_text
    except Exception as exc:
        raise ValueError(f"Failed to fetch from NCBI. Invalid ID or network error. Details: {exc}") from exc


def detect_type(sequence: str) -> SequenceType:
    """
    Infer whether *sequence* is DNA, RNA, or Protein by checking its character set.

    Priority order: DNA → RNA → Protein.
    Raises ValueError if the sequence contains characters that match none of the
    known alphabets.
    """
    chars = set(sequence)

    if chars <= _DNA_CHARS and "U" not in chars:
        return "DNA"
    if chars <= _RNA_CHARS and "T" not in chars:
        return "RNA"
    if chars <= _PROTEIN_CHARS:
        return "Protein"

    unknown = chars - (_DNA_CHARS | _RNA_CHARS | _PROTEIN_CHARS)
    raise ValueError(
        f"Sequence contains unrecognised characters: {', '.join(sorted(unknown))}"
    )


def compare_sequences(ref: str, target: str) -> tuple[float, list[str]]:
    """
    Align two sequences, calculate similarity score, and identify point mutations.
    Returns (score_percentage, list_of_mutations).
    """
    aligner = Align.PairwiseAligner()
    aligner.mode = "global"
    
    alignments = aligner.align(ref, target)
    if not alignments:
        return 0.0, []
        
    best_alignment = alignments[0]
    
    max_len = max(len(ref), len(target))
    score = (best_alignment.score / max_len) * 100 if max_len > 0 else 0.0
    
    mutations = []
    aligned_ref = best_alignment[0]
    aligned_target = best_alignment[1]
    
    ref_idx = 1
    
    for r, t in zip(aligned_ref, aligned_target):
        if r != "-" and t != "-" and r != t:
            mutations.append(f"Position {ref_idx}: {r} -> {t}")
        if r != "-":
            ref_idx += 1
            
    return round(score, 2), mutations


def compute_stats(sequence: str, seq_type: SequenceType) -> dict:
    """
    Compute biological statistics for a validated sequence.

    Returns
    -------
    dict with keys:
        length          : int
        gc_content      : float | None   (None for proteins)
        molecular_weight: float
    """
    bio_seq = Seq(sequence)
    length = len(sequence)

    nc = None
    translated = None
    if seq_type in ("DNA", "RNA"):
        nc = {"A": sequence.count("A"), "C": sequence.count("C"), "G": sequence.count("G")}
        if seq_type == "DNA": nc["T"] = sequence.count("T")
        if seq_type == "RNA": nc["U"] = sequence.count("U")
        
        try:
            # Trim to multiple of 3 to avoid Biopython 'Partial codon' warnings
            valid_len = length - (length % 3)
            if valid_len >= 3:
                chunk = bio_seq[:valid_len]
                translated = str(chunk.translate(to_stop=False))
        except Exception:
            pass

    if seq_type == "DNA":
        gc = round(gc_fraction(bio_seq) * 100, 4)   # percentage
        mw = round(_dna_mw(sequence), 4)
        return {"length": length, "gc_content": gc, "molecular_weight": mw, "nucleotide_counts": nc, "translated_protein": translated}

    if seq_type == "RNA":
        gc = round(gc_fraction(bio_seq) * 100, 4)
        mw = round(_rna_mw(sequence), 4)
        return {"length": length, "gc_content": gc, "molecular_weight": mw, "nucleotide_counts": nc, "translated_protein": translated}

    # Protein
    try:
        analysis = ProteinAnalysis(sequence)
        mw = round(analysis.molecular_weight(), 4)
    except Exception as exc:
        raise ValueError(f"Could not compute protein molecular weight: {exc}") from exc

    return {"length": length, "gc_content": None, "molecular_weight": mw, "nucleotide_counts": None, "translated_protein": None}


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

# Average monoisotopic residue masses (Da) for double-stranded DNA and RNA.
# These approximate values are consistent with BioPython's SeqUtils behaviour.

_DNA_MW_TABLE: dict[str, float] = {
    "A": 313.21, "T": 304.19, "G": 329.21, "C": 289.18,
    # Ambiguous bases fall back to average
    "R": 321.21, "Y": 296.69, "S": 309.20, "W": 308.70,
    "K": 316.70, "M": 301.20, "B": 307.53, "D": 315.54,
    "H": 302.19, "V": 310.53, "N": 308.97,
}

_RNA_MW_TABLE: dict[str, float] = {
    "A": 329.21, "U": 306.17, "G": 345.21, "C": 305.18,
    "R": 337.21, "Y": 305.68, "S": 325.20, "W": 317.69,
    "K": 325.69, "M": 317.20, "B": 318.69, "D": 326.86,
    "H": 313.52, "V": 326.53, "N": 321.44,
}

_WATER_MW = 18.02


def _dna_mw(seq: str) -> float:
    return sum(_DNA_MW_TABLE.get(c, 308.97) for c in seq) - _WATER_MW


def _rna_mw(seq: str) -> float:
    return sum(_RNA_MW_TABLE.get(c, 321.44) for c in seq) - _WATER_MW
