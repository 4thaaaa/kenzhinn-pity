import { BannerConfig, BannerType } from "./types";

export const BANNER_CONFIG: Record<BannerType, BannerConfig> = {
  character: { hardPity5: 90, softPity5: 74, hardPity4: 10, hasGuarantee: true },
  weapon:    { hardPity5: 80, softPity5: 63, hardPity4: 10, hasGuarantee: true },
  standard:  { hardPity5: 90, softPity5: 74, hardPity4: 10, hasGuarantee: false },
  chronicled: { hardPity5: 90, softPity5: 74, hardPity4: 10, hasGuarantee: false },
};