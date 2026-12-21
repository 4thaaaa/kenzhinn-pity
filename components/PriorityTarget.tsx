"use client";

import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import UiImage from "@/components/UiImage";
import { BANNER_CONFIG } from "@/lib/banners";
import {
  PRIMOGEMS_PER_PULL,
  Resources,
  Target,
  availablePulls,
  loadResources,
  loadTargets,
  planTargets,
  targetInfo,
} from "@/lib/targets";
import type { Pull } from "@/lib/types";

const THEME: Record<string, { bg: string; chip: string }> = {
  Pyro: { bg: "from-rose-300 via-orange-200 to-amber-100", chip: "bg-rose-100 text-rose-700" },
  Hydro: { bg: "from-sky-300 via-blue-200 to-sky-100", chip: "bg-sky-100 text-sky-700" },
  Anemo: { bg: "from-teal-300 via-emerald-200 to-teal-100", chip: "bg-teal-100 text-teal-700" },
  Electro: { bg: "from-violet-300 via-fuchsia-200 to-violet-100", chip: "bg-violet-100 text-violet-700" },
  Dendro: { bg: "from-lime-300 via-green-200 to-lime-100", chip: "bg-lime-100 text-lime-800" },
  Cryo: { bg: "from-cyan-300 via-sky-200 to-cyan-100", chip: "bg-cyan-100 text-cyan-800" },
  Geo: { bg: "from-amber-300 via-yellow-200 to-amber-100", chip: "bg-amber-100 text-amber-800" },
};
const WEAPON_THEME = {
  bg: "from-amber-200 via-amber-100 to-indigo-100",
  chip: "bg-amber-100 text-amber-800",
};
const DEFAULT_THEME = {
  bg: "from-indigo-300 via-indigo-200 to-indigo-100",
  chip: "bg-indigo-100 text-indigo-700",
};

const glass =
  "rounded-3xl border border-white/80 bg-white/70 shadow-sm shadow-indigo-900/5 backdrop-blur-sm";
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const fmt = (n: number) => n.toLocaleString("id-ID");

function Badge({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`rounded-lg px-2.5 py-0.5 text-sm font-medium ${className}`}>
      {children}
    </span>
  );
}

function Message({ text, cta }: { text: string; cta: string }) {
  return (
    <section className={`${glass} flex flex-wrap items-center justify-between gap-3 p-5`}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-white shadow-md shadow-amber-500/30"
        >
          ★
        </span>
        <p className="text-slate">{text}</p>
      </div>
      <Link
        href="/target"
        className={`rounded-xl border border-ink/10 bg-white/80 px-4 py-2 text-sm font-medium hover:bg-white ${ring}`}
      >
        {cta}
      </Link>
    </section>
  );
}

