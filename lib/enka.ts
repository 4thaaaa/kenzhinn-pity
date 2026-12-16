import data from "./enka-data.json";

/* ---------- Data pemetaan (dibuat oleh scripts/build-enka-data.mjs) ---------- */

interface CharacterEntry {
  name: string;
  element: string | null;
  icon: string | null;
  skillOrder: number[] | null;
}
const DATA = data as {
  characters: Record<string, CharacterEntry>;
  weapons: Record<string, { name: string; rarity: number }>;
  sets: Record<string, string>;
};

/* ---------- Bentuk data yang dikirim ke halaman ---------- */

export interface StatLine {
  label: string;
  value: string;
}

export interface ShowcaseArtifact {
  slot: number; // 0 bunga, 1 bulu, 2 jam, 3 piala, 4 mahkota
  slotLabel: string;
  setName: string;
  icon: string;
  rarity: number;
  level: number;
  main: StatLine;
  subs: StatLine[];
}

export interface ShowcaseWeapon {
  name: string;
  icon: string;
  rarity: number;
  level: number;
  refinement: number;
  baseAtk: string | null;
  sub: StatLine | null;
}

export interface ShowcaseCharacter {
  id: number;
  name: string;
  element: string | null;
  icon: string | null; // nama file UI_AvatarIcon_...
  level: number;
  constellation: number;
  friendship: number | null;
  talents: number[] | null; // normal, skill, burst
  stats: StatLine[];
  weapon: ShowcaseWeapon | null;
  artifacts: ShowcaseArtifact[];
  sets: { name: string; pieces: number }[];
}

export interface ShowcaseProfile {
  uid: string;
  nickname: string;
  level: number | null;
  worldLevel: number | null;
  signature: string | null;
  achievements: number | null;
  abyss: string | null;
  ttl: number;
  characters: ShowcaseCharacter[];
}

/* ---------- Bentuk respons mentah Enka (hanya field yang dipakai) ---------- */

interface RawStat {
  mainPropId?: string;
  appendPropId?: string;
  appendPropID?: string;
  statValue?: number;
  propValue?: number;
}
interface RawEquip {
  itemId?: number;
  weapon?: { level?: number; affixMap?: Record<string, number> };
  reliquary?: { level?: number };
  flat?: {
    itemType?: string;
    equipType?: string;
    rankLevel?: number;
    icon?: string;
    reliquaryMainstat?: RawStat;
    reliquarySubstats?: RawStat[];
    weaponStats?: RawStat[];
  };
}
interface RawAvatar {
  avatarId?: number;
  skillDepotId?: number;
  talentIdList?: number[];
  propMap?: Record<string, { val?: string; ival?: string }>;
  fightPropMap?: Record<string, number>;
  skillLevelMap?: Record<string, number>;
  equipList?: RawEquip[];
  fetterInfo?: { expLevel?: number };
}
export interface RawEnkaResponse {
  playerInfo?: {
    nickname?: string;
    level?: number;
    signature?: string;
    worldLevel?: number;
    finishAchievementNum?: number;
    towerFloorIndex?: number;
    towerLevelIndex?: number;
  };
  avatarInfoList?: RawAvatar[];
  ttl?: number;
}

/* ---------- Label dan format ---------- */

const PROP_LABEL: Record<string, string> = {
  FIGHT_PROP_BASE_ATTACK: "Base ATK",
  FIGHT_PROP_HP: "HP",
  FIGHT_PROP_ATTACK: "ATK",
  FIGHT_PROP_DEFENSE: "DEF",
  FIGHT_PROP_HP_PERCENT: "HP%",
  FIGHT_PROP_ATTACK_PERCENT: "ATK%",
  FIGHT_PROP_DEFENSE_PERCENT: "DEF%",
  FIGHT_PROP_CRITICAL: "CRIT Rate",
  FIGHT_PROP_CRITICAL_HURT: "CRIT DMG",
  FIGHT_PROP_CHARGE_EFFICIENCY: "Energy Recharge",
  FIGHT_PROP_HEAL_ADD: "Healing Bonus",
  FIGHT_PROP_ELEMENT_MASTERY: "Elemental Mastery",
  FIGHT_PROP_PHYSICAL_ADD_HURT: "Physical DMG Bonus",
  FIGHT_PROP_FIRE_ADD_HURT: "Pyro DMG Bonus",
  FIGHT_PROP_ELEC_ADD_HURT: "Electro DMG Bonus",
  FIGHT_PROP_WATER_ADD_HURT: "Hydro DMG Bonus",
  FIGHT_PROP_WIND_ADD_HURT: "Anemo DMG Bonus",
  FIGHT_PROP_ICE_ADD_HURT: "Cryo DMG Bonus",
  FIGHT_PROP_ROCK_ADD_HURT: "Geo DMG Bonus",
  FIGHT_PROP_GRASS_ADD_HURT: "Dendro DMG Bonus",
};

// Stat artefak dan senjata yang nilainya berupa persen
const PERCENT_PROPS = new Set([
  "FIGHT_PROP_HP_PERCENT",
  "FIGHT_PROP_ATTACK_PERCENT",
  "FIGHT_PROP_DEFENSE_PERCENT",
  "FIGHT_PROP_CRITICAL",
  "FIGHT_PROP_CRITICAL_HURT",
  "FIGHT_PROP_CHARGE_EFFICIENCY",
  "FIGHT_PROP_HEAL_ADD",
  "FIGHT_PROP_PHYSICAL_ADD_HURT",
  "FIGHT_PROP_FIRE_ADD_HURT",
  "FIGHT_PROP_ELEC_ADD_HURT",
  "FIGHT_PROP_WATER_ADD_HURT",
  "FIGHT_PROP_WIND_ADD_HURT",
  "FIGHT_PROP_ICE_ADD_HURT",
  "FIGHT_PROP_ROCK_ADD_HURT",
  "FIGHT_PROP_GRASS_ADD_HURT",
]);

const SLOT: Record<string, { index: number; label: string }> = {
  EQUIP_BRACER: { index: 0, label: "Flower" },
  EQUIP_NECKLACE: { index: 1, label: "Plume" },
  EQUIP_SHOES: { index: 2, label: "Sands" },
  EQUIP_RING: { index: 3, label: "Goblet" },
  EQUIP_DRESS: { index: 4, label: "Circlet" },
};

const DMG_BONUS: [number, string][] = [
  [30, "Physical"],
  [40, "Pyro"],
  [41, "Electro"],
  [42, "Hydro"],
  [43, "Dendro"],
  [44, "Anemo"],
  [45, "Geo"],
  [46, "Cryo"],
];

const int = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (n: number) => `${n.toFixed(1)}%`;

// Nilai stat artefak/senjata dari API sudah dalam satuan yang benar (46.6 berarti 46,6%)
function statLine(propId: string, value: number): StatLine {
  return {
    label: PROP_LABEL[propId] ?? propId.replace("FIGHT_PROP_", ""),
    value: PERCENT_PROPS.has(propId) ? pct(value) : int(value),
  };
}

function readStat(s: RawStat | undefined, mainKey: boolean): StatLine | null {
  if (!s) return null;
  const id = mainKey ? s.mainPropId : (s.appendPropId ?? s.appendPropID);
  const value = s.statValue ?? s.propValue;
  if (!id || typeof value !== "number") return null;
  return statLine(id, value);
}

/* ---------- Pengolahan ---------- */

function buildStats(fp: Record<string, number>): StatLine[] {
  const g = (k: number) => Number(fp[String(k)] ?? 0);

  const stats: StatLine[] = [
    { label: "HP", value: int(g(2000)) },
    { label: "ATK", value: int(g(2001)) },
    { label: "DEF", value: int(g(2002)) },
    { label: "Elemental Mastery", value: int(g(28)) },
    // nilai rate di fightPropMap berupa pecahan (0.5 = 50%)
    { label: "CRIT Rate", value: pct(g(20) * 100) },
    { label: "CRIT DMG", value: pct(g(22) * 100) },
    { label: "Energy Recharge", value: pct(g(23) * 100) },
  ];

  if (g(26) > 0) stats.push({ label: "Healing Bonus", value: pct(g(26) * 100) });

  const best = DMG_BONUS.map(([id, name]) => ({ name, v: g(id) })).sort(
    (a, b) => b.v - a.v,
  )[0];
  if (best && best.v > 0) {
    stats.push({ label: `${best.name} DMG Bonus`, value: pct(best.v * 100) });
  }
  return stats;
}

function buildCharacter(a: RawAvatar): ShowcaseCharacter | null {
  if (!a.avatarId) return null;

  const entry =
    DATA.characters[`${a.avatarId}-${a.skillDepotId}`] ??
    DATA.characters[String(a.avatarId)];

  let weapon: ShowcaseWeapon | null = null;
  const artifacts: ShowcaseArtifact[] = [];

  for (const eq of a.equipList ?? []) {
    const flat = eq.flat;
    if (!flat) continue;

    if (flat.itemType === "ITEM_WEAPON") {
      const stats = flat.weaponStats ?? [];
      const baseAtk = stats.find(
        (s) => (s.appendPropId ?? s.appendPropID) === "FIGHT_PROP_BASE_ATTACK",
      );
      const subRaw = stats.find(
        (s) => (s.appendPropId ?? s.appendPropID) !== "FIGHT_PROP_BASE_ATTACK",
      );
      const affix = Object.values(eq.weapon?.affixMap ?? {})[0];
      const info = DATA.weapons[String(eq.itemId)];

      weapon = {
        name: info?.name ?? `Weapon #${eq.itemId}`,
        icon: flat.icon ?? "",
        rarity: flat.rankLevel ?? info?.rarity ?? 4,
        level: eq.weapon?.level ?? 1,
        refinement: (affix ?? 0) + 1,
        baseAtk: baseAtk ? int(baseAtk.statValue ?? baseAtk.propValue ?? 0) : null,
        sub: readStat(subRaw, false),
      };
    }

    if (flat.itemType === "ITEM_RELIQUARY") {
      const slot = SLOT[flat.equipType ?? ""];
      const main = readStat(flat.reliquaryMainstat, true);
      if (!slot || !main) continue;

      const setId = /UI_RelicIcon_(\d+)_/.exec(flat.icon ?? "")?.[1];
      artifacts.push({
        slot: slot.index,
        slotLabel: slot.label,
        setName: (setId && DATA.sets[setId]) || "Unknown set",
        icon: flat.icon ?? "",
        rarity: flat.rankLevel ?? 5,
        // API memberi level 1-21; level artefak sebenarnya adalah 0-20
        level: Math.max((eq.reliquary?.level ?? 1) - 1, 0),
        main,
        subs: (flat.reliquarySubstats ?? [])
          .map((s) => readStat(s, false))
          .filter((s): s is StatLine => s !== null),
      });
    }
  }

  artifacts.sort((x, y) => x.slot - y.slot);

  const counts = new Map<string, number>();
  artifacts.forEach((r) => counts.set(r.setName, (counts.get(r.setName) ?? 0) + 1));
  const sets = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([name, pieces]) => ({ name, pieces }))
    .sort((x, y) => y.pieces - x.pieces);

  const talents =
    entry?.skillOrder && a.skillLevelMap
      ? entry.skillOrder
          .map((id) => a.skillLevelMap?.[String(id)])
          .filter((n): n is number => typeof n === "number")
      : null;

  return {
    id: a.avatarId,
    name: entry?.name ?? `Karakter #${a.avatarId}`,
    element: entry?.element ?? null,
    icon: entry?.icon ?? null,
    level: Number(a.propMap?.["4001"]?.val ?? 1),
    constellation: a.talentIdList?.length ?? 0,
    friendship: a.fetterInfo?.expLevel ?? null,
    talents: talents && talents.length === 3 ? talents : null,
    stats: buildStats(a.fightPropMap ?? {}),
    weapon,
    artifacts,
    sets,
  };
}

export function normalizeEnka(uid: string, raw: RawEnkaResponse): ShowcaseProfile {
  const p = raw.playerInfo ?? {};

  return {
    uid,
    nickname: p.nickname ?? "Tanpa nama",
    level: p.level ?? null,
    worldLevel: p.worldLevel ?? null,
    signature: p.signature || null,
    achievements: p.finishAchievementNum ?? null,
    abyss:
      p.towerFloorIndex != null
        ? `${p.towerFloorIndex}-${p.towerLevelIndex ?? 0}`
        : null,
    ttl: raw.ttl ?? 60,
    characters: (raw.avatarInfoList ?? [])
      .map(buildCharacter)
      .filter((c): c is ShowcaseCharacter => c !== null),
  };
}