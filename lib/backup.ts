import { compareIds } from "./gacha";
import type { Pull } from "./types";

// Format file cadangan. `version` dipakai kalau suatu saat formatnya berubah.
export interface WishBackup {
  app: "catatan-wish";
  version: 1;
  exportedAt: string;
  pulls: Pull[];
}

export function buildBackup(pulls: Pull[], now: Date = new Date()): WishBackup {
  // urut dari yang terlama; id jadi pembeda untuk pull dengan waktu yang sama
  const sorted = [...pulls].sort((a, b) => {
    const t = new Date(a.time).getTime() - new Date(b.time).getTime();
    return t !== 0 ? t : compareIds(a.id, b.id);
  });
  return { app: "catatan-wish", version: 1, exportedAt: now.toISOString(), pulls: sorted };
}

// Mengunduh cadangan sebagai file .json; mengembalikan nama file
export function downloadBackup(pulls: Pull[]): string {
  const now = new Date();
  const backup = buildBackup(pulls, now);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });

  // tanggal lokal berformat YYYY-MM-DD
  const name = `wish-backup-${now.toLocaleDateString("sv-SE")}.json`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}