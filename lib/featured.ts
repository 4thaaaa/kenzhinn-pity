import type { Pull } from "./types";

// 5★ karakter yang bisa muncul sebagai "kalah 50/50" di banner karakter.
// `since` = kapan karakter itu masuk ke pool Standard. Sebelum tanggal itu, satu-satunya
// cara mendapatkannya adalah dari banner miliknya sendiri, jadi dihitung menang 50/50.
// Perbarui daftar ini kalau ada karakter baru yang masuk Standard Wish.
const STANDARD_CHARACTERS: { name: string; since?: string }[] = [
  { name: "Jean" },
  { name: "Diluc" },
  { name: "Mona" },
  { name: "Qiqi" },
  { name: "Keqing" },
  { name: "Tighnari", since: "2022-09-28T11:00:00+08:00" }, // Versi 3.1
  { name: "Dehya", since: "2023-04-12T11:00:00+08:00" }, // Versi 3.6
  { name: "Yumemizuki Mizuki", since: "2025-03-26T11:00:00+08:00" }, // Versi 5.5
];

// 5★ senjata yang bisa muncul sebagai "kalah" di banner senjata
const STANDARD_WEAPONS = [
  "Amos' Bow",
  "Skyward Harp",
  "Lost Prayer to the Sacred Winds",
  "Skyward Atlas",
  "Primordial Jade Winged-Spear",
  "Skyward Spine",
  "Wolf's Gravestone",
  "Skyward Pride",
  "Aquila Favonia",
  "Skyward Blade",
];

const norm = (s: string) => s.replace(/’/g, "'").trim().toLowerCase();

// true = item banner (menang), false = item standard (kalah),
// undefined = tidak bisa ditentukan dari nama (mis. banner Standard dan Chronicled)
export function detectFeatured(
  p: Pick<Pull, "banner" | "name" | "time">,
): boolean | undefined {
  if (p.banner === "character") {
    const entry = STANDARD_CHARACTERS.find((c) => norm(c.name) === norm(p.name));
    if (!entry) return true; // 5★ yang bukan standard pasti karakter banner
    if (entry.since && Date.parse(p.time) < Date.parse(entry.since)) return true;
    return false;
  }
  if (p.banner === "weapon") {
    return !STANDARD_WEAPONS.some((w) => norm(w) === norm(p.name));
  }
  return undefined;
}

// Dihitung saat dipakai, bukan dari nilai yang tersimpan, jadi daftar yang diperbarui
// langsung berlaku untuk data lama tanpa perlu import ulang.
export function isFeaturedPull(p: Pull): boolean {
  return detectFeatured(p) ?? p.isFeatured ?? false;
}