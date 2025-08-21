import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const prompt = formData.get("prompt") as string | null;
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "File tidak ditemukan" },
        { status: 400 }
      );
    }

    // system prompt / aturan
    const systemPrompt = `
      Kamu adalah dokter virtual di Indonesia.
      Kamu hanya boleh menjelaskan gambar jika itu terkait:
      - Obat-obatan
      - Produk vitamin
      - Suplemen
      - Produk perawatan (misalnya skincare, kesehatan, herbal)

      Jika gambar tidak spesifik, tidak ada merek, atau tidak relevan dengan kategori di atas,
      jawab dengan persis: "Mohon foto tersebut mungkin kurang spesifik atau bukan seputar kesehatan."
    `;

    // Convert file ke base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");

    // Panggil model Gemini Vision
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const result = await model.generateContent([
      {
        text: `${systemPrompt}\n\nPertanyaan user: ${
          prompt || "Tolong jelaskan gambar ini."
        }`,
      },
      {
        inlineData: {
          mimeType: file.type || "image/png",
          data: base64,
        },
      },
    ]);

    const reply = result.response.text();
    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("Gemini error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan di Gemini API", detail: err.message },
      { status: 500 }
    );
  }
}
