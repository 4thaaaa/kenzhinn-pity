import { CDNS } from "./icons";

export type Ctx = CanvasRenderingContext2D;

// Lingkungan untuk menggambar kartu. Di browser diisi oleh browserEnv(),
// jadi kode penggambaran tidak bergantung langsung pada DOM.
export interface CardEnv {
  createCanvas(width: number, height: number): HTMLCanvasElement;
  loadImage(urls: string[]): Promise<CanvasImageSource | null>;
  fonts: { display: string; body: string };
}

/* ---------- Lingkungan browser ---------- */

function tryLoad(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function browserEnv(): Promise<CardEnv> {
  const css = getComputedStyle(document.documentElement);
  const pick = (name: string) => {
    const v = css.getPropertyValue(name).trim();
    return v ? `${v}, sans-serif` : "sans-serif";
  };
  const fonts = { display: pick("--font-bricolage"), body: pick("--font-figtree") };

  // pastikan font sudah termuat sebelum menggambar teks
  try {
    await Promise.all([
      document.fonts.load(`700 40px ${fonts.display}`),
      document.fonts.load(`500 24px ${fonts.body}`),
    ]);
  } catch {
    // lanjut dengan font cadangan
  }

  return {
    fonts,
    createCanvas(width, height) {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      return c;
    },
    // Gambar dari CDN lewat /api/img (satu origin) supaya kanvas tidak "tercemar"
    // dan bisa diekspor. Mencoba URL satu per satu sampai ada yang berhasil.
    async loadImage(urls) {
      for (const url of urls) {
        const src = url.startsWith("/") ? url : `/api/img?u=${encodeURIComponent(url)}`;
        const img = await tryLoad(src);
        if (img) return img;
      }
      return null;
    },
  };
}

export function cdnUrls(...icons: (string | null | undefined)[]): string[] {
  return icons
    .filter((i): i is string => Boolean(i))
    .flatMap((icon) => CDNS.map((base) => `${base}${icon}.png`));
}

export function fileSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "gambar"
  );
}

/* ---------- Simpan kanvas sebagai file ---------- */

export function saveCanvas(
  canvas: HTMLCanvasElement,
  filename: string,
  format: "png" | "jpg",
): Promise<void> {
  const mime = format === "png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal membuat gambar. Coba lagi."));
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        resolve();
      },
      mime,
      0.92,
    );
  });
}

/* ---------- Alat menggambar ---------- */

export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function rrectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function fillRR(
  ctx: Ctx, x: number, y: number, w: number, h: number, r: number,
  fill: string | CanvasGradient,
) {
  rrectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRR(
  ctx: Ctx, x: number, y: number, w: number, h: number, r: number,
  color: string, width = 1.5,
) {
  rrectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

// Panel kaca: isi putih tipis dan garis tepi halus
export function glassPanel(ctx: Ctx, x: number, y: number, w: number, h: number, r = 28) {
  fillRR(ctx, x, y, w, h, r, "rgba(255, 255, 255, 0.07)");
  strokeRR(ctx, x, y, w, h, r, "rgba(255, 255, 255, 0.16)");
}

export type Align = "left" | "center" | "right";

export function drawText(
  ctx: Ctx, str: string, x: number, y: number,
  font: string, color: string, align: Align = "left",
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
}

// Kecilkan ukuran font sampai teks muat di lebar tertentu
export function fitSize(
  ctx: Ctx, str: string, maxWidth: number,
  fontOf: (size: number) => string, start: number, min: number,
): number {
  let size = start;
  while (size > min) {
    ctx.font = fontOf(size);
    if (ctx.measureText(str).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

export function ellipsize(ctx: Ctx, str: string, maxWidth: number, font: string): string {
  ctx.font = font;
  if (ctx.measureText(str).width <= maxWidth) return str;
  let s = str;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

export function textWidth(ctx: Ctx, str: string, font: string): number {
  ctx.font = font;
  return ctx.measureText(str).width;
}

// Pil kecil berisi teks; mengembalikan lebar pil
export function chip(
  ctx: Ctx, x: number, y: number, str: string, font: string,
  bg: string, fg: string, padX = 16, height = 38,
): number {
  const w = textWidth(ctx, str, font) + padX * 2;
  fillRR(ctx, x, y, w, height, height / 2, bg);
  drawText(ctx, str, x + padX, y + height / 2 + 7, font, fg);
  return w;
}

function dims(img: CanvasImageSource) {
  const i = img as { naturalWidth?: number; naturalHeight?: number; width: number; height: number };
  return { w: i.naturalWidth || i.width, h: i.naturalHeight || i.height };
}

// Gambar memenuhi kotak (sisi dipotong). focusY 0 = rata atas, 1 = rata bawah.
export function drawCover(
  ctx: Ctx, img: CanvasImageSource, x: number, y: number, w: number, h: number,
  focusY = 0.5, zoom = 1,
) {
  const { w: iw, h: ih } = dims(img);
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * focusY, dw, dh);
}

// Gambar utuh di dalam kotak, di tengah
export function drawContain(
  ctx: Ctx, img: CanvasImageSource, x: number, y: number, w: number, h: number,
) {
  const { w: iw, h: ih } = dims(img);
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// Kilau bintang empat sudut
export function sparkle(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glow(ctx: Ctx, cx: number, cy: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

// Latar malam berbintang dengan cahaya berwarna sesuai aksen.
// `sparkles` berisi [x, y, radius] kilau emas; taruh di margin supaya tidak menimpa teks.
export function paintBackground(
  ctx: Ctx, w: number, h: number, accent: string,
  sparkles: [number, number, number][] = [],
) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#12163a");
  g.addColorStop(0.55, "#1b1d4a");
  g.addColorStop(1, "#2a1f4e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  glow(ctx, w * 0.12, h * 0.08, w * 0.55, accent, 0.34);
  glow(ctx, w * 0.96, h * 0.96, w * 0.5, "#f5b942", 0.18);
  glow(ctx, w * 0.9, h * 0.08, w * 0.3, "#f472b6", 0.1);

  const rnd = mulberry32(7);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 0.6 + rnd() * 1.4;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + rnd() * 0.35})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y, r] of sparkles) sparkle(ctx, x, y, r, "rgba(245, 185, 66, 0.75)");
}