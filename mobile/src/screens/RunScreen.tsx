import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import CircularTimer from "../components/CircularTimer";
import type { TimerTask, Workout } from "../data/tasksDb";
import type { TimerPhase } from "../hooks/useWorkoutTimer";
import { COLORS, RADIUS } from "../theme";
import { formatDuration, formatEta } from "../utils/time";

type RunScreenProps = {
  routine: Workout | null;
  tasks: TimerTask[];
  phase: TimerPhase;
  pausedPhase: "getReady" | "running" | null;
  currentRound: number;
  activeIndex: number;
  activeTask: TimerTask | null;
  activeRemainingSec: number;
  activeFraction: number;
  totalWorkoutSec: number;
  remainingWorkoutSec: number;
  nextPreview: { title: string; durationSec: number; roundLabel?: string } | null;
  totalBlocks: number;
  completedBlocks: number;
  onStart: (fromIndex?: number) => void;
  onPause: () => void;
  onContinue: () => void;
  onStop: () => void;
  onSkip: () => void;
  onAddSeconds: (seconds: number) => void;
  onEdit: () => void;
  onCreateNew: () => void;
};

export default function RunScreen({
  routine,
  tasks,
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
  onStart,
  onPause,
  onContinue,
  onStop,
  onSkip,
  onAddSeconds,
  onEdit,
  onCreateNew,
}: RunScreenProps) {
  const hasTasks = tasks.length > 0;
  const isRestActive = activeTask?.type === "rest";

  const ringColor = !routine || !hasTasks
    ? COLORS.border
    : phase === "getReady" || phase === "paused"
      ? COLORS.warning
      : phase === "completed"
        ? COLORS.work
        : isRestActive
          ? COLORS.rest
          : COLORS.work;

  const badgeLabel = !routine || !hasTasks
    ? "EMPTY"
    : phase === "getReady"
      ? "GET READY"
      : phase === "paused"
        ? "PAUSED"
        : phase === "completed"
          ? "DONE"
          : phase === "running"
            ? isRestActive
              ? "REST"
              : "WORK"
            : "READY";

  const badgeBg =
    phase === "running"
      ? isRestActive
        ? COLORS.restSoft
        : COLORS.workSoft
      : phase === "getReady" || phase === "paused"
        ? COLORS.warningSoft
        : phase === "completed"
          ? COLORS.workSoft
          : COLORS.primarySoft;

  const badgeTextColor =
    phase === "running"
      ? isRestActive
        ? COLORS.restText
        : COLORS.workText
      : phase === "getReady" || phase === "paused"
        ? COLORS.warningText
        : phase === "completed"
          ? COLORS.workText
          : COLORS.primary;

  const timeText = !routine || !hasTasks
    ? "00:00"
    : phase === "completed"
      ? "DONE"
      : phase === "getReady" || (phase === "paused" && pausedPhase === "getReady")
        ? String(Math.max(1, Math.ceil(activeRemainingSec)))
        : formatDuration(activeRemainingSec);

  const sublabel = !routine || !hasTasks
    ? "No Routine"
    : phase === "completed"
      ? "Workout Complete"
      : phase === "getReady" || (phase === "paused" && pausedPhase === "getReady")
        ? "Starting In"
        : phase === "running"
          ? isRestActive
            ? "Recover & Breathe"
            : "Keep Going"
          : phase === "paused"
            ? "Paused"
            : isRestActive
              ? "First Rest"
              : "First Exercise";

  const stepText = !routine || !hasTasks
    ? "Create a routine in Settings"
    : phase === "completed"
      ? `${routine.rounds} ${routine.rounds === 1 ? "round" : "rounds"} finished`
      : phase === "getReady"
        ? `Round 1/${routine.rounds} · Prepare`
        : `Round ${currentRound}/${routine.rounds} · ${activeIndex + 1} of ${tasks.length}`;

  const heroTitle = !routine || !hasTasks
    ? "Ready to train"
    : phase === "completed"
      ? `${routine.name} finished!`
      : phase === "getReady"
        ? `Get ready: ${activeTask?.title ?? ""}`
        : activeTask?.title ?? routine.name;

  const nextText = !routine || !hasTasks
    ? "Open Settings → Create New Routine"
    : phase === "completed"
      ? `Total time: ${formatDuration(totalWorkoutSec)}`
      : nextPreview
        ? `${nextPreview.roundLabel ? `${nextPreview.roundLabel}: ` : ""}${nextPreview.title} · ${formatDuration(nextPreview.durationSec)}`
        : phase === "idle"
          ? "Single block routine"
          : "Final block!";

  const overallPercent = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Timer Card */}
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.routineTitle} numberOfLines={1}>
            {routine ? routine.name : "No Routine"}
          </Text>
          <View style={[styles.phasePill, { backgroundColor: badgeBg }]}>
            <View style={[styles.phaseDot, { backgroundColor: ringColor }]} />
            <Text style={[styles.phaseText, { color: badgeTextColor }]}>{badgeLabel}</Text>
          </View>
        </View>

        <CircularTimer
          fraction={activeFraction}
          color={ringColor}
          timeText={timeText}
          sublabel={sublabel}
          stepText={stepText}
        />

        <View style={styles.heroInfoBlock}>
          <Text style={styles.heroTitle}>{heroTitle}</Text>
          <View style={styles.nextBanner}>
            <Text style={styles.nextLabel}>NEXT</Text>
            <Text style={styles.nextValue} numberOfLines={1}>
              {nextText}
            </Text>
          </View>
        </View>

        {/* State-Adaptive Controls */}
        <View style={styles.controlsWrap}>
          {!routine || !hasTasks ? (
            <Pressable style={styles.primaryBtn} onPress={onCreateNew}>
              <Text style={styles.primaryBtnText}>+ Create New Routine</Text>
            </Pressable>
          ) : phase === "idle" ? (
            <Pressable style={styles.primaryBtn} onPress={() => onStart(0)}>
              <Text style={styles.primaryBtnText}>▶  Start Workout</Text>
            </Pressable>
          ) : phase === "running" || phase === "getReady" ? (
            <>
              <View style={styles.buttonRow}>
                <Pressable style={styles.warningBtn} onPress={onPause}>
                  <Text style={styles.primaryBtnText}>⏸  Pause</Text>
                </Pressable>
                <Pressable style={styles.dangerOutlineBtn} onPress={onStop}>
                  <Text style={styles.dangerOutlineText}>■  Stop</Text>
                </Pressable>
              </View>
              <View style={styles.buttonRow}>
                <Pressable style={styles.subtleBtn} onPress={() => onAddSeconds(15)}>
                  <Text style={styles.subtleBtnText}>+15s</Text>
                </Pressable>
                <Pressable style={styles.subtleBtn} onPress={onSkip}>
                  <Text style={styles.subtleBtnText}>⏭  Skip</Text>
                </Pressable>
              </View>
            </>
          ) : phase === "paused" ? (
            <View style={styles.buttonRow}>
              <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={onContinue}>
                <Text style={styles.primaryBtnText}>▶  Continue</Text>
              </Pressable>
              <Pressable style={styles.dangerOutlineBtn} onPress={onStop}>
                <Text style={styles.dangerOutlineText}>■  Stop</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={() => onStart(0)}>
                <Text style={styles.primaryBtnText}>↻  Go Again</Text>
              </Pressable>
              <Pressable style={styles.subtleBtn} onPress={onStop}>
                <Text style={styles.subtleBtnText}>Reset</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.metaFooter}>
          <Text style={styles.metaText}>
            {phase === "idle"
              ? `Total: ${formatDuration(totalWorkoutSec)}`
              : `Left: ${formatDuration(remainingWorkoutSec)}`}
          </Text>
          <Text style={styles.metaText}>
            {routine ? `${routine.rounds}× ${routine.rounds > 1 ? "rounds" : "round"}` : "0×"}
          </Text>
          <Text style={styles.metaText}>
            {remainingWorkoutSec > 0 ? `Done ~${formatEta(remainingWorkoutSec)}` : "Done --:--"}
          </Text>
        </View>
      </View>

      {/* Exercises List Beneath Timer */}
      <View style={styles.card}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Exercises</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {tasks.length} {tasks.length === 1 ? "block" : "blocks"}
            </Text>
          </View>
        </View>

        {!routine || !hasTasks ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyBoxText}>
              No exercises yet. Tap Edit or open Settings to create a routine.
            </Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {tasks.map((task, idx) => {
              const isRest = task.type === "rest";
              const isActive =
                idx === activeIndex &&
                (phase === "running" || phase === "paused" || phase === "getReady");
              const isDone =
                phase === "completed" ||
                ((phase === "running" || phase === "paused") && idx < activeIndex);
              const pct =
                isActive && phase !== "getReady" && task.durationSec > 0
                  ? Math.max(0, Math.min(100, (1 - activeRemainingSec / task.durationSec) * 100))
                  : 0;

              return (
                <View
                  key={task.id}
                  style={[
                    styles.taskRow,
                    isActive && (isRest ? styles.taskRowActiveRest : styles.taskRowActiveWork),
                  ]}
                >
                  {isActive && (
                    <View
                      style={[
                        styles.rowProgressFill,
                        {
                          width: `${pct}%`,
                          backgroundColor: isRest ? COLORS.rest : COLORS.work,
                        },
                      ]}
                    />
                  )}
                  <View style={[styles.indexCircle, isDone && styles.indexCircleDone]}>
                    <Text style={[styles.indexText, isDone && styles.indexTextDone]}>
                      {isDone ? "✓" : idx + 1}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.taskTitleRow}>
                      <Text
                        style={[styles.taskTitle, isDone && styles.taskTitleDone]}
                        numberOfLines={1}
                      >
                        {task.title}
                      </Text>
                      <View
                        style={[
                          styles.typePill,
                          isRest ? styles.typePillRest : styles.typePillWork,
                        ]}
                      >
                        <Text
                          style={[
                            styles.typePillText,
                            isRest ? styles.typePillTextRest : styles.typePillTextWork,
                          ]}
                        >
                          {isRest ? "REST" : "WORK"}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.taskDuration}>
                      {isActive && phase === "running"
                        ? `${formatDuration(activeRemainingSec)} left · `
                        : ""}
                      {formatDuration(task.durationSec)}
                    </Text>
                  </View>

                  <Pressable
                    style={styles.jumpBtn}
                    onPress={() => onStart(idx)}
                    accessibilityLabel={`Start from ${task.title}`}
                  >
                    <Text style={styles.jumpBtnText}>▶</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {/* Overall Progress Footer */}
        <View style={styles.progressFooter}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${overallPercent}%` }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.metaText}>
              {completedBlocks} of {totalBlocks} blocks completed
            </Text>
            <Pressable onPress={onEdit}>
              <Text style={styles.editLink}>Edit exercises</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 16,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  routineTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
    flex: 1,
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  phaseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  phaseText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  heroInfoBlock: {
    gap: 10,
    alignItems: "center",
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  nextBanner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  nextLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: COLORS.textMuted,
  },
  nextValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  controlsWrap: {
    gap: 10,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.button,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  warningBtn: {
    flex: 1,
    backgroundColor: COLORS.warning,
    borderRadius: RADIUS.button,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerOutlineBtn: {
    flex: 1,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.button,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerOutlineText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: "700",
  },
  subtleBtn: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  subtleBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  metaFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontVariant: ["tabular-nums"],
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  countBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
  },
  emptyBoxText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  taskList: {
    gap: 8,
  },
  taskRow: {
    position: "relative",
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  taskRowActiveWork: {
    borderColor: COLORS.work,
    backgroundColor: COLORS.workSoft,
  },
  taskRowActiveRest: {
    borderColor: COLORS.rest,
    backgroundColor: COLORS.restSoft,
  },
  rowProgressFill: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 3,
  },
  indexCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  indexCircleDone: {
    borderColor: COLORS.workBorder,
    backgroundColor: COLORS.workSoft,
  },
  indexText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    fontVariant: ["tabular-nums"],
  },
  indexTextDone: {
    color: COLORS.workText,
  },
  taskTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  taskTitleDone: {
    textDecorationLine: "line-through",
    color: COLORS.textMuted,
  },
  typePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  typePillWork: {
    backgroundColor: COLORS.workSoft,
    borderColor: COLORS.workBorder,
  },
  typePillRest: {
    backgroundColor: COLORS.restSoft,
    borderColor: COLORS.restBorder,
  },
  typePillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  typePillTextWork: {
    color: COLORS.workText,
  },
  typePillTextRest: {
    color: COLORS.restText,
  },
  taskDuration: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  jumpBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  jumpBtnText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  progressFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: 8,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.borderLight,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: COLORS.work,
  },
  progressLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editLink: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
