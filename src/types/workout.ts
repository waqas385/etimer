export type BlockType = "exercise" | "rest";

export type ScreenMode = "run" | "build";

export type TimerPhase = "idle" | "getReady" | "running" | "paused" | "completed";

export interface ExerciseItem {
  id: string;
  title: string;
  durationSec: number;
  type: BlockType;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  rounds: number;
  exercises: ExerciseItem[];
  createdAt: string;
}

export interface AudioPreferences {
  soundEnabled: boolean;
  getReadySeconds: 0 | 3;
  preSwitchBeep: boolean;
  voiceCoach: boolean;
}
