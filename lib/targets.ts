import data from "./enka-data.json";
import { BANNER_CONFIG } from "./banners";
import { iconFile } from "./icons";
import { calculatePity } from "./pity";
import type { BannerType, FiveStarRecord, Pull } from "./types";

/* ---------- Tipe ---------- */

export type TargetKind = "character" | "weapon";

export interface Target {
  id: string;
  name: string;
  kind: TargetKind;
  addedAt: string; // ISO; pull sebelum waktu ini tidak dihitung sebagai "tercapai"
}

export interface Resources {
  primogems: number;
  fates: number;
}

export const PRIMOGEMS_PER_PULL = 160;

/* ---------- Penyimpanan (localStorage) ---------- */

const TARGETS_KEY = "genshin-pity:targets";
const RESOURCES_KEY = "genshin-pity:resources";

export function loadTargets(): Target[] {
  try {
    const raw = localStorage.getItem(TARGETS_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(list)) return [];
    return list.filter((t): t is Target => {
      const x = t as Partial<Target>;
      return (
        typeof x?.id === "string" &&
        typeof x?.name === "string" &&
        (x.kind === "character" || x.kind === "weapon") &&
        typeof x.addedAt === "string" &&
        !Number.isNaN(Date.parse(x.addedAt))
      );
    });
  } catch {
    return [];
  }
}

export function saveTargets(targets: Target[]) {
  try {
    localStorage.setItem(TARGETS_KEY, JSON.stringify(targets));
  } catch {
    // abaikan kalau storage penuh atau diblokir
  }
}

export function loadResources(): Resources {
  try {
    const raw = localStorage.getItem(RESOURCES_KEY);
    const r = raw ? (JSON.parse(raw) as Partial<Resources>) : {};
    const n = (v: unknown) => (typeof v === "number" && v >= 0 ? Math.floor(v) : 0);
    return { primogems: n(r.primogems), fates: n(r.fates) };
  } catch {
    return { primogems: 0, fates: 0 };
  }
}

export function saveResources(res: Resources) {
  try {
    localStorage.setItem(RESOURCES_KEY, JSON.stringify(res));
  } catch {
    // abaikan
  }
}

/* ---------- Daftar nama untuk saran ---------- */

interface EnkaData {
  characters: Record<string, { name: string; rarity?: number | null; element?: string | null }>;
  weapons: Record<string, { name: string; rarity: number }>;
}
const DATA = data as unknown as EnkaData;

// Karakter yang tidak bisa didapat lewat wish
const NOT_WISHABLE = new Set(["Aether", "Lumine", "Traveler", "Aloy"]);

export function targetOptions(kind: TargetKind): string[] {
  const names = new Set<string>();
  if (kind === "character") {
    for (const [key, c] of Object.entries(DATA.characters)) {
      if (key.includes("-")) continue; // varian Traveler
      if ((c.rarity ?? 5) !== 5) continue;
      if (NOT_WISHABLE.has(c.name)) continue;
      names.add(c.name);
    }
  } else {
    for (const w of Object.values(DATA.weapons)) {
      if (w.rarity === 5) names.add(w.name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

// Info visual untuk menampilkan target: nama file ikon dan elemen (khusus karakter)
export function targetInfo(t: Target): { icon: string | null; element: string | null } {
  const icon = iconFile(t.name);
  let element: string | null = null;
  if (t.kind === "character") {
    const n = t.name.replace(/’/g, "'").trim().toLowerCase();
    const entry = Object.entries(DATA.characters).find(
      ([key, c]) => !key.includes("-") && c.name.replace(/’/g, "'").trim().toLowerCase() === n,
    );
    element = entry?.[1].element ?? null;
  }
  return { icon, element };
}

/* ---------- Perhitungan ---------- */

const norm = (s: string) => s.replace(/’/g, "'").trim().toLowerCase();

export function availablePulls(res: Resources): number {
  return res.fates + Math.floor(res.primogems / PRIMOGEMS_PER_PULL);
}

export function bannerOf(kind: TargetKind): BannerType {
  return kind === "character" ? "character" : "weapon";
}

export interface TargetPlan {
  target: Target;
  banner: BannerType;
  achievedBy: Pull | null; // pull 5★ yang memenuhi target ini
  startsFromCurrent: boolean; // true: dihitung dari pity sekarang
  pity: number;
  guaranteed: boolean;
  hardPity: number;
  hasGuarantee: boolean;
  lastFive: FiveStarRecord | null; // 5★ terakhir di banner ini (dasar status guarantee)
  winMax: number; // pull maksimal kalau menang 50/50
  need: number; // pull maksimal untuk target ini (0 kalau sudah tercapai)
  cumulative: number; // total pull maksimal dari target pertama sampai ini
  shortfall: number; // kekurangan dibanding pull yang tersedia
}

// Mencari pull 5★ bernama sama yang didapat setelah target ditambahkan.
// Setiap pull hanya boleh memenuhi satu target (untuk target ganda, mis. C0 lalu C1).
function findAchieved(t: Target, pulls: Pull[], used: Set<string>): Pull | null {
  const since = Date.parse(t.addedAt);
  const name = norm(t.name);
  const hit = pulls
    .filter(
      (p) =>
        p.rarity === 5 &&
        norm(p.name) === name &&
        Date.parse(p.time) >= since &&
        !used.has(p.id),
    )
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))[0];
  if (hit) used.add(hit.id);
  return hit ?? null;
}

// Perkiraan terburuk: kalah 50/50 lalu sampai hard pity. Target pertama yang belum
// tercapai di tiap banner dihitung dari pity sekarang; berikutnya dari awal.
export function planTargets(
  targets: Target[],
  pulls: Pull[],
  available: number,
): TargetPlan[] {
  const states = new Map<BannerType, ReturnType<typeof calculatePity>>();
  const stateOf = (b: BannerType) => {
    let s = states.get(b);
    if (!s) states.set(b, (s = calculatePity(pulls, b)));
    return s;
  };

  const used = new Set<string>();
  const started = new Set<BannerType>();
  let running = 0;

  return targets.map((target) => {
    const banner = bannerOf(target.kind);
    const cfg = BANNER_CONFIG[banner];
    const state = stateOf(banner);
    const achievedBy = findAchieved(target, pulls, used);

    let need = 0;
    let winMax = 0;
    let startsFromCurrent = false;

    if (!achievedBy) {
      if (!started.has(banner)) {
        startsFromCurrent = true;
        const toHard = Math.max(cfg.hardPity5 - state.currentPity5, 1);
        winMax = toHard;
        need = cfg.hasGuarantee && !state.guaranteed ? toHard + cfg.hardPity5 : toHard;
        started.add(banner);
      } else {
        winMax = cfg.hardPity5;
        need = cfg.hasGuarantee ? cfg.hardPity5 * 2 : cfg.hardPity5;
      }
      running += need;
    }

    return {
      target,
      banner,
      achievedBy,
      startsFromCurrent,
      pity: state.currentPity5,
      guaranteed: state.guaranteed,
      hardPity: cfg.hardPity5,
      hasGuarantee: cfg.hasGuarantee,
      lastFive: state.fiveStars.length ? state.fiveStars[state.fiveStars.length - 1] : null,
      winMax,
      need,
      cumulative: achievedBy ? 0 : running,
      shortfall: achievedBy ? 0 : Math.max(running - available, 0),
    };
  });
}