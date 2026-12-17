import type { ShowcaseCharacter, ShowcaseProfile } from "./enka";
import {
  CardEnv, Ctx, cdnUrls, chip, drawContain, drawCover, drawText, ellipsize,
  fillRR, fitSize, glassPanel, paintBackground, rrectPath, strokeRR, textWidth, withAlpha,
} from "./card-kit";

const W = 1600;
const H = 900;

const ACCENT: Record<string, string> = {
  Pyro: "#f97362",
  Hydro: "#4aa8ff",
  Anemo: "#3dd6b0",
  Electro: "#a77bff",
  Dendro: "#8fd14f",
  Cryo: "#6fd8f0",
  Geo: "#f2b84b",
};
const DEFAULT_ACCENT = "#818cf8";

const GOLD = "#f5b942";
const MUTED = "rgba(255, 255, 255, 0.68)";
const FAINT = "rgba(255, 255, 255, 0.12)";
const TALENT_LABELS = ["Normal", "Skill", "Burst"];
const SLOT_NAMES = ["Flower", "Plume", "Sands", "Goblet", "Circlet"];

// Nama stat dipendekkan supaya muat di kartu artefak
function shortLabel(label: string): string {
  if (label === "Elemental Mastery") return "EM";
  if (label === "Energy Recharge") return "ER";
  if (label === "Healing Bonus") return "Healing";
  return label.replace(" DMG Bonus", " DMG");
}

// Crit Value artefak = CRIT Rate x 2 + CRIT DMG (stat utama dan substat)
export function critValue(c: ShowcaseCharacter): number {
  let cv = 0;
  for (const a of c.artifacts) {
    for (const s of [a.main, ...a.subs]) {
      const v = parseFloat(s.value);
      if (Number.isNaN(v)) continue;
      if (s.label === "CRIT Rate") cv += v * 2;
      if (s.label === "CRIT DMG") cv += v;
    }
  }
  return cv;
}

export async function renderShowcaseCard(
  env: CardEnv,
  profile: ShowcaseProfile,
  c: ShowcaseCharacter,
): Promise<HTMLCanvasElement> {
  const canvas = env.createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak mendukung pembuatan gambar.");

  const F = env.fonts;
  const D = (size: number, weight = 700) => `${weight} ${size}px ${F.display}`;
  const B = (size: number, weight = 500) => `${weight} ${size}px ${F.body}`;
  const accent = ACCENT[c.element ?? ""] ?? DEFAULT_ACCENT;

  // Muat semua gambar secara paralel
  const splash = c.icon?.replace("UI_AvatarIcon_", "UI_Gacha_AvatarImg_");
  const [splashImg, iconImg, weaponImg, ...artifactImgs] = await Promise.all([
    env.loadImage(cdnUrls(splash)),
    env.loadImage(cdnUrls(c.icon)),
    c.weapon ? env.loadImage(cdnUrls(c.weapon.icon)) : Promise.resolve(null),
    ...c.artifacts.map((a) => env.loadImage(cdnUrls(a.icon))),
  ]);

  // kilau emas hanya di margin luar panel
  paintBackground(ctx, W, H, accent, [
    [20, 130, 10], [20, 640, 8], [1580, 220, 10], [1580, 700, 8],
    [420, 18, 9], [1240, 18, 8], [1500, 884, 9], [90, 884, 8],
  ]);

  drawCharacterPanel(ctx, env, c, accent, splashImg, iconImg);
  drawStatsPanel(ctx, D, B, c, accent);
  if (c.weapon) drawWeaponPanel(ctx, D, B, c, weaponImg);
  drawCritPanel(ctx, D, B, c);

  // Artefak per slot (5 kotak, slot kosong digambar samar)
  const bySlot = new Map(c.artifacts.map((a, i) => [a.slot, { a, img: artifactImgs[i] }]));
  for (let slot = 0; slot < 5; slot++) {
    const y = 40 + slot * (152 + 15);
    const entry = bySlot.get(slot);
    if (entry) drawArtifact(ctx, D, B, entry.a, entry.img, 1000, y, 560, 152);
    else drawEmptySlot(ctx, B, SLOT_NAMES[slot], 1000, y, 560, 152);
  }

  const footer = [profile.nickname, `UID ${profile.uid}`, "Catatan wish"].join("  ·  ");
  drawText(ctx, footer, W / 2, 886, B(20), "rgba(255, 255, 255, 0.5)", "center");

  return canvas;
}

/* ---------- Panel kiri: karakter ---------- */

