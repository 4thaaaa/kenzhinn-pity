"use client";

import { useState } from "react";
import { BannerType, Pull } from "@/lib/types";
import { compareIds } from "@/lib/gacha";

const STEPS: { type: number; label: string; banner: BannerType }[] = [
  { type: 301, label: "Character Event", banner: "character" },
  { type: 302, label: "Weapon Event", banner: "weapon" },
  { type: 200, label: "Standard", banner: "standard" },
  { type: 500, label: "Chronicled", banner: "chronicled" },
];

// ID pull terbaru yang sudah tersimpan; import berhenti begitu sampai di sini
function latestId(pulls: Pull[], banner: BannerType): string | undefined {
  let best: string | undefined;
  for (const p of pulls) {
    if (p.banner !== banner || !/^\d+$/.test(p.id)) continue;
    if (!best || compareIds(p.id, best) > 0) best = p.id;
  }
  return best;
}

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default function GameImport({
  pulls,
  onDone,
}: {
  pulls: Pull[];
  onDone: (incoming: Pull[]) => void;
}) {
  const [link, setLink] = useState("");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setError(null);
    setStatus({});
    setRunning(true);
    const collected: Pull[] = [];

    try {
      for (const step of STEPS) {
        setStatus((s) => ({ ...s, [step.type]: "Mengambil..." }));

        const res = await fetch("/api/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: link,
            gachaType: step.type,
            stopAtId: latestId(pulls, step.banner),
          }),
        });
        const data = await res.json();

        if (!res.ok) {
          setStatus((s) => ({ ...s, [step.type]: "Gagal" }));
          throw new Error(data.error ?? "Import gagal.");
        }

        collected.push(...data.pulls);
        setStatus((s) => ({
          ...s,
          [step.type]: data.skipped ? "Dilewati" : `${data.pulls.length} pull baru`,
        }));
      }
      setLink("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import gagal.");
    } finally {
      // simpan yang sudah berhasil diambil, walau ada banner yang gagal
      if (collected.length > 0) onDone(collected);
      setRunning(false);
    }
  }

  return (
    <div className="mb-5 rounded-2xl border border-ink/10 bg-white/60 p-4">
      <label htmlFor="wish-link" className="font-semibold">
        Link wish history
      </label>
      <p className="mt-1 text-sm text-slate">
        Buka riwayat wish di game, salin link-nya, lalu tempel di sini. Link hanya
        berlaku sekitar 24 jam dan tidak disimpan.
      </p>

      <textarea
        id="wish-link"
        rows={3}
        value={link}
        onChange={(e) => setLink(e.target.value)}
        placeholder="https://...authkey=...&game_biz=hk4e_global"
        className={`mt-3 w-full resize-none rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm placeholder:text-slate ${ring}`}
      />

      <button
        onClick={run}
        disabled={running || !link.trim()}
        className={`mt-3 rounded-2xl bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 ${ring}`}
      >
        {running ? "Mengimpor..." : "Mulai import"}
      </button>

      {Object.keys(status).length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {STEPS.map((s) => (
            <li key={s.type} className="flex justify-between">
              <span>{s.label}</span>
              <span className="text-slate">{status[s.type] ?? "Menunggu"}</span>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-rose-100 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}