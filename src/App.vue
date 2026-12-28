<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import BuildRoutineView from "./components/BuildRoutineView.vue";
import RunView from "./components/RunView.vue";
import SettingsDrawer from "./components/SettingsDrawer.vue";
import { useWorkoutStore } from "./composables/useWorkoutStore";
import { useWorkoutTimer } from "./composables/useWorkoutTimer";
import type { AudioPreferences, ExerciseItem, ScreenMode } from "./types/workout";
import { formatDuration, totalRoutineDuration } from "./utils/time";

const store = useWorkoutStore();

const screen = ref<ScreenMode>("run");
const buildMode = ref<"new" | "edit">("new");
const settingsOpen = ref(false);

const toastMessage = ref("");
let toastTimer: number | null = null;

function notify(message: string): void {
  toastMessage.value = message;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMessage.value = "";
  }, 3000);
}

onUnmounted(() => {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
});

const timer = useWorkoutTimer(store.activeRoutine, store.audioPrefs, notify);

const headerSubtitle = computed(() => {
  const r = store.activeRoutine.value;
  if (screen.value === "build") {
    return buildMode.value === "new" ? "Creating new routine" : `Editing ${r?.name ?? "routine"}`;
  }
  if (!r) return "No routine selected";
  return `${r.name} · ${r.exercises.length} ${r.exercises.length === 1 ? "block" : "blocks"} · ${formatDuration(
    totalRoutineDuration(r.exercises, r.rounds)
  )}`;
});

function openCreateRoutine(): void {
  timer.stopWorkout();
  settingsOpen.value = false;
  buildMode.value = "new";
  screen.value = "build";
}

function openEditRoutine(): void {
  if (!store.activeRoutine.value) {
    openCreateRoutine();
    return;
  }
  timer.stopWorkout();
  settingsOpen.value = false;
  buildMode.value = "edit";
  screen.value = "build";
}

function handleSelectRoutine(id: string): void {
  timer.stopWorkout();
  store.selectRoutine(id);
  settingsOpen.value = false;
  screen.value = "run";
  const selected = store.activeRoutine.value;
  if (selected) notify(`Loaded "${selected.name}"`);
}

function handleSaveRoutine(payload: { name: string; rounds: number; exercises: ExerciseItem[] }): void {
  if (buildMode.value === "new") {
    store.createRoutine(payload.name, payload.rounds, payload.exercises);
    notify(`Saved "${payload.name}"`);
  } else if (store.activeRoutine.value) {
    store.updateRoutine(store.activeRoutine.value.id, payload.name, payload.rounds, payload.exercises);
    notify(`Updated "${payload.name}"`);
  }
  screen.value = "run";
}

function handleDeleteRoutine(routineId: string): void {
  store.deleteRoutine(routineId);
  screen.value = "run";
  notify("Routine deleted");
}

function handleUpdatePrefs(patch: Partial<AudioPreferences>): void {
  store.audioPrefs.value = {
    ...store.audioPrefs.value,
    ...patch,
  };
}
</script>

<template>
  <div class="min-h-screen bg-[#f4f6fc] text-slate-900">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      <!-- Minimal Header -->
      <header class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-[#4f63f5] text-white flex items-center justify-center shadow-sm shrink-0">
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="13" r="8"></circle>
              <path d="M12 9v4l2.5 2"></path>
              <path d="M9 2h6"></path>
              <path d="M12 2v3"></path>
            </svg>
          </div>
          <div class="min-w-0">
            <h1 class="text-xl font-bold tracking-tight text-slate-900 truncate">E-Timer</h1>
            <p class="text-xs text-slate-500 truncate">{{ headerSubtitle }}</p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            v-if="screen === 'run' && store.activeRoutine.value"
            type="button"
            class="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white hover:border-[#4f63f5] border border-slate-200 text-slate-800 shadow-xs transition cursor-pointer"
            @click="openEditRoutine"
          >
            Edit
          </button>

          <button
            type="button"
            aria-label="Open settings and saved routines"
            title="Routines & Settings"
            class="w-10 h-10 rounded-xl bg-white hover:border-[#4f63f5] border border-slate-200 text-slate-700 flex items-center justify-center shadow-xs transition cursor-pointer"
            @click="settingsOpen = true"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3"></circle>
              <path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"
              ></path>
            </svg>
          </button>
        </div>
      </header>

      <!-- Active Screen -->
      <RunView
        v-if="screen === 'run'"
        :routine="store.activeRoutine.value"
        :phase="timer.phase.value"
        :paused-phase="timer.pausedPhase.value"
        :current-round="timer.currentRound.value"
        :active-index="timer.activeIndex.value"
        :active-exercise="timer.activeExercise.value"
        :active-remaining-sec="timer.activeRemainingSec.value"
        :active-fraction="timer.activeFraction.value"
        :total-workout-sec="timer.totalWorkoutSec.value"
        :remaining-workout-sec="timer.remainingWorkoutSec.value"
        :next-preview="timer.nextPreview.value"
        :total-blocks="timer.totalBlocks.value"
        :completed-blocks="timer.completedBlocks.value"
        @start="timer.startWorkout"
        @pause="timer.pauseWorkout"
        @continue="timer.continueWorkout"
        @stop="timer.stopWorkout"
        @skip="timer.skipExercise"
        @add-seconds="timer.addExtraSeconds"
        @edit="openEditRoutine"
        @create-new="openCreateRoutine"
      />

      <BuildRoutineView
        v-else
        :mode="buildMode"
        :initial-routine="buildMode === 'edit' ? store.activeRoutine.value : null"
        @save="handleSaveRoutine"
        @delete="handleDeleteRoutine"
        @cancel="screen = 'run'"
        @notify="notify"
      />
    </div>

    <!-- Settings / Saved Routines Drawer -->
    <SettingsDrawer
      :open="settingsOpen"
      :routines="store.routines.value"
      :active-routine-id="store.activeRoutineId.value"
      :audio-prefs="store.audioPrefs.value"
      @close="settingsOpen = false"
      @select-routine="handleSelectRoutine"
      @create-routine="openCreateRoutine"
      @update-prefs="handleUpdatePrefs"
      @test-sound="timer.testSound"
    />

    <!-- Non-blocking Toast -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-lg"
      >
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>
