import type { BlockType } from "../data/tasksDb";

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.ceil(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatNaturalDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const rem = sec % 60;
  if (m > 0 && rem > 0) {
    return `${m} ${m === 1 ? "minute" : "minutes"} ${rem} ${rem === 1 ? "second" : "seconds"}`;
  }
  if (m > 0) {
    return `${m} ${m === 1 ? "minute" : "minutes"}`;
  }
  return `${rem} ${rem === 1 ? "second" : "seconds"}`;
}

export function formatEta(remainingSec: number): string {
  if (remainingSec <= 0) return "--:--";
  return new Date(Date.now() + remainingSec * 1000).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function parseMinSec(minRaw: string, secRaw: string): number {
  const m = parseInt(minRaw || "0", 10);
  const s = parseInt(secRaw || "0", 10);
  const safeM = Number.isFinite(m) && m > 0 ? Math.floor(m) : 0;
  const safeS = Number.isFinite(s) && s > 0 ? Math.floor(s) : 0;
  return safeM * 60 + safeS;
}

export function totalRoutineDuration(
  items: Array<{ durationSec: number; type?: BlockType }>,
  rounds: number
): number {
  const single = items.reduce((sum, item) => sum + item.durationSec, 0);
  return single * Math.max(1, rounds);
}