// Kartu target dengan prioritas tertinggi (target pertama yang belum tercapai)
export default function PriorityTarget({ pulls }: { pulls: Pull[] }) {
  const [ready, setReady] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [res, setRes] = useState<Resources>({ primogems: 0, fates: 0 });

  useEffect(() => {
    setTargets(loadTargets());
    setRes(loadResources());
    setReady(true);
  }, []);

  const available = availablePulls(res);
  const plans = useMemo(() => planTargets(targets, pulls, available), [targets, pulls, available]);
  const pending = plans.filter((p) => !p.achievedBy);
  const top = pending[0];

  if (!ready) return null;
  if (targets.length === 0) return <Message text="Belum ada target wish." cta="Tambah target" />;
  if (!top) return <Message text="Semua target wish sudah tercapai." cta="Kelola target" />;

  const t = top.target;
  const info = targetInfo(t);
  const isCharacter = t.kind === "character";
  const theme = isCharacter ? (THEME[info.element ?? ""] ?? DEFAULT_THEME) : WEAPON_THEME;

  // Gambar besar: splash karakter atau ilustrasi senjata; cadangannya ikon kecil
  const art = info.icon
    ? isCharacter
      ? info.icon.replace("UI_AvatarIcon_", "UI_Gacha_AvatarImg_")
      : info.icon.replace("UI_EquipIcon_", "UI_Gacha_EquipIcon_")
    : null;

  const cfg = BANNER_CONFIG[top.banner];
  const pct = Math.min((top.pity / top.hardPity) * 100, 100);
  const hasResources = available > 0;
  const gap = top.cumulative - available;
  const others = pending.length - 1;

  return (
    <section
      aria-label="Target utama"
      className="grid overflow-hidden rounded-3xl border border-white/80 bg-white/60 shadow-lg shadow-indigo-900/10 backdrop-blur-sm sm:grid-cols-[14rem_1fr]"
    >
      {/* Gambar */}
      <div className={`relative isolate grid h-52 place-items-center overflow-hidden bg-gradient-to-b sm:h-auto sm:min-h-[20rem] ${theme.bg}`}>
        <UiImage
          icons={[art]}
          fallback={
            <UiImage
              icons={[info.icon]}
              fallback={t.name}
              fit="contain"
              className="size-28 rounded-3xl text-5xl"
            />
          }
          fit={isCharacter ? "cover" : "contain"}
          className={
            isCharacter
              ? "absolute inset-0 size-full origin-top scale-110 object-[center_8%]"
              : "absolute inset-0 size-full p-6"
          }
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-indigo-950/40 to-transparent" />
        {info.element && (
          <span className={`absolute left-3 top-3 rounded-lg px-2.5 py-0.5 text-sm font-medium ${theme.chip}`}>
            {info.element}
          </span>
        )}
      </div>

      {/* Rincian */}
      <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium text-slate">
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 text-sm text-white"
            >
              ★
            </span>
            Target utama
          </p>
          {hasResources &&
            (top.shortfall > 0 ? (
              <Badge className="bg-amber-100 text-amber-800">Kurang {fmt(top.shortfall)} pull</Badge>
            ) : (
              <Badge className="bg-blue-100 text-blue-700">Cukup</Badge>
            ))}
        </div>

        <div>
          <h2 className="truncate font-display text-3xl font-bold leading-tight">{t.name}</h2>
          <p className="text-sm text-slate">
            {isCharacter ? "Karakter" : "Senjata"} ·{" "}
            {isCharacter ? "Character Event Wish" : "Weapon Event Wish"}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate">
              Pity sekarang{" "}
              <strong className="font-display text-xl tabular-nums text-ink">{top.pity}</strong>
              <span className="text-sm tabular-nums"> / {top.hardPity}</span>
            </span>
            {top.hasGuarantee && (
              <Badge className={top.guaranteed ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}>
                {top.guaranteed ? "Guaranteed" : "50/50"}
              </Badge>
            )}
          </div>
          <div
            role="img"
            aria-label={`Pity ${top.pity} dari ${top.hardPity}`}
            className="relative h-2.5 rounded-full bg-track/70"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600"
              style={{ width: `${pct}%` }}
            />
            <div
              aria-hidden
              className="absolute -top-[3px] h-4 w-0.5 rounded bg-ink/40"
              style={{ left: `${(cfg.softPity5 / cfg.hardPity5) * 100}%` }}
            />
          </div>
          <p className="text-sm text-slate">Soft pity mulai di pull {cfg.softPity5}.</p>
        </div>

        <dl className={`grid gap-3 ${hasResources ? "grid-cols-3" : "grid-cols-1"}`}>
          <div>
            <dt className="text-sm text-slate">Maksimal</dt>
            <dd className="font-display text-xl font-bold tabular-nums">{fmt(top.need)} pull</dd>
            <dd className="text-sm text-slate tabular-nums">
              ≈ {fmt(top.need * PRIMOGEMS_PER_PULL)} primogem
            </dd>
          </div>
          {hasResources && (
            <>
              <div>
                <dt className="text-sm text-slate">Tersedia</dt>
                <dd className="font-display text-xl font-bold tabular-nums">
                  {fmt(available)} pull
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate">{gap > 0 ? "Kurang" : "Sisa"}</dt>
                <dd
                  className={`font-display text-xl font-bold tabular-nums ${
                    gap > 0 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {fmt(Math.abs(gap))} pull
                </dd>
              </div>
            </>
          )}
        </dl>
        {!hasResources && (
          <p className="-mt-2 text-sm text-slate">
            Isi primogem dan fate di halaman Target untuk melihat apakah pull-mu cukup.
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/target"
            className={`rounded-xl border border-ink/10 bg-white/80 px-4 py-2 text-sm font-medium hover:bg-white ${ring}`}
          >
            Kelola target
          </Link>
          {others > 0 && <span className="text-sm text-slate">+{others} target lain</span>}
        </div>
      </div>
    </section>
  );
}