"""
routers/protein.py — GET /api/protein/structure/{uniprot_id} endpoint.

Queries the AlphaFold API to retrieve the PDB URL for a given UniProt ID.
"""

import urllib.request
import urllib.error
import json

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/protein", tags=["protein"])

class ProteinStructureResponse(BaseModel):
    pdbUrl: str

@router.get("/structure/{uniprot_id}", response_model=ProteinStructureResponse)
def get_protein_structure(uniprot_id: str):
    """
    Queries the public AlphaFold EBI API for the provided UniProt ID.
    Returns the URL to the PDB file if found.
    """
    # AlphaFold API URL
    api_url = f"https://alphafold.ebi.ac.uk/api/prediction/{uniprot_id.strip().upper()}"
    
    try:
        req = urllib.request.Request(api_url, headers={"User-Agent": "GeneInsight-MVP"})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            
            if not data or len(data) == 0:
                raise HTTPException(status_code=404, detail="No AlphaFold prediction found for this ID.")
            
            # The API returns a list of prediction results. We take the first one.
            prediction = data[0]
            pdb_url = prediction.get("pdbUrl")
            
            if not pdb_url:
                raise HTTPException(status_code=404, detail="PDB URL not available in AlphaFold response.")
                
            return {"pdbUrl": pdb_url}

    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise HTTPException(status_code=404, detail=f"UniProt ID '{uniprot_id}' not found in AlphaFold database.")
        raise HTTPException(status_code=e.code, detail="AlphaFold API returned an error.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch from AlphaFold API: {str(e)}")
