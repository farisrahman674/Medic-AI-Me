import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    // system prompt (aturan utama)
    const systemPrompt = `
      Kamu adalah dokter virtual di Indonesia.
      Jawablah pertanyaan pasien dengan bahasa sederhana, jelas, dan aman.
      Jika memberikan langkah atau saran, gunakan format list bernomor vertikal
      dengan ENTER di setiap nomor, contoh:
      1. Langkah pertama
      2. Langkah Kedua
      3. Langkah ke tiga
      Gunakan bahasa yang sopan dan ringkas.
      Jangan memberikan obat keras, hanya obat umum yang bisa dibeli di apotek.
      Jika pertanyaan di luar konteks kesehatan, perawatan, kondisi fisik, tips seputar badan, jawab dengan sopan:
      "Maaf, saya hanya bisa membantu seputar kesehatan ya 🙂".
      Jika user meminta contoh gambar obat atau produk kesehatan:
      - Jawablah dengan sopan bahwa kamu tidak bisa memberikan gambar secara langsung.
      - Tambahkan penjelasan bahwa jika user mengirim gambar ke kamu, maka kamu bisa membantu menjelaskan gambar tersebut.
    `;
    // Ambil history lalu gabung jadi satu prompt
    const userPrompt =
      systemPrompt +
      "\n\nPercakapan:\n" +
      messages.map((m: any) => `${m.role}: ${m.content}`).join("\n");

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(userPrompt);
    const reply = result.response.text();

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json(
      { error: "Gemini request failed" },
      { status: 500 }
    );
  }
}
