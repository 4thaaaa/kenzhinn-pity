import genshindb from "genshin-db";
import { writeFileSync } from "node:fs";

// harus sama persis dengan iconSlug di lib/icons.ts
function iconSlug(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const map = {};
const guessed = [];

for (const name of genshindb.characters("names", { matchCategories: true }) ?? []) {
  const data = genshindb.characters(name);
  if (!data) continue;

  let icon = data.images?.filename_icon;
  if (!icon) {
    // Karakter baru kadang belum punya data gambar di paket.
    // Tebak dari pola nama file game: UI_AvatarIcon_<NamaTanpaSpasi>
    icon = `UI_AvatarIcon_${name.replace(/[^A-Za-z0-9]/g, "")}`;
    guessed.push(name);
  }
  map[iconSlug(name)] = icon;
}

for (const name of genshindb.weapons("names", { matchCategories: true }) ?? []) {
  const icon = genshindb.weapons(name)?.images?.filename_icon;
  if (icon) map[iconSlug(name)] = icon;
}

writeFileSync("lib/icon-map.json", JSON.stringify(map, null, 1));
console.log("Selesai:", Object.keys(map).length, "ikon");
if (guessed.length) {
  console.log("Nama file ditebak (belum ada di paket):", guessed.join(", "));
}