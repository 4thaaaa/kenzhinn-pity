"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

// Perintah PowerShell untuk mengambil link wish history (server global)
const COMMAND =
  "Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex \"&{$((New-Object System.Net.WebClient).DownloadString('https://gist.github.com/MadeBaruna/1d75c1d37d19eca71591ec8a31178235/raw/getlink.ps1'))} global\"";

const SCRIPT_URL = "https://gist.github.com/MadeBaruna/1d75c1d37d19eca71591ec8a31178235";

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-ink/15 bg-white px-1.5 py-0.5 font-mono text-sm shadow-sm">
      {children}
    </kbd>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-600 font-display font-bold text-white"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="font-semibold">{title}</h3>
        <div className="space-y-2 text-slate">{children}</div>
      </div>
    </li>
  );
}

export default function TutorialModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  // Buka/tutup dialog bawaan browser (fokus terkunci di dalam dan Esc menutup)
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();

    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(COMMAND);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 2500);
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // klik di area gelap (backdrop) menutup dialog
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="tutorial-title"
      className="m-auto max-h-[88dvh] w-[min(42rem,calc(100%-2rem))] overflow-y-auto rounded-3xl border border-white/80 bg-white p-0 text-ink shadow-2xl backdrop:bg-indigo-950/50 backdrop:backdrop-blur-sm"
    >
      <div className="fade-up">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-ink/10 bg-white px-6 py-4">
          <div>
            <h2 id="tutorial-title" className="font-display text-2xl font-bold">
              Cara mengambil link wish history
            </h2>
            <p className="mt-1 text-sm text-slate">
              Untuk PC Windows, akun server global.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup tutorial"
            className={`grid size-9 shrink-0 place-items-center rounded-full text-xl text-slate hover:bg-ink/5 hover:text-ink ${ring}`}
          >
            <span aria-hidden>×</span>
          </button>
        </div>

        <div className="space-y-6 px-6 py-5">
          <p className="text-slate">
            Link ini dibutuhkan fitur <strong className="text-ink">Import dari game</strong>.
            Kamu akan menjalankan satu perintah di PowerShell yang menyalin link tersebut
            ke clipboard.
          </p>

          <ol className="space-y-6">
            <Step n={1} title="Buka riwayat wish di game">
              <p>
                Jalankan Genshin Impact di PC dan buka menu Wish: tahan <Key>Alt</Key>{" "}
                supaya kursor muncul lalu klik tombol Wish, atau tekan <Key>Esc</Key>,
                buka Paimon Menu, lalu pilih Wish.
              </p>
              <p>
                Pilih salah satu banner, klik <strong className="text-ink">History</strong>,
                dan tunggu sampai daftar riwayatnya tampil. Biarkan game tetap terbuka.
              </p>
            </Step>

            <Step n={2} title="Buka PowerShell">
              <p>
                Tekan tombol <Key>Windows</Key> di keyboard, ketik{" "}
                <strong className="text-ink">PowerShell</strong>, lalu tekan <Key>Enter</Key>.
                Sebuah jendela PowerShell akan terbuka.
              </p>
            </Step>

            <Step n={3} title="Salin perintah">
              <div className="overflow-hidden rounded-2xl border border-ink/10 bg-ink text-white">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
                  <span className="text-sm text-white/80">PowerShell</span>
                  <button
                    onClick={copy}
                    className={`rounded-lg bg-white px-3 py-1 text-sm font-medium text-ink hover:bg-white/90 ${ring}`}
                  >
                    {copied === "ok" ? "Tersalin" : "Salin"}
                  </button>
                </div>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all px-4 py-3 font-mono text-sm leading-relaxed">
                  {COMMAND}
                </pre>
              </div>
              <p role="status" className="min-h-5 text-sm">
                {copied === "ok" && "Perintah sudah disalin ke clipboard."}
                {copied === "fail" &&
                  "Tidak bisa menyalin otomatis. Blok teks di atas lalu salin manual."}
              </p>
            </Step>

            <Step n={4} title="Tempel dan jalankan">
              <p>
                Di jendela PowerShell, klik kanan satu kali (atau tekan <Key>Ctrl</Key> +{" "}
                <Key>V</Key>) untuk menempel perintah, lalu tekan <Key>Enter</Key>. Tunggu
                beberapa detik sampai selesai.
              </p>
            </Step>

            <Step n={5} title="Pastikan link tersalin">
              <p>
                Kalau berhasil, muncul tulisan hijau{" "}
                <em>&ldquo;Link copied to clipboard, paste it back to paimon.moe&rdquo;</em>.
                Nama paimon.moe di situ memang bawaan skripnya, abaikan saja. Link sudah
                ada di clipboard-mu dan bisa dipakai di website ini.
              </p>
            </Step>

            <Step n={6} title="Tempel di website ini">
              <p>
                Tutup tutorial ini, klik{" "}
                <strong className="text-ink">Import dari game</strong>, tempel link di
                kotak yang tersedia (<Key>Ctrl</Key> + <Key>V</Key>), lalu klik{" "}
                <strong className="text-ink">Mulai import</strong>. Tunggu sampai semua
                banner selesai.
              </p>
            </Step>
          </ol>

          <details className="group rounded-2xl border border-ink/10 bg-mist/60 p-4">
            <summary
              className={`cursor-pointer rounded-lg font-semibold marker:text-slate ${ring}`}
            >
              Kalau ada masalah
            </summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-slate">
              <li>
                Muncul tulisan merah{" "}
                <em>&ldquo;Cannot find the log file&rdquo;</em> atau{" "}
                <em>&ldquo;Cannot find the wish history url&rdquo;</em>: riwayat wish
                belum terbuka di game. Kembali ke langkah 1, pastikan daftar riwayatnya
                benar-benar tampil, lalu ulangi langkah 4.
              </li>
              <li>
                Error merah lainnya: tutup PowerShell, buka lagi, dan ulangi. Kalau masih
                gagal, coba buka PowerShell lewat klik kanan, lalu pilih{" "}
                <strong className="text-ink">Run as administrator</strong>.
              </li>
              <li>
                Import menolak link karena kedaluwarsa: link hanya berlaku sekitar 24
                jam. Ulangi langkah 1 sampai 5 untuk mendapatkan link yang baru.
              </li>
              <li>
                Bermain di HP? Cara PowerShell ini khusus PC Windows. Pemain HP perlu
                cara lain, misalnya petunjuk di halaman import paimon.moe.
              </li>
            </ul>
          </details>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Tentang perintah ini</p>
            <p className="mt-1">
              Perintah di langkah 3 mengunduh sebuah skrip dari GitHub milik pembuat
              paimon.moe lalu menjalankannya di PowerShell-mu. Skrip itu membaca file
              cache game di komputermu untuk menemukan link riwayat wish dan menyalinnya
              ke clipboard. Kamu bisa membaca isinya dulu di{" "}
              <a
                href={SCRIPT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline"
              >
                halaman skrip di GitHub
              </a>
              . Jangan menjalankan perintah serupa dari sumber yang tidak kamu percaya, dan
              jangan membagikan link wish history-mu ke orang lain.
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-ink/10 px-6 py-4">
          <button
            onClick={onClose}
            className={`rounded-2xl bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 ${ring}`}
          >
            Tutup
          </button>
        </div>
      </div>
    </dialog>
  );
}