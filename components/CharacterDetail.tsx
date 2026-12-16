import type { ShowcaseCharacter } from "@/lib/enka";
import UiImage from "@/components/UiImage";

const THEME: Record<string, { bg: string; chip: string }> = {
  Pyro: { bg: "from-rose-300 via-orange-200 to-amber-100", chip: "bg-rose-100 text-rose-700" },
  Hydro: { bg: "from-sky-300 via-blue-200 to-sky-100", chip: "bg-sky-100 text-sky-700" },
  Anemo: { bg: "from-teal-300 via-emerald-200 to-teal-100", chip: "bg-teal-100 text-teal-700" },
  Electro: { bg: "from-violet-300 via-fuchsia-200 to-violet-100", chip: "bg-violet-100 text-violet-700" },
  Dendro: { bg: "from-lime-300 via-green-200 to-lime-100", chip: "bg-lime-100 text-lime-800" },
  Cryo: { bg: "from-cyan-300 via-sky-200 to-cyan-100", chip: "bg-cyan-100 text-cyan-800" },
  Geo: { bg: "from-amber-300 via-yellow-200 to-amber-100", chip: "bg-amber-100 text-amber-800" },
};
const DEFAULT_THEME = {
  bg: "from-indigo-300 via-indigo-200 to-indigo-100",
  chip: "bg-indigo-100 text-indigo-700",
};

const RARITY_CARD: Record<number, string> = {
  5: "border-amber-300/70 bg-gradient-to-br from-amber-50 to-amber-100/70",
  4: "border-violet-200 bg-gradient-to-br from-violet-50 to-violet-100/70",
};
const FALLBACK_CARD = "border-slate-200 bg-white/70";

const glass =
  "rounded-3xl border border-white/80 bg-white/70 shadow-sm shadow-indigo-900/5 backdrop-blur-sm";

const TALENT_LABELS = ["Normal", "Skill", "Burst"];

export default function CharacterDetail({ c }: { c: ShowcaseCharacter }) {
  const theme = THEME[c.element ?? ""] ?? DEFAULT_THEME;
  const splash = c.icon?.replace("UI_AvatarIcon_", "UI_Gacha_AvatarImg_");

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
      {/* Kiri: gambar karakter besar */}
      <section
        className={`relative isolate grid h-[28rem] place-items-center overflow-hidden rounded-3xl border border-white/80 shadow-lg shadow-indigo-900/10 sm:h-[32rem] lg:sticky lg:top-6 lg:h-[38rem] lg:self-start`}
      >
        <div className={`absolute inset-0 -z-10 bg-gradient-to-b ${theme.bg}`} />

        {/* Gambar dibuat memenuhi kotak (dipotong di sisi), lalu diperbesar sedikit */}
        <UiImage
          icons={[splash]}
          fallback={
            <UiImage
              icons={[c.icon]}
              fallback={c.name}
              fit="contain"
              className="size-40 rounded-3xl text-6xl"
            />
          }
          className="absolute inset-0 size-full origin-top scale-110 object-[center_8%]"
        />

        {/* Gradasi gelap di bawah supaya teks terbaca */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-indigo-950/80 via-indigo-950/40 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            {c.element && (
              <span className={`rounded-lg px-2.5 py-0.5 text-sm font-medium ${theme.chip}`}>
                {c.element}
              </span>
            )}
            <span className="rounded-lg bg-white/25 px-2.5 py-0.5 text-sm font-medium backdrop-blur-sm">
              Lv {c.level}
            </span>
            {c.friendship ? (
              <span className="rounded-lg bg-white/25 px-2.5 py-0.5 text-sm font-medium backdrop-blur-sm">
                Friendship {c.friendship}
              </span>
            ) : null}
          </div>

          <h3 className="mt-2 font-display text-4xl font-bold leading-tight drop-shadow-sm">
            {c.name}
          </h3>

          <div
            role="img"
            aria-label={`Constellation ${c.constellation} dari 6`}
            className="mt-3 flex items-center gap-1.5"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                className={`size-2.5 rounded-full ${
                  i < c.constellation ? "bg-white" : "bg-white/30"
                }`}
              />
            ))}
            <span className="ml-1 text-sm font-medium">C{c.constellation}</span>
          </div>

          {c.talents && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {c.talents.map((lv, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-white/15 px-2 py-1.5 text-center backdrop-blur-sm"
                >
                  <p className="text-xs text-white/85">{TALENT_LABELS[i]}</p>
                  <p className="font-display text-xl font-bold tabular-nums">{lv}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Kanan: senjata, stat, artefak */}
      <div className="min-w-0 space-y-4">
        {c.weapon && (
          <section
            className={`flex items-center gap-4 rounded-3xl border p-4 shadow-sm shadow-indigo-900/5 ${
              RARITY_CARD[c.weapon.rarity] ?? FALLBACK_CARD
            }`}
          >
            <div className="size-20 shrink-0 overflow-hidden rounded-2xl bg-white/60">
              <UiImage
                icons={[c.weapon.icon]}
                fallback={c.weapon.name}
                fit="contain"
                className="size-full text-2xl"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate">Senjata</p>
              <p className="truncate font-display text-xl font-bold">{c.weapon.name}</p>
              <p className="text-sm text-slate">
                Lv {c.weapon.level} · R{c.weapon.refinement}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {c.weapon.baseAtk && (
                <p className="font-display text-lg font-bold tabular-nums">
                  ATK {c.weapon.baseAtk}
                </p>
              )}
              {c.weapon.sub && (
                <p className="text-sm text-slate tabular-nums">
                  {c.weapon.sub.label} {c.weapon.sub.value}
                </p>
              )}
            </div>
          </section>
        )}

        <section className={`${glass} p-5`}>
          <h3 className="font-display text-lg font-bold">Stat</h3>
          <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {c.stats.map((s) => (
              <div
                key={s.label}
                className="flex items-baseline justify-between gap-3 border-b border-ink/10 py-2"
              >
                <dt className="text-slate">{s.label}</dt>
                <dd className="font-display text-lg font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${glass} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Artefak</h3>
            <div className="flex flex-wrap gap-1.5">
              {c.sets.map((s) => (
                <span
                  key={s.name}
                  className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-sm font-medium text-indigo-700"
                >
                  {s.name} ({s.pieces})
                </span>
              ))}
            </div>
          </div>

          {c.artifacts.length === 0 ? (
            <p className="mt-3 text-sm text-slate">Tidak ada artefak terpasang.</p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {c.artifacts.map((a) => (
                <li
                  key={a.slot}
                  className={`rounded-2xl border p-3 ${RARITY_CARD[a.rarity] ?? FALLBACK_CARD}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-white/60">
                      <UiImage
                        icons={[a.icon]}
                        fallback={a.slotLabel}
                        fit="contain"
                        className="size-full text-lg"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate">
                        {a.slotLabel} · +{a.level}
                      </p>
                      <p className="truncate font-semibold">{a.main.label}</p>
                    </div>
                    <p className="font-display text-xl font-bold tabular-nums">
                      {a.main.value}
                    </p>
                  </div>

                  <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-ink/10 pt-2 text-sm">
                    {a.subs.map((s, i) => (
                      <li key={i} className="flex justify-between gap-2 tabular-nums">
                        <span className="truncate text-slate">{s.label}</span>
                        <span className="font-medium">{s.value}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1.5 truncate text-sm text-slate">{a.setName}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}