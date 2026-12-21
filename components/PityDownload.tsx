"use client";

import { useState } from "react";
import { downloadBackup } from "@/lib/backup";
import type { Pull } from "@/lib/types";

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Unduh seluruh data wish sebagai file cadangan (.json) yang bisa diimpor lagi
export default function PityDownload({ pulls }: { pulls: Pull[] }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run() {
    setError(null);
    try {
      const name = downloadBackup(pulls);
      setMessage(
        `${pulls.length} pull disimpan ke ${name}. Untuk memulihkan, pakai tombol Import file di halaman Wishes.`,
      );
    } catch {
      setMessage(null);
      setError("Gagal membuat file. Coba lagi.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-2 text-right">
      <button
        type="button"
        onClick={run}
        disabled={pulls.length === 0}
        className={`inline-flex items-center gap-2 rounded-2xl border border-ink/10 bg-white/70 px-4 py-2.5 font-medium backdrop-blur-sm hover:bg-white disabled:opacity-50 ${ring}`}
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
        Unduh data (JSON)
      </button>

      {message && (
        <p role="status" className="max-w-sm text-sm text-slate">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}