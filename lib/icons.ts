import iconMap from "./icon-map.json";

// "Raiden Shogun" -> "raiden-shogun"
export function iconSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Dicoba berurutan; kalau yang pertama 404, lanjut ke berikutnya
export const CDNS = [
  "https://enka.network/ui/",
  "https://gi.yatta.moe/assets/UI/",
];

export function iconCandidates(name: string): string[] {
  const slug = iconSlug(name);
  const file = (iconMap as Record<string, string>)[slug];
  if (file) return CDNS.map((base) => `${base}${file}.png`);
  // nama tidak ada di peta: coba file lokal (opsional), lalu kotak huruf
  return [`/icons/${slug}.png`];
}

// Nama file ikon (mis. "UI_AvatarIcon_Furina") untuk nama karakter/senjata, atau null
export function iconFile(name: string): string | null {
  return (iconMap as Record<string, string>)[iconSlug(name)] ?? null;
}