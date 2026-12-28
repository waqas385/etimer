import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DraggableFlatList, { type RenderItemParams } from "react-native-draggable-flatlist";
import type { BlockType, DraftExercise, TimerTask, Workout } from "../data/tasksDb";
import { COLORS, RADIUS } from "../theme";
import { formatDuration, parseMinSec, totalRoutineDuration } from "../utils/time";

const PRESETS = [
  { label: "15s", sec: 15 },
  { label: "20s", sec: 20 },
  { label: "30s", sec: 30 },
  { label: "45s", sec: 45 },
  { label: "1m", sec: 60 },
  { label: "90s", sec: 90 },
  { label: "2m", sec: 120 },
];

type BuildRoutineScreenProps = {
  mode: "new" | "edit";
  initialRoutine: Workout | null;
  initialTasks: TimerTask[];
  onSave: (payload: { name: string; rounds: number; exercises: DraftExercise[] }) => void;
  onDelete: (workoutId: number) => void;
  onCancel: () => void;
};

export default function BuildRoutineScreen({
  mode,
  initialRoutine,
  initialTasks,
  onSave,
  onDelete,
  onCancel,
}: BuildRoutineScreenProps) {
  const [name, setName] = useState(mode === "edit" && initialRoutine ? initialRoutine.name : "");
  const [rounds, setRounds] = useState(
    mode === "edit" && initialRoutine ? Math.max(1, initialRoutine.rounds) : 1
  );
  const [exercises, setExercises] = useState<DraftExercise[]>(() =>
    mode === "edit"
      ? initialTasks.map((t) => ({
          tempId: `existing-${t.id}`,
          title: t.title,
          durationSec: t.durationSec,
          type: t.type,
        }))
      : []
  );

  const [blockType, setBlockType] = useState<BlockType>("exercise");
  const [exerciseTitle, setExerciseTitle] = useState("");
  const [minInput, setMinInput] = useState("");
  const [secInput, setSecInput] = useState("");
  const [nameError, setNameError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalSec = useMemo(() => totalRoutineDuration(exercises, rounds), [exercises, rounds]);

  function handleSelectType(next: BlockType) {
    setBlockType(next);
    if (next === "rest" && !exerciseTitle.trim()) {
      setExerciseTitle("Rest");
    } else if (next === "exercise" && exerciseTitle.trim() === "Rest") {
      setExerciseTitle("");
    }
  }

  function applyPreset(seconds: number) {
    setMinInput(String(Math.floor(seconds / 60)));
    setSecInput(String(seconds % 60));
    setFormError("");
  }

  function handleAddExercise() {
    setFormError("");
    const title = exerciseTitle.trim() || (blockType === "rest" ? "Rest" : "");
    const durationSec = parseMinSec(minInput, secInput);

    if (!title) {
      setFormError("Enter an exercise name.");
      return;
    }
    if (durationSec <= 0) {
      setFormError("Enter at least 1 second.");
      return;
    }

    setExercises((prev) => [
      ...prev,
      {
        tempId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        durationSec,
        type: blockType,
      },
    ]);
    setExerciseTitle("");
    setMinInput("");
    setSecInput("");
    setBlockType("exercise");
  }

  function handleQuickRest() {
    setFormError("");
    setExercises((prev) => [
      ...prev,
      {
        tempId: `rest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: "Rest",
        durationSec: 20,
        type: "rest",
      },
    ]);
  }

  function handleDuplicate(index: number) {
    const src = exercises[index];
    if (!src) return;
    setExercises((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, {
        ...src,
        tempId: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      return next;
    });
  }

  function handleRemove(tempId: string) {
    setExercises((prev) => prev.filter((item) => item.tempId !== tempId));
  }

  function handleSavePress() {
    setNameError("");
    setFormError("");
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("Please enter a routine name.");
      return;
    }
    if (exercises.length === 0) {
      setFormError("Add at least one exercise before saving.");
      return;
    }
    onSave({ name: trimmed, rounds, exercises });
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {/* Routine Name Card (Simple Name Only — No Tag) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {mode === "new" ? "NEW ROUTINE" : "EDIT ROUTINE"}
              </Text>
              <Text style={styles.cardTitle}>
                {mode === "new" ? "Create workout routine" : "Edit routine & exercises"}
              </Text>
            </View>
            <Pressable style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Routine name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Push Day, Leg Day, Morning Core"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={(txt) => {
                setName(txt);
                setNameError("");
              }}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Rounds</Text>
            <View style={styles.segmented}>
              {[1, 2, 3, 4].map((n) => (
                <Pressable
                  key={n}
                  style={[styles.segmentBtn, rounds === n && styles.segmentBtnActive]}
                  onPress={() => setRounds(n)}
                >
                  <Text
                    style={[styles.segmentBtnText, rounds === n && styles.segmentBtnTextActive]}
                  >
                    {n}×
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Build Routine Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionHeading}>Build routine</Text>
            <Pressable style={styles.quickRestBtn} onPress={handleQuickRest}>
              <Text style={styles.quickRestText}>+ Rest 20s</Text>
            </Pressable>
          </View>

          <View style={styles.typeToggleWrap}>
            <Pressable
              style={[
                styles.typeToggleBtn,
                blockType === "exercise" && styles.typeToggleWorkActive,
              ]}
              onPress={() => handleSelectType("exercise")}
            >
              <Text
                style={[
                  styles.typeToggleText,
                  blockType === "exercise" && styles.typeToggleTextActive,
                ]}
              >
                Exercise
              </Text>
            </Pressable>
            <Pressable
              style={[styles.typeToggleBtn, blockType === "rest" && styles.typeToggleRestActive]}
              onPress={() => handleSelectType("rest")}
            >
              <Text
                style={[
                  styles.typeToggleText,
                  blockType === "rest" && styles.typeToggleTextActive,
                ]}
              >
                Rest
              </Text>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Exercise name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Push-ups, Plank, Squats"
              placeholderTextColor={COLORS.textMuted}
              value={exerciseTitle}
              onChangeText={setExerciseTitle}
            />
          </View>

          <View style={styles.minSecRow}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.label}>Min</Text>
              <TextInput
                style={[styles.input, styles.numInput]}
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                value={minInput}
                onChangeText={setMinInput}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.label}>Sec</Text>
              <TextInput
                style={[styles.input, styles.numInput]}
                placeholder="45"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                value={secInput}
                onChangeText={setSecInput}
              />
            </View>
            <Pressable style={styles.addBtn} onPress={handleAddExercise}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetsRow}>
            {PRESETS.map((p) => (
              <Pressable key={p.label} style={styles.presetChip} onPress={() => applyPreset(p.sec)}>
                <Text style={styles.presetChipText}>{p.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

          {/* Draggable Exercises List */}
          <View style={styles.divider} />
          <View style={styles.listHeaderRow}>
            <Text style={styles.listHeading}>Exercises in routine</Text>
            <Text style={styles.listSummary}>
              {exercises.length} {exercises.length === 1 ? "block" : "blocks"} ·{" "}
              {formatDuration(totalSec)}
            </Text>
          </View>

          {exercises.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyBoxText}>
                No exercises added yet. Use the form above or tap + Rest 20s.
              </Text>
            </View>
          ) : (
            <DraggableFlatList
              data={exercises}
              keyExtractor={(item) => item.tempId}
              onDragEnd={({ data }) => setExercises(data)}
              scrollEnabled={false}
              nestedScrollEnabled
              renderItem={({ item, getIndex, drag, isActive }: RenderItemParams<DraftExercise>) => {
                const idx = getIndex() ?? 0;
                const isRest = item.type === "rest";
                return (
                  <Pressable
                    style={[styles.exRow, isActive && styles.exRowDragging]}
                    onLongPress={drag}
                    delayLongPress={120}
                  >
                    <Text style={styles.dragHandle}>⋮⋮</Text>
                    <View style={styles.indexCircle}>
                      <Text style={styles.indexText}>{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.exTitleRow}>
                        <Text style={styles.exTitle} numberOfLines={1}>
                          {item.title}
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
                      <Text style={styles.exDur}>{formatDuration(item.durationSec)}</Text>
                    </View>
                    <View style={styles.rowActions}>
                      <Pressable style={styles.iconBtn} onPress={() => handleDuplicate(idx)}>
                        <Text style={styles.iconBtnText}>⧉</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.iconBtn, styles.delIconBtn]}
                        onPress={() => handleRemove(item.tempId)}
                      >
                        <Text style={styles.delIconText}>×</Text>
                      </Pressable>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}

          {/* Save / Delete Footer */}
          <View style={styles.footerBar}>
            {mode === "edit" && initialRoutine ? (
              confirmDelete ? (
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmText}>Delete?</Text>
                  <Pressable
                    style={styles.confirmYes}
                    onPress={() => onDelete(initialRoutine.id)}
                  >
                    <Text style={styles.confirmYesText}>Yes</Text>
                  </Pressable>
                  <Pressable style={styles.cancelBtn} onPress={() => setConfirmDelete(false)}>
                    <Text style={styles.cancelBtnText}>No</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable onPress={() => setConfirmDelete(true)}>
                  <Text style={styles.deleteLink}>Delete routine</Text>
                </Pressable>
              )
            ) : (
              <View />
            )}

            <Pressable style={styles.saveBtn} onPress={handleSavePress}>
              <Text style={styles.saveBtnText}>
                {mode === "new" ? "Save Routine" : "Save Changes"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.input,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  numInput: {
    fontVariant: ["tabular-nums"],
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.danger,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  segmentBtnTextActive: {
    color: COLORS.white,
  },
  quickRestBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.restBorder,
  },
  quickRestText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.restText,
    fontVariant: ["tabular-nums"],
  },
  typeToggleWrap: {
    flexDirection: "row",
    alignSelf: "flex-start",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    gap: 4,
  },
  typeToggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 9,
  },
  typeToggleWorkActive: {
    backgroundColor: COLORS.work,
  },
  typeToggleRestActive: {
    backgroundColor: COLORS.rest,
  },
  typeToggleText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  typeToggleTextActive: {
    color: COLORS.white,
  },
  minSecRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.input,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
  presetsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  listHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  listSummary: {
    fontSize: 12,
    color: COLORS.textMuted,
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
  },
  emptyBoxText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  exRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
    marginBottom: 8,
  },
  exRowDragging: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  dragHandle: {
    fontSize: 16,
    color: COLORS.textMuted,
    paddingHorizontal: 2,
  },
  indexCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMuted,
    fontVariant: ["tabular-nums"],
  },
  exTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  exTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  exDur: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  typePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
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
  },
  typePillTextWork: {
    color: COLORS.workText,
  },
  typePillTextRest: {
    color: COLORS.restText,
  },
  rowActions: {
    flexDirection: "row",
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  delIconBtn: {
    borderColor: COLORS.dangerBorder,
  },
  delIconText: {
    fontSize: 16,
    color: COLORS.danger,
    lineHeight: 18,
  },
  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: 10,
  },
  deleteLink: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.danger,
  },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  confirmText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.danger,
  },
  confirmYes: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
  },
  confirmYesText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: RADIUS.button,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
});
