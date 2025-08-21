"use client";

import { useState, useRef, useEffect } from "react";

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { role: string; content: string; imageUrl?: string }[]
  >([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [summary, setSummary] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() && !file) return;

    // Tambahkan pesan user ke state dulu
    // Buat pesan user
    const newMessage = {
      role: "user",
      content: input,
      imageUrl: file ? URL.createObjectURL(file) : "",
    };
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    setInput("");
    let data;
    if (file) {
      // Kalau ada file, pakai FormData
      const formData = new FormData();
      formData.append("prompt", input);
      formData.append("file", file);

      try {
        const res = await fetch("/api/ask-image", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("OpenAI error");
        data = await res.json();
      } catch (err) {
        console.warn("Fallback to Gemini (image):", err);

        // fallback ke Gemini
        const geminiRes = await fetch("/api/ask-gemini-image", {
          method: "POST",
          body: formData, // masih bisa pakai FormData untuk Gemini
        });

        data = await geminiRes.json();
      }
      setFile(null); // reset file
    } else {
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: updatedMessages }),
        });

        if (!res.ok) throw new Error("OpenAI error");
        data = await res.json();
      } catch (err) {
        console.warn("Fallback to Gemini (text):", err);

        // fallback ke Gemini (text only)
        const geminiRes = await fetch("/api/ask-gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: updatedMessages }),
        });

        data = await geminiRes.json();
      }
    }
    if (data.reply) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    }
  };

  // ✅ fungsi ringkas konsultasi
  const summarizeChat = async () => {
    if (messages.length === 0) return;

    try {
      // Coba pakai API summarize (OpenAI)
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }), // kirim semua riwayat
      });

      if (!res.ok) throw new Error("OpenAI summarize gagal");

      const data = await res.json();
      if (data.summary) {
        setSummary(data.summary);
        return;
      }
    } catch (error) {
      console.warn("Fallback ke Gemini:", error);

      try {
        // Kalau gagal, pakai Gemini
        const resGemini = await fetch("/api/summarize-gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: messages.map((m) => m.content).join("\n"),
          }),
        });

        const dataGemini = await resGemini.json();
        if (dataGemini.summary) {
          setSummary(dataGemini.summary);
        }
      } catch (err) {
        console.error("Summarize gagal total:", err);
        setSummary("❌ Gagal meringkas percakapan.");
      }
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-6">
      <h1 className="text-2xl font-bold mb-4">🩺 Medic AI Konsul</h1>
      <div className="w-full max-w-lg border rounded-lg p-4 flex flex-col gap-2">
        <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto scrollbar-hide">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`p-2 rounded-lg whitespace-pre-wrap max-w-[80%] ${
                msg.role === "user"
                  ? "bg-blue-200 self-end text-right"
                  : "bg-green-200 self-start text-left"
              }`}
            >
              {/* teks chat */}
              {msg.content &&
                msg.content.split("\n").map((line, j) => <p key={j}>{line}</p>)}

              {/* kalau ada gambar */}
              {msg.imageUrl && (
                <img
                  src={msg.imageUrl}
                  alt="Uploaded"
                  className="mt-2 max-w-[200px] rounded-lg border"
                />
              )}
            </div>
          ))}

          {/* Elemen dummy buat anchor scroll */}
          <div ref={messagesEndRef} />
        </div>
        {/* ✅ Preview image sebelum kirim */}
        {previewUrl && (
          <div className="relative mt-2 self-start">
            <img
              src={previewUrl}
              alt="Preview"
              className="max-w-[150px] rounded-lg border"
            />
            <button
              onClick={() => {
                setFile(null);
                setPreviewUrl(null);
              }}
              className="absolute top-0 right-0 bg-red-500 text-white text-xs px-1 rounded hover:cursor-pointer"
            >
              ❌
            </button>
          </div>
        )}
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // biar ga bikin newline
                sendMessage();
              }
            }}
            className="flex-1 border rounded p-2"
            placeholder="Tanyakan gejala kamu..."
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0] || null;
              setFile(selectedFile);
              if (selectedFile) {
                setPreviewUrl(URL.createObjectURL(selectedFile));
              }
            }}
            className="hidden"
            id="fileInput"
          />
          <label
            htmlFor="fileInput"
            className="bg-gray-200 px-3 py-2 rounded cursor-pointer hover:bg-gray-300"
          >
            📎
          </label>
          <button
            onClick={sendMessage}
            className="bg-blue-500 text-white px-4 rounded hover:cursor-pointer"
          >
            Kirim
          </button>
        </div>
        {/* Tombol Ringkas Konsultasi */}
        <button
          onClick={summarizeChat}
          className="bg-green-500 text-white px-4 py-2 rounded mt-3 hover:cursor-pointer"
        >
          Ringkas Konsultasi
        </button>

        {/* Hasil Ringkasan */}
        {summary && (
          <div className="mt-4 p-3 border rounded bg-yellow-100">
            <h2 className="font-bold mb-2">📌 Ringkasan Konsultasi:</h2>
            <p className="whitespace-pre-wrap">{summary}</p>
          </div>
        )}
      </div>
    </main>
  );
}
