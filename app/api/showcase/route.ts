import { NextResponse } from "next/server";
import { normalizeEnka, RawEnkaResponse, ShowcaseProfile } from "@/lib/enka";

// Enka meminta User-Agent khusus di setiap permintaan
const USER_AGENT =
  process.env.ENKA_USER_AGENT ?? "genshin-pity-tracker/1.0 (personal project)";

// Cache di memori server: Enka mengembalikan `ttl` (detik sampai data boleh diminta lagi)
const cache = new Map<string, { expires: number; data: ShowcaseProfile }>();

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

const ENKA_ERRORS: Record<number, [string, number]> = {
  400: ["Format UID tidak valid.", 400],
  404: ["Pemain dengan UID itu tidak ditemukan.", 404],
  424: [
    "Enka.Network belum bisa mengambil data (game sedang maintenance atau baru update). Coba lagi nanti.",
    502,
  ],
  429: ["Terlalu banyak permintaan ke Enka.Network. Tunggu beberapa menit.", 429],
  500: ["Enka.Network sedang bermasalah. Coba lagi nanti.", 502],
  503: ["Enka.Network sedang bermasalah. Coba lagi nanti.", 502],
};

export async function GET(req: Request) {
  const uid = new URL(req.url).searchParams.get("uid")?.trim() ?? "";
  if (!/^\d{9,10}$/.test(uid)) {
    return fail("UID harus berupa 9 atau 10 digit angka.", 400);
  }

  const hit = cache.get(uid);
  if (hit && hit.expires > Date.now()) return NextResponse.json(hit.data);

  let res: Response;
  try {
    res = await fetch(`https://enka.network/api/uid/${uid}`, {
      headers: { "User-Agent": USER_AGENT },
      cache: "no-store",
    });
  } catch {
    return fail("Gagal menghubungi Enka.Network. Coba lagi sebentar lagi.", 502);
  }

  if (!res.ok) {
    const [message, status] = ENKA_ERRORS[res.status] ?? [
      `Enka.Network mengembalikan status ${res.status}.`,
      502,
    ];
    return fail(message, status);
  }

  let data: ShowcaseProfile;
  try {
    data = normalizeEnka(uid, (await res.json()) as RawEnkaResponse);
  } catch {
    return fail("Data dari Enka.Network tidak bisa dibaca.", 502);
  }

  cache.set(uid, { expires: Date.now() + Math.max(data.ttl, 60) * 1000, data });
  return NextResponse.json(data);
}