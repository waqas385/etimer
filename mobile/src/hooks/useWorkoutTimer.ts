import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Speech from "expo-speech";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import type { TimerTask, Workout } from "../data/tasksDb";
import { formatNaturalDuration, totalRoutineDuration } from "../utils/time";

export type TimerPhase = "idle" | "getReady" | "running" | "paused" | "completed";
export type SoundCueType = "start" | "change" | "finish";

export type AudioPreferences = {
  soundEnabled: boolean;
  getReadySeconds: 0 | 3;
  voiceCoach: boolean;
};

const AUDIO_PREFS_KEY = "etimer.v2.audioPrefs";

const DEFAULT_PREFS: AudioPreferences = {
  soundEnabled: true,
  getReadySeconds: 3,
  voiceCoach: false,
};

export function useWorkoutTimer(routine: Workout | null, tasks: TimerTask[]) {
  const [phase, setPhase] = useState<TimerPhase>("idle");
  const [currentRound, setCurrentRound] = useState(1);
  const [activeIndex, setActiveIndex] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [endAtMs, setEndAtMs] = useState<number | null>(null);
  const [pausedRemainingMs, setPausedRemainingMs] = useState<number | null>(null);
  const [pausedPhase, setPausedPhase] = useState<"getReady" | "running" | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPreferences>(DEFAULT_PREFS);

  const finishingRef = useRef(false);
  const speechTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startSoundRef = useRef<Audio.Sound | null>(null);
  const changeSoundRef = useRef<Audio.Sound | null>(null);
  const finishSoundRef = useRef<Audio.Sound | null>(null);

  const rounds = Math.max(1, routine?.rounds ?? 1);

  // Load persisted audio preferences and preload sounds
  useEffect(() => {
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(AUDIO_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
          setAudioPrefs((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // Ignore storage error
      }
      await loadSounds();
    })();

    return () => {
      clearSpeech();
      void unloadSounds();
    };
  }, []);

  // Save audio preferences when changed
  useEffect(() => {
    void AsyncStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(audioPrefs));
  }, [audioPrefs]);

  // Reset cleanly when switching routines
  useEffect(() => {
    stopWorkout();
  }, [routine?.id]);

  // Keep screen awake during active workouts
  useEffect(() => {
    const active = phase === "running" || phase === "getReady";
    if (active) {
      void activateKeepAwakeAsync();
    } else {
      deactivateKeepAwake();
    }
    return () => {
      deactivateKeepAwake();
    };
  }, [phase]);

  // Re-sync timestamp smoothly when returning from background/lock screen (NO auto-pause!)
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (nextState === "active") {
        setNowMs(Date.now());
      }
    });
    return () => sub.remove();
  }, []);

  // Smooth ticking for circular progress ring
  useEffect(() => {
    if (phase !== "running" && phase !== "getReady") return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 150);
    return () => clearInterval(id);
  }, [phase]);

  // Detect end of current phase/exercise
  useEffect(() => {
    if ((phase !== "running" && phase !== "getReady") || endAtMs === null) return;
    if (nowMs >= endAtMs && !finishingRef.current) {
      finishingRef.current = true;
      if (phase === "getReady") {
        beginExercise(activeIndex, true);
      } else {
        advanceExercise();
      }
      finishingRef.current = false;
    }
  }, [nowMs, phase, endAtMs, activeIndex, currentRound, tasks, rounds]);

  async function loadSounds(): Promise<void> {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        interruptionModeIOS: InterruptionModeIOS.DuckOthers,
        interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
        shouldDuckAndroid: true,
      });

      const startSound = new Audio.Sound();
      const changeSound = new Audio.Sound();
      const finishSound = new Audio.Sound();

      await startSound.loadAsync(require("../../assets/sounds/start-fire.mp3"));
      await changeSound.loadAsync(require("../../assets/sounds/change.m4a"));
      await finishSound.loadAsync(require("../../assets/sounds/finish-celebration.wav"));

      startSoundRef.current = startSound;
      changeSoundRef.current = changeSound;
      finishSoundRef.current = finishSound;
    } catch {
      // Keep workout timer resilient if audio fails on device
    }
  }

  async function unloadSounds(): Promise<void> {
    await startSoundRef.current?.unloadAsync();
    await changeSoundRef.current?.unloadAsync();
    await finishSoundRef.current?.unloadAsync();
  }

  async function playCue(type: SoundCueType, force = false): Promise<void> {
    if (!force && !audioPrefs.soundEnabled) return;
    const ref =
      type === "start" ? startSoundRef : type === "change" ? changeSoundRef : finishSoundRef;
    const sound = ref.current;
    if (!sound) return;
    try {
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } catch {
      // Ignore transient playback failure
    }
  }

  function clearSpeech(): void {
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    try {
      void Speech.stop();
    } catch {
      // Ignore
    }
  }

  function speakText(text: string, delayMs = 280): void {
    if (!audioPrefs.voiceCoach) return;
    clearSpeech();
    speechTimeoutRef.current = setTimeout(() => {
      try {
        Speech.speak(text, { rate: 1.0 });
      } catch {
        // Ignore TTS error
      }
    }, delayMs);
  }

  function beginExercise(index: number, isFirst: boolean): void {
    const task = tasks[index];
    if (!task) return;
    const now = Date.now();
    setActiveIndex(index);
    setNowMs(now);
    setEndAtMs(now + task.durationSec * 1000);
    setPausedRemainingMs(null);
    setPausedPhase(null);
    setPhase("running");
    void playCue(isFirst ? "start" : "change");
    const label = task.type === "rest" ? "Rest" : task.title;
    speakText(`${label}, ${formatNaturalDuration(task.durationSec)}`, 300);
  }

  function startWorkout(fromIndex = 0): void {
    if (tasks.length === 0) return;
    const safeIdx = Math.max(0, Math.min(fromIndex, tasks.length - 1));
    setCurrentRound(1);
    setActiveIndex(safeIdx);

    if (fromIndex === 0 && audioPrefs.getReadySeconds > 0) {
      const now = Date.now();
      setNowMs(now);
      setEndAtMs(now + audioPrefs.getReadySeconds * 1000);
      setPausedRemainingMs(null);
      setPausedPhase(null);
      setPhase("getReady");
      speakText(`Get ready. First up: ${tasks[0].title}`, 0);
    } else {
      beginExercise(safeIdx, true);
    }
  }

  function pauseWorkout(): void {
    if ((phase !== "running" && phase !== "getReady") || endAtMs === null) return;
    setPausedPhase(phase);
    setPausedRemainingMs(Math.max(0, endAtMs - Date.now()));
    setPhase("paused");
  }

  function continueWorkout(): void {
    if (phase !== "paused") return;
    const fallbackMs = (tasks[activeIndex]?.durationSec ?? 1) * 1000;
    const ms =
      pausedRemainingMs !== null && pausedRemainingMs > 0 ? pausedRemainingMs : fallbackMs;
    const now = Date.now();
    setNowMs(now);
    setEndAtMs(now + ms);
    setPausedRemainingMs(null);
    setPhase(pausedPhase ?? "running");
  }

  function stopWorkout(): void {
    clearSpeech();
    setPhase("idle");
    setCurrentRound(1);
    setActiveIndex(0);
    setEndAtMs(null);
    setPausedRemainingMs(null);
    setPausedPhase(null);
  }

  function addExtraSeconds(seconds = 15): void {
    if (phase === "running" && endAtMs !== null) {
      setEndAtMs(endAtMs + seconds * 1000);
    } else if (phase === "paused" && pausedRemainingMs !== null) {
      setPausedRemainingMs(pausedRemainingMs + seconds * 1000);
    }
  }

  function advanceExercise(): void {
    if (tasks.length === 0) {
      stopWorkout();
      return;
    }
    if (activeIndex + 1 < tasks.length) {
      beginExercise(activeIndex + 1, false);
    } else if (currentRound < rounds) {
      setCurrentRound((prev) => prev + 1);
      beginExercise(0, false);
    } else {
      setPhase("completed");
      setEndAtMs(null);
      setPausedRemainingMs(null);
      setPausedPhase(null);
      void playCue("finish");
      speakText("Workout complete! Great job.", 320);
    }
  }

  function updateAudioPrefs(patch: Partial<AudioPreferences>): void {
    setAudioPrefs((prev) => ({ ...prev, ...patch }));
  }

  const activeTask = useMemo<TimerTask | null>(() => {
    if (tasks.length === 0) return null;
    return tasks[activeIndex] ?? tasks[0] ?? null;
  }, [tasks, activeIndex]);

  const activeRemainingSec = useMemo(() => {
    if (!activeTask) return 0;
    if ((phase === "getReady" || phase === "running") && endAtMs !== null) {
      return Math.max(0, (endAtMs - nowMs) / 1000);
    }
    if (phase === "paused" && pausedRemainingMs !== null) {
      return Math.max(0, pausedRemainingMs / 1000);
    }
    if (phase === "completed") return 0;
    return activeTask.durationSec;
  }, [activeTask, phase, endAtMs, nowMs, pausedRemainingMs]);

  const activeFraction = useMemo(() => {
    if (!activeTask) return 0;
    if (phase === "idle" || phase === "completed") return 1;
    if (phase === "getReady" || (phase === "paused" && pausedPhase === "getReady")) {
      return activeRemainingSec / Math.max(1, audioPrefs.getReadySeconds || 3);
    }
    return activeTask.durationSec > 0 ? activeRemainingSec / activeTask.durationSec : 0;
  }, [activeTask, phase, pausedPhase, activeRemainingSec, audioPrefs.getReadySeconds]);

  const totalWorkoutSec = useMemo(() => totalRoutineDuration(tasks, rounds), [tasks, rounds]);

  const remainingWorkoutSec = useMemo(() => {
    if (tasks.length === 0 || phase === "completed") return 0;
    if (phase === "idle") return totalWorkoutSec;
    const singleRound = tasks.reduce((sum, t) => sum + t.durationSec, 0);
    const laterRounds = Math.max(0, rounds - currentRound) * singleRound;
    const restOfRound = tasks.slice(activeIndex + 1).reduce((sum, t) => sum + t.durationSec, 0);
    if (phase === "getReady" || (phase === "paused" && pausedPhase === "getReady")) {
      return activeRemainingSec + (tasks[activeIndex]?.durationSec ?? 0) + restOfRound + laterRounds;
    }
    return activeRemainingSec + restOfRound + laterRounds;
  }, [tasks, rounds, phase, pausedPhase, currentRound, activeIndex, activeRemainingSec, totalWorkoutSec]);

  const nextPreview = useMemo(() => {
    if (tasks.length === 0) return null;
    if (phase === "idle") {
      if (tasks[1]) return { title: tasks[1].title, durationSec: tasks[1].durationSec };
      if (rounds > 1) {
        return { title: tasks[0].title, durationSec: tasks[0].durationSec, roundLabel: "Round 2" };
      }
      return null;
    }
    if (phase === "getReady" || (phase === "paused" && pausedPhase === "getReady")) {
      return tasks[activeIndex]
        ? { title: tasks[activeIndex].title, durationSec: tasks[activeIndex].durationSec }
        : null;
    }
    if (activeIndex + 1 < tasks.length) {
      return { title: tasks[activeIndex + 1].title, durationSec: tasks[activeIndex + 1].durationSec };
    }
    if (currentRound < rounds) {
      return {
        title: tasks[0].title,
        durationSec: tasks[0].durationSec,
        roundLabel: `Round ${currentRound + 1}`,
      };
    }
    return null;
  }, [tasks, rounds, phase, pausedPhase, currentRound, activeIndex]);

  const totalBlocks = tasks.length * rounds;
  const completedBlocks =
    phase === "completed"
      ? totalBlocks
      : phase === "running" || phase === "paused"
        ? (currentRound - 1) * tasks.length + activeIndex
        : 0;

  return {
    phase,
    pausedPhase,
    currentRound,
    activeIndex,
    activeTask,
    activeRemainingSec,
    activeFraction,
    totalWorkoutSec,
    remainingWorkoutSec,
    nextPreview,
    totalBlocks,
    completedBlocks,
    audioPrefs,
    updateAudioPrefs,
    startWorkout,
    pauseWorkout,
    continueWorkout,
    stopWorkout,
    addExtraSeconds,
    skipExercise: advanceExercise,
    testSound: (type: SoundCueType) => void playCue(type, true),
  };
}
