<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { BlockType, ExerciseItem, WorkoutRoutine } from "../types/workout";
import { createId, formatDuration, parseMinSec, totalRoutineDuration } from "../utils/time";

const PRESETS = [
  { label: "15s", sec: 15 },
  { label: "20s", sec: 20 },
  { label: "30s", sec: 30 },
  { label: "45s", sec: 45 },
  { label: "1m", sec: 60 },
  { label: "90s", sec: 90 },
  { label: "2m", sec: 120 },
];

const props = defineProps<{
  mode: "new" | "edit";
  initialRoutine: WorkoutRoutine | null;
}>();

const emit = defineEmits<{
  (e: "save", payload: { name: string; rounds: number; exercises: ExerciseItem[] }): void;
  (e: "delete", routineId: string): void;
  (e: "cancel"): void;
  (e: "notify", message: string): void;
}>();

const draftName = ref("");
const draftRounds = ref(1);
const draftExercises = ref<ExerciseItem[]>([]);

const blockType = ref<BlockType>("exercise");
const exerciseName = ref("");
const minInput = ref("");
const secInput = ref("");

const nameError = ref("");
const formError = ref("");
const confirmDelete = ref(false);
const dragIndex = ref<number | null>(null);
const dragOverIndex = ref<number | null>(null);

watch(
  () => [props.mode, props.initialRoutine],
  () => {
    confirmDelete.value = false;
    nameError.value = "";
    formError.value = "";
    blockType.value = "exercise";
    exerciseName.value = "";
    minInput.value = "";
    secInput.value = "";

    if (props.mode === "edit" && props.initialRoutine) {
      draftName.value = props.initialRoutine.name;
      draftRounds.value = props.initialRoutine.rounds;
      draftExercises.value = props.initialRoutine.exercises.map((e) => ({ ...e }));
    } else {
      draftName.value = "";
      draftRounds.value = 1;
      draftExercises.value = [];
    }
  },
  { immediate: true }
);

const totalSec = computed(() => totalRoutineDuration(draftExercises.value, draftRounds.value));

function setType(type: BlockType): void {
  blockType.value = type;
  if (type === "rest" && !exerciseName.value.trim()) {
    exerciseName.value = "Rest";
  } else if (type === "exercise" && exerciseName.value.trim() === "Rest") {
    exerciseName.value = "";
  }
}

function applyPreset(seconds: number): void {
  minInput.value = String(Math.floor(seconds / 60));
  secInput.value = String(seconds % 60);
  formError.value = "";
}

function addExercise(): void {
  formError.value = "";
  const title = exerciseName.value.trim() || (blockType.value === "rest" ? "Rest" : "");
  const duration = parseMinSec(minInput.value, secInput.value);

  if (!title) {
    formError.value = "Enter an exercise name.";
    return;
  }
  if (duration <= 0) {
    formError.value = "Enter at least 1 second.";
    return;
  }

  draftExercises.value.push({
    id: createId("ex"),
    title,
    durationSec: duration,
    type: blockType.value,
  });

  exerciseName.value = "";
  minInput.value = "";
  secInput.value = "";
  setType("exercise");
}

function quickAddRest(): void {
  formError.value = "";
  draftExercises.value.push({
    id: createId("ex"),
    title: "Rest",
    durationSec: 20,
    type: "rest",
  });
}

function duplicateExercise(index: number): void {
  const source = draftExercises.value[index];
  if (!source) return;
  draftExercises.value.splice(index + 1, 0, {
    ...source,
    id: createId("ex"),
  });
  emit("notify", `Duplicated "${source.title}"`);
}

function removeExercise(index: number): void {
  const [removed] = draftExercises.value.splice(index, 1);
  if (removed) emit("notify", `Removed "${removed.title}"`);
}

function moveItem(index: number, delta: number): void {
  const target = index + delta;
  if (target < 0 || target >= draftExercises.value.length) return;
  const copy = [...draftExercises.value];
  const current = copy[index];
  const swap = copy[target];
  if (!current || !swap) return;
  copy[index] = swap;
  copy[target] = current;
  draftExercises.value = copy;
}

function onDragStart(index: number): void {
  dragIndex.value = index;
}

function onDragOver(index: number): void {
  dragOverIndex.value = index;
}

function onDragEnd(): void {
  dragIndex.value = null;
  dragOverIndex.value = null;
}

function onDrop(targetIndex: number): void {
  if (dragIndex.value === null || dragIndex.value === targetIndex) {
    onDragEnd();
    return;
  }
  const copy = [...draftExercises.value];
  const [moved] = copy.splice(dragIndex.value, 1);
  if (moved) {
    copy.splice(targetIndex, 0, moved);
    draftExercises.value = copy;
  }
  onDragEnd();
}

function handleSave(): void {
  nameError.value = "";
  formError.value = "";
  const trimmed = draftName.value.trim();

  if (!trimmed) {
    nameError.value = "Please enter a routine name.";
    return;
  }
  if (draftExercises.value.length === 0) {
    formError.value = "Add at least one exercise before saving.";
    return;
  }

  emit("save", {
    name: trimmed,
    rounds: draftRounds.value,
    exercises: draftExercises.value,
  });
}

function handleDelete(): void {
  if (props.initialRoutine) {
    emit("delete", props.initialRoutine.id);
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- Routine Name Card (Simple Name Only — No Tag) -->
    <section
      class="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)] p-5 sm:p-6 space-y-4"
    >
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="text-xs font-semibold tracking-wider uppercase text-slate-500">
            {{ mode === "new" ? "New Routine" : "Edit Routine" }}
          </span>
          <h2 class="text-lg font-bold text-slate-900">
            {{ mode === "new" ? "Create workout routine" : "Edit routine & exercises" }}
          </h2>
        </div>
        <button
          type="button"
          class="text-xs font-semibold px-3 py-2 rounded-xl bg-[#f4f6fc] hover:bg-slate-200/70 text-slate-700 border border-slate-200 transition cursor-pointer"
          @click="emit('cancel')"
        >
          Cancel
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div class="sm:col-span-8 space-y-1">
          <label for="routine-name-input" class="block text-xs font-medium text-slate-600">
            Routine name
          </label>
          <input
            id="routine-name-input"
            v-model="draftName"
            type="text"
            placeholder="e.g. Push Day, Leg Day, Morning Core"
            class="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-[#f8fafc] border border-slate-200 focus:border-[#4f63f5] focus:ring-2 focus:ring-indigo-100 focus:outline-none transition"
            @input="nameError = ''"
          />
        </div>

        <div class="sm:col-span-4 space-y-1">
          <span class="block text-xs font-medium text-slate-600">Rounds</span>
          <div class="grid grid-cols-4 rounded-xl bg-[#f4f6fc] border border-slate-200 p-0.5 text-xs">
            <button
              v-for="n in [1, 2, 3, 4]"
              :key="n"
              type="button"
              class="py-2 rounded-lg font-semibold tabular-nums transition cursor-pointer"
              :class="draftRounds === n ? 'bg-[#4f63f5] text-white' : 'text-slate-600 hover:text-slate-900'"
              @click="draftRounds = n"
            >
              {{ n }}×
            </button>
          </div>
        </div>
      </div>

      <p v-if="nameError" class="text-xs font-medium text-rose-600">{{ nameError }}</p>
    </section>

    <!-- Build Routine & Exercises Card -->
    <section
      class="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)] p-5 sm:p-6 space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">Build routine</h3>
        <button
          type="button"
          class="text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 transition cursor-pointer tabular-nums"
          @click="quickAddRest"
        >
          + Rest 20s
        </button>
      </div>

      <!-- Add Exercise Form -->
      <form class="space-y-3" novalidate @submit.prevent="addExercise">
        <div class="inline-flex rounded-xl bg-[#f4f6fc] border border-slate-200 p-0.5 text-xs">
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer"
            :class="blockType === 'exercise' ? 'bg-emerald-500 text-white' : 'text-slate-600'"
            @click="setType('exercise')"
          >
            Exercise
          </button>
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer"
            :class="blockType === 'rest' ? 'bg-[#4f63f5] text-white' : 'text-slate-600'"
            @click="setType('rest')"
          >
            Rest
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div class="sm:col-span-6 space-y-1">
            <label for="exercise-name-input" class="block text-xs font-medium text-slate-600">
              Exercise name
            </label>
            <input
              id="exercise-name-input"
              v-model="exerciseName"
              type="text"
              placeholder="e.g. Push-ups, Plank, Squats"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#f8fafc] border border-slate-200 focus:border-[#4f63f5] focus:ring-2 focus:ring-indigo-100 focus:outline-none transition"
            />
          </div>

          <div class="sm:col-span-2 space-y-1">
            <label for="exercise-min-input" class="block text-xs font-medium text-slate-600">Min</label>
            <input
              id="exercise-min-input"
              v-model="minInput"
              type="number"
              min="0"
              placeholder="0"
              class="w-full px-3 py-2.5 text-sm rounded-xl bg-[#f8fafc] border border-slate-200 tabular-nums focus:border-[#4f63f5] focus:ring-2 focus:ring-indigo-100 focus:outline-none transition"
            />
          </div>

          <div class="sm:col-span-2 space-y-1">
            <label for="exercise-sec-input" class="block text-xs font-medium text-slate-600">Sec</label>
            <input
              id="exercise-sec-input"
              v-model="secInput"
              type="number"
              min="0"
              placeholder="45"
              class="w-full px-3 py-2.5 text-sm rounded-xl bg-[#f8fafc] border border-slate-200 tabular-nums focus:border-[#4f63f5] focus:ring-2 focus:ring-indigo-100 focus:outline-none transition"
            />
          </div>

          <div class="sm:col-span-2">
            <button
              type="submit"
              class="w-full px-3 py-2.5 rounded-xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white transition cursor-pointer"
            >
              + Add
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs text-slate-500 mr-0.5">Presets:</span>
            <button
              v-for="preset in PRESETS"
              :key="preset.label"
              type="button"
              class="text-xs font-medium px-2.5 py-1 rounded-full bg-[#f4f6fc] hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 border border-slate-200 transition cursor-pointer tabular-nums"
              @click="applyPreset(preset.sec)"
            >
              {{ preset.label }}
            </button>
          </div>
          <span v-if="formError" class="text-xs font-medium text-rose-600">{{ formError }}</span>
        </div>
      </form>

      <!-- Editable Exercises List -->
      <div class="pt-3 border-t border-slate-100 space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-sm text-slate-900">Exercises in routine</span>
          <span class="text-slate-500 tabular-nums">
            {{ draftExercises.length }}
            {{ draftExercises.length === 1 ? "block" : "blocks" }} · {{ formatDuration(totalSec) }}
          </span>
        </div>

        <div
          v-if="draftExercises.length === 0"
          class="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-[#f8fafc] text-xs text-slate-500"
        >
          No exercises added yet. Use the form above or tap <strong>+ Rest 20s</strong>.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="(ex, idx) in draftExercises"
            :key="ex.id"
            class="rounded-2xl border bg-[#f8fafc] px-3 py-2.5 flex items-center gap-2.5 transition"
            :class="
              dragOverIndex === idx
                ? 'border-[#4f63f5] border-dashed bg-indigo-50/40'
                : 'border-slate-200'
            "
            draggable="true"
            @dragstart="onDragStart(idx)"
            @dragover.prevent="onDragOver(idx)"
            @dragend="onDragEnd"
            @drop.prevent="onDrop(idx)"
          >
            <div class="cursor-grab text-slate-400 select-none text-sm px-0.5" title="Drag to reorder">
              ⋮⋮
            </div>

            <div class="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0 tabular-nums">
              {{ idx + 1 }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-semibold text-slate-900 truncate">{{ ex.title }}</span>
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
              <div class="text-xs text-slate-500 tabular-nums">{{ formatDuration(ex.durationSec) }}</div>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] text-slate-500 text-xs disabled:opacity-30 cursor-pointer"
                :disabled="idx === 0"
                title="Move up"
                @click="moveItem(idx, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] text-slate-500 text-xs disabled:opacity-30 cursor-pointer"
                :disabled="idx === draftExercises.length - 1"
                title="Move down"
                @click="moveItem(idx, 1)"
              >
                ↓
              </button>
              <button
                type="button"
                class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] text-slate-600 text-xs cursor-pointer"
                title="Duplicate"
                @click="duplicateExercise(idx)"
              >
                ⧉
              </button>
              <button
                type="button"
                class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-rose-400 text-rose-600 text-xs cursor-pointer"
                title="Remove"
                @click="removeExercise(idx)"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Save / Delete Footer -->
      <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <template v-if="mode === 'edit' && initialRoutine">
            <div v-if="confirmDelete" class="flex items-center gap-2 text-xs">
              <span class="text-rose-600 font-medium">Delete routine?</span>
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                @click="handleDelete"
              >
                Yes
              </button>
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-[#f4f6fc] border border-slate-200 text-slate-700 cursor-pointer"
                @click="confirmDelete = false"
              >
                Cancel
              </button>
            </div>
            <button
              v-else
              type="button"
              class="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              @click="confirmDelete = true"
            >
              Delete routine
            </button>
          </template>
        </div>

        <button
          type="button"
          class="ml-auto px-6 py-3 rounded-2xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white shadow-sm transition cursor-pointer"
          @click="handleSave"
        >
          {{ mode === "new" ? "Save Routine" : "Save Changes" }}
        </button>
      </div>
    </section>
  </div>
</template>
