"use client";

import { useState, useRef } from "react";
import axios from "axios";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CompareResult {
  score: number;
  mutations: string[];
  ai_explanation: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// Helper components
// ---------------------------------------------------------------------------

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-current" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg className="h-8 w-8 text-brand-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function Compare() {
  const [refSequence, setRefSequence] = useState("");
  const [tgtSequence, setTgtSequence] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refSequence.trim() || !tgtSequence.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await axios.post<CompareResult>(
        `${API_URL}/api/compare`,
        { reference_sequence: refSequence, target_sequence: tgtSequence },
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
            : "Comparison failed. Check that the backend is running and the sequences are valid."
        );
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const loadExample = () => {
    setRefSequence("ATGCGTACGTAGCTAGCTAG");
    setTgtSequence("ATTCGTACGTAGCTAGCTAT");
    setResult(null);
    setError(null);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* ── Header ── */}
      <header className="mb-12 text-center animate-fade-in">
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-500/30 bg-brand-950/80 shadow-lg shadow-brand-900/40">
            <CompareIcon />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="text-gradient">Sequence Compare</span>
        </h1>
        <p className="mt-3 text-base text-slate-400 sm:text-lg">
          Detect point mutations between a target sequence and a healthy reference.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <a href="/" className="rounded-full bg-surface-800/50 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-surface-800 hover:text-white transition-colors">Analyzer</a>
          <a href="/compare" className="rounded-full bg-brand-500/20 px-4 py-2 text-sm font-semibold text-brand-300 ring-1 ring-inset ring-brand-500/30">Compare Sequences</a>
        </div>
      </header>

      {/* ── Input card ── */}
      <section className="card p-6 sm:p-8 animate-fade-in">
        <form onSubmit={handleSubmit} id="compare-form">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Reference */}
            <div>
              <label htmlFor="ref-input" className="mb-2 block text-sm font-medium text-slate-300">
                Reference Sequence
              </label>
              <textarea
                id="ref-input"
                className="w-full rounded-xl border border-white/[0.08] bg-surface-900/60 px-4 py-3 font-mono text-sm text-slate-200 placeholder-slate-600 resize-y focus:border-brand-500/60 focus:bg-surface-900 focus:outline-none focus:ring-1 focus:ring-brand-500/40"
                rows={7}
                placeholder="Healthy reference sequence..."
                value={refSequence}
                onChange={(e) => setRefSequence(e.target.value)}
                spellCheck={false}
              />
            </div>
            {/* Target */}
            <div>
              <label htmlFor="tgt-input" className="mb-2 block text-sm font-medium text-slate-300">
                Target Sequence
              </label>
              <textarea
                id="tgt-input"
                className="w-full rounded-xl border border-white/[0.08] bg-surface-900/60 px-4 py-3 font-mono text-sm text-slate-200 placeholder-slate-600 resize-y focus:border-brand-500/60 focus:bg-surface-900 focus:outline-none focus:ring-1 focus:ring-brand-500/40"
                rows={7}
                placeholder="Mutated target sequence..."
                value={tgtSequence}
                onChange={(e) => setTgtSequence(e.target.value)}
                spellCheck={false}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <button
              type="button"
              onClick={loadExample}
              className="text-sm font-medium text-brand-400 hover:text-brand-300 transition-colors"
            >
              Load Example Mutation
            </button>
            <button
              type="submit"
              disabled={loading || !refSequence.trim() || !tgtSequence.trim()}
              className="
                group relative flex w-full items-center justify-center gap-2 overflow-hidden
                rounded-xl bg-brand-500 px-6 py-3 font-bold text-white shadow-lg
                transition-all duration-300 hover:bg-brand-400 hover:shadow-brand-500/25
                disabled:pointer-events-none disabled:opacity-50 sm:w-auto
              "
            >
              {loading ? <Spinner /> : <span>Compare Sequences</span>}
            </button>
          </div>
        </form>
      </section>

      {/* ── Error state ── */}
      {error && (
        <div className="mt-8 animate-fade-in rounded-xl border border-red-500/20 bg-red-500/10 p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-400">Error</h3>
              <div className="mt-2 text-sm text-red-400/80">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Results state ── */}
      {result && (
        <section
          ref={resultsRef}
          className="mt-8 animate-slide-up space-y-6"
        >
          {/* Score card */}
          <div className="card p-6 border-brand-500/30 shadow-[0_0_15px_rgba(20,184,166,0.1)]">
            <h2 className="text-lg font-semibold text-white mb-2">Similarity Score</h2>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black tracking-tight text-brand-400">
                {result.score.toFixed(1)}%
              </span>
              <span className="text-sm text-slate-400">match</span>
            </div>
          </div>

          {/* Mutations */}
          <div className="card p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
              Detected Point Mutations
            </h3>
            {result.mutations.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {result.mutations.map((mut, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-md bg-red-500/10 px-3 py-1 text-sm font-medium text-red-400 ring-1 ring-inset ring-red-500/20"
                  >
                    {mut}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No mutations detected. Sequences are identical.</p>
            )}
          </div>

          {/* AI explanation */}
          <div className="card p-6 border-amber-500/30">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/20">
                <svg
                  className="h-3.5 w-3.5 text-amber-400"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 100 20A10 10 0 0012 2zm0 18a8 8 0 110-16 8 8 0 010 16zm-1-5h2v2h-2zm0-8h2v6h-2z" />
                </svg>
              </span>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                CRISPR & Biological Impact
              </h3>
            </div>
            <div className="prose prose-invert max-w-none text-slate-300">
              <p className="leading-relaxed">
                {result.ai_explanation.includes("LIMIT HIT") || result.ai_explanation.includes("unavailable") ? (
                  <span className="inline-flex items-center rounded bg-orange-500/10 px-2 py-1 text-xs font-bold text-orange-400 ring-1 ring-inset ring-orange-500/20">
                    {result.ai_explanation}
                  </span>
                ) : (
                  result.ai_explanation
                )}
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
