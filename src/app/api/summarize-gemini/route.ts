// src/app/api/summarize-gemini/route.ts
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: "Teks tidak boleh kosong." },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      Tolong ringkas teks berikut dengan bahasa Indonesia yang singkat, jelas, dan mudah dipahami:
      ---
      ${text}
    `;

    const result = await model.generateContent(prompt);

    return NextResponse.json({ summary: result.response.text() });
  } catch (error: any) {
    console.error("Summarize error:", error);
    return NextResponse.json(
      { error: error.message || "Terjadi kesalahan saat meringkas." },
      { status: 500 }
    );
  }
}
