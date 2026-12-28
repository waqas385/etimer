import { computed, ref, watch } from "vue";
import type { AudioPreferences, ExerciseItem, WorkoutRoutine } from "../types/workout";
import { createId } from "../utils/time";

const ROUTINES_KEY = "etimer.v2.routines";
const ACTIVE_ROUTINE_KEY = "etimer.v2.activeRoutineId";
const AUDIO_PREFS_KEY = "etimer.v2.audioPrefs";

const DEFAULT_AUDIO_PREFS: AudioPreferences = {
  soundEnabled: true,
  getReadySeconds: 3,
  preSwitchBeep: true,
  voiceCoach: false,
};

function createStarterRoutines(): WorkoutRoutine[] {
  const now = new Date().toISOString();
  return [
    {
      id: "starter-push",
      name: "Push Day",
      rounds: 1,
      createdAt: now,
      exercises: [
        { id: "ex-1", title: "Push-ups", durationSec: 30, type: "exercise" },
        { id: "ex-2", title: "Rest", durationSec: 15, type: "rest" },
        { id: "ex-3", title: "Shoulder taps", durationSec: 40, type: "exercise" },
        { id: "ex-4", title: "Rest", durationSec: 20, type: "rest" },
        { id: "ex-5", title: "Tricep dips", durationSec: 30, type: "exercise" },
      ],
    },
    {
      id: "starter-core",
      name: "Core & Abs",
      rounds: 2,
      createdAt: now,
      exercises: [
        { id: "ex-11", title: "Plank hold", durationSec: 45, type: "exercise" },
        { id: "ex-12", title: "Rest", durationSec: 15, type: "rest" },
        { id: "ex-13", title: "Russian twists", durationSec: 40, type: "exercise" },
        { id: "ex-14", title: "Leg raises", durationSec: 30, type: "exercise" },
      ],
    },
  ];
}

function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function useWorkoutStore() {
  const storedRoutines = loadJson<WorkoutRoutine[]>(ROUTINES_KEY);
  const routines = ref<WorkoutRoutine[]>(
    Array.isArray(storedRoutines) ? storedRoutines : createStarterRoutines()
  );

  const storedActiveId = loadJson<string>(ACTIVE_ROUTINE_KEY);
  const activeRoutineId = ref<string | null>(
    storedActiveId && routines.value.some((r) => r.id === storedActiveId)
      ? storedActiveId
      : routines.value[0]?.id ?? null
  );

  const storedPrefs = loadJson<Partial<AudioPreferences>>(AUDIO_PREFS_KEY);
  const audioPrefs = ref<AudioPreferences>({
    ...DEFAULT_AUDIO_PREFS,
    ...(storedPrefs ?? {}),
  });

  const activeRoutine = computed<WorkoutRoutine | null>(() => {
    if (!activeRoutineId.value) return routines.value[0] ?? null;
    return routines.value.find((r) => r.id === activeRoutineId.value) ?? routines.value[0] ?? null;
  });

  watch(routines, (val) => saveJson(ROUTINES_KEY, val), { deep: true });
  watch(activeRoutineId, (val) => saveJson(ACTIVE_ROUTINE_KEY, val));
  watch(audioPrefs, (val) => saveJson(AUDIO_PREFS_KEY, val), { deep: true });

  function selectRoutine(id: string): void {
    if (routines.value.some((r) => r.id === id)) {
      activeRoutineId.value = id;
    }
  }

  function createRoutine(name: string, rounds: number, exercises: ExerciseItem[]): WorkoutRoutine {
    const routine: WorkoutRoutine = {
      id: createId("routine"),
      name: name.trim(),
      rounds: Math.max(1, Math.min(10, rounds)),
      exercises: exercises.map((e) => ({ ...e })),
      createdAt: new Date().toISOString(),
    };
    routines.value.unshift(routine);
    activeRoutineId.value = routine.id;
    return routine;
  }

  function updateRoutine(
    id: string,
    name: string,
    rounds: number,
    exercises: ExerciseItem[]
  ): WorkoutRoutine | null {
    const target = routines.value.find((r) => r.id === id);
    if (!target) return null;
    target.name = name.trim();
    target.rounds = Math.max(1, Math.min(10, rounds));
    target.exercises = exercises.map((e) => ({ ...e }));
    activeRoutineId.value = target.id;
    return target;
  }

  function deleteRoutine(id: string): void {
    routines.value = routines.value.filter((r) => r.id !== id);
    if (activeRoutineId.value === id) {
      activeRoutineId.value = routines.value[0]?.id ?? null;
    }
  }

  return {
    routines,
    activeRoutineId,
    activeRoutine,
    audioPrefs,
    selectRoutine,
    createRoutine,
    updateRoutine,
    deleteRoutine,
  };
}
