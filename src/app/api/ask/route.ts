import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // system prompt tetap jadi pondasi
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

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages, // kirim semua riwayat chat user + assistant
      ],
    });

    return NextResponse.json({
      reply: response.choices[0].message.content,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Terjadi kesalahan di server." },
      { status: 500 }
    );
  }
}
