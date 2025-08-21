import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // bikin ringkasan dari seluruh percakapan
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini", // hemat biaya
      messages: [
        {
          role: "system",
          content: `
Kamu adalah asisten medis virtual di Indonesia.
Tugasmu adalah membuat RINGKASAN dari konsultasi pasien dengan format:
- Gejala utama
- Saran umum / langkah yang bisa dilakukan
- Rekomendasi obat atau produk kesehatan (jika ditanyakan oleh pasien)
- Catatan penting (jika ada)

Gunakan bahasa singkat, sopan, dan mudah dimengerti.
Jangan sertakan detail obat keras atau resep.
          `,
        },
        ...messages, // seluruh chat user & assistant
      ],
    });

    return NextResponse.json({
      summary: response.choices[0].message?.content,
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
