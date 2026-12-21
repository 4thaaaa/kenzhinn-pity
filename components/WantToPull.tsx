"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import WishIcon from "@/components/WishIcon";
import { loadPulls } from "@/lib/storage";
import {
  PRIMOGEMS_PER_PULL,
  Resources,
  Target,
  TargetKind,
  TargetPlan,
  availablePulls,
  loadResources,
  loadTargets,
  planTargets,
  saveResources,
  saveTargets,
  targetOptions,
} from "@/lib/targets";
import type { FiveStarRecord, Pull } from "@/lib/types";

const glass =
  "rounded-3xl border border-white/80 bg-white/70 shadow-sm shadow-indigo-900/5 backdrop-blur-sm";
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const fmt = (n: number) => n.toLocaleString("id-ID");
// crypto.randomUUID tidak tersedia di koneksi non-HTTPS (mis. buka lewat IP di HP)
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const KIND_LABEL: Record<TargetKind, string> = { character: "Karakter", weapon: "Senjata" };
const BANNER_LABEL = {
  character: "Character Event Wish",
  weapon: "Weapon Event Wish",
} as const;

// Penjelasan singkat hasil 5★ terakhir, dasar penentuan status guarantee
function describeLast(r: FiveStarRecord): string {
  if (r.isGuaranteed) return "guaranteed terpakai, status kembali ke 50/50";
  if (r.won5050 === true) return "menang 50/50";
  if (r.won5050 === false) return "kalah 50/50, jadi berikutnya dijamin featured";
  return "banner tanpa 50/50";
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm text-slate">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={value === 0 ? "" : value}
        placeholder="0"
        onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
        className={`mt-1 w-full rounded-2xl border border-ink/10 bg-white/70 px-4 py-3 text-base tabular-nums backdrop-blur-sm placeholder:text-slate ${ring}`}
      />
    </label>
  );
}

function StatusBadge({ plan }: { plan: TargetPlan }) {
  const base = "rounded-lg px-2.5 py-0.5 text-sm font-medium";
  if (plan.achievedBy)
    return <span className={`${base} bg-emerald-100 text-emerald-700`}>Tercapai</span>;
  if (plan.shortfall > 0)
    return (
      <span className={`${base} bg-amber-100 text-amber-800`}>
        Kurang {fmt(plan.shortfall)} pull
      </span>
    );
  return <span className={`${base} bg-blue-100 text-blue-700`}>Cukup</span>;
}

function SmallButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-9 place-items-center rounded-xl border border-ink/10 bg-white/70 text-slate hover:bg-white hover:text-ink disabled:opacity-40 ${ring}`}
    >
      {children}
    </button>
  );
}

function TargetCard({
  plan,
  index,
  total,
  pending,
  onMove,
  onRemove,
}: {
  plan: TargetPlan;
  index: number;
  total: number;
  pending: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const t = plan.target;
  const pct = Math.min((plan.pity / plan.hardPity) * 100, 100);

  return (
    <li className={`${glass} p-4`}>
      <div className="flex items-start gap-3">
        <WishIcon name={t.name} rarity={5} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-xl font-bold">{t.name}</h3>
            <StatusBadge plan={plan} />
          </div>
          <p className="text-sm text-slate">
            {KIND_LABEL[t.kind]} · {BANNER_LABEL[plan.banner as "character" | "weapon"]}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <SmallButton label="Naikkan prioritas" onClick={() => onMove(-1)} disabled={index === 0}>
            <span aria-hidden>↑</span>
          </SmallButton>
          <SmallButton label="Turunkan prioritas" onClick={() => onMove(1)} disabled={index === total - 1}>
            <span aria-hidden>↓</span>
          </SmallButton>
          <SmallButton label={`Hapus ${t.name}`} onClick={onRemove}>
            <span aria-hidden>×</span>
          </SmallButton>
        </div>
      </div>

      {plan.achievedBy ? (
        <p className="mt-3 text-sm text-slate">
          Didapat pada {formatTime(plan.achievedBy.time)}.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {plan.startsFromCurrent ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-slate">
                  Pity sekarang{" "}
                  <strong className="tabular-nums text-ink">
                    {plan.pity} / {plan.hardPity}
                  </strong>
                </span>
                {plan.hasGuarantee && (
                  <span
                    className={`rounded-lg px-2.5 py-0.5 font-medium ${
                      plan.guaranteed
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {plan.guaranteed ? "Guaranteed" : "50/50"}
                  </span>
                )}
              </div>
              <div
                role="img"
                aria-label={`Pity ${plan.pity} dari ${plan.hardPity}`}
                className="h-2 rounded-full bg-track/70"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </>
          ) : (
            <p className="text-sm text-slate">
              Dihitung dari awal setelah target sebelumnya (anggap kalah 50/50 lalu sampai
              hard pity).
            </p>
          )}

          {plan.startsFromCurrent && (
            <p className="text-sm text-slate">
              {plan.lastFive ? (
                <>
                  5★ terakhir di banner ini:{" "}
                  <strong className="text-ink">{plan.lastFive.pull.name}</strong> (
                  {describeLast(plan.lastFive)}).
                </>
              ) : (
                "Belum ada 5★ di data banner ini, jadi dihitung sejak pull pertama dengan status 50/50."
              )}
            </p>
          )}

          <p>
            Maksimal{" "}
            <strong className="font-display text-lg tabular-nums">{fmt(plan.need)} pull</strong>{" "}
            <span className="text-sm text-slate tabular-nums">
              ≈ {fmt(plan.need * PRIMOGEMS_PER_PULL)} primogem
            </span>
          </p>
          {plan.need > plan.winMax ? (
            <ul className="space-y-0.5 text-sm text-slate">
              <li>
                Kalau menang 50/50: maksimal{" "}
                <strong className="tabular-nums text-ink">{fmt(plan.winMax)}</strong> pull
              </li>
              <li>
                Kalau kalah 50/50: maksimal{" "}
                <strong className="tabular-nums text-ink">{fmt(plan.need)}</strong> pull (
                {fmt(plan.winMax)} + {fmt(plan.hardPity)})
              </li>
            </ul>
          ) : (
            <p className="text-sm text-slate">
              Dijamin featured
              {plan.hardPity - plan.pity === plan.need
                ? `: ${plan.hardPity} − ${plan.pity} = ${plan.need} pull sampai hard pity.`
                : "."}
            </p>
          )}
          {pending > 1 && (
            <p className="text-sm text-slate">
              Kumulatif sampai target ini{" "}
              <strong className="tabular-nums text-ink">{fmt(plan.cumulative)} pull</strong>
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export default function WantToPull() {
  const [ready, setReady] = useState(false);
  const [pulls, setPulls] = useState<Pull[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);
  const [res, setRes] = useState<Resources>({ primogems: 0, fates: 0 });

  const [kind, setKind] = useState<TargetKind>("character");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setPulls(loadPulls());
    setTargets(loadTargets());
    setRes(loadResources());
    setReady(true);
  }, []);

  const options = useMemo(() => targetOptions(kind), [kind]);
  const available = availablePulls(res);
  const plans = useMemo(() => planTargets(targets, pulls, available), [targets, pulls, available]);

  const pendingPlans = plans.filter((p) => !p.achievedBy);
  const totalNeed = pendingPlans.length ? pendingPlans[pendingPlans.length - 1].cumulative : 0;
  const gap = totalNeed - available;

  function updateTargets(next: Target[]) {
    setTargets(next);
    saveTargets(next);
  }

  function updateRes(next: Resources) {
    setRes(next);
    saveResources(next);
  }

  function add(e: FormEvent) {
    e.preventDefault();
    const typed = name.trim();
    if (!typed) {
      setFormError("Isi nama karakter atau senjata dulu.");
      return;
    }
    // pakai penulisan resmi dari daftar kalau cocok, supaya terdeteksi saat didapat
    const canonical = options.find((o) => o.toLowerCase() === typed.toLowerCase()) ?? typed;
    updateTargets([
      ...targets,
      { id: newId(), name: canonical, kind, addedAt: new Date().toISOString() },
    ]);
    setName("");
    setFormError(null);
  }

  function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= targets.length) return;
    const next = [...targets];
    [next[index], next[to]] = [next[to], next[index]];
    updateTargets(next);
  }

  return (
    <div>
      <PageHeader
        title="Want to Pull"
        subtitle="Target karakter dan senjata, lengkap dengan perkiraan pull yang dibutuhkan."
      />

      <div className="space-y-4">
        {/* Sumber daya */}
        <section className={`${glass} p-5`}>
          <h2 className="font-display text-lg font-bold">Sumber daya</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Primogem"
              value={res.primogems}
              onChange={(v) => updateRes({ ...res, primogems: v })}
            />
            <NumberField
              label="Intertwined Fate"
              value={res.fates}
              onChange={(v) => updateRes({ ...res, fates: v })}
            />
          </div>
          <p className="mt-3 text-slate">
            Total tersedia{" "}
            <strong className="tabular-nums text-ink">{fmt(available)} pull</strong>{" "}
            <span className="text-sm">(1 pull = {PRIMOGEMS_PER_PULL} primogem)</span>
          </p>
        </section>

        {/* Tambah target */}
        <form onSubmit={add} className={`${glass} p-5`}>
          <h2 className="font-display text-lg font-bold">Tambah target</h2>

          <div
            role="group"
            aria-label="Jenis target"
            className="mt-3 flex w-fit rounded-2xl border border-ink/10 bg-white/60 p-1"
          >
            {(["character", "weapon"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-xl px-4 py-2 font-medium transition-colors ${ring} ${
                  kind === k ? "bg-white shadow-sm" : "text-slate hover:text-ink"
                }`}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <div className="mt-3 flex gap-2">
            <label className="flex-1">
              <span className="sr-only">Nama {KIND_LABEL[kind].toLowerCase()}</span>
              <input
                list="target-options"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={kind === "character" ? "Nama karakter" : "Nama senjata"}
                autoComplete="off"
                className={`w-full rounded-2xl border border-ink/10 bg-white/70 px-4 py-3 text-base backdrop-blur-sm placeholder:text-slate ${ring}`}
              />
              <datalist id="target-options">
                {options.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </label>
            <button
              type="submit"
              className={`rounded-2xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 ${ring}`}
            >
              Tambah
            </button>
          </div>

          {formError && (
            <p role="alert" className="mt-2 text-sm text-rose-700">
              {formError}
            </p>
          )}
          <p className="mt-2 text-sm text-slate">
            Nama tidak muncul di saran? Tetap bisa ditambahkan; tulis persis seperti nama di
            game agar terdeteksi saat kamu mendapatkannya. Tambahkan dua kali untuk target
            dua salinan (misalnya C1 atau R2).
          </p>
        </form>

        {/* Ringkasan */}
        {ready && pendingPlans.length > 0 && (
          <section className={`${glass} p-5`}>
            <dl className="grid grid-cols-3 gap-3">
              <div>
                <dt className="text-sm text-slate">Kebutuhan maksimal</dt>
                <dd className="font-display text-xl font-bold tabular-nums">
                  {fmt(totalNeed)} pull
                </dd>
                <dd className="text-sm text-slate tabular-nums">
                  ≈ {fmt(totalNeed * PRIMOGEMS_PER_PULL)} primogem
                </dd>
              </div>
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
            </dl>
          </section>
        )}

        {/* Daftar target */}
        {ready && plans.length === 0 ? (
          <p className={`${glass} p-6 text-center text-sm text-slate`}>
            Belum ada target. Tambahkan karakter atau senjata yang ingin kamu dapatkan.
          </p>
        ) : (
          <ol className="space-y-3">
            {plans.map((plan, i) => (
              <TargetCard
                key={plan.target.id}
                plan={plan}
                index={i}
                total={plans.length}
                pending={pendingPlans.length}
                onMove={(dir) => move(i, dir)}
                onRemove={() => updateTargets(targets.filter((t) => t.id !== plan.target.id))}
              />
            ))}
          </ol>
        )}

        {plans.length > 0 && (
          <p className="text-sm text-slate">
            Angka adalah batas maksimal: kalah 50/50 lalu sampai hard pity, jadi biasanya
            kamu butuh lebih sedikit. Urutan target menentukan prioritas, dan target di banner
            yang sama dihitung berurutan. Pity dan status guarantee dihitung dari riwayat yang
            kamu impor; game hanya menyimpan sekitar 6 bulan riwayat wish, jadi 5★ terakhir yang
            lebih lama dari itu tidak bisa diketahui.
          </p>
        )}
      </div>
    </div>
  );
}