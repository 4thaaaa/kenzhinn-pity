import { NextResponse } from "next/server";
import {
  GACHA_HOST,
  GACHA_TYPES,
  RawGachaItem,
  compareIds,
  toPull,
} from "@/lib/gacha";
import { Pull } from "@/lib/types";

export const maxDuration = 60; // berlaku kalau nanti di-deploy ke Vercel

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fail = (error: string, status: number, code?: string) =>
  NextResponse.json({ error, code }, { status });

export async function POST(req: Request) {
  let body: { url?: string; gachaType?: number; stopAtId?: string };
  try {
    body = await req.json();
  } catch {
    return fail("Permintaan tidak valid.", 400);
  }

  const { url, gachaType, stopAtId } = body;
  if (!url || !gachaType || !GACHA_TYPES.includes(gachaType)) {
    return fail("Link atau jenis banner tidak valid.", 400);
  }

  let source: URL;
  try {
    source = new URL(url.trim());
  } catch {
    return fail("Link tidak valid. Tempel link lengkap dari game.", 400);
  }
  if (!source.searchParams.get("authkey")) {
    return fail(
      "Link tidak berisi authkey. Pastikan link disalin dari halaman riwayat wish.",
      400,
    );
  }

  const region = source.searchParams.get("region") ?? "";
  const stopId = stopAtId && /^\d+$/.test(stopAtId) ? stopAtId : undefined;

  // Host selalu tetap. Dari link pengguna hanya parameter query yang dipakai.
  const api = new URL(`https://${GACHA_HOST}/gacha_info/api/getGachaLog`);
  source.searchParams.forEach((v, k) => api.searchParams.set(k, v));
  api.searchParams.set("lang", "en-us");
  api.searchParams.set("gacha_type", String(gachaType));
  api.searchParams.set("size", "20");

  const pulls: Pull[] = [];
  let endId = "0";

  for (let page = 1; page <= 200; page++) {
    api.searchParams.set("page", String(page));
    api.searchParams.set("end_id", endId);

    let json: {
      retcode: number;
      message: string;
      data?: { list?: RawGachaItem[] };
    };
    try {
      const res = await fetch(api, { cache: "no-store" });
      json = await res.json();
    } catch {
      return fail("Gagal menghubungi server HoYoverse. Coba lagi sebentar lagi.", 502);
    }

    if (json.retcode !== 0) {
      if (json.message === "authkey timeout") {
        return fail(
          "Link sudah kedaluwarsa. Buka lagi riwayat wish di game, lalu salin link yang baru.",
          401,
          "authkey_expired",
        );
      }
      // kode banner tertentu (misalnya Chronicled) bisa saja ditolak API: lewati saja
      if (gachaType === 500) return NextResponse.json({ pulls: [], skipped: true });
      return fail(`HoYoverse menolak permintaan: ${json.message}`, 502);
    }

    const list = json.data?.list ?? [];
    if (list.length === 0) break;

    let reachedKnown = false;
    for (const item of list) {
      if (stopId && compareIds(item.id, stopId) <= 0) {
        reachedKnown = true;
        break;
      }
      const pull = toPull(item, region);
      if (pull) pulls.push(pull);
    }
    if (reachedKnown) break;

    endId = list[list.length - 1].id;
    await sleep(800); // jangan terlalu cepat, supaya tidak kena batas permintaan
  }

  return NextResponse.json({ pulls });
}