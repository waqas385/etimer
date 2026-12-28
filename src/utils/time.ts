import type { ExerciseItem } from "../types/workout";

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

export function parseMinSec(minRaw: string | number, secRaw: string | number): number {
  const m = typeof minRaw === "number" ? minRaw : parseInt(minRaw || "0", 10);
  const s = typeof secRaw === "number" ? secRaw : parseInt(secRaw || "0", 10);
  const safeM = Number.isFinite(m) && m > 0 ? Math.floor(m) : 0;
  const safeS = Number.isFinite(s) && s > 0 ? Math.floor(s) : 0;
  return safeM * 60 + safeS;
}

export function totalRoutineDuration(exercises: ExerciseItem[], rounds: number): number {
  const single = exercises.reduce((sum, item) => sum + item.durationSec, 0);
  return single * Math.max(1, rounds);
}

export function createId(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
