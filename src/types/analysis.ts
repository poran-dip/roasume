export interface SectionScore {
  score: number;
  maxScore: number;
  feedback: string;
  issues: string[];
  suggestions: string[];
}

export interface DetectedSection {
  name: string;
  present: boolean;
  quality: "strong" | "adequate" | "weak" | "missing";
  feedback: string;
}

export interface ATSKeyword {
  keyword: string;
  found: boolean;
}

export interface ResumeAnalysis {
  overallScore: number; // 0-100
  overallVerdict: string; // 1-2 sentence harsh but constructive summary
  roastQuote: string; // A witty, sharp one-liner roast of the resume

  sections: {
    structureAndCompleteness: SectionScore; // max 20
    contentQuality: SectionScore; // max 20
    impactAndMetrics: SectionScore; // max 15
    languageAndWriting: SectionScore; // max 10
    formattingAndReadability: SectionScore; // max 15
    atsCompatibility: SectionScore; // max 10
    skillsRelevance: SectionScore; // max 10
  };

  detectedSections: DetectedSection[];

  topStrengths: string[]; // 2-3 genuine strengths
  criticalWeaknesses: string[]; // 2-4 most important things to fix
  quickWins: string[]; // 3-5 actionable things they can fix immediately
  atsKeywords: {
    present: string[];
    missing: string[];
    atsScore: number; // 0-100
    atsVerdict: string;
  };
}
