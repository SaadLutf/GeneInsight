"""
ai_engine.py — Google Gemini wrapper that produces a plain-English explanation
               of the biological statistics calculated by bio_engine.

Graceful degradation: any error (missing key, quota, network failure, etc.)
returns a fallback string so the rest of the pipeline is never disrupted.
"""

from __future__ import annotations

import os
from dotenv import load_dotenv

load_dotenv()

_FALLBACK = "AI explanation currently unavailable."
_MODEL = "gemini-2.5-flash-lite"   # fast, widely available model


def explain_stats(stats: dict) -> str:
    """
    Call the Google Gemini API with the analysis stats and return a concise,
    plain-English biological explanation suitable for a non-expert.

    Parameters
    ----------
    stats : dict
        Must contain at least:
            sequence_type   : str  ("DNA" | "RNA" | "Protein")
            length          : int
            gc_content      : float | None
            molecular_weight: float

    Returns
    -------
    str  — Gemini-generated explanation, or *_FALLBACK* on any error.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your-gemini-api-key-here":
        return _FALLBACK

    try:
        import google.generativeai as genai  # lazy import

        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(_MODEL)

        seq_type = stats.get("sequence_type", "unknown")
        length = stats.get("length", 0)
        gc = stats.get("gc_content")
        mw = stats.get("molecular_weight", 0)

        gc_line = f"- GC Content: {gc:.2f}%\n" if gc is not None else ""

        prompt = (
            "You are a helpful bioinformatics assistant. "
            "A user submitted a biological sequence that has been analysed. "
            "Please provide a clear, concise, plain-English explanation (3-5 sentences) "
            "of what these statistics mean biologically. Avoid overly technical jargon.\n\n"
            f"Sequence Statistics:\n"
            f"- Type: {seq_type}\n"
            f"- Length: {length} residues\n"
            f"{gc_line}"
            f"- Molecular Weight: {mw:.2f} Da\n\n"
            "Explanation:"
        )

        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.5,
                max_output_tokens=800,
            ),
        )

        return response.text.strip()

    except Exception as e:
        error_str = str(e).lower()
        if "quota" in error_str or "429" in error_str:
            # Attempt to classify the specific rate limit hit
            limit_type = "RPM" # Default most common free tier limit
            if "token" in error_str or "tpm" in error_str:
                limit_type = "TPM"
            elif "day" in error_str or "rpd" in error_str:
                limit_type = "RPD"
                
            return f"Rate limit exceeded [{limit_type}]. Please wait before requesting another AI explanation."
        return _FALLBACK


def explain_mutations(mutations: list[str]) -> str:
    """
    Generate an AI explanation of how specific point mutations might alter a protein,
    and what CRISPR or enzyme interventions could be used theoretically.
    """
    if not mutations:
        return "No mutations detected. The sequences are perfectly identical."

    prompt = (
        "You are a Senior Molecular Biologist. I have detected the following point mutations "
        f"between a target sequence and a healthy reference sequence:\n{', '.join(mutations)}\n\n"
        "In 3 to 4 sentences, explain the potential biological impact of these mutations on protein "
        "folding or function, and theoretically how CRISPR-Cas9 or other enzymes could be deployed "
        "to correct or alter these specific loci. Keep it plain-English but scientifically accurate."
    )

    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as exc:
        err_str = str(exc).lower()
        fallback_reason = "API Error"
        if "quota" in err_str or "429" in err_str:
            fallback_reason = "RATE LIMIT"
        return f"CRISPR AI currently unavailable due to system limits ({fallback_reason})."
