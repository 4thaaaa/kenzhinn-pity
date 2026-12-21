import genshindb from "genshin-db";
import { writeFileSync } from "node:fs";

const STORE_URL =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/characters.json";

// Nama elemen di data Enka -> nama yang dipakai di game
const ELEMENT = {
  Fire: "Pyro",
  Water: "Hydro",
  Wind: "Anemo",
  Electric: "Electro",
  Ice: "Cryo",
  Rock: "Geo",
  Grass: "Dendro",
};

// Data resmi Enka dipakai untuk urutan talenta (normal, skill, burst)
let store = {};
try {
  const res = await fetch(STORE_URL);
  if (!res.ok) throw new Error(`status ${res.status}`);
  store = await res.json();
} catch (err) {
  console.warn("Gagal mengambil data Enka, urutan talenta tidak tersedia:", err.message);
}

const characters = {};
for (const name of genshindb.characters("names", { matchCategories: true }) ?? []) {
  const c = genshindb.characters(name);
  if (!c) continue;
  characters[c.id] = {
    name: c.name,
    rarity: c.rarity ?? null,
    element: c.elementText || null,
    // karakter baru kadang belum punya data gambar di paket: tebak dari pola nama file
    icon:
      c.images?.filename_icon ??
      `UI_AvatarIcon_${name.replace(/[^A-Za-z0-9]/g, "")}`,
    skillOrder: store[String(c.id)]?.SkillOrder ?? null,
  };
}

// Traveler: Enka memakai kunci "<avatarId>-<skillDepotId>" untuk tiap elemen
for (const [key, s] of Object.entries(store)) {
  if (!key.includes("-")) continue;
  const base = characters[key.split("-")[0]];
  characters[key] = {
    name: base?.name ?? "Traveler",
    element: ELEMENT[s.Element] ?? null,
    icon: base?.icon ?? null,
    skillOrder: s.SkillOrder ?? null,
  };
}

const weapons = {};
for (const name of genshindb.weapons("names", { matchCategories: true }) ?? []) {
  const w = genshindb.weapons(name);
  if (w) weapons[w.id] = { name: w.name, rarity: w.rarity };
}

const sets = {};
for (const name of genshindb.artifacts("names", { matchCategories: true }) ?? []) {
  const a = genshindb.artifacts(name);
  if (a) sets[a.id] = a.name;
}

writeFileSync("lib/enka-data.json", JSON.stringify({ characters, weapons, sets }));
console.log(
  `Selesai: ${Object.keys(characters).length} karakter, ${Object.keys(weapons).length} senjata, ${Object.keys(sets).length} set artefak`,
);