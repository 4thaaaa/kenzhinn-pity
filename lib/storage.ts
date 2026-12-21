import { Pull } from "./types";

const KEY = "genshin-pity:pulls";
const BANNERS = ["character", "weapon", "standard", "chronicled"];

export function loadPulls(): Pull[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Pull[]) : [];
  } catch {
    return [];
  }
}

export function savePulls(pulls: Pull[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(pulls));
  } catch {
    // abaikan kalau storage penuh atau diblokir
  }
}

// Validasi isi file JSON hasil import. Menerima dua bentuk:
// daftar pull biasa, atau file cadangan { pulls: [...] } dari tombol "Unduh data".
export function parseImport(data: unknown): Pull[] {
  const list = Array.isArray(data) ? data : (data as { pulls?: unknown } | null)?.pulls;
  if (!Array.isArray(list)) {
    throw new Error("Format salah: file harus berisi daftar pull atau file cadangan dari website ini.");
  }
  return list.map((item, i) => {
    const p = item as Partial<Pull>;
    const valid =
      p.id &&
      p.name &&
      p.time &&
      !Number.isNaN(Date.parse(p.time)) &&
      BANNERS.includes(p.banner as string) &&
      [3, 4, 5].includes(p.rarity as number);
    if (!valid) throw new Error(`Data ke-${i + 1} tidak valid.`);
    return {
      id: String(p.id),
      banner: p.banner!,
      name: p.name!,
      rarity: p.rarity!,
      time: p.time!,
      isFeatured: p.isFeatured,
      type: p.type === "character" || p.type === "weapon" ? p.type : undefined,
    };
  });
}

export function clearPulls() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // abaikan kalau storage diblokir
  }
}