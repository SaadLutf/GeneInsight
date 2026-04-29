# GeneInsight — Bioinformatics AI MVP 🧬

GeneInsight is a modern, full-stack bioinformatics web application designed to empower researchers by bridging the gap between raw genetic data and actionable, plain-English biological insights. 

Built with a robust synchronous architecture, GeneInsight allows users to instantly analyze DNA, RNA, and Protein sequences, seamlessly pull reference data from global databases (NCBI GenBank, AlphaFold), compare sequences for point mutations, and generate intelligent AI-driven context—all without leaving the dashboard.

## 🌟 Key Features

### 1. Core Sequence Analyzer
* **Multi-format Support:** Automatically validates and cleans raw strings or FASTA-formatted inputs for DNA, RNA, and Protein sequences.
* **Biological Statistics:** Computes critical metrics instantaneously using `Biopython`:
  * Molecular Weight (Daltons)
  * GC Content (%)
  * Sequence Length & Residue Counts (A, C, G, T/U)
* **Translation Engine:** Translates nucleotide sequences (DNA/RNA) into amino acid protein structures, gracefully handling stop codons.
* **AI Explanations:** Leverages Google's **Gemini 2.5 Flash** to provide plain-English summaries of the biological significance of the submitted sequence.

### 2. Global Database Integration
* **NCBI GenBank Fetcher:** Instantly pull official reference sequences from the NCBI `nucleotide` database synchronously via an Accession ID (e.g., `NM_000546`).
* **AlphaFold 3D Visualizer:** Provide a UniProt ID (e.g., `P01308`) to query the public AlphaFold API. The application natively renders an interactive WebGL 3D model of the folded protein using the open-source **Mol*** (Molstar) engine.

### 3. Sequence Comparison & CRISPR AI
* **Dual-Pane UI:** Compare a healthy reference sequence against a mutated target sequence.
* **Point Mutation Detection:** Utilizes `Biopython.Align.PairwiseAligner` to calculate a Similarity Score (%) and map the exact index/loci of mismatches (e.g., `Position 42: A -> T`).
* **CRISPR Intervention Analysis:** Feeds the exact point mutations into the AI Engine to generate a scientific report on how protein folding is affected, and theoretically how CRISPR-Cas9 or specific enzymes could be deployed to correct the locus.

### 4. Resilient Architecture
* **Graceful Degradation:** Features intelligent AI fallback systems. If external rate limits (RPM/TPM/RPD) are reached, the application catches the limits and degrades gracefully—surface UI error badges are displayed, but the core biological analysis continues functioning seamlessly.

---

## 🛠 Tech Stack

**Frontend (Client)**
* **Framework:** Next.js 14 (App Router)
* **Language:** TypeScript
* **Styling:** Tailwind CSS (Modern Glassmorphism aesthetics)
* **HTTP Client:** Axios
* **3D Rendering:** Mol* (Molstar) embedded viewer

**Backend (Server)**
* **Framework:** FastAPI (Python 3.10+)
* **Database:** SQLite (managed via SQLAlchemy ORM)
* **Bioinformatics Engine:** Biopython (`SeqUtils`, `Bio.Entrez`, `Bio.Align`)
* **AI Engine:** Google Generative AI (`google-generativeai`)

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18+)
* **Python** (v3.10+)
* **Gemini API Key:** You must have a valid API key from Google AI Studio.

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure your `.env` file in the `backend` folder:
   ```env
   GEMINI_API_KEY="your_api_key_here"
   DATABASE_URL="sqlite:///./dev.db"
   ```
5. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your `.env.local` file in the `frontend` folder:
   ```env
   NEXT_PUBLIC_API_URL="http://localhost:8000"
   ```
4. Start the Next.js development server:
   ```bash
   npm run dev
   ```
5. Open your browser and navigate to `http://localhost:3000`.

---

## 🏗 Architecture Overview

GeneInsight is designed as a **synchronous monolith**. To maintain high performance and low overhead for the MVP, the architecture avoids complex background task queues (like Celery/Redis). 

When a user submits a sequence, the FastAPI router hands the payload directly to the `bio_engine.py` to compute raw statistics. Simultaneously, the `ai_engine.py` reaches out to the Gemini API. Once both synchronous processes finish, the combined payload is validated via Pydantic schemas, persisted to the local SQLite database via SQLAlchemy, and instantly returned to the Next.js frontend for rendering. 

For 3D rendering, the heavy lifting of PDB generation is entirely bypassed by proxying requests to AlphaFold and serving the results in an isolated `Mol*` WebGL iframe, maintaining UI thread fluidity.
