<script setup lang="ts">
import type { AudioPreferences, WorkoutRoutine } from "../types/workout";
import type { SoundCueType } from "../composables/useWorkoutTimer";
import { formatDuration, totalRoutineDuration } from "../utils/time";

defineProps<{
  open: boolean;
  routines: WorkoutRoutine[];
  activeRoutineId: string | null;
  audioPrefs: AudioPreferences;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "select-routine", id: string): void;
  (e: "create-routine"): void;
  (e: "update-prefs", patch: Partial<AudioPreferences>): void;
  (e: "test-sound", type: SoundCueType): void;
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      @click.self="emit('close')"
    >
      <aside class="w-full max-w-sm h-full bg-white shadow-2xl p-5 flex flex-col gap-5 overflow-y-auto">
        <!-- Drawer Header -->
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 class="text-lg font-bold text-slate-900">Routines &amp; Settings</h2>
            <p class="text-xs text-slate-500">Load a saved routine or create a new one.</p>
          </div>
          <button
            type="button"
            aria-label="Close settings"
            class="w-8 h-8 rounded-xl bg-[#f4f6fc] hover:bg-slate-200/70 text-slate-700 border border-slate-200 flex items-center justify-center cursor-pointer"
            @click="emit('close')"
          >
            ×
          </button>
        </div>

        <!-- Create New Routine -->
        <button
          type="button"
          class="w-full py-3 rounded-2xl text-sm font-bold bg-[#4f63f5] hover:bg-[#3f52e0] text-white shadow-sm transition cursor-pointer"
          @click="emit('create-routine')"
        >
          + Create New Routine
        </button>

        <!-- Saved Routines List -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold uppercase tracking-wider text-slate-500">Saved Routines</span>
            <span class="text-slate-400 tabular-nums">{{ routines.length }} saved</span>
          </div>

          <p v-if="routines.length === 0" class="text-xs text-slate-500 py-4 text-center">
            No saved routines yet.
          </p>

          <div v-else class="space-y-2">
            <button
              v-for="r in routines"
              :key="r.id"
              type="button"
              class="w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between gap-2 cursor-pointer"
              :class="
                r.id === activeRoutineId
                  ? 'border-[#4f63f5] bg-indigo-50/70'
                  : 'border-slate-200 bg-[#f8fafc] hover:border-[#4f63f5]'
              "
              @click="emit('select-routine', r.id)"
            >
              <div class="min-w-0">
                <div class="text-sm font-bold text-slate-900 truncate">{{ r.name }}</div>
                <div class="text-xs text-slate-500 tabular-nums mt-0.5">
                  {{ r.exercises.length }} {{ r.exercises.length === 1 ? "block" : "blocks" }} ·
                  {{ r.rounds }}× · {{ formatDuration(totalRoutineDuration(r.exercises, r.rounds)) }}
                </div>
              </div>
              <span
                class="text-xs font-semibold shrink-0"
                :class="r.id === activeRoutineId ? 'text-[#4f63f5]' : 'text-slate-400'"
              >
                {{ r.id === activeRoutineId ? "Loaded" : "Load →" }}
              </span>
            </button>
          </div>
        </div>

        <!-- Audio & Voice Cues -->
        <div class="pt-4 border-t border-slate-100 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sound &amp; Voice Cues
            </span>
            <label class="text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                class="accent-[#4f63f5]"
                :checked="audioPrefs.soundEnabled"
                @change="emit('update-prefs', { soundEnabled: ($event.target as HTMLInputElement).checked })"
              />
              <span>Enabled</span>
            </label>
          </div>

          <div class="space-y-2 text-xs">
            <div class="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-semibold text-slate-800">Start cue</div>
                <div class="text-slate-500 truncate">start-fire.mp3</div>
              </div>
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] font-medium cursor-pointer"
                @click="emit('test-sound', 'start')"
              >
                Test
              </button>
            </div>

            <div class="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-semibold text-slate-800">Switch / Change cue</div>
                <div class="text-slate-500 truncate">change.m4a</div>
              </div>
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] font-medium cursor-pointer"
                @click="emit('test-sound', 'change')"
              >
                Test
              </button>
            </div>

            <div class="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-semibold text-slate-800">Finish celebration</div>
                <div class="text-slate-500 truncate">finish-celebration.wav</div>
              </div>
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#4f63f5] font-medium cursor-pointer"
                @click="emit('test-sound', 'finish')"
              >
                Test
              </button>
            </div>
          </div>

          <div class="space-y-2.5 pt-1 text-xs text-slate-700">
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="accent-[#4f63f5]"
                :checked="audioPrefs.getReadySeconds > 0"
                @change="emit('update-prefs', { getReadySeconds: ($event.target as HTMLInputElement).checked ? 3 : 0 })"
              />
              <span>3-sec "Get Ready" lead-in</span>
            </label>

            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="accent-[#4f63f5]"
                :checked="audioPrefs.preSwitchBeep"
                @change="emit('update-prefs', { preSwitchBeep: ($event.target as HTMLInputElement).checked })"
              />
              <span>3-2-1 pre-switch warning beeps</span>
            </label>

            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="accent-[#4f63f5]"
                :checked="audioPrefs.voiceCoach"
                @change="emit('update-prefs', { voiceCoach: ($event.target as HTMLInputElement).checked })"
              />
              <span>Voice coach (announces any exercise name)</span>
            </label>
          </div>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