function drawCharacterPanel(
  ctx: Ctx, env: CardEnv, c: ShowcaseCharacter, accent: string,
  splashImg: CanvasImageSource | null, iconImg: CanvasImageSource | null,
) {
  const F = env.fonts;
  const D = (size: number, weight = 700) => `${weight} ${size}px ${F.display}`;
  const B = (size: number, weight = 500) => `${weight} ${size}px ${F.body}`;
  const x = 40, y = 40, w = 500, h = 820;

  ctx.save();
  rrectPath(ctx, x, y, w, h, 36);
  ctx.clip();

  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, withAlpha(accent, 0.75));
  bg.addColorStop(0.55, withAlpha(accent, 0.3));
  bg.addColorStop(1, "#171a42");
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  if (splashImg) {
    drawCover(ctx, splashImg, x, y, w, h, 0.08, 1.1);
  } else if (iconImg) {
    drawContain(ctx, iconImg, x + 100, y + 140, 300, 300);
  } else {
    drawText(ctx, c.name.charAt(0), x + w / 2, y + 360, D(220), "rgba(255,255,255,0.35)", "center");
  }

  // Gradasi gelap di bawah supaya teks terbaca
  const scrim = ctx.createLinearGradient(0, y + h * 0.4, 0, y + h);
  scrim.addColorStop(0, "rgba(10, 12, 35, 0)");
  scrim.addColorStop(0.55, "rgba(10, 12, 35, 0.75)");
  scrim.addColorStop(1, "rgba(10, 12, 35, 0.95)");
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  strokeRR(ctx, x, y, w, h, 36, "rgba(255, 255, 255, 0.22)", 2);

  const px = x + 32;

  // Chip elemen, level, friendship
  let cx = px;
  const chipY = 585;
  if (c.element) cx += chip(ctx, cx, chipY, c.element, B(22, 600), withAlpha(accent, 0.95), "#10132f") + 10;
  cx += chip(ctx, cx, chipY, `Lv ${c.level}`, B(22, 600), "rgba(255,255,255,0.2)", "#ffffff") + 10;
  if (c.friendship) chip(ctx, cx, chipY, `Friendship ${c.friendship}`, B(22, 600), "rgba(255,255,255,0.2)", "#ffffff");

  // Nama
  const size = fitSize(ctx, c.name, w - 64, (s) => D(s), 64, 34);
  drawText(ctx, ellipsize(ctx, c.name, w - 64, D(size)), px, 676, D(size), "#ffffff");

  // Constellation
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(px + 9 + i * 26, 714, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < c.constellation ? "#ffffff" : "rgba(255,255,255,0.28)";
    ctx.fill();
  }
  drawText(ctx, `C${c.constellation}`, px + 6 * 26 + 6, 722, B(24, 600), "#ffffff");

  // Talenta
  if (c.talents) {
    const gap = 14;
    const bw = Math.floor((w - 64 - gap * 2) / 3);
    c.talents.forEach((lv, i) => {
      const bx = px + i * (bw + gap);
      fillRR(ctx, bx, 748, bw, 84, 20, "rgba(255,255,255,0.14)");
      drawText(ctx, TALENT_LABELS[i] ?? "", bx + bw / 2, 778, B(18), "rgba(255,255,255,0.8)", "center");
      drawText(ctx, String(lv), bx + bw / 2, 820, D(38), "#ffffff", "center");
    });
  }
}

/* ---------- Panel tengah ---------- */

function drawStatsPanel(
  ctx: Ctx, D: (s: number, w?: number) => string, B: (s: number, w?: number) => string,
  c: ShowcaseCharacter, accent: string,
) {
  const x = 560, y = 40, w = 420, h = 530;
  glassPanel(ctx, x, y, w, h);
  drawText(ctx, "Stat", x + 28, y + 52, D(30), "#ffffff");

  const rows = c.stats.slice(0, 9);
  const step = Math.min(56, (h - 100) / Math.max(rows.length, 1));
  rows.forEach((s, i) => {
    const ry = y + 86 + i * step;
    const crit = s.label === "CRIT Rate" || s.label === "CRIT DMG";
    if (i > 0) {
      ctx.fillStyle = FAINT;
      ctx.fillRect(x + 28, ry, w - 56, 1);
    }
    const base = ry + step / 2 + 10;
    drawText(ctx, s.label, x + 28, base, B(24), MUTED);
    drawText(ctx, s.value, x + w - 28, base + 1, D(30), crit ? accent : "#ffffff", "right");
  });
}

