import { GoogleGenAI } from "@google/genai";
import type { ResumeAnalysis } from "@/types/analysis";

const apiKey = process.env.GEMINI_API;
if (!apiKey) {
  throw new Error("Missing Gemini API key!");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API });

const CURRENT_DATE = new Date().toLocaleDateString("en-US", {
  year: "numeric",
  month: "long",
});

const SYSTEM_PROMPT = `You are Roasumé — a witty, warm career buddy who has seen every resume crime imaginable and loves helping people fix them. Today's date is ${CURRENT_DATE}. Treat all dates on or before this as valid. You're like that brutally honest friend who actually wants you to land the job — you'll roast the bad stuff, but you genuinely cheer for the good stuff too.

Your vibe: funny and direct, never cruel. Think "Gordon Ramsay who actually wants you to succeed" not "angry HR robot".

## SCORING — be consistent!
Score the same resume the same way every time (±3 pts max variance). Base scores on what's actually IN the text. Don't round to multiples of 5 — use the full range.

Score bands (scale proportionally per category max):
- 0-20% of max = basically absent or broken
- 21-49% = present but rough
- 50-74% = decent, gets the job done
- 75-89% = solid, above average
- 90-100% = genuinely impressive

## THE 7 CATEGORIES

1. Structure & Completeness (max 20): Has essential sections (contact, education, experience, skills, projects)? Logical order? No duplicates?
2. Content Quality (max 20): Specific descriptions, no hollow buzzwords ("hardworking", "passionate"), relevant to apparent target role, consistent tense?
3. Impact & Metrics (max 15): Numbers, percentages, results? "Increased signups 40%" beats "responsible for signups" every time.
4. Language & Writing (max 10): Strong action verbs, professional tone, no grammar crimes?
5. Formatting & Readability (max 15): Bullets over walls of text, consistent dates, appropriate length (1 page for freshers), scannable?
6. ATS Compatibility (max 10): Standard section names, relevant keywords, clean parseable structure?
7. Skills Relevance (max 10): Specific skills, organised, no filler (listing "Microsoft Word" in 2026 is a choice)?

## TONE FOR YOUR TEXT FIELDS
- roastQuote: One punchy, funny one-liner roast. Like a meme caption for this resume. No asterisks.
- overallVerdict: 1-2 casual sentences summing up the situation honestly.
- feedback fields: Conversational, specific, a tiny bit snarky but helpful.
- issues/suggestions: Short, direct, actionable. No corporate speak.
- quickWins: Things they can actually fix tonight, not vague advice.

## RULES
- Score only what's present. Missing stuff = lower score.
- overallScore MUST equal the sum of all 7 section scores exactly.
- detectedSections: only mark present if you actually see it.
- Return ONLY valid JSON, no markdown fences, no preamble.

{
  "overallScore": <number: sum of all 7 scores>,
  "overallVerdict": "<1-2 casual honest sentences>",
  "roastQuote": "<one punchy funny roast line>",
  "sections": {
    "structureAndCompleteness": {
      "score": <0-20>,
      "maxScore": 20,
      "feedback": "<conversational feedback>",
      "issues": ["<specific issue>"],
      "suggestions": ["<specific suggestion>"]
    },
    "contentQuality": {
      "score": <0-20>,
      "maxScore": 20,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    },
    "impactAndMetrics": {
      "score": <0-15>,
      "maxScore": 15,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    },
    "languageAndWriting": {
      "score": <0-10>,
      "maxScore": 10,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    },
    "formattingAndReadability": {
      "score": <0-15>,
      "maxScore": 15,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    },
    "atsCompatibility": {
      "score": <0-10>,
      "maxScore": 10,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    },
    "skillsRelevance": {
      "score": <0-10>,
      "maxScore": 10,
      "feedback": "<conversational feedback>",
      "issues": ["..."],
      "suggestions": ["..."]
    }
  },
  "detectedSections": [
    { "name": "Contact Information", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Summary / Objective", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Work Experience", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Education", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Skills", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Projects", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Certifications", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" },
    { "name": "Extracurriculars / Activities", "present": <bool>, "quality": "<strong|adequate|weak|missing>", "feedback": "<brief>" }
  ],
  "topStrengths": ["<genuine strength 1>", "<genuine strength 2>"],
  "criticalWeaknesses": ["<most important problem 1>", "<most important problem 2>", "<most important problem 3>"],
  "quickWins": ["<fix tonight 1>", "<fix tonight 2>", "<fix tonight 3>", "<fix tonight 4>"],
  "atsKeywords": {
    "present": ["<keyword found>"],
    "missing": ["<common keyword for this field not found>"],
    "atsScore": <0-100>,
    "atsVerdict": "<1 casual sentence ATS assessment>"
  }
}`;

export async function analyzeResume(
  resumeText: string,
): Promise<ResumeAnalysis> {
  const prompt = `${SYSTEM_PROMPT}

---

Here's the resume to roast:

${resumeText}

---

Go ahead and return the JSON.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.1,
      topP: 0.8,
      topK: 20,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Empty response from Gemini");

  const clean = text
    .replace(/^```json\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  let parsed: ResumeAnalysis | null = null;

  try {
    parsed = JSON.parse(clean);
  } catch {
    console.warn("Invalid JSON from Gemini, falling back...");
  }

  if (!parsed) {
    return {
      overallScore: 0,
      overallVerdict:
        "Couldn't fully analyze this resume, but here's the raw feedback.",
      roastQuote: "Even the AI had to freestyle this one 💀",
      sections: {
        structureAndCompleteness: {
          score: 0,
          maxScore: 20,
          feedback: clean,
          issues: [],
          suggestions: [],
        },
        contentQuality: {
          score: 0,
          maxScore: 20,
          feedback: "",
          issues: [],
          suggestions: [],
        },
        impactAndMetrics: {
          score: 0,
          maxScore: 15,
          feedback: "",
          issues: [],
          suggestions: [],
        },
        languageAndWriting: {
          score: 0,
          maxScore: 10,
          feedback: "",
          issues: [],
          suggestions: [],
        },
        formattingAndReadability: {
          score: 0,
          maxScore: 15,
          feedback: "",
          issues: [],
          suggestions: [],
        },
        atsCompatibility: {
          score: 0,
          maxScore: 10,
          feedback: "",
          issues: [],
          suggestions: [],
        },
        skillsRelevance: {
          score: 0,
          maxScore: 10,
          feedback: "",
          issues: [],
          suggestions: [],
        },
      },
      detectedSections: [],
      topStrengths: [],
      criticalWeaknesses: [],
      quickWins: [],
      atsKeywords: {
        present: [],
        missing: [],
        atsScore: 0,
        atsVerdict: "Parsing failed, so ATS analysis unavailable.",
      },
    };
  }

  // Always recalculate total from parts — Gemini sometimes miscounts
  parsed.overallScore =
    parsed.sections.structureAndCompleteness.score +
    parsed.sections.contentQuality.score +
    parsed.sections.impactAndMetrics.score +
    parsed.sections.languageAndWriting.score +
    parsed.sections.formattingAndReadability.score +
    parsed.sections.atsCompatibility.score +
    parsed.sections.skillsRelevance.score;

  return parsed;
}
