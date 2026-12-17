"use client";

import DownloadButton from "@/components/DownloadButton";
import { renderPityCard } from "@/lib/pity-card";
import type { Pull } from "@/lib/types";

// Tombol unduh kartu pity (semua banner)
export default function PityDownload({ pulls }: { pulls: Pull[] }) {
  return (
    <DownloadButton
      label="Unduh gambar pity"
      filename={() => `pity-${new Date().toISOString().slice(0, 10)}`}
      render={(env) => renderPityCard(env, pulls)}
    />
  );
}