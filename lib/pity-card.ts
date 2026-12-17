import type { BannerType, Pull } from "./types";
import { BANNER_CONFIG } from "./banners";
import { calculatePity } from "./pity";
import {
  CardEnv, chip, drawText, ellipsize, fillRR, fitSize, glassPanel, paintBackground,
  sparkle, textWidth,
} from "./card-kit";

const W = 1200;
const H = 960;

const BANNERS: { id: BannerType; label: string; dot: string }[] = [
  { id: "character", label: "Character Event Wish", dot: "#fb7185" },
  { id: "weapon", label: "Weapon Event Wish", dot: "#3b82f6" },
  { id: "standard", label: "Standard Wish", dot: "#34d399" },
  { id: "chronicled", label: "Chronicled Wish", dot: "#fbbf24" },
];

const GOLD = "#f5b942";
const MUTED = "rgba(255, 255, 255, 0.68)";

export async function renderPityCard(
  env: CardEnv,
  pulls: Pull[],
  now: Date = new Date(),
): Promise<HTMLCanvasElement> {
  const canvas = env.createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak mendukung pembuatan gambar.");

  const F = env.fonts;
  const D = (size: number, weight = 700) => `${weight} ${size}px ${F.display}`;
  const B = (size: number, weight = 500) => `${weight} ${size}px ${F.body}`;

  // kilau emas hanya di margin luar panel
  paintBackground(ctx, W, H, "#818cf8", [
    [18, 300, 9], [1182, 420, 10], [18, 640, 8], [1182, 780, 9], [620, 30, 9], [1000, 934, 8],
  ]);

  const results = BANNERS.map((b) => ({ ...b, config: BANNER_CONFIG[b.id], r: calculatePity(pulls, b.id) }));
  const totalPulls = results.reduce((s, x) => s + x.r.totalPulls, 0);
  const fives = results.reduce((s, x) => s + x.r.fiveStars.length, 0);
  const pitySum = results.reduce((s, x) => s + x.r.fiveStars.reduce((a, f) => a + f.pityAtPull, 0), 0);
  const avg = fives ? (pitySum / fives).toFixed(1) : "-";

  /* Header */
  ctx.beginPath();
  ctx.arc(84, 90, 30, 0, Math.PI * 2);
  const badge = ctx.createLinearGradient(54, 60, 114, 120);
  badge.addColorStop(0, "#fcd34d");
  badge.addColorStop(1, "#f59e0b");
  ctx.fillStyle = badge;
  ctx.fill();
  sparkle(ctx, 84, 90, 17, "#ffffff");

  drawText(ctx, "Pity Tracker", 134, 92, D(54), "#ffffff");
  const date = now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  drawText(ctx, `Diperbarui ${date}`, 134, 132, B(24), MUTED);

  const stats = [
    { label: "Total pull", value: String(totalPulls) },
    { label: "Total 5★", value: String(fives) },
    { label: "Rata-rata pity", value: avg },
  ];
  stats.forEach((s, i) => {
    const bx = 700 + i * 160;
    glassPanel(ctx, bx, 50, 140, 100, 24);
    drawText(ctx, s.label, bx + 70, 82, B(18), MUTED, "center");
    drawText(ctx, s.value, bx + 70, 128, D(38), "#ffffff", "center");
  });

  /* Baris tiap banner */
  results.forEach((b, i) => {
    const x = 40;
    const y = 200 + i * (164 + 14);
    const w = 1120;
    const h = 164;
    const { hardPity5, softPity5, hardPity4 } = b.config;
    const pity = b.r.currentPity5;
    const nearHard = pity >= hardPity5 - 5;
    const inSoft = pity >= softPity5;

    glassPanel(ctx, x, y, w, h, 30);

    // Kiri: nama banner dan angka pity
    ctx.beginPath();
    ctx.arc(x + 36, y + 40, 8, 0, Math.PI * 2);
    ctx.fillStyle = b.dot;
    ctx.fill();
    const labelSize = fitSize(ctx, b.label, 300, (s) => D(s), 30, 22);
    drawText(ctx, b.label, x + 56, y + 48, D(labelSize), "#ffffff");
    drawText(ctx, `${b.r.totalPulls} pull`, x + 28, y + 80, B(20), MUTED);

    const numColor = nearHard ? "#fb7185" : inSoft ? GOLD : "#ffffff";
    const numStr = String(pity);
    drawText(ctx, numStr, x + 28, y + 144, D(80), numColor);
    const nw = textWidth(ctx, numStr, D(80));
    drawText(ctx, `/ ${hardPity5}`, x + 28 + nw + 10, y + 144, D(32, 600), MUTED);

    // Kanan: label, bar, keterangan, 5★ terakhir
    const rx = x + 390;
    const rw = w - 390 - 28;

    let cx = rx;
    if (b.config.hasGuarantee) {
      cx += chip(
        ctx, cx, y + 22, b.r.guaranteed ? "Guaranteed" : "50/50", B(20, 600),
        b.r.guaranteed ? "rgba(129, 140, 248, 0.35)" : "rgba(255,255,255,0.16)", "#ffffff", 14, 34,
      ) + 10;
    }
    chip(ctx, cx, y + 22, `Pity 4★ ${b.r.currentPity4}/${hardPity4}`, B(20, 600), "rgba(167, 139, 250, 0.3)", "#ffffff", 14, 34);

    // Bar pity
    fillRR(ctx, rx, y + 70, rw, 22, 11, "rgba(255,255,255,0.14)");
    const fillW = Math.max(Math.min(pity / hardPity5, 1) * rw, pity > 0 ? 22 : 0);
    if (fillW > 0) {
      const g = ctx.createLinearGradient(rx, 0, rx + rw, 0);
      if (nearHard) { g.addColorStop(0, "#fb7185"); g.addColorStop(1, "#f43f5e"); }
      else if (inSoft) { g.addColorStop(0, "#fcd34d"); g.addColorStop(1, "#f59e0b"); }
      else { g.addColorStop(0, "#60a5fa"); g.addColorStop(1, "#3b82f6"); }
      fillRR(ctx, rx, y + 70, fillW, 22, 11, g);
    }
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(rx + (softPity5 / hardPity5) * rw - 1, y + 64, 2, 34);

    drawText(
      ctx,
      `Soft pity mulai di pull ${softPity5}, hard pity dalam ${Math.max(hardPity5 - pity, 0)} pull lagi.`,
      rx, y + 124, B(20), MUTED,
    );

    const recent = [...b.r.fiveStars].reverse().slice(0, 3);
    const recentText = recent.length
      ? `5★ terakhir: ${recent.map((f) => `${f.pull.name} (${f.pityAtPull})`).join(", ")}`
      : "Belum dapat 5★ di banner ini.";
    drawText(ctx, ellipsize(ctx, recentText, rw, B(20, 600)), rx, y + 150, B(20, 600), "#ffffff");
  });

  drawText(ctx, "Catatan wish", W / 2, 934, B(20), "rgba(255, 255, 255, 0.5)", "center");
  return canvas;
}