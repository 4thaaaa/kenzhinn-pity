import { BannerType, Pull } from "@/lib/types";
import { BANNER_CONFIG } from "@/lib/banners";
import { calculatePity } from "@/lib/pity";
import PityDownload from "@/components/PityDownload";

const tag = "rounded-lg px-2.5 py-0.5 text-sm font-medium";

export default function PityPanel({
  banner,
  pulls,
}: {
  banner: BannerType;
  pulls: Pull[];
}) {
  const config = BANNER_CONFIG[banner];
  const result = calculatePity(pulls, banner);
  const { hardPity5, softPity5, hardPity4 } = config;

  const pity = result.currentPity5;
  const hasFiveStar = result.fiveStars.length > 0;
  const toHard = Math.max(hardPity5 - pity, 0);

  const nearHard = pity >= hardPity5 - 5;
  const inSoft = pity >= softPity5;

  const bar = nearHard
    ? "bg-gradient-to-r from-rose-400 to-rose-500"
    : inSoft
      ? "bg-gradient-to-r from-amber-300 to-amber-500"
      : "bg-gradient-to-r from-blue-400 to-blue-600";

  const numberColor = nearHard
    ? "from-rose-700 to-rose-500"
    : inSoft
      ? "from-amber-700 to-amber-500"
      : "from-indigo-700 to-blue-500";

  return (
    <section
      aria-label="Pity saat ini"
      className="mt-4 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm shadow-indigo-900/5 backdrop-blur-sm"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate">Pity 5★ saat ini</p>
          <p className="mt-1 font-display text-5xl font-bold leading-none tabular-nums">
            <span className={`bg-gradient-to-br ${numberColor} bg-clip-text text-transparent`}>
              {pity}
            </span>
            <span className="ml-1 text-xl font-medium text-slate">/ {hardPity5}</span>
          </p>
        </div>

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

      <p className="mt-2 text-sm text-slate">
        {hasFiveStar
          ? `${pity} pull sejak 5★ terakhir.`
          : result.totalPulls > 0
            ? "Belum dapat 5★ di banner ini."
            : "Belum ada pull di banner ini."}{" "}
        Soft pity mulai di pull {softPity5}, hard pity dalam {toHard} pull lagi.
      </p>
      <div className="mt-4 flex justify-end">
        <PityDownload pulls={pulls} />
      </div>
    </section>
  );
}