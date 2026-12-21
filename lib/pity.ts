import { Pull, PityResult, BannerType } from "./types";
import { BANNER_CONFIG } from "./banners";
import { compareIds } from "./gacha";
import { isFeaturedPull } from "./featured";

function comparePulls(a: Pull, b: Pull): number {
  const t = new Date(a.time).getTime() - new Date(b.time).getTime();
  return t !== 0 ? t : compareIds(a.id, b.id);
}

export function calculatePity(allPulls: Pull[], banner: BannerType): PityResult {
  const config = BANNER_CONFIG[banner];

  const pulls = allPulls
    .filter((p) => p.banner === banner)
    .sort(comparePulls);

  let pity5 = 0;
  let pity4 = 0;
  let guaranteed = false;
  const fiveStars: PityResult["fiveStars"] = [];

  for (const pull of pulls) {
    pity5++;
    pity4++;

    if (pull.rarity === 5) {
      let won5050: boolean | null = null;
      let isGuaranteed = false;

      if (config.hasGuarantee) {
        if (guaranteed) {
          isGuaranteed = true;
          guaranteed = false;
        } else {
          won5050 = isFeaturedPull(pull);
          guaranteed = !won5050;
        }
      }

      fiveStars.push({ pull, pityAtPull: pity5, won5050, isGuaranteed });
      pity5 = 0;
    } else if (pull.rarity === 4) {
      pity4 = 0;
    }
  }

  return {
    currentPity5: pity5,
    currentPity4: pity4,
    guaranteed,
    fiveStars,
    totalPulls: pulls.length,
  };
}
export interface AnnotatedPull {
  pull: Pull;
  pity: number | null; // hanya untuk 5★ dan 4★
  won5050: boolean | null;
  isGuaranteed: boolean;
}

// Mengembalikan semua pull satu banner, terbaru di atas, lengkap dengan pity per pull
export function annotatePulls(allPulls: Pull[], banner: BannerType): AnnotatedPull[] {
  const config = BANNER_CONFIG[banner];

  const pulls = allPulls
    .filter((p) => p.banner === banner)
    .sort(comparePulls);

  let pity5 = 0;
  let pity4 = 0;
  let guaranteed = false;
  const result: AnnotatedPull[] = [];

  for (const pull of pulls) {
    pity5++;
    pity4++;

    let pity: number | null = null;
    let won5050: boolean | null = null;
    let isGuaranteed = false;

    if (pull.rarity === 5) {
      pity = pity5;
      if (config.hasGuarantee) {
        if (guaranteed) {
          isGuaranteed = true;
          guaranteed = false;
        } else {
          won5050 = isFeaturedPull(pull);
          guaranteed = !won5050;
        }
      }
      pity5 = 0;
    } else if (pull.rarity === 4) {
      pity = pity4;
      pity4 = 0;
    }

    result.push({ pull, pity, won5050, isGuaranteed });
  }

  return result.reverse();
}

// Apakah pull ini karakter? 3★ pasti senjata.
// Kalau `type` tidak diisi, 4★ dan 5★ dianggap karakter.
export function isCharacter(p: Pull): boolean {
  if (p.type) return p.type === "character";
  return p.rarity !== 3;
}