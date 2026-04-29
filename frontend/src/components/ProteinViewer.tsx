"use client";

import React from "react";

interface ProteinViewerProps {
  pdbUrl: string;
}

export default function ProteinViewer({ pdbUrl }: ProteinViewerProps) {
  if (!pdbUrl) return null;

  // The Molstar web app natively accepts a "structure-url" query parameter linking to an external PDB file.
  // We use this to effortlessly render an interactive 3D WebGL viewer!
  const molstarUrl = `https://molstar.org/viewer/?structure-url=${encodeURIComponent(pdbUrl)}&structure-url-format=pdb&hide-controls=1`;

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full h-[500px] overflow-hidden rounded-xl border border-white/[0.08] shadow-lg shadow-black/50 bg-black/50">
        <iframe
          src={molstarUrl}
          className="w-full h-full border-0"
          title="3D Molecular Viewer"
          allow="fullscreen"
        />
      </div>
      <p className="mt-3 text-xs text-slate-500 flex items-center gap-1.5">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Interactive 3D view. Drag to rotate, scroll to zoom. Powered by AlphaFold & Mol*.
      </p>
    </div>
  );
}
