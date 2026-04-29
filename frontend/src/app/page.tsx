"use client";

import { useState, useRef } from "react";
import axios from "axios";
import ProteinViewer from "../components/ProteinViewer";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AnalysisResult {
  id: number;
  sequence_type: string;
  raw_sequence: string;
  length: number;
  gc_content: number | null;
  molecular_weight: number;
  nucleotide_counts: Record<string, number> | null;
  translated_protein: string | null;
  ai_explanation: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const EXAMPLE_SEQUENCES: Record<string, string> = {
  DNA: "ATGCATGCATGCATGCATGCATGC",
  RNA: "AUGCAUGCAUGCAUGCAUGCAUGC",
  Protein: "MKTLLLTLVVVTIVCLDLGAVS",
  "FASTA DNA": `>Example_Gene | Homo sapiens
ATGAAACCCGGGTTTTAA
CGATCGATCGATCGATCG`,
};

// ---------------------------------------------------------------------------
// Helper components
// ---------------------------------------------------------------------------

function Spinner() {
  return (
    <svg
      className="h-5 w-5 animate-spin text-white"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-label="Loading"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

function DNAIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7 text-brand-400 glow"
      aria-hidden="true"
    >
      <path d="M4 4c0 7 16 7 16 14" />
      <path d="M20 4c0 7-16 7-16 14" />
      <path d="M4 8h16M4 16h16" />
    </svg>
  );
}

function StatCard({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | number;
  unit?: string;
}) {
  return (
    <div className="stat-badge">
      <span className="text-xs font-medium uppercase tracking-widest text-brand-400/80">
        {label}
      </span>
      <span className="text-xl font-bold text-white">
        {value}
        {unit && (
          <span className="ml-1 text-sm font-normal text-slate-400">{unit}</span>
        )}
      </span>
    </div>
  );
}

function SequenceTypeBadge({ type }: { type: string }) {
  const colours: Record<string, string> = {
    DNA: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    RNA: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    Protein: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  };
  return (
    <span
      className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${colours[type] ?? "bg-slate-500/15 text-slate-300 border-slate-500/30"}`}
    >
      {type}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function Home() {
  const [sequence, setSequence] = useState("");
  const [accessionId, setAccessionId] = useState("");
  const [isFetchingNCBI, setIsFetchingNCBI] = useState(false);
  const [uniprotId, setUniprotId] = useState("");
  const [isFetchingPdb, setIsFetchingPdb] = useState(false);
  const [pdbUrl, setPdbUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleFetchNCBI = async () => {
    if (!accessionId.trim()) return;
    setIsFetchingNCBI(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await axios.get<{ fasta: string }>(
        `${API_URL}/api/ncbi/${accessionId.trim()}`
      );
      setSequence(data.fasta);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Failed to fetch from NCBI. Verify the Accession ID."
        );
      } else {
        setError("An unexpected error occurred while fetching from NCBI.");
      }
    } finally {
      setIsFetchingNCBI(false);
    }
  };

  const handleFetchPdb = async () => {
    if (!uniprotId.trim()) return;
    setIsFetchingPdb(true);
    setError(null);
    setPdbUrl(null);

    try {
      const { data } = await axios.get<{ pdbUrl: string }>(
        `${API_URL}/api/protein/structure/${uniprotId.trim()}`
      );
      setPdbUrl(data.pdbUrl);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Failed to fetch 3D Structure from AlphaFold."
        );
      } else {
        setError("An unexpected error occurred while fetching 3D structure.");
      }
    } finally {
      setIsFetchingPdb(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sequence.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await axios.post<AnalysisResult>(
        `${API_URL}/api/analyze`,
        { sequence },
        { headers: { "Content-Type": "application/json" } }
      );
      setResult(data);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Analysis failed. Check that the backend is running and the sequence is valid."
        );
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const loadExample = (key: string) => {
    setSequence(EXAMPLE_SEQUENCES[key]);
    setResult(null);
    setError(null);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      {/* ── Header ── */}
      <header className="mb-12 text-center animate-fade-in">
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-500/30 bg-brand-950/80 shadow-lg shadow-brand-900/40">
            <DNAIcon />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="text-gradient">GeneInsight</span>
        </h1>
        <p className="mt-3 text-base text-slate-400 sm:text-lg">
          Submit a DNA, RNA, or protein sequence — get biological stats and an AI&nbsp;explanation in seconds.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <a href="/" className="rounded-full bg-brand-500/20 px-4 py-2 text-sm font-semibold text-brand-300 ring-1 ring-inset ring-brand-500/30">Analyzer</a>
          <a href="/compare" className="rounded-full bg-surface-800/50 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-surface-800 hover:text-white transition-colors">Compare Sequences</a>
        </div>
      </header>

      {/* ── Input card ── */}
      <section className="card p-6 sm:p-8 animate-fade-in">
        <form onSubmit={handleSubmit} id="analyze-form">
          {/* NCBI Fetch */}
          <div className="mb-6 rounded-xl border border-white/[0.08] bg-surface-800/30 p-4">
            <label
              htmlFor="ncbi-input"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Fetch from NCBI
              <span className="ml-2 text-xs text-slate-500">
                (e.g., NM_000546)
              </span>
            </label>
            <div className="flex gap-3">
              <input
                id="ncbi-input"
                type="text"
                className="
                  flex-1 rounded-lg border border-white/[0.08] bg-surface-900/60
                  px-4 py-2 font-mono text-sm text-slate-200 placeholder-slate-600
                  transition-colors duration-150 focus:border-brand-500/60 focus:bg-surface-900
                  focus:outline-none focus:ring-1 focus:ring-brand-500/40
                "
                placeholder="Accession ID"
                value={accessionId}
                onChange={(e) => setAccessionId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleFetchNCBI())}
                spellCheck={false}
              />
              <button
                type="button"
                onClick={handleFetchNCBI}
                disabled={isFetchingNCBI || !accessionId.trim()}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-500 disabled:opacity-50"
              >
                {isFetchingNCBI ? <span className="flex items-center gap-2"><Spinner /> Fetching...</span> : "Fetch"}
              </button>
            </div>
          </div>

          {/* AlphaFold Fetch */}
          <div className="mb-6 rounded-xl border border-white/[0.08] bg-surface-800/30 p-4">
            <label
              htmlFor="uniprot-input"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              UniProt ID for 3D viewing
              <span className="ml-2 text-xs text-slate-500">
                (e.g., P01308 for Insulin)
              </span>
            </label>
            <div className="flex gap-3">
              <input
                id="uniprot-input"
                type="text"
                className="
                  flex-1 rounded-lg border border-white/[0.08] bg-surface-900/60
                  px-4 py-2 font-mono text-sm text-slate-200 placeholder-slate-600
                  transition-colors duration-150 focus:border-brand-500/60 focus:bg-surface-900
                  focus:outline-none focus:ring-1 focus:ring-brand-500/40
                "
                placeholder="UniProt ID"
                value={uniprotId}
                onChange={(e) => setUniprotId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleFetchPdb())}
                spellCheck={false}
              />
              <button
                type="button"
                onClick={handleFetchPdb}
                disabled={isFetchingPdb || !uniprotId.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {isFetchingPdb ? <span className="flex items-center gap-2"><Spinner /> Fetching...</span> : "Fetch 3D"}
              </button>
            </div>
          </div>

          {/* 3D Viewer Container */}
          {pdbUrl && (
            <div className="mb-6 animate-slide-up">
              <ProteinViewer pdbUrl={pdbUrl} />
            </div>
          )}

          {/* Textarea */}
          <label
            htmlFor="sequence-input"
            className="mb-2 block text-sm font-medium text-slate-300"
          >
            Sequence Input
            <span className="ml-2 text-xs text-slate-500">
              (raw string or FASTA format)
            </span>
          </label>
          <textarea
            id="sequence-input"
            className="
              w-full rounded-xl border border-white/[0.08] bg-surface-900/60
              px-4 py-3 font-mono text-sm text-slate-200 placeholder-slate-600
              resize-y transition-colors duration-150
              focus:border-brand-500/60 focus:bg-surface-900 focus:outline-none
              focus:ring-1 focus:ring-brand-500/40
            "
            rows={7}
            placeholder={`Paste your sequence here, e.g.\n>Gene_Name | Organism\nATGCATGCATGC…`}
            value={sequence}
            onChange={(e) => setSequence(e.target.value)}
            spellCheck={false}
            required
          />

          {/* Example buttons */}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="self-center text-xs text-slate-500">Try example:</span>
            {Object.keys(EXAMPLE_SEQUENCES).map((key) => (
              <button
                key={key}
                type="button"
                id={`example-${key.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => loadExample(key)}
                className="rounded-lg border border-white/[0.08] bg-surface-700/50 px-3 py-1 text-xs
                           text-slate-400 transition-colors hover:border-brand-500/40 hover:text-brand-300"
              >
                {key}
              </button>
            ))}
          </div>

          {/* Submit */}
          <div className="mt-6 flex items-center gap-4">
            <button
              type="submit"
              id="analyze-btn"
              disabled={loading || !sequence.trim()}
              className="btn-primary"
            >
              {loading ? (
                <>
                  <Spinner />
                  Analysing…
                </>
              ) : (
                <>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
                    />
                  </svg>
                  Analyse Sequence
                </>
              )}
            </button>
            {(result || error) && (
              <button
                type="button"
                id="clear-btn"
                onClick={() => {
                  setResult(null);
                  setError(null);
                  setSequence("");
                }}
                className="text-sm text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </section>

      {/* ── Error ── */}
      {error && (
        <div
          id="error-banner"
          role="alert"
          className="mt-6 rounded-xl border border-red-500/30 bg-red-950/40 px-5 py-4 text-sm
                     text-red-300 animate-fade-in"
        >
          <strong className="font-semibold">Error:</strong> {error}
        </div>
      )}

      {/* ── Results ── */}
      {result && (
        <section
          id="results-section"
          ref={resultsRef}
          className="mt-8 animate-slide-up space-y-6"
          aria-label="Analysis results"
        >
          {/* Header row */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-200">
              Analysis Results
            </h2>
            <div className="flex items-center gap-2">
              <SequenceTypeBadge type={result.sequence_type} />
              <span className="text-xs text-slate-500">
                #{result.id} &middot;{" "}
                {new Date(result.created_at).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="Length" value={result.length.toLocaleString()} unit="residues" />
            <StatCard
              label="Mol. Weight"
              value={result.molecular_weight.toLocaleString(undefined, {
                maximumFractionDigits: 1,
              })}
              unit="Da"
            />
            <StatCard
              label="GC Content"
              value={
                result.gc_content !== null
                  ? `${result.gc_content.toFixed(2)}%`
                  : "N/A"
              }
            />
          </div>

          {/* Sequence preview */}
          <div className="card-inner p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
              Cleaned Sequence
            </h3>
            <pre
              id="sequence-preview"
              className="max-h-28 overflow-y-auto break-all whitespace-pre-wrap font-mono
                         text-xs leading-relaxed text-brand-300"
            >
              {result.raw_sequence}
            </pre>
          </div>

          {/* Nucleotide Counts */}
          {result.nucleotide_counts && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(result.nucleotide_counts).map(([base, count]) => (
                <div key={base} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-surface-800/50 px-3 py-1 text-sm shadow-sm">
                  <span className="font-bold text-brand-400">{base}</span>
                  <span className="text-slate-300">{count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}

          {/* Translated Protein preview */}
          {result.translated_protein && (
            <div className="card-inner p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Translated Protein
              </h3>
              <pre
                className="max-h-28 overflow-y-auto break-all whitespace-pre-wrap font-mono
                           text-xs leading-relaxed text-amber-300"
              >
                {result.translated_protein}
              </pre>
            </div>
          )}

          {/* AI explanation */}
          <div className="card p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-600/30">
                <svg
                  className="h-3.5 w-3.5 text-brand-400"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 100 20A10 10 0 0012 2zm0 18a8 8 0 110-16 8 8 0 010 16zm-1-5h2v2h-2zm0-8h2v6h-2z" />
                </svg>
              </span>
              <h3 className="text-sm font-semibold text-slate-200">
                AI Explanation
              </h3>
              {result.ai_explanation?.startsWith("Rate limit") && (
                <span className="rounded-full border border-orange-500/30 bg-orange-950/40 px-2 flex items-center h-5 text-[10px] uppercase font-bold tracking-wider text-orange-400">
                  {result.ai_explanation.match(/\[(.*?)\]/)?.[1] || "LIMIT"} HIT
                </span>
              )}
            </div>
            <p
              id="ai-explanation"
              className="text-sm leading-relaxed text-slate-300"
            >
              {result.ai_explanation ?? "No explanation available."}
            </p>
          </div>
        </section>
      )}

      {/* ── Footer ── */}
      <footer className="mt-16 text-center text-xs text-slate-600">
        GeneInsight MVP &middot; Powered by Biopython &amp; OpenAI
      </footer>
    </main>
  );
}
