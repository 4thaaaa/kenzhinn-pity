"use client";

import { useState } from "react";
import { browserEnv, CardEnv, saveCanvas } from "@/lib/card-kit";

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

type Format = "png" | "jpg";

export default function DownloadButton({
  filename,
  render,
  label = "Unduh gambar",
}: {
  filename: string | (() => string);
  render: (env: CardEnv) => Promise<HTMLCanvasElement>;
  label?: string;
}) {
  const [format, setFormat] = useState<Format>("png");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const env = await browserEnv();
      const canvas = await render(env);
      const name = typeof filename === "function" ? filename() : filename;
      await saveCanvas(canvas, `${name}.${format}`, format);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membuat gambar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Format gambar"
          className="flex rounded-xl border border-ink/10 bg-white/70 p-0.5 backdrop-blur-sm"
        >
          {(["png", "jpg"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={format === f}
              onClick={() => setFormat(f)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${ring} ${
                format === f ? "bg-white shadow-sm" : "text-slate hover:text-ink"
              }`}
            >
              {f === "png" ? "PNG" : "JPG"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={run}
          disabled={busy}
          className={`inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-60 ${ring}`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />
          </svg>
          {busy ? "Membuat gambar..." : label}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}