"use client";

import { AlertCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import type { ResumeAnalysis } from "@/types/analysis";

const MAX_SIZE_MB = 4;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const loadingMessages = [
  "📄 Reading your resume…",
  "👀 Oh wow, okay…",
  "🤔 Processing the damage…",
  "✍️ Writing the verdict…",
  "🔥 Almost done roasting…",
];

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStage, setLoadingStage] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const validateFile = useCallback((f: File): string | null => {
    if (f.type !== "application/pdf") return "Only PDF files are supported.";
    if (f.size > MAX_SIZE_BYTES)
      return `File too large — max is ${MAX_SIZE_MB}MB.`;
    return null;
  }, []);

  const handleFileSelect = useCallback(
    (f: File) => {
      setError(null);
      const err = validateFile(f);
      if (err) {
        setError(err);
        return;
      }
      setFile(f);
    },
    [validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) handleFileSelect(dropped);
    },
    [handleFileSelect],
  );

  const handleAnalyze = async () => {
    if (!file) return;
    setError(null);
    setIsAnalyzing(true);
    setLoadingStage(0);

    const interval = setInterval(() => {
      setLoadingStage((s) => Math.min(s + 1, loadingMessages.length - 1));
    }, 2400);

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        const message =
          typeof data?.error === "string" ? data.error : data?.error?.message;

        if (res.status === 503) {
          throw new Error(
            "Servers are getting roasted rn 🔥 try again in a sec",
          );
        }

        throw new Error(message || "Analysis failed. Please try again.");
      }

      const analysis: ResumeAnalysis = data.analysis;
      localStorage.setItem(
        "resumeAnalysis",
        JSON.stringify({
          version: 1,
          data: analysis,
        }),
      );
      router.push("/results");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setIsAnalyzing(false);
    } finally {
      clearInterval(interval);
    }
  };

  return (
    <main className="min-h-screen bg-paper flex flex-col font-body">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-orange-100">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔥</span>
          <span className="font-display text-xl text-ink font-bold">
            Roasumé
          </span>
        </div>
        <span className="text-xs text-mist font-mono hidden sm:block bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
          Powered by Gemini 2.5 Flash
        </span>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-orange-50 border border-orange-200 text-ember rounded-full px-4 py-1.5 mb-6 text-sm font-medium">
          <span>✨</span> Free · No account needed · Instant results
        </div>

        {/* Headline */}
        <h1 className="font-display text-5xl sm:text-6xl text-ink leading-tight mb-4">
          Is your resume
          <br />
          <span className="text-ember">actually good?</span>
        </h1>
        <p className="text-mist text-lg max-w-md mb-10 leading-relaxed">
          Drop it here and find out. We'll give you honest, actionable feedback
          — the kind your friends are too nice to say. 😬
        </p>

        {/* Upload Card */}
        <div className="w-full max-w-md">
          <div
            className={`upload-zone rounded-2xl p-8 cursor-pointer bg-white ${isDragging ? "dragging" : ""} ${isAnalyzing ? "pointer-events-none opacity-60" : ""}`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() =>
              !file && !isAnalyzing && fileInputRef.current?.click()
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && handleFileSelect(e.target.files[0])
              }
            />

            {!file ? (
              <div className="flex flex-col items-center gap-3">
                <div className="text-4xl">📎</div>
                <div>
                  <p className="text-ink font-semibold mb-1">
                    Drop your resume PDF here
                  </p>
                  <p className="text-mist text-sm">
                    or click to pick a file · max {MAX_SIZE_MB}MB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-left">
                <div className="text-2xl shrink-0">📄</div>
                <div className="flex-1 min-w-0">
                  <p className="text-ink font-medium text-sm truncate">
                    {file.name}
                  </p>
                  <p className="text-mist text-xs mt-0.5">
                    {(file.size / 1024).toFixed(0)} KB · PDF · Ready to roast
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setError(null);
                  }}
                  className="text-mist hover:text-ember transition-colors p-1 rounded-lg hover:bg-orange-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="mt-3 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-left">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {/* Loading */}
          {isAnalyzing && (
            <div className="mt-5 flex flex-col items-center gap-3">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-ember"
                    style={{
                      animation: `pulseEmber 1.2s ease-in-out ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
              <p className="text-mist text-sm transition-all duration-300">
                {loadingMessages[loadingStage]}
              </p>
            </div>
          )}

          {/* CTA buttons */}
          {file && !isAnalyzing && (
            <button
              type="button"
              onClick={handleAnalyze}
              className="mt-4 w-full bg-ember hover:bg-ember-light text-white font-semibold py-3.5 px-6 rounded-xl transition-all duration-150 text-base active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-ember/20"
            >
              🔥 Roast My Resume
            </button>
          )}

          {!file && !isAnalyzing && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 w-full border-2 border-orange-200 hover:border-ember text-mist hover:text-ember py-3.5 px-6 rounded-xl transition-all duration-150 text-sm font-medium bg-white"
            >
              Browse for PDF
            </button>
          )}
        </div>

        {/* Social proof / stats */}
        <div className="mt-14 flex gap-8 text-center">
          {[
            { emoji: "📊", label: "7 categories scored" },
            { emoji: "⚡", label: "Results in ~15 seconds" },
            { emoji: "🎯", label: "ATS feedback included" },
          ].map(({ emoji, label }) => (
            <div key={label} className="flex flex-col items-center gap-1">
              <span className="text-xl">{emoji}</span>
              <span className="text-mist text-xs">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-orange-100 px-6 py-4 text-center">
        <p className="text-mist text-xs">
          Your resume is never stored 🔒 · Holiday Hack Week 2026 · AEC
        </p>
      </footer>
    </main>
  );
}