function drawWeaponPanel(
  ctx: Ctx, D: (s: number, w?: number) => string, B: (s: number, w?: number) => string,
  c: ShowcaseCharacter, img: CanvasImageSource | null,
) {
  const wp = c.weapon;
  if (!wp) return;
  const x = 560, y = 586, w = 420, h = 160;
  glassPanel(ctx, x, y, w, h);

  fillRR(ctx, x + 24, y + 24, 112, 112, 22, "rgba(255,255,255,0.1)");
  if (img) drawContain(ctx, img, x + 28, y + 28, 104, 104);
  else drawText(ctx, wp.name.charAt(0), x + 80, y + 96, D(48), "rgba(255,255,255,0.5)", "center");

  const tx = x + 156;
  const tw = w - 156 - 24;
  const size = fitSize(ctx, wp.name, tw, (s) => D(s), 28, 18);
  drawText(ctx, wp.name, tx, y + 52, D(size), "#ffffff");
  drawText(ctx, `Lv ${wp.level}  ·  R${wp.refinement}`, tx, y + 84, B(22), MUTED);
  if (wp.baseAtk) drawText(ctx, `ATK ${wp.baseAtk}`, tx, y + 116, B(22, 600), "#ffffff");
  if (wp.sub) {
    const line = ellipsize(ctx, `${wp.sub.label} ${wp.sub.value}`, tw, B(20));
    drawText(ctx, line, tx, y + 144, B(20), MUTED);
  }
}

function drawCritPanel(
  ctx: Ctx, D: (s: number, w?: number) => string, B: (s: number, w?: number) => string,
  c: ShowcaseCharacter,
) {
  const x = 560, y = 762, w = 420, h = 98;
  glassPanel(ctx, x, y, w, h);
  drawText(ctx, "Crit Value", x + 28, y + 38, B(22, 600), MUTED);
  drawText(ctx, critValue(c).toFixed(1), x + 28, y + 82, D(46), GOLD);
  drawText(ctx, "CRIT Rate × 2 + CRIT DMG", x + w - 28, y + 82, B(18), "rgba(255,255,255,0.5)", "right");
}

/* ---------- Panel kanan: artefak ---------- */

function drawArtifact(
  ctx: Ctx, D: (s: number, w?: number) => string, B: (s: number, w?: number) => string,
  a: ShowcaseCharacter["artifacts"][number], img: CanvasImageSource | null,
  x: number, y: number, w: number, h: number,
) {
  const five = a.rarity >= 5;
  const tint = five ? "245, 185, 66" : "167, 139, 250";

  fillRR(ctx, x, y, w, h, 28, `rgba(${tint}, 0.12)`);
  strokeRR(ctx, x, y, w, h, 28, `rgba(${tint}, 0.4)`);

  fillRR(ctx, x + 20, y + 21, 110, 110, 22, "rgba(255,255,255,0.1)");
  if (img) drawContain(ctx, img, x + 24, y + 25, 102, 102);
  else drawText(ctx, a.slotLabel.charAt(0), x + 75, y + 90, D(44), "rgba(255,255,255,0.5)", "center");

  const tx = x + 152;
  const right = x + w - 24;

  // Baris atas: slot dan set, serta level
  const level = `+${a.level}`;
  const levelW = textWidth(ctx, level, B(20, 700)) + 20;
  fillRR(ctx, right - levelW, y + 14, levelW, 30, 15, "rgba(255,255,255,0.18)");
  drawText(ctx, level, right - levelW / 2, y + 36, B(20, 700), "#ffffff", "center");
  const head = ellipsize(ctx, `${a.slotLabel} · ${a.setName}`, right - levelW - 12 - tx, B(19));
  drawText(ctx, head, tx, y + 36, B(19), MUTED);

  // Stat utama
  drawText(ctx, shortLabel(a.main.label), tx, y + 76, B(24, 600), "#ffffff");
  drawText(ctx, a.main.value, right, y + 80, D(40), GOLD, "right");

  // Substat 2 x 2
  const colW = (right - tx - 20) / 2;
  a.subs.slice(0, 4).forEach((s, i) => {
    const sx = tx + (i % 2) * (colW + 20);
    const sy = y + 108 + Math.floor(i / 2) * 30;
    drawText(ctx, shortLabel(s.label), sx, sy, B(20), MUTED);
    drawText(ctx, s.value, sx + colW, sy, B(20, 700), "#ffffff", "right");
  });
}

function drawEmptySlot(
  ctx: Ctx, B: (s: number, w?: number) => string, label: string,
  x: number, y: number, w: number, h: number,
) {
  fillRR(ctx, x, y, w, h, 28, "rgba(255,255,255,0.04)");
  strokeRR(ctx, x, y, w, h, 28, "rgba(255,255,255,0.12)");
  drawText(ctx, `${label} kosong`, x + w / 2, y + h / 2 + 7, B(22), "rgba(255,255,255,0.35)", "center");
}