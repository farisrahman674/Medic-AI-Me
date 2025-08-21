import { NextResponse } from "next/server";
import OpenAI from "openai";
import fs from "fs";
import path from "path";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const prompt = formData.get("prompt") as string;
    const file = formData.get("file") as File | null;

    let imageUrl: string | undefined;

    if (file) {
      // simpan file sementara
      const bytes = Buffer.from(await file.arrayBuffer());
      const tempPath = path.join("/tmp", file.name);
      fs.writeFileSync(tempPath, bytes);
      imageUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    }

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini", // mendukung input multimodal (teks + gambar)
      messages: [
        {
          role: "system",
          content: `Kamu adalah dokter virtual di Indonesia.
            Kamu hanya boleh menjelaskan gambar jika itu terkait:
            - Obat-obatan
            - Produk vitamin
            - Suplemen
            - Produk perawatan (misalnya skincare, kesehatan, herbal)

            Jika gambar tidak spesifik, tidak ada merek, atau tidak relevan dengan kategori di atas,
            jawab dengan persis: "Mohon foto tersebut mungkin kurang spesifik."`,
        },
        {
          role: "user",
          content: [
            { type: "text", text: prompt || "Tolong jelaskan gambar ini." },
            ...(imageUrl
              ? ([{ type: "image_url", image_url: { url: imageUrl } }] as const)
              : []),
          ],
        },
      ],
    });

    return NextResponse.json({ reply: response.choices[0].message?.content });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
