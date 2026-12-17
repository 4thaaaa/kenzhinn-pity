"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BannerType, Pull } from "@/lib/types";
import { BANNER_CONFIG } from "@/lib/banners";
import { calculatePity } from "@/lib/pity";
import { loadPulls } from "@/lib/storage";
import PageHeader from "@/components/PageHeader";
import PityDownload from "@/components/PityDownload";

const BANNERS: BannerType[] = ["character", "weapon", "standard", "chronicled"];

const META: Record<BannerType, { label: string; dot: string }> = {
  character: { label: "Character Event Wish", dot: "bg-rose-500" },
  weapon: { label: "Weapon Event Wish", dot: "bg-blue-600" },
  standard: { label: "Standard Wish", dot: "bg-emerald-500" },
  chronicled: { label: "Chronicled Wish", dot: "bg-amber-500" },
};

const tag = "rounded-lg px-2.5 py-0.5 text-sm font-medium";

function BannerSummary({ banner, pulls }: { banner: BannerType; pulls: Pull[] }) {
  const config = BANNER_CONFIG[banner];
  const result = calculatePity(pulls, banner);
  const { hardPity5, softPity5, hardPity4 } = config;
  const pity = result.currentPity5;

const bar =
  pity >= hardPity5 - 5
    ? "bg-gradient-to-r from-rose-400 to-rose-500"
    : pity >= softPity5
      ? "bg-gradient-to-r from-amber-300 to-amber-500"
      : "bg-gradient-to-r from-blue-400 to-blue-600";

  const recent = [...result.fiveStars].reverse().slice(0, 3);

  return (
    <section className="rounded-2xl border border-ink/10 bg-white/60 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${META[banner].dot}`} />
          <h2 className="font-semibold">{META[banner].label}</h2>
        </div>
        <span className="text-sm tabular-nums text-slate">{result.totalPulls} pull</span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="font-display text-5xl font-bold leading-none tabular-nums">
          {pity}
          <span className="ml-1 text-xl font-medium text-slate">/ {hardPity5}</span>
        </p>
        <div className="flex flex-col items-end gap-1.5">
          {config.hasGuarantee && (
            <span
              className={`${tag} ${
                result.guaranteed
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {result.guaranteed ? "Guaranteed" : "50/50"}
            </span>
          )}
          <span className={`${tag} bg-violet-100 text-violet-700`}>
            Pity 4★ {result.currentPity4}/{hardPity4}
          </span>
        </div>
      </div>

      <div
        role="img"
        aria-label={`Pity 5 bintang ${pity} dari ${hardPity5}`}
        className="relative mt-4 h-2.5 rounded-full bg-track/70"
      >
        <div
          className={`h-full rounded-full ${bar}`}
          style={{ width: `${Math.min((pity / hardPity5) * 100, 100)}%` }}
        />
        <div
          aria-hidden
          className="absolute -top-[3px] h-4 w-0.5 rounded bg-ink/40"
          style={{ left: `${(softPity5 / hardPity5) * 100}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-slate">Soft pity mulai di pull {softPity5}</p>

      {recent.length > 0 && (
        <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
          {recent.map((r) => (
            <li key={r.pull.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate font-medium text-amber-800">
                {r.pull.name}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {r.isGuaranteed && (
                  <span className={`${tag} bg-indigo-100 text-indigo-700`}>Guaranteed</span>
                )}
                {r.won5050 === true && (
                  <span className={`${tag} bg-emerald-100 text-emerald-700`}>Won 50/50</span>
                )}
                {r.won5050 === false && (
                  <span className={`${tag} bg-rose-100 text-rose-700`}>Lost 50/50</span>
                )}
                <span className="w-16 text-right text-sm tabular-nums text-slate">
                  Pity {r.pityAtPull}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Overview() {
  const [pulls, setPulls] = useState<Pull[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPulls(loadPulls());
    setReady(true);
  }, []);

  const stats = useMemo(() => {
    let total = 0;
    let fives = 0;
    let pitySum = 0;
    BANNERS.forEach((b) => {
      const r = calculatePity(pulls, b);
      total += r.totalPulls;
      fives += r.fiveStars.length;
      pitySum += r.fiveStars.reduce((s, f) => s + f.pityAtPull, 0);
    });
    return { total, fives, avg: fives ? (pitySum / fives).toFixed(1) : "-" };
  }, [pulls]);

  return (
    <div>
      <PageHeader title="Ringkasan" subtitle="Pity setiap banner dari riwayat wish kamu." />

      {!ready ? null : pulls.length === 0 ? (
        <div className="rounded-2xl border border-ink/10 bg-white/60 p-8 text-center">
          <p className="font-semibold">Belum ada data wish</p>
          <p className="mt-1 text-sm text-slate">
            Import riwayat pull kamu di halaman Wishes untuk melihat pity di sini.
          </p>
          <Link
            href="/wishes"
            className="mt-5 inline-block rounded-2xl bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Buka Wishes
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <PityDownload pulls={pulls} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Total pull", value: stats.total },
              { label: "Total 5★", value: stats.fives },
              { label: "Rata-rata pity 5★", value: stats.avg },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-ink/10 bg-white/60 p-3">
                <p className="text-sm text-slate">{s.label}</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>

          {BANNERS.map((b) => (
            <BannerSummary key={b} banner={b} pulls={pulls} />
          ))}
        </div>
      )}
    </div>
  );
}