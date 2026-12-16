"use client";

import { ReactNode, useState } from "react";
import { CDNS } from "@/lib/icons";

// Menampilkan gambar UI game. Mencoba tiap nama file di tiap CDN secara berurutan.
// Kalau semuanya gagal: `fallback` berupa teks -> huruf pertama, berupa elemen -> elemen itu.
export default function UiImage({
  icons,
  fallback,
  className = "",
  fit = "cover",
}: {
  icons: (string | null | undefined)[];
  fallback: ReactNode;
  className?: string;
  fit?: "cover" | "contain";
}) {
  const urls = icons
    .filter((i): i is string => Boolean(i))
    .flatMap((icon) => CDNS.map((base) => `${base}${icon}.png`));

  const [index, setIndex] = useState(0);
  const src = urls[index];

  if (!src) {
    if (typeof fallback !== "string") return <>{fallback}</>;
    return (
      <span
        aria-hidden
        className={`grid place-items-center font-bold text-slate ${className}`}
      >
        {fallback.charAt(0)}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt=""
      loading="lazy"
      onError={() => setIndex((i) => i + 1)}
      className={`${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
    />
  );
}