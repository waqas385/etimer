import { computed, onMounted, onUnmounted, ref, watch, type ComputedRef, type Ref } from "vue";
import type { AudioPreferences, ExerciseItem, TimerPhase, WorkoutRoutine } from "../types/workout";
import { formatDuration, formatNaturalDuration, totalRoutineDuration } from "../utils/time";

export type SoundCueType = "start" | "change" | "finish";

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

const DEFAULT_TITLE = "E-Timer — Workout Interval Timer";

export function useWorkoutTimer(
  routine: ComputedRef<WorkoutRoutine | null>,
  audioPrefs: Ref<AudioPreferences>,
  onNotify?: (message: string) => void
) {
  const phase = ref<TimerPhase>("idle");
  const currentRound = ref(1);
  const activeIndex = ref(0);
  const nowMs = ref(Date.now());
  const endAtMs = ref<number | null>(null);
  const pausedRemainingMs = ref<number | null>(null);
  const pausedPhase = ref<"getReady" | "running" | null>(null);
  const lastBeepedSec = ref<number | null>(null);

  let intervalId: number | null = null;
  let audioCtx: AudioContext | null = null;
  let wakeLock: WakeLockSentinelLike | null = null;
  let speechTimeoutId: number | null = null;

  const sounds: Record<SoundCueType, HTMLAudioElement | null> = {
    start: null,
    change: null,
    finish: null,
  };

  onMounted(() => {
    try {
      sounds.start = new Audio("/sounds/start-fire.mp3");
      sounds.change = new Audio("/sounds/change.m4a");
      sounds.finish = new Audio("/sounds/finish-celebration.wav");
      sounds.start.load();
      sounds.change.load();
      sounds.finish.load();
    } catch {
      // Keep timer working even if audio loading fails
    }
  });

  onUnmounted(() => {
    clearTicker();
    cancelSpeech();
    void releaseWakeLock();
    document.title = DEFAULT_TITLE;
  });

  function clearTicker(): void {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function startTicker(): void {
    clearTicker();
    intervalId = window.setInterval(() => {
      nowMs.value = Date.now();
      tick();
    }, 150);
  }

  async function acquireWakeLock(): Promise<void> {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
      };
      if (nav.wakeLock && !wakeLock) {
        wakeLock = await nav.wakeLock.request("screen");
      }
    } catch {
      // Optional enhancement
    }
  }

  async function releaseWakeLock(): Promise<void> {
    try {
      if (wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch {
      wakeLock = null;
    }
  }

  function playBeep(): void {
    if (!audioPrefs.value.soundEnabled) return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtx) audioCtx = new AudioCtor();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch {
      // Ignore Web Audio restriction
    }
  }

  function playCue(type: SoundCueType, force = false): void {
    if (!force && !audioPrefs.value.soundEnabled) return;
    const audio = sounds[type];
    if (!audio) return;
    try {
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Browser autoplay policies may block until user interacts
        });
      }
    } catch {
      // Keep workout moving even if sound fails
    }
  }

  function cancelSpeech(): void {
    if (speechTimeoutId !== null) {
      window.clearTimeout(speechTimeoutId);
      speechTimeoutId = null;
    }
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }

  function speak(text: string, delayMs = 260): void {
    if (!audioPrefs.value.voiceCoach || !("speechSynthesis" in window)) return;
    cancelSpeech();
    speechTimeoutId = window.setTimeout(() => {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.02;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS failure
      }
    }, delayMs);
  }

  const activeExercise = computed<ExerciseItem | null>(() => {
    const r = routine.value;
    if (!r || r.exercises.length === 0) return null;
    return r.exercises[activeIndex.value] ?? r.exercises[0] ?? null;
  });

  const activeRemainingSec = computed<number>(() => {
    const ex = activeExercise.value;
    if (!ex) return 0;
    if ((phase.value === "getReady" || phase.value === "running") && endAtMs.value !== null) {
      return Math.max(0, (endAtMs.value - nowMs.value) / 1000);
    }
    if (phase.value === "paused" && pausedRemainingMs.value !== null) {
      return Math.max(0, pausedRemainingMs.value / 1000);
    }
    if (phase.value === "completed") return 0;
    return ex.durationSec;
  });

  const activeFraction = computed<number>(() => {
    const r = routine.value;
    const ex = activeExercise.value;
    if (!r || !ex) return 0;
    if (phase.value === "completed") return 1;
    if (phase.value === "idle") return 1;
    if (phase.value === "getReady" || (phase.value === "paused" && pausedPhase.value === "getReady")) {
      const total = Math.max(1, audioPrefs.value.getReadySeconds || 3);
      return activeRemainingSec.value / total;
    }
    return ex.durationSec > 0 ? activeRemainingSec.value / ex.durationSec : 0;
  });

  const totalWorkoutSec = computed<number>(() => {
    const r = routine.value;
    if (!r) return 0;
    return totalRoutineDuration(r.exercises, r.rounds);
  });

  const remainingWorkoutSec = computed<number>(() => {
    const r = routine.value;
    if (!r || r.exercises.length === 0 || phase.value === "completed") return 0;
    if (phase.value === "idle") return totalWorkoutSec.value;
    const singleRound = r.exercises.reduce((sum, e) => sum + e.durationSec, 0);
    const laterRounds = Math.max(0, r.rounds - currentRound.value) * singleRound;
    const restOfRound = r.exercises
      .slice(activeIndex.value + 1)
      .reduce((sum, e) => sum + e.durationSec, 0);

    if (phase.value === "getReady" || (phase.value === "paused" && pausedPhase.value === "getReady")) {
      const currentDur = r.exercises[activeIndex.value]?.durationSec ?? 0;
      return activeRemainingSec.value + currentDur + restOfRound + laterRounds;
    }
    return activeRemainingSec.value + restOfRound + laterRounds;
  });

  const nextPreview = computed<{ title: string; durationSec: number; roundLabel?: string } | null>(() => {
    const r = routine.value;
    if (!r || r.exercises.length === 0) return null;
    if (phase.value === "idle") {
      if (r.exercises[1]) return { title: r.exercises[1].title, durationSec: r.exercises[1].durationSec };
      if (r.rounds > 1 && r.exercises[0]) {
        return { title: r.exercises[0].title, durationSec: r.exercises[0].durationSec, roundLabel: "Round 2" };
      }
      return null;
    }
    if (phase.value === "getReady" || (phase.value === "paused" && pausedPhase.value === "getReady")) {
      const ex = r.exercises[activeIndex.value];
      return ex ? { title: ex.title, durationSec: ex.durationSec } : null;
    }
    if (activeIndex.value + 1 < r.exercises.length) {
      const next = r.exercises[activeIndex.value + 1];
      return next ? { title: next.title, durationSec: next.durationSec } : null;
    }
    if (currentRound.value < r.rounds && r.exercises[0]) {
      return {
        title: r.exercises[0].title,
        durationSec: r.exercises[0].durationSec,
        roundLabel: `Round ${currentRound.value + 1}`,
      };
    }
    return null;
  });

  const totalBlocks = computed(() => {
    const r = routine.value;
    return r ? r.exercises.length * r.rounds : 0;
  });

  const completedBlocks = computed(() => {
    const r = routine.value;
    if (!r || r.exercises.length === 0) return 0;
    if (phase.value === "completed") return totalBlocks.value;
    if (phase.value === "running" || phase.value === "paused") {
      return (currentRound.value - 1) * r.exercises.length + activeIndex.value;
    }
    return 0;
  });

  function beginCurrentExercise(isFirst: boolean): void {
    const r = routine.value;
    const ex = r?.exercises[activeIndex.value];
    if (!ex) return;
    nowMs.value = Date.now();
    phase.value = "running";
    endAtMs.value = nowMs.value + ex.durationSec * 1000;
    pausedRemainingMs.value = null;
    pausedPhase.value = null;
    lastBeepedSec.value = null;
    playCue(isFirst ? "start" : "change");
    const label = ex.type === "rest" ? "Rest" : ex.title;
    speak(`${label}, ${formatNaturalDuration(ex.durationSec)}`, 280);
    void acquireWakeLock();
    startTicker();
  }

  function startWorkout(fromIndex = 0): void {
    const r = routine.value;
    if (!r || r.exercises.length === 0) return;
    activeIndex.value = Math.max(0, Math.min(fromIndex, r.exercises.length - 1));
    currentRound.value = 1;
    lastBeepedSec.value = null;

    if (fromIndex === 0 && audioPrefs.value.getReadySeconds > 0) {
      nowMs.value = Date.now();
      phase.value = "getReady";
      endAtMs.value = nowMs.value + audioPrefs.value.getReadySeconds * 1000;
      pausedRemainingMs.value = null;
      pausedPhase.value = null;
      const first = r.exercises[0];
      if (first) {
        speak(`Get ready. First up: ${first.title}`, 0);
      }
      void acquireWakeLock();
      startTicker();
    } else {
      beginCurrentExercise(true);
    }
  }

  function pauseWorkout(): void {
    if ((phase.value !== "running" && phase.value !== "getReady") || endAtMs.value === null) return;
    pausedPhase.value = phase.value;
    pausedRemainingMs.value = Math.max(0, endAtMs.value - Date.now());
    phase.value = "paused";
    clearTicker();
    void releaseWakeLock();
  }

  function continueWorkout(): void {
    if (phase.value !== "paused") return;
    const ms =
      pausedRemainingMs.value !== null && pausedRemainingMs.value > 0
        ? pausedRemainingMs.value
        : (activeExercise.value?.durationSec ?? 1) * 1000;
    nowMs.value = Date.now();
    phase.value = pausedPhase.value ?? "running";
    endAtMs.value = nowMs.value + ms;
    pausedRemainingMs.value = null;
    lastBeepedSec.value = null;
    void acquireWakeLock();
    startTicker();
  }

  function stopWorkout(): void {
    clearTicker();
    cancelSpeech();
    void releaseWakeLock();
    phase.value = "idle";
    activeIndex.value = 0;
    currentRound.value = 1;
    endAtMs.value = null;
    pausedRemainingMs.value = null;
    pausedPhase.value = null;
    lastBeepedSec.value = null;
    document.title = DEFAULT_TITLE;
  }

  function addExtraSeconds(seconds = 15): void {
    if (phase.value === "running" && endAtMs.value !== null) {
      endAtMs.value += seconds * 1000;
      nowMs.value = Date.now();
      onNotify?.(`Added +${seconds}s`);
    } else if (phase.value === "paused" && pausedRemainingMs.value !== null) {
      pausedRemainingMs.value += seconds * 1000;
      onNotify?.(`Added +${seconds}s`);
    }
  }

  function advanceExercise(manualSkip = false): void {
    const r = routine.value;
    if (!r || r.exercises.length === 0) {
      stopWorkout();
      return;
    }
    if (activeIndex.value + 1 < r.exercises.length) {
      activeIndex.value += 1;
      beginCurrentExercise(false);
      if (manualSkip) {
        const next = r.exercises[activeIndex.value];
        if (next) onNotify?.(`Skipped to ${next.title}`);
      }
    } else if (currentRound.value < r.rounds) {
      currentRound.value += 1;
      activeIndex.value = 0;
      beginCurrentExercise(false);
      onNotify?.(`Round ${currentRound.value} of ${r.rounds}`);
    } else {
      clearTicker();
      void releaseWakeLock();
      phase.value = "completed";
      endAtMs.value = null;
      pausedRemainingMs.value = null;
      pausedPhase.value = null;
      playCue("finish");
      speak("Workout complete! Great job.", 320);
      onNotify?.("Workout complete!");
      document.title = "Done · E-Timer";
    }
  }

  function tick(): void {
    if ((phase.value !== "running" && phase.value !== "getReady") || endAtMs.value === null) return;
    const rem = Math.max(0, (endAtMs.value - nowMs.value) / 1000);
    const secCeil = Math.ceil(rem);

    if (
      audioPrefs.value.preSwitchBeep &&
      secCeil <= 3 &&
      secCeil >= 1 &&
      secCeil !== lastBeepedSec.value
    ) {
      lastBeepedSec.value = secCeil;
      playBeep();
    }

    if (rem <= 0) {
      lastBeepedSec.value = null;
      if (phase.value === "getReady") {
        beginCurrentExercise(true);
      } else {
        advanceExercise(false);
      }
    }
  }

  // Keep browser tab title live while running
  watch([phase, activeRemainingSec, activeExercise], () => {
    if (phase.value === "running" && activeExercise.value) {
      const tag = activeExercise.value.type === "rest" ? "REST" : "WORK";
      document.title = `[${tag} ${formatDuration(activeRemainingSec.value)}] ${activeExercise.value.title} · E-Timer`;
    } else if (phase.value === "getReady") {
      document.title = `Ready ${Math.max(1, Math.ceil(activeRemainingSec.value))} · E-Timer`;
    } else if (phase.value === "paused") {
      document.title = `Paused · E-Timer`;
    } else if (phase.value === "idle") {
      document.title = DEFAULT_TITLE;
    }
  });

  // Reset if routine switches or becomes empty
  watch(
    () => routine.value?.id,
    () => {
      stopWorkout();
    }
  );

  return {
    phase,
    currentRound,
    activeIndex,
    pausedPhase,
    activeExercise,
    activeRemainingSec,
    activeFraction,
    totalWorkoutSec,
    remainingWorkoutSec,
    nextPreview,
    totalBlocks,
    completedBlocks,
    startWorkout,
    pauseWorkout,
    continueWorkout,
    stopWorkout,
    addExtraSeconds,
    skipExercise: () => advanceExercise(true),
    testSound: (type: SoundCueType) => playCue(type, true),
  };
}
