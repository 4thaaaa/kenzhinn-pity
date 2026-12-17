// Proxy gambar UI game: browser meminta gambar lewat server kita (satu origin),
// sehingga bisa digambar ke kanvas dan diekspor jadi PNG/JPG tanpa terhalang CORS.
const ALLOWED = [
  { host: "enka.network", prefix: "/ui/" },
  { host: "gi.yatta.moe", prefix: "/assets/UI/" },
];

const MAX_BYTES = 8 * 1024 * 1024;

export async function GET(req: Request) {
  const target = new URL(req.url).searchParams.get("u");
  if (!target) return new Response("Parameter u wajib diisi.", { status: 400 });

  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return new Response("URL tidak valid.", { status: 400 });
  }

  // Hanya https, host dan folder yang diizinkan, nama file png biasa
  const rule = ALLOWED.find((a) => a.host === url.hostname);
  const file = rule ? url.pathname.slice(rule.prefix.length) : "";
  const valid =
    url.protocol === "https:" &&
    rule &&
    url.pathname.startsWith(rule.prefix) &&
    /^[A-Za-z0-9_-]+\.png$/.test(file) &&
    !url.search;
  if (!valid) return new Response("Sumber gambar tidak diizinkan.", { status: 400 });

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": "genshin-pity-tracker/1.0 (personal project)" },
    });
  } catch {
    return new Response("Gagal mengambil gambar.", { status: 502 });
  }
  if (!res.ok) return new Response("Gambar tidak ditemukan.", { status: 404 });

  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return new Response("Bukan gambar.", { status: 502 });

  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) return new Response("Gambar terlalu besar.", { status: 502 });

  return new Response(bytes, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=604800, immutable",
    },
  });
}