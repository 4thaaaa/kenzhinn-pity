import { BannerType, Pull } from "./types";

// Host untuk akun global. Server China memakai host lain dan tidak didukung di sini.
export const GACHA_HOST = "public-operation-hk4e-sg.hoyoverse.com";

// Kode banner di API. 301 sudah mencakup Character Event 1 dan 2 (item bertipe 400).
export const GACHA_TYPES = [301, 302, 200, 500];

const BANNER_BY_TYPE: Record<string, BannerType> = {
  "301": "character",
  "400": "character",
  "302": "weapon",
  "200": "standard",
  "500": "chronicled",
};

// 5★ yang bisa muncul sebagai "kalah 50/50". Perbarui kalau Standard Wish berubah.
const STANDARD_5STAR_CHARACTERS = [
  "Jean", "Diluc", "Mona", "Qiqi", "Keqing", "Tighnari", "Dehya", "M"
];
const STANDARD_5STAR_WEAPONS = [
  "Amos' Bow", "Skyward Harp", "Lost Prayer to the Sacred Winds",
  "Skyward Atlas", "Primordial Jade Winged-Spear", "Skyward Spine",
  "Wolf's Gravestone", "Skyward Pride", "Aquila Favonia", "Skyward Blade",
];

// Waktu dari API memakai zona waktu server game
const SERVER_OFFSET: Record<string, string> = {
  os_asia: "+08:00",
  os_cht: "+08:00",
  os_euro: "+01:00",
  os_usa: "-05:00",
};

export interface RawGachaItem {
  id: string;
  gacha_type: string;
  name: string;
  item_type: string;
  rank_type: string;
  time: string; // "2026-11-25 14:51:00"
}

// ID pull berupa angka 19 digit, terlalu besar untuk Number, jadi pakai BigInt
export function compareIds(a: string, b: string): number {
  try {
    const x = BigInt(a);
    const y = BigInt(b);
    return x < y ? -1 : x > y ? 1 : 0;
  } catch {
    return a.localeCompare(b);
  }
}

const normalize = (name: string) => name.replace(/’/g, "'");

export function toPull(item: RawGachaItem, region: string): Pull | null {
  const banner = BANNER_BY_TYPE[item.gacha_type];
  const rarity = Number(item.rank_type);
  if (!banner || ![3, 4, 5].includes(rarity)) return null;

  const offset = SERVER_OFFSET[region] ?? "+08:00";

  const pull: Pull = {
    id: item.id,
    banner,
    name: item.name,
    rarity: rarity as 3 | 4 | 5,
    time: `${item.time.replace(" ", "T")}${offset}`,
    type: item.item_type.toLowerCase().startsWith("char") ? "character" : "weapon",
  };

  if (rarity === 5) {
    const name = normalize(item.name);
    if (banner === "character") pull.isFeatured = !STANDARD_5STAR_CHARACTERS.includes(name);
    if (banner === "weapon") pull.isFeatured = !STANDARD_5STAR_WEAPONS.includes(name);
  }

  return pull;
}