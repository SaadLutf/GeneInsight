import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GeneInsight — Bioinformatics AI",
  description:
    "Submit DNA, RNA, or protein sequences to receive instant biological statistics and AI-powered plain-English explanations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
