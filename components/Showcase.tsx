"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import type { ShowcaseProfile } from "@/lib/enka";
import CharacterDetail from "@/components/CharacterDetail";
import PageHeader from "@/components/PageHeader";
import UiImage from "@/components/UiImage";
import DownloadButton from "@/components/DownloadButton";
import { fileSlug } from "@/lib/card-kit";
import { renderShowcaseCard } from "@/lib/showcase-card";

const UID_KEY = "genshin-pity:uid";

const glass =
  "rounded-3xl border border-white/80 bg-white/70 shadow-sm shadow-indigo-900/5 backdrop-blur-sm";
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default function Showcase() {
  const [uid, setUid] = useState("");
  const [profile, setProfile] = useState<ShowcaseProfile | null>(null);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  async function load(value: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/showcase?uid=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal mengambil data.");
      setProfile(data as ShowcaseProfile);
      setSelected(0);
      try {
        localStorage.setItem(UID_KEY, value);
      } catch {
        // abaikan kalau storage diblokir
      }
    } catch (e) {
      setProfile(null);
      setError(e instanceof Error ? e.message : "Gagal mengambil data.");
    } finally {
      setLoading(false);
    }
  }

  // Muat UID terakhir yang dipakai
  useEffect(() => {
    try {
      const saved = localStorage.getItem(UID_KEY);
      if (saved) {
        setUid(saved);
        load(saved);
      }
    } catch {
      // abaikan
    }
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (uid.trim()) load(uid.trim());
  }

  // Panah kiri/kanan untuk berpindah karakter
  function onTabKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!profile) return;
    const n = profile.characters.length;
    let next = selected;
    if (e.key === "ArrowRight") next = (selected + 1) % n;
    else if (e.key === "ArrowLeft") next = (selected - 1 + n) % n;
    else return;
    e.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  }

  const current = profile?.characters[selected];

  const summary = profile
    ? [
        { label: "Adventure Rank", value: profile.level },
        { label: "World Level", value: profile.worldLevel },
        { label: "Spiral Abyss", value: profile.abyss },
        { label: "Achievements", value: profile.achievements },
      ].filter((s) => s.value !== null)
    : [];

  return (
    <div>
      <PageHeader
        title="Showcase"
        subtitle="Karakter yang dipajang di profil game, lengkap dengan stat dan perlengkapannya."
      />

      <form onSubmit={onSubmit} className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">UID</span>
          <input
            value={uid}
            onChange={(e) => setUid(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            maxLength={10}
            placeholder="Masukkan UID"
            className={`w-full rounded-2xl border border-ink/10 bg-white/70 px-4 py-3 text-base tabular-nums backdrop-blur-sm placeholder:text-slate ${ring}`}
          />
        </label>
        <button
          type="submit"
          disabled={loading || uid.length < 9}
          className={`rounded-2xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50 ${ring}`}
        >
          {loading ? "Mengambil..." : "Cari"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-rose-100 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading && !profile && (
        <div aria-busy="true" className="mt-4 space-y-4">
          <div className="h-28 rounded-3xl bg-white/50 motion-safe:animate-pulse" />
          <div className="h-96 rounded-3xl bg-white/50 motion-safe:animate-pulse" />
        </div>
      )}

      {profile && (
        <>
          {/* Profil pemain */}
          <section
            className={`${glass} mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-bold">{profile.nickname}</h2>
              <p className="text-sm tabular-nums text-slate">UID {profile.uid}</p>
              {profile.signature && (
                <p className="mt-1 line-clamp-2 text-sm text-slate">{profile.signature}</p>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:gap-0 sm:divide-x sm:divide-ink/10">
              {summary.map((s) => (
                <div key={s.label} className="sm:px-5 sm:first:pl-0 sm:last:pr-0">
                  <dt className="text-sm text-slate">{s.label}</dt>
                  <dd className="font-display text-xl font-bold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {profile.characters.length === 0 ? (
            <p className={`${glass} mt-4 p-6 text-center text-sm text-slate`}>
              Showcase akun ini kosong, atau detail karakter belum diizinkan. Di game,
              pasang karakter di showcase profil dan aktifkan opsi untuk menampilkan
              detail karakter, lalu coba lagi beberapa saat kemudian.
            </p>
          ) : (
            <>
              {/* Pilih karakter */}
              <div
                role="tablist"
                aria-label="Karakter showcase"
                onKeyDown={onTabKey}
                className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2"
              >
                {profile.characters.map((c, i) => {
                  const active = i === selected;
                  return (
                    <button
                      key={`${c.id}-${i}`}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      role="tab"
                      aria-selected={active}
                      tabIndex={active ? 0 : -1}
                      onClick={() => setSelected(i)}
                      className={`flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition-colors ${ring} ${
                        active
                          ? "bg-white/90 shadow-md shadow-indigo-900/10"
                          : "hover:bg-white/50"
                      }`}
                    >
                      <span
                        className={`size-14 overflow-hidden rounded-2xl bg-white/70 ring-2 transition-colors ${
                          active ? "ring-blue-600" : "ring-transparent"
                        }`}
                      >
                        <UiImage icons={[c.icon]} fallback={c.name} className="size-full text-xl" />
                      </span>
                      <span
                        className={`w-full truncate text-center text-sm font-medium ${
                          active ? "text-ink" : "text-slate"
                        }`}
                      >
                        {c.name}
                      </span>
                      <span className="text-sm tabular-nums text-slate">Lv {c.level}</span>
                    </button>
                  );
                })}
              </div>
                {current && (
                  <div key={`${current.id}-${selected}`} className="fade-up mt-3">
                    <div className="mb-3 flex justify-end">
                      <DownloadButton
                        label="Unduh kartu karakter"
                        filename={() => `${fileSlug(current.name)}-${profile.uid}`}
                        render={(env) => renderShowcaseCard(env, profile, current)}
                      />
                    </div>
                    <CharacterDetail c={current} />
                  </div>
                )}
            </>
          )}
        </>
      )}
    </div>
  );
}