import { type NextRequest, NextResponse } from "next/server";
import { CanvasFactory } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { analyzeResume } from "@/lib/gemini";

// 4MB max file size — enough for any real resume PDF
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;
// ~15,000 characters covers even a verbose 2-page resume
const MAX_EXTRACTED_CHARS = 15000;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("resume") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are accepted." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB.`,
        },
        { status: 400 },
      );
    }

    // Extract text from PDF
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractedText: string;
    try {
      const pdfData = new PDFParse({ data: buffer, CanvasFactory });
      const result = await pdfData.getText();
      extractedText = result.text;

      await pdfData.destroy();
    } catch {
      return NextResponse.json(
        {
          error:
            "Could not parse the PDF. Make sure it is not password-protected or corrupted.",
        },
        { status: 422 },
      );
    }

    if (!extractedText || extractedText.trim().length < 50) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this PDF. It may be a scanned image PDF.",
        },
        { status: 422 },
      );
    }

    // Truncate to max chars to protect quota
    const truncated =
      extractedText.length > MAX_EXTRACTED_CHARS
        ? extractedText.slice(0, MAX_EXTRACTED_CHARS) +
          "\n\n[TEXT TRUNCATED AT 15,000 CHARACTERS]"
        : extractedText;

    // Run AI analysis
    const analysis = await analyzeResume(truncated);

    return NextResponse.json({ success: true, analysis });
  } catch (err) {
    console.error("Resume analysis error:", err);
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
