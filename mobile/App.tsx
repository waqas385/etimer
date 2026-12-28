import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import ClockIcon from "./src/components/ClockIcon";
import SettingsDrawer from "./src/components/SettingsDrawer";
import {
  type DraftExercise,
  type TimerTask,
  type Workout,
  createWorkoutWithTasks,
  deleteWorkout,
  getTasksByWorkout,
  initDb,
  listWorkouts,
  saveWorkoutWithTasks,
} from "./src/data/tasksDb";
import { useWorkoutTimer } from "./src/hooks/useWorkoutTimer";
import BuildRoutineScreen from "./src/screens/BuildRoutineScreen";
import RunScreen from "./src/screens/RunScreen";
import { COLORS } from "./src/theme";
import { formatDuration } from "./src/utils/time";

type ScreenMode = "run" | "build";

export default function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [activeWorkoutId, setActiveWorkoutId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<TimerTask[]>([]);
  const [screen, setScreen] = useState<ScreenMode>("run");
  const [buildMode, setBuildMode] = useState<"new" | "edit">("new");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    initDb();
    const initial = listWorkouts();
    setWorkouts(initial);
    if (initial.length > 0) {
      setActiveWorkoutId(initial[0].id);
      setTasks(getTasksByWorkout(initial[0].id));
    }
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const activeRoutine = useMemo<Workout | null>(() => {
    if (activeWorkoutId === null) return workouts[0] ?? null;
    return workouts.find((w) => w.id === activeWorkoutId) ?? workouts[0] ?? null;
  }, [workouts, activeWorkoutId]);

  const timer = useWorkoutTimer(activeRoutine, tasks);

  function showToast(message: string) {
    setToast(message);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2600);
  }

  function refreshAll(selectId?: number | null) {
    const all = listWorkouts();
    setWorkouts(all);
    const targetId =
      selectId !== undefined
        ? selectId
        : activeWorkoutId && all.some((w) => w.id === activeWorkoutId)
          ? activeWorkoutId
          : all[0]?.id ?? null;

    setActiveWorkoutId(targetId);
    setTasks(targetId ? getTasksByWorkout(targetId) : []);
  }

  function openCreateRoutine() {
    timer.stopWorkout();
    setSettingsOpen(false);
    setBuildMode("new");
    setScreen("build");
  }

  function openEditRoutine() {
    if (!activeRoutine) {
      openCreateRoutine();
      return;
    }
    timer.stopWorkout();
    setSettingsOpen(false);
    setBuildMode("edit");
    setScreen("build");
  }

  function handleSelectRoutine(id: number) {
    timer.stopWorkout();
    setActiveWorkoutId(id);
    setTasks(getTasksByWorkout(id));
    setSettingsOpen(false);
    setScreen("run");
    const found = workouts.find((w) => w.id === id);
    if (found) showToast(`Loaded "${found.name}"`);
  }

  function handleSaveRoutine(payload: {
    name: string;
    rounds: number;
    exercises: DraftExercise[];
  }) {
    if (buildMode === "new") {
      const id = createWorkoutWithTasks(payload.name, payload.rounds, payload.exercises);
      refreshAll(id);
      showToast(`Saved "${payload.name}"`);
    } else if (activeRoutine) {
      saveWorkoutWithTasks(activeRoutine.id, payload.name, payload.rounds, payload.exercises);
      refreshAll(activeRoutine.id);
      showToast(`Updated "${payload.name}"`);
    }
    setScreen("run");
  }

  function handleDeleteRoutine(workoutId: number) {
    deleteWorkout(workoutId);
    refreshAll(null);
    setScreen("run");
    showToast("Routine deleted");
  }

  const headerSubtitle =
    screen === "build"
      ? buildMode === "new"
        ? "Creating new routine"
        : `Editing ${activeRoutine?.name ?? "routine"}`
      : activeRoutine
        ? `${activeRoutine.name} · ${tasks.length} ${tasks.length === 1 ? "block" : "blocks"} · ${formatDuration(timer.totalWorkoutSec)}`
        : "No routine selected";

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />

        {/* Minimal Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <ClockIcon size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>E-Timer</Text>
              <Text style={styles.brandSubtitle} numberOfLines={1}>
                {headerSubtitle}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {screen === "run" && activeRoutine ? (
              <Pressable style={styles.editBtn} onPress={openEditRoutine}>
                <Text style={styles.editBtnText}>Edit</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={styles.settingsBtn}
              onPress={() => setSettingsOpen(true)}
              accessibilityLabel="Open routines and settings"
            >
              <Text style={styles.settingsIcon}>⚙</Text>
            </Pressable>
          </View>
        </View>

        {/* Active Screen */}
        {screen === "run" ? (
          <RunScreen
            routine={activeRoutine}
            tasks={tasks}
            phase={timer.phase}
            pausedPhase={timer.pausedPhase}
            currentRound={timer.currentRound}
            activeIndex={timer.activeIndex}
            activeTask={timer.activeTask}
            activeRemainingSec={timer.activeRemainingSec}
            activeFraction={timer.activeFraction}
            totalWorkoutSec={timer.totalWorkoutSec}
            remainingWorkoutSec={timer.remainingWorkoutSec}
            nextPreview={timer.nextPreview}
            totalBlocks={timer.totalBlocks}
            completedBlocks={timer.completedBlocks}
            onStart={timer.startWorkout}
            onPause={timer.pauseWorkout}
            onContinue={timer.continueWorkout}
            onStop={timer.stopWorkout}
            onSkip={timer.skipExercise}
            onAddSeconds={timer.addExtraSeconds}
            onEdit={openEditRoutine}
            onCreateNew={openCreateRoutine}
          />
        ) : (
          <BuildRoutineScreen
            mode={buildMode}
            initialRoutine={buildMode === "edit" ? activeRoutine : null}
            initialTasks={buildMode === "edit" ? tasks : []}
            onSave={handleSaveRoutine}
            onDelete={handleDeleteRoutine}
            onCancel={() => setScreen("run")}
          />
        )}

        {/* Settings / Saved Routines Drawer */}
        <SettingsDrawer
          visible={settingsOpen}
          routines={workouts}
          activeRoutineId={activeRoutine?.id ?? null}
          audioPrefs={timer.audioPrefs}
          onClose={() => setSettingsOpen(false)}
          onSelectRoutine={handleSelectRoutine}
          onCreateRoutine={openCreateRoutine}
          onUpdatePrefs={timer.updateAudioPrefs}
          onTestSound={timer.testSound}
        />

        {/* Non-blocking Toast */}
        {toast ? (
          <View style={styles.toast}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  brandSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsIcon: {
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  toast: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },
});
