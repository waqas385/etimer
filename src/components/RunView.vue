<script setup lang="ts">
import { computed } from "vue";
import type { ExerciseItem, TimerPhase, WorkoutRoutine } from "../types/workout";
import { formatDuration, formatEta } from "../utils/time";

const CIRCUMFERENCE = 2 * Math.PI * 94;

const props = defineProps<{
  routine: WorkoutRoutine | null;
  phase: TimerPhase;
  pausedPhase: "getReady" | "running" | null;
  currentRound: number;
  activeIndex: number;
  activeExercise: ExerciseItem | null;
  activeRemainingSec: number;
  activeFraction: number;
  totalWorkoutSec: number;
  remainingWorkoutSec: number;
  nextPreview: { title: string; durationSec: number; roundLabel?: string } | null;
  totalBlocks: number;
  completedBlocks: number;
}>();

const emit = defineEmits<{
  (e: "start", fromIndex?: number): void;
  (e: "pause"): void;
  (e: "continue"): void;
  (e: "stop"): void;
  (e: "skip"): void;
  (e: "add-seconds", seconds: number): void;
  (e: "edit"): void;
  (e: "create-new"): void;
}>();

const hasExercises = computed(() => (props.routine?.exercises.length ?? 0) > 0);

const strokeColor = computed(() => {
  if (!props.routine || !hasExercises.value) return "#cbd5e1";
  if (props.phase === "getReady") return "#f59e0b";
  if (props.phase === "paused") return "#f59e0b";
  if (props.phase === "completed") return "#10b981";
  const isRest = props.activeExercise?.type === "rest";
  return isRest ? "#4f63f5" : "#10b981";
});

const phaseBadgeLabel = computed(() => {
  if (!props.routine || !hasExercises.value) return "Empty";
  if (props.phase === "getReady") return "Get Ready";
  if (props.phase === "paused") return "Paused";
  if (props.phase === "completed") return "Done";
  if (props.phase === "running") return props.activeExercise?.type === "rest" ? "Rest" : "Work";
  return "Ready";
});

const phaseBadgeClasses = computed(() => {
  if (props.phase === "running") {
    return props.activeExercise?.type === "rest"
      ? "bg-indigo-50 text-indigo-700"
      : "bg-emerald-50 text-emerald-700";
  }
  if (props.phase === "getReady" || props.phase === "paused") {
    return "bg-amber-50 text-amber-700";
  }
  if (props.phase === "completed") {
    return "bg-emerald-50 text-emerald-700";
  }
  return "bg-indigo-50 text-indigo-700";
});

const phaseDotClasses = computed(() => {
  if (props.phase === "running") {
    return props.activeExercise?.type === "rest"
      ? "bg-[#4f63f5] pulse-dot"
      : "bg-[#10b981] pulse-dot";
  }
  if (props.phase === "getReady") return "bg-[#f59e0b] pulse-dot";
  if (props.phase === "paused") return "bg-[#f59e0b]";
  if (props.phase === "completed") return "bg-[#10b981]";
  return "bg-[#4f63f5]";
});

const heroDisplayText = computed(() => {
  if (!props.routine || !hasExercises.value) return "00:00";
  if (props.phase === "completed") return "DONE";
  if (props.phase === "getReady" || (props.phase === "paused" && props.pausedPhase === "getReady")) {
    return String(Math.max(1, Math.ceil(props.activeRemainingSec)));
  }
  return formatDuration(props.activeRemainingSec);
});

const heroSublabel = computed(() => {
  if (!props.routine || !hasExercises.value) return "No Routine";
  if (props.phase === "completed") return "Workout Complete";
  if (props.phase === "getReady" || (props.phase === "paused" && props.pausedPhase === "getReady")) {
    return "Starting In";
  }
  if (props.phase === "running") {
    return props.activeExercise?.type === "rest" ? "Recover & Breathe" : "Keep Going";
  }
  if (props.phase === "paused") return "Paused";
  return props.activeExercise?.type === "rest" ? "First Rest" : "First Exercise";
});

const heroStepText = computed(() => {
  if (!props.routine || !hasExercises.value) return "Create a routine in Settings";
  if (props.phase === "completed") {
    return `${props.routine.rounds} ${props.routine.rounds === 1 ? "round" : "rounds"} finished`;
  }
  if (props.phase === "getReady") {
    return `Round 1/${props.routine.rounds} · Prepare`;
  }
  return `Round ${props.currentRound}/${props.routine.rounds} · ${props.activeIndex + 1} of ${props.routine.exercises.length}`;
});

const heroTitle = computed(() => {
  if (!props.routine || !hasExercises.value) return "Ready to train";
  if (props.phase === "completed") return `${props.routine.name} finished!`;
  if (props.phase === "getReady") return `Get ready: ${props.activeExercise?.title ?? ""}`;
  return props.activeExercise?.title ?? props.routine.name;
});

const nextLineText = computed(() => {
  if (!props.routine || !hasExercises.value) return "Tap Settings → Create New Routine";
  if (props.phase === "completed") return `Total time: ${formatDuration(props.totalWorkoutSec)}`;
  if (!props.nextPreview) return props.phase === "idle" ? "Single block routine" : "Final block!";
  const prefix = props.nextPreview.roundLabel ? `${props.nextPreview.roundLabel}: ` : "";
  return `${prefix}${props.nextPreview.title} · ${formatDuration(props.nextPreview.durationSec)}`;
});

const dashOffset = computed(() => {
  const clamped = Math.max(0, Math.min(1, props.activeFraction));
  return CIRCUMFERENCE * (1 - clamped);
});

const overallPercent = computed(() => {
  if (props.totalBlocks <= 0) return 0;
  return Math.round((props.completedBlocks / props.totalBlocks) * 100);
});

function rowIsActive(idx: number): boolean {
  return (
    idx === props.activeIndex &&
    (props.phase === "running" || props.phase === "paused" || props.phase === "getReady")
  );
}

function rowIsDone(idx: number): boolean {
  if (props.phase === "completed") return true;
  if (props.phase === "running" || props.phase === "paused") return idx < props.activeIndex;
  return false;
}

function rowFillPercent(ex: ExerciseItem, idx: number): number {
  if (!rowIsActive(idx) || props.phase === "getReady" || ex.durationSec <= 0) return 0;
  return Math.max(0, Math.min(100, (1 - props.activeRemainingSec / ex.durationSec) * 100));
}
</script>

<template>
  <div class="space-y-4">
    <!-- Hero Workout Timer Card -->
    <section
      class="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)] p-6 sm:p-7 flex flex-col items-center text-center space-y-5"
    >
      <div class="w-full flex items-center justify-between gap-2">
        <span class="text-sm font-bold text-slate-900 truncate">
          {{ routine ? routine.name : "No Routine" }}
        </span>
        <span
          class="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase px-3 py-1 rounded-full shrink-0"
          :class="phaseBadgeClasses"
        >
          <span class="w-2 h-2 rounded-full" :class="phaseDotClasses"></span>
          {{ phaseBadgeLabel }}
        </span>
      </div>

      <!-- Borderless Circular SVG Progress Ring -->
      <div class="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
        <svg class="w-full h-full -rotate-90" viewBox="0 0 220 220" role="img" aria-label="Workout countdown ring">
          <circle
            cx="110"
            cy="110"
            r="94"
            fill="none"
            stroke="#e8ecf7"
            stroke-width="15"
          />
          <circle
            class="ring-transition"
            cx="110"
            cy="110"
            r="94"
            fill="none"
            :stroke="strokeColor"
            stroke-width="15"
            stroke-linecap="round"
            :stroke-dasharray="CIRCUMFERENCE"
            :stroke-dashoffset="dashOffset"
          />
        </svg>

        <div class="absolute inset-0 flex flex-col items-center justify-center px-6">
          <div class="text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-900 tabular-nums leading-none">
            {{ heroDisplayText }}
          </div>
          <div class="text-xs font-semibold tracking-wider uppercase text-slate-500 mt-2">
            {{ heroSublabel }}
          </div>
          <div class="text-xs text-slate-400 mt-1 tabular-nums">
            {{ heroStepText }}
          </div>
        </div>
      </div>

      <!-- Current Exercise + Next Banner -->
      <div class="w-full max-w-sm space-y-2.5">
        <h2 class="text-xl font-bold text-slate-900 leading-snug">
          {{ heroTitle }}
        </h2>
        <div
          class="w-full px-3.5 py-2.5 rounded-2xl bg-[#f4f6fc] border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
        >
          <span class="font-semibold uppercase tracking-wide text-slate-500 shrink-0">Next</span>
          <span class="font-semibold text-slate-800 truncate">{{ nextLineText }}</span>
        </div>
      </div>

      <!-- State-Adaptive Controls -->
      <div class="w-full max-w-sm space-y-2.5 pt-1">
        <button
          v-if="!routine || !hasExercises"
          type="button"
          class="w-full py-3.5 rounded-2xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white shadow-sm transition cursor-pointer"
          @click="emit('create-new')"
        >
          + Create New Routine
        </button>

        <button
          v-else-if="phase === 'idle'"
          type="button"
          class="w-full py-3.5 rounded-2xl text-base font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white shadow-sm transition cursor-pointer"
          @click="emit('start', 0)"
        >
          ▶ Start Workout
        </button>

        <template v-else-if="phase === 'running' || phase === 'getReady'">
          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-amber-500 hover:bg-amber-600 text-white transition cursor-pointer"
              @click="emit('pause')"
            >
              ⏸ Pause
            </button>
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition cursor-pointer"
              @click="emit('stop')"
            >
              ■ Stop
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="py-2.5 rounded-xl text-xs font-bold bg-[#f4f6fc] hover:bg-indigo-50 text-slate-700 border border-slate-200 transition cursor-pointer tabular-nums"
              @click="emit('add-seconds', 15)"
            >
              +15s
            </button>
            <button
              type="button"
              class="py-2.5 rounded-xl text-xs font-bold bg-[#f4f6fc] hover:bg-indigo-50 text-slate-700 border border-slate-200 transition cursor-pointer"
              @click="emit('skip')"
            >
              ⏭ Skip
            </button>
          </div>
        </template>

        <template v-else-if="phase === 'paused'">
          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white transition cursor-pointer"
              @click="emit('continue')"
            >
              ▶ Continue
            </button>
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition cursor-pointer"
              @click="emit('stop')"
            >
              ■ Stop
            </button>
          </div>
        </template>

        <template v-else-if="phase === 'completed'">
          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white transition cursor-pointer"
              @click="emit('start', 0)"
            >
              ↻ Go Again
            </button>
            <button
              type="button"
              class="py-3.5 rounded-2xl text-sm font-bold bg-[#f4f6fc] hover:bg-slate-200/70 text-slate-700 border border-slate-200 transition cursor-pointer"
              @click="emit('stop')"
            >
              Reset
            </button>
          </div>
        </template>
      </div>

      <!-- Subtle Summary Footer -->
      <div
        class="w-full max-w-sm pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums"
      >
        <span>
          {{ phase === "idle" ? `Total: ${formatDuration(totalWorkoutSec)}` : `Left: ${formatDuration(remainingWorkoutSec)}` }}
        </span>
        <span>{{ routine ? `${routine.rounds}× ${routine.rounds > 1 ? "rounds" : "round"}` : "0× round" }}</span>
        <span>{{ remainingWorkoutSec > 0 ? `Done ~${formatEta(remainingWorkoutSec)}` : "Done --:--" }}</span>
      </div>
    </section>

    <!-- Exercises List Beneath Timer -->
    <section
      class="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)] p-5 sm:p-6 space-y-3.5"
    >
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">Exercises</h3>
        <span
          class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 tabular-nums"
        >
          {{ routine ? routine.exercises.length : 0 }}
          {{ routine && routine.exercises.length === 1 ? "block" : "blocks" }}
        </span>
      </div>

      <div
        v-if="!routine || !hasExercises"
        class="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-[#f8fafc] text-xs text-slate-500"
      >
        No exercises yet. Tap
        <button type="button" class="font-semibold text-[#4f63f5] hover:underline cursor-pointer" @click="emit('edit')">
          Edit
        </button>
        or open Settings to create a routine.
      </div>

      <div v-else class="space-y-2">
        <div
          v-for="(ex, idx) in routine.exercises"
          :key="ex.id"
          class="relative overflow-hidden rounded-2xl border px-3.5 py-3 flex items-center gap-3 transition"
          :class="
            rowIsActive(idx)
              ? ex.type === 'rest'
                ? 'border-[#4f63f5] bg-indigo-50/40'
                : 'border-emerald-500 bg-emerald-50/40'
              : 'border-slate-200 bg-[#f8fafc]'
          "
        >
          <!-- Active Progress Bar -->
          <div
            v-if="rowIsActive(idx)"
            class="absolute bottom-0 left-0 h-1 transition-all duration-150"
            :class="ex.type === 'rest' ? 'bg-[#4f63f5]' : 'bg-emerald-500'"
            :style="{ width: `${rowFillPercent(ex, idx)}%` }"
          ></div>

          <div
            class="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-bold shrink-0 tabular-nums"
            :class="rowIsDone(idx) ? 'text-emerald-600 border-emerald-200' : 'text-slate-500'"
          >
            {{ rowIsDone(idx) ? "✓" : idx + 1 }}
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span
                class="text-sm font-semibold truncate"
                :class="rowIsDone(idx) ? 'line-through text-slate-400' : 'text-slate-900'"
              >
                {{ ex.title }}
              </span>
              <span
                class="text-[11px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full border"
                :class="
                  ex.type === 'rest'
                    ? 'text-indigo-600 border-indigo-200 bg-indigo-50'
                    : 'text-emerald-700 border-emerald-200 bg-emerald-50'
                "
              >
                {{ ex.type === "rest" ? "Rest" : "Work" }}
              </span>
            </div>
            <div class="text-xs text-slate-500 tabular-nums mt-0.5">
              <template v-if="rowIsActive(idx) && phase === 'running'">
                {{ formatDuration(activeRemainingSec) }} left ·
              </template>
              {{ formatDuration(ex.durationSec) }}
            </div>
          </div>

          <button
            type="button"
            class="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:border-[#4f63f5] hover:text-[#4f63f5] text-slate-600 flex items-center justify-center text-xs transition cursor-pointer shrink-0"
            title="Start from this exercise"
            @click="emit('start', idx)"
          >
            ▶
          </button>
        </div>
      </div>

      <!-- Overall Progress Footer -->
      <div class="pt-3 border-t border-slate-100 space-y-2.5">
        <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            class="h-full rounded-full bg-emerald-500 transition-all duration-300"
            :style="{ width: `${overallPercent}%` }"
          ></div>
        </div>
        <div class="flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>{{ completedBlocks }} of {{ totalBlocks }} blocks completed</span>
          <button
            type="button"
            class="font-semibold text-[#4f63f5] hover:underline cursor-pointer"
            @click="emit('edit')"
          >
            Edit exercises
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
