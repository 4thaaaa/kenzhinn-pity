export type BannerType = "character" | "weapon" | "standard" | "chronicled";

export interface Pull {
  id: string;
  banner: BannerType;
  name: string;
  rarity: 3 | 4 | 5;
  time: string;
  isFeatured?: boolean;
  type?: "character" | "weapon"; 
}

export interface BannerConfig {
  hardPity5: number;
  softPity5: number;
  hardPity4: number;
  hasGuarantee: boolean;
}

export interface FiveStarRecord {
  pull: Pull;
  pityAtPull: number;
  won5050: boolean | null;
  isGuaranteed: boolean;
}

export interface PityResult {
  currentPity5: number;
  currentPity4: number;
  guaranteed: boolean;
  fiveStars: FiveStarRecord[];
  totalPulls: number;
}