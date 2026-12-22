"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BannerType, Pull } from "@/lib/types";
import { BANNER_CONFIG } from "@/lib/banners";
import { annotatePulls, AnnotatedPull, isCharacter } from "@/lib/pity";
import { clearPulls, loadPulls, parseImport, savePulls } from "@/lib/storage";
import { dummyPulls } from "@/lib/dummy";
import WishIcon from "@/components/WishIcon";
import GameImport from "@/components/GameImport";
import PageHeader from "@/components/PageHeader";
import PityPanel from "@/components/PityPanel";
import PriorityTarget from "@/components/PriorityTarget";
import TutorialModal from "@/components/TutorialModal";

const PAGE = 50;

const TABS: { id: BannerType; label: string; dot: string }[] = [
  { id: "character", label: "Character", dot: "bg-rose-500" },
  { id: "weapon", label: "Weapon", dot: "bg-blue-600" },
  { id: "standard", label: "Standard", dot: "bg-emerald-500" },
  { id: "chronicled", label: "Chronicled", dot: "bg-amber-500" },
];

const RARITY_FILTERS = [
  { value: 0, label: "All" },
  { value: 5, label: "5★" },
  { value: 4, label: "4★" },
  { value: 3, label: "3★" },
];

const CARD_STYLE = {
  5: "border-amber-300/70 bg-gradient-to-r from-amber-50 via-amber-50 to-amber-200/60 shadow-sm shadow-amber-900/10",
  4: "border-violet-200 bg-gradient-to-r from-violet-50 to-violet-100/70 shadow-sm shadow-violet-900/5",
  3: "border-slate-200 bg-white/70",
};
const NAME_STYLE = {
  5: "text-amber-800",
  4: "text-violet-700",
  3: "text-slate-700",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Badge({ a }: { a: AnnotatedPull }) {
  const base = "rounded-lg px-2.5 py-0.5 text-sm font-medium";
  if (a.isGuaranteed)
    return <span className={`${base} bg-indigo-100 text-indigo-700`}>Guaranteed</span>;
  if (a.won5050 === true)
    return <span className={`${base} bg-emerald-100 text-emerald-700`}>Won 50/50</span>;
  if (a.won5050 === false)
    return <span className={`${base} bg-rose-100 text-rose-700`}>Lost 50/50</span>;
  return null;
}

function pityPill(a: AnnotatedPull) {
  if (a.pity === null) return null;
  const config = BANNER_CONFIG[a.pull.banner];
  const isFive = a.pull.rarity === 5;
  const soft = isFive ? config.softPity5 : config.hardPity4 - 2;
  const hard = isFive ? config.hardPity5 : config.hardPity4;

  const color =
    a.pity >= soft
      ? "bg-amber-100 text-amber-800"
      : a.pity / hard <= 0.3
        ? "bg-emerald-100 text-emerald-700"
        : "bg-slate-100 text-slate-600";

  return (
    <span className={`rounded-lg px-2.5 py-0.5 text-sm font-semibold tabular-nums ${color}`}>
      Pity {a.pity}
    </span>
  );
}

function WishItem({ a }: { a: AnnotatedPull }) {
  const r = a.pull.rarity;

  return (
    <li className={`flex items-center gap-3 rounded-2xl border p-3 ${CARD_STYLE[r]}`}>
      <WishIcon name={a.pull.name} rarity={r} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-lg font-semibold ${NAME_STYLE[r]}`}>{a.pull.name}</p>
        <p className="truncate text-sm text-slate">{formatTime(a.pull.time)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Badge a={a} />
        {pityPill(a)}
      </div>
    </li>
  );
}

export default function WishList() {
  const [pulls, setPulls] = useState<Pull[]>([]);
  const [ready, setReady] = useState(false);
  const [banner, setBanner] = useState<BannerType>("character");
  const [rarity, setRarity] = useState(5);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [message, setMessage] = useState<string | null>(null);
  const [showGame, setShowGame] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPulls(loadPulls());
    setReady(true);
  }, []);

  function applyImport(incoming: Pull[]) {
    // gabung dengan data yang benar-benar tersimpan (bukan data contoh)
    const byId = new Map(loadPulls().map((p) => [p.id, p]));
    incoming.forEach((p) => byId.set(p.id, p));
    const merged = Array.from(byId.values());
    setPulls(merged);
    savePulls(merged);
    setMessage(`${incoming.length} pull baru diimpor dari game.`);
  }

  function handleClear() {
    clearPulls();
    setPulls([]);
    setConfirmClear(false);
    setMessage("Semua data wish sudah dihapus.");
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const incoming = parseImport(JSON.parse(await file.text()));
      // gabungkan dengan data lama, id yang sama ditimpa (tidak dobel)
      const byId = new Map(pulls.map((p) => [p.id, p]));
      incoming.forEach((p) => byId.set(p.id, p));
      const merged = Array.from(byId.values());
      setPulls(merged);
      savePulls(merged);
      setMessage(`${incoming.length} pull berhasil diimpor.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "File tidak bisa dibaca.");
    }
    e.target.value = "";
  }

  const counts = useMemo(() => {
    const c: Record<BannerType, number> = { character: 0, weapon: 0, standard: 0, chronicled: 0 };
    pulls.forEach((p) => {
      if (p.banner !== "character" || isCharacter(p)) c[p.banner]++;
    });
    return c;
  }, [pulls]);

  // pity dihitung dari SEMUA pull (termasuk senjata), baru ditampilkan sesuai filter
  const annotated = useMemo(() => {
    const all = annotatePulls(pulls, banner);
    return banner === "character" ? all.filter((a) => isCharacter(a.pull)) : all;
  }, [pulls, banner]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return annotated.filter(
      (a) =>
        (rarity === 0 || a.pull.rarity === rarity) &&
        (!q || a.pull.name.toLowerCase().includes(q)),
    );
  }, [annotated, rarity, query]);

  const visible = filtered.slice(0, limit);

  const rarityOptions =
    banner === "character"
      ? RARITY_FILTERS.filter((f) => f.value !== 3)
      : RARITY_FILTERS;

  const ring =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

  return (
    <div>
      <PageHeader title="Wishes" subtitle="Riwayat pull dan pity setiap banner." />

      <div className="mb-5 flex flex-wrap gap-2">
        <button
          onClick={() => setShowGame((v) => !v)}
          aria-expanded={showGame}
          className={`rounded-2xl bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 ${ring}`}
        >
          Import dari game
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className={`rounded-2xl border border-ink/10 bg-white/70 px-4 py-2.5 font-medium backdrop-blur-sm hover:bg-white ${ring}`}
        >
          Import file
        </button>
        <button
          onClick={() => setShowTutorial(true)}
          className={`rounded-2xl border border-ink/10 bg-white/70 px-4 py-2.5 font-medium backdrop-blur-sm hover:bg-white ${ring}`}
        >
          Tutorial
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {showGame && (
        <div className="max-w-3xl">
          <GameImport pulls={pulls} onDone={applyImport} />
        </div>
      )}
      <TutorialModal open={showTutorial} onClose={() => setShowTutorial(false)} />

      {message && (
        <p
          role="status"
          className="mb-4 max-w-3xl rounded-xl bg-white/70 px-4 py-2 text-sm text-slate"
        >
          {message}
        </p>
      )}

      {ready && pulls.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-ink/10 bg-white/70 p-8 text-center backdrop-blur-sm">
          <p className="font-semibold">Belum ada data wish</p>
          <p className="mt-1 text-sm text-slate">
            Import riwayat pull kamu dari game atau lewat file JSON untuk mulai melihat pity.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              onClick={() => fileRef.current?.click()}
              className={`rounded-2xl bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 ${ring}`}
            >
              Import JSON
            </button>
            <button
              onClick={() => setPulls(dummyPulls)}
              className={`rounded-2xl border border-ink/10 bg-white px-4 py-2.5 font-medium hover:bg-white/60 ${ring}`}
            >
              Lihat data contoh
            </button>
          </div>
        </div>
      ) : (
        // Layar lebar: daftar di kiri, target utama dan pity di kolom kanan.
        // Layar sempit: target utama di atas, lalu tab, pity, dan daftar.
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
          <aside className="space-y-4 lg:order-2 lg:sticky lg:top-6 lg:-m-1 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-1">
            <PriorityTarget pulls={pulls} />
            <div className="hidden lg:block">
              <PityPanel banner={banner} pulls={pulls} />
            </div>
          </aside>

          <div className="min-w-0 lg:order-1">
            {/* Tab banner */}
            <div
              role="tablist"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0"
            >
              {TABS.map((t) => {
                const active = banner === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setBanner(t.id);
                      if (t.id === "character" && rarity === 3) setRarity(0);
                      setLimit(PAGE);
                    }}
                    className={`flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-base font-medium transition-colors ${ring} ${
                      active
                        ? "border-ink/10 bg-white shadow-sm"
                        : "border-transparent text-slate hover:text-ink"
                    }`}
                  >
                    <span className={`size-2.5 rounded-full ${t.dot}`} />
                    {t.label}
                    <span className="rounded-md bg-track/60 px-2 py-0.5 text-sm tabular-nums text-slate">
                      {counts[t.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Pity saat ini: di sini hanya untuk layar sempit */}
            <div className="mt-4 lg:hidden">
              <PityPanel banner={banner} pulls={pulls} />
            </div>

            {/* Filter + cari */}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div
                role="group"
                aria-label="Filter rarity"
                className="flex rounded-2xl border border-ink/10 bg-white/60 p-1"
              >
                {rarityOptions.map((f) => {
                  const active = rarity === f.value;
                  return (
                    <button
                      key={f.value}
                      aria-pressed={active}
                      onClick={() => {
                        setRarity(f.value);
                        setLimit(PAGE);
                      }}
                      className={`flex-1 rounded-xl px-4 py-2 text-base font-medium transition-colors ${ring} ${
                        active ? "bg-white shadow-sm" : "text-slate hover:text-ink"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex-1">
                <span className="sr-only">Cari nama</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setLimit(PAGE);
                  }}
                  placeholder="Cari nama"
                  className={`w-full rounded-2xl border border-ink/10 bg-white/60 px-4 py-3 text-base placeholder:text-slate ${ring}`}
                />
              </label>
            </div>

            <p className="mt-4 text-right text-slate tabular-nums">
              {filtered.length} dari {annotated.length}
            </p>

            {/* Daftar: dua kolom di layar lebar */}
            {visible.length > 0 ? (
              <ul className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
                {visible.map((a) => (
                  <WishItem key={a.pull.id} a={a} />
                ))}
              </ul>
            ) : (
              <p className="mt-8 text-center text-slate">Tidak ada pull yang cocok.</p>
            )}

            {filtered.length > visible.length && (
              <button
                onClick={() => setLimit((l) => l + PAGE)}
                className={`mt-4 w-full rounded-2xl border border-ink/10 bg-white/60 py-3 font-medium hover:bg-white ${ring}`}
              >
                Tampilkan lebih banyak
              </button>
            )}

            {/* Hapus data */}
            <div className="mt-10 border-t border-ink/10 pt-6 text-center">
              {!confirmClear ? (
                <button
                  onClick={() => setConfirmClear(true)}
                  className={`text-sm font-medium text-rose-700 hover:underline ${ring}`}
                >
                  Hapus semua data wish
                </button>
              ) : (
                <div role="alert">
                  <p className="text-sm">
                    Semua data wish yang tersimpan di browser ini akan dihapus. Lanjutkan?
                  </p>
                  <div className="mt-3 flex justify-center gap-3">
                    <button
                      onClick={handleClear}
                      className={`rounded-2xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 ${ring}`}
                    >
                      Ya, hapus
                    </button>
                    <button
                      onClick={() => setConfirmClear(false)}
                      className={`rounded-2xl border border-ink/10 bg-white px-4 py-2 text-sm font-medium hover:bg-white/60 ${ring}`}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}