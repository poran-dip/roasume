"use client";

import { ArrowLeft, CheckCircle2, Download, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ResumeAnalysis, SectionScore } from "@/types/analysis";

// Score helpers
function getScoreEmoji(pct: number) {
  if (pct >= 0.85) return "🌟";
  if (pct >= 0.7) return "✅";
  if (pct >= 0.5) return "😐";
  if (pct >= 0.3) return "😬";
  return "💀";
}
function getScoreLabel(pct: number) {
  if (pct >= 0.85) return "Looking good!";
  if (pct >= 0.7) return "Solid effort";
  if (pct >= 0.5) return "Needs some work";
  if (pct >= 0.3) return "Oof.";
  return "We need to talk.";
}
function getBarColor(pct: number) {
  if (pct >= 0.75) return "bg-green-400";
  if (pct >= 0.5) return "bg-yellow-400";
  if (pct >= 0.3) return "bg-orange-400";
  return "bg-red-400";
}
function getBadgeCls(quality: string) {
  return `badge-${quality} text-xs px-2 py-0.5 rounded-full font-mono capitalize`;
}

function ScoreDonut({ score }: { score: number }) {
  const pct = score / 100;
  const r = 48;
  const circ = 2 * Math.PI * r;
  const color =
    pct >= 0.75
      ? "#4ade80"
      : pct >= 0.5
        ? "#facc15"
        : pct >= 0.3
          ? "#fb923c"
          : "#f87171";
  const emoji = getScoreEmoji(pct);

  return (
    <div className="relative w-36 h-36 flex items-center justify-center">
      <svg
        className="-rotate-90 absolute inset-0"
        width="144"
        height="144"
        viewBox="0 0 120 120"
      >
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#f0e8d8"
          strokeWidth="9"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeDasharray={`${pct * circ} ${circ}`}
          strokeLinecap="round"
          style={{
            transition: "stroke-dasharray 1.4s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </svg>
      <div className="flex flex-col items-center z-10">
        <span className="text-3xl">{emoji}</span>
        <span className="font-display text-2xl font-bold text-ink leading-none">
          {score}
        </span>
        <span className="text-xs text-mist">/100</span>
      </div>
    </div>
  );
}

function ScoreBar({
  score,
  maxScore,
  label,
}: {
  score: number;
  maxScore: number;
  label: string;
}) {
  const pct = (score / maxScore) * 100;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-mist w-36 shrink-0">{label}</span>
      <div className="flex-1 bg-orange-50 rounded-full h-2.5 overflow-hidden">
        <div
          className={`h-full rounded-full score-bar-fill ${getBarColor(score / maxScore)}`}
          style={{ "--target-width": `${pct}%` } as React.CSSProperties}
        />
      </div>
      <span className="text-xs font-mono text-ink w-12 text-right">
        {score}/{maxScore}
      </span>
    </div>
  );
}

function SectionCard({
  title,
  emoji,
  section,
}: {
  title: string;
  emoji: string;
  section: SectionScore;
}) {
  const [open, setOpen] = useState(false);
  const pct = section.score / section.maxScore;
  const borderColor =
    pct >= 0.75
      ? "border-green-200"
      : pct >= 0.5
        ? "border-yellow-200"
        : pct >= 0.3
          ? "border-orange-200"
          : "border-red-200";
  const bgColor =
    pct >= 0.75
      ? "bg-green-50"
      : pct >= 0.5
        ? "bg-yellow-50"
        : pct >= 0.3
          ? "bg-orange-50"
          : "bg-red-50";
  const scoreColor =
    pct >= 0.75
      ? "text-green-600"
      : pct >= 0.5
        ? "text-yellow-600"
        : pct >= 0.3
          ? "text-orange-500"
          : "text-red-500";

  return (
    <div
      className={`border ${borderColor} rounded-2xl overflow-hidden bg-white`}
    >
      <button
        type="button"
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-orange-50/50 transition-colors"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="text-xl">{emoji}</span>
        <div className="flex-1 min-w-0">
          <p className="text-ink font-semibold text-sm">{title}</p>
          <p className="text-mist text-xs mt-0.5 truncate">
            {section.feedback}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`font-mono font-bold text-sm ${scoreColor}`}>
            {section.score}/{section.maxScore}
          </span>
          <span
            className={`text-mist text-xs transition-transform inline-block ${open ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </div>
      </button>

      {open && (
        <div
          className={`px-4 pb-4 pt-3 border-t ${borderColor} ${bgColor} space-y-3`}
        >
          {section.issues.length > 0 && (
            <div>
              <p className="text-xs text-mist font-semibold uppercase tracking-wider mb-2">
                What's wrong
              </p>
              <ul className="space-y-1.5">
                {section.issues.map((issue, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-ink/80"
                  >
                    <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                    {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {section.suggestions.length > 0 && (
            <div>
              <p className="text-xs text-mist font-semibold uppercase tracking-wider mb-2">
                How to fix it
              </p>
              <ul className="space-y-1.5">
                {section.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-ink/80"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const sectionMeta: Record<string, { label: string; emoji: string }> = {
  structureAndCompleteness: { label: "Structure & Completeness", emoji: "🏗️" },
  contentQuality: { label: "Content Quality", emoji: "✍️" },
  impactAndMetrics: { label: "Impact & Metrics", emoji: "📈" },
  languageAndWriting: { label: "Language & Writing", emoji: "💬" },
  formattingAndReadability: { label: "Formatting & Readability", emoji: "🎨" },
  atsCompatibility: { label: "ATS Compatibility", emoji: "🤖" },
  skillsRelevance: { label: "Skills Relevance", emoji: "⚡" },
};

export default function ResultsPage() {
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem("resumeAnalysis");
    if (!stored) {
      router.push("/");
      return;
    }
    try {
      const parsed = JSON.parse(stored);

      if (parsed.version !== 1 || !parsed.data) {
        localStorage.removeItem("resumeAnalysis");
        router.push("/");
        return;
      }

      setAnalysis(parsed.data);
    } catch {
      router.push("/");
    }
  }, [router]);

  const handleDownload = () => {
    if (!analysis) return;
    const blob = new Blob([generateTextReport(analysis)], {
      type: "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roast-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!analysis) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="flex gap-1.5">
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
      </div>
    );
  }

  const pct = analysis.overallScore / 100;

  return (
    <main className="min-h-screen bg-paper pb-20 font-body">
      {/* Header */}
      <header className="sticky top-0 bg-paper/95 backdrop-blur-sm border-b border-orange-100 px-5 py-3.5 flex items-center justify-between z-10">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="flex items-center gap-1.5 text-mist hover:text-ember transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Try another</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-lg">🔥</span>
          <span className="font-display font-bold text-ink">
            Roasumé
          </span>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-1.5 text-mist hover:text-ember transition-colors text-sm border border-orange-200 hover:border-ember rounded-lg px-3 py-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Download</span>
        </button>
      </header>

      <div className="max-w-2xl mx-auto px-5 pt-8 space-y-5">
        {/* Score Hero Card */}
        <div className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm fade-up">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ScoreDonut score={analysis.overallScore} />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-ember font-semibold text-sm mb-1">
                {getScoreLabel(pct)}
              </p>
              <h2 className="font-display text-2xl text-ink font-bold leading-snug mb-3">
                {analysis.overallVerdict}
              </h2>
              {/* Roast Quote */}
              <div className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-3 flex gap-2 items-start">
                <span className="text-lg shrink-0">🔥</span>
                <p className="text-ember text-sm italic">
                  "{analysis.roastQuote}"
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div
          className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm fade-up"
          style={{ animationDelay: "60ms" }}
        >
          <h3 className="font-display font-bold text-ink text-lg mb-5">
            📊 Score Breakdown
          </h3>
          <div className="space-y-3.5">
            {Object.entries(analysis.sections).map(([key, section]) => (
              <ScoreBar
                key={key}
                label={sectionMeta[key]?.label ?? key}
                score={section.score}
                maxScore={section.maxScore}
              />
            ))}
          </div>
        </div>

        {/* Strengths + Issues */}
        <div
          className="grid sm:grid-cols-2 gap-4 fade-up"
          style={{ animationDelay: "120ms" }}
        >
          <div className="bg-white rounded-3xl p-5 border border-green-100 shadow-sm">
            <h3 className="font-display font-bold text-ink mb-4">
              👍 What's working
            </h3>
            <ul className="space-y-2.5">
              {analysis.topStrengths.map((s, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-ink/80"
                >
                  <span className="text-green-500 mt-0.5">✓</span> {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-red-100 shadow-sm">
            <h3 className="font-display font-bold text-ink mb-4">
              🚩 Biggest problems
            </h3>
            <ul className="space-y-2.5">
              {analysis.criticalWeaknesses.map((w, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-ink/80"
                >
                  <span className="text-red-400 mt-0.5">✗</span> {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quick Wins */}
        <div
          className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm fade-up"
          style={{ animationDelay: "180ms" }}
        >
          <h3 className="font-display font-bold text-ink text-lg mb-1">
            ⚡ Fix these tonight
          </h3>
          <p className="text-mist text-sm mb-4">
            Small changes, big difference.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {analysis.quickWins.map((win, i) => (
              <div
                key={i}
                className="flex items-start gap-3 bg-orange-50 rounded-2xl p-3.5"
              >
                <span className="w-6 h-6 rounded-full bg-ember text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-sm text-ink/80 leading-relaxed">{win}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Section Cards */}
        <div className="fade-up" style={{ animationDelay: "240ms" }}>
          <h3 className="font-display font-bold text-ink text-lg mb-3">
            🔍 Detailed feedback
          </h3>
          <p className="text-mist text-sm mb-4">Click any section to expand.</p>
          <div className="space-y-2.5">
            {Object.entries(analysis.sections).map(([key, section]) => (
              <SectionCard
                key={key}
                title={sectionMeta[key]?.label ?? key}
                emoji={sectionMeta[key]?.emoji ?? "📋"}
                section={section}
              />
            ))}
          </div>
        </div>

        {/* Section Detection */}
        <div
          className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm fade-up"
          style={{ animationDelay: "300ms" }}
        >
          <h3 className="font-display font-bold text-ink text-lg mb-4">
            🗂️ Sections found
          </h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {analysis.detectedSections.map((sec) => (
              <div
                key={sec.name}
                className="flex items-start gap-2.5 bg-orange-50/60 rounded-xl p-3"
              >
                <span className="shrink-0 mt-0.5">
                  {sec.present ? "✅" : "❌"}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                    <p className="text-sm font-medium text-ink">{sec.name}</p>
                    <span className={getBadgeCls(sec.quality)}>
                      {sec.quality}
                    </span>
                  </div>
                  <p className="text-xs text-mist">{sec.feedback}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ATS Panel */}
        <div
          className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm fade-up"
          style={{ animationDelay: "360ms" }}
        >
          <h3 className="font-display font-bold text-ink text-lg mb-1">
            🤖 ATS check
          </h3>
          <p className="text-mist text-sm mb-4">
            {analysis.atsKeywords.atsVerdict}
          </p>

          <div className="flex items-center gap-3 mb-5">
            <span className="text-xs text-mist w-20 shrink-0">ATS score</span>
            <div className="flex-1 bg-orange-50 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full score-bar-fill ${getBarColor(analysis.atsKeywords.atsScore / 100)}`}
                style={
                  {
                    "--target-width": `${analysis.atsKeywords.atsScore}%`,
                  } as React.CSSProperties
                }
              />
            </div>
            <span className="text-xs font-mono text-ink w-10 text-right">
              {analysis.atsKeywords.atsScore}/100
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {analysis.atsKeywords.present.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-mist uppercase tracking-wider mb-2">
                  ✅ Keywords found
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.atsKeywords.present.map((k) => (
                    <span
                      key={k}
                      className="text-xs px-2 py-1 rounded-full bg-green-50 text-green-700 border border-green-200"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {analysis.atsKeywords.missing.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-mist uppercase tracking-wider mb-2">
                  ❌ Missing keywords
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.atsKeywords.missing.map((k) => (
                    <span
                      key={k}
                      className="text-xs px-2 py-1 rounded-full bg-red-50 text-red-600 border border-red-200"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CTA */}
        <div
          className="text-center pt-2 fade-up"
          style={{ animationDelay: "420ms" }}
        >
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 bg-ember hover:bg-ember-light text-white font-semibold py-3 px-8 rounded-xl transition-all duration-150 active:scale-[0.98] shadow-lg shadow-ember/20"
          >
            🔥 Roast another one
          </button>
        </div>
      </div>
    </main>
  );
}

function generateTextReport(a: ResumeAnalysis): string {
  const line = "─".repeat(56);
  return `ROASUMÉ — YOUR RESULTS
${new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}
${line}

SCORE: ${a.overallScore}/100
"${a.roastQuote}"

${a.overallVerdict}

${line}
BREAKDOWN
${line}
${Object.entries(a.sections)
  .map(([k, s]) => {
    const meta: Record<string, string> = {
      structureAndCompleteness: "Structure & Completeness",
      contentQuality: "Content Quality",
      impactAndMetrics: "Impact & Metrics",
      languageAndWriting: "Language & Writing",
      formattingAndReadability: "Formatting & Readability",
      atsCompatibility: "ATS Compatibility",
      skillsRelevance: "Skills Relevance",
    };
    return `${(meta[k] ?? k).padEnd(30)} ${s.score}/${s.maxScore}`;
  })
  .join("\n")}

${line}
WHAT'S WORKING
${line}
${a.topStrengths.map((s, i) => `${i + 1}. ${s}`).join("\n")}

${line}
BIGGEST PROBLEMS
${line}
${a.criticalWeaknesses.map((w, i) => `${i + 1}. ${w}`).join("\n")}

${line}
FIX THESE TONIGHT
${line}
${a.quickWins.map((w, i) => `${i + 1}. ${w}`).join("\n")}

${line}
ATS CHECK
${line}
Score: ${a.atsKeywords.atsScore}/100
${a.atsKeywords.atsVerdict}
Found: ${a.atsKeywords.present.join(", ") || "none"}
Missing: ${a.atsKeywords.missing.join(", ") || "none"}
`;
}
