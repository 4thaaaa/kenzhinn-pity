"use client";

import { useState } from "react";
import { iconCandidates } from "@/lib/icons";

const FRAME = {
  5: "bg-amber-200 text-amber-900 ring-2 ring-amber-400/70",
  4: "bg-violet-200 text-violet-900 ring-2 ring-violet-300",
  3: "bg-slate-200 text-slate-700",
};

export default function WishIcon({
  name,
  rarity,
}: {
  name: string;
  rarity: 3 | 4 | 5;
}) {
  const candidates = iconCandidates(name);
  const [index, setIndex] = useState(0);
  const src = candidates[index]; // undefined kalau semua sumber gagal

  return (
    <div
      className={`grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl ${FRAME[rarity]}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          onError={() => setIndex((i) => i + 1)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden className="text-xl font-bold">
          {name.charAt(0)}
        </span>
      )}
    </div>
  );
}