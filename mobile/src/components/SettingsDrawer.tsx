import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import type { Workout } from "../data/tasksDb";
import type { AudioPreferences, SoundCueType } from "../hooks/useWorkoutTimer";
import { COLORS, RADIUS } from "../theme";
import { formatDuration } from "../utils/time";

type SettingsDrawerProps = {
  visible: boolean;
  routines: Workout[];
  activeRoutineId: number | null;
  audioPrefs: AudioPreferences;
  onClose: () => void;
  onSelectRoutine: (id: number) => void;
  onCreateRoutine: () => void;
  onUpdatePrefs: (patch: Partial<AudioPreferences>) => void;
  onTestSound: (type: SoundCueType) => void;
};

export default function SettingsDrawer({
  visible,
  routines,
  activeRoutineId,
  audioPrefs,
  onClose,
  onSelectRoutine,
  onCreateRoutine,
  onUpdatePrefs,
  onTestSound,
}: SettingsDrawerProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Routines &amp; Settings</Text>
              <Text style={styles.subtitle}>Load a saved routine or create a new one.</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close settings">
              <Text style={styles.closeBtnText}>×</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* Create New Routine */}
            <Pressable style={styles.createBtn} onPress={onCreateRoutine}>
              <Text style={styles.createBtnText}>+ Create New Routine</Text>
            </Pressable>

            {/* Saved Routines List */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionLabel}>SAVED ROUTINES</Text>
                <Text style={styles.sectionCount}>{routines.length} saved</Text>
              </View>

              {routines.length === 0 ? (
                <Text style={styles.emptyText}>No saved routines yet.</Text>
              ) : (
                routines.map((r) => {
                  const isCurrent = r.id === activeRoutineId;
                  return (
                    <Pressable
                      key={r.id}
                      style={[styles.routineCard, isCurrent && styles.routineCardActive]}
                      onPress={() => onSelectRoutine(r.id)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routineName} numberOfLines={1}>
                          {r.name}
                        </Text>
                        <Text style={styles.routineMeta}>
                          {r.taskCount} {r.taskCount === 1 ? "block" : "blocks"} · {r.rounds}× ·{" "}
                          {formatDuration(r.totalDurationSec)}
                        </Text>
                      </View>
                      <Text style={[styles.loadLabel, isCurrent && styles.loadLabelActive]}>
                        {isCurrent ? "Loaded" : "Load →"}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </View>

            {/* Audio & Voice Cues */}
            <View style={[styles.section, styles.dividerTop]}>
              <View style={styles.toggleRow}>
                <Text style={styles.sectionLabel}>SOUND &amp; VOICE CUES</Text>
                <Switch
                  value={audioPrefs.soundEnabled}
                  onValueChange={(val) => onUpdatePrefs({ soundEnabled: val })}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                />
              </View>

              <CueRow label="Start cue" file="start-fire.mp3" onTest={() => onTestSound("start")} />
              <CueRow label="Switch cue" file="change.m4a" onTest={() => onTestSound("change")} />
              <CueRow
                label="Finish celebration"
                file="finish-celebration.wav"
                onTest={() => onTestSound("finish")}
              />

              <View style={styles.prefToggle}>
                <Text style={styles.prefLabel}>3-sec &quot;Get Ready&quot; lead-in</Text>
                <Switch
                  value={audioPrefs.getReadySeconds > 0}
                  onValueChange={(val) => onUpdatePrefs({ getReadySeconds: val ? 3 : 0 })}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                />
              </View>

              <View style={styles.prefToggle}>
                <Text style={styles.prefLabel}>Voice coach (reads any exercise)</Text>
                <Switch
                  value={audioPrefs.voiceCoach}
                  onValueChange={(val) => onUpdatePrefs({ voiceCoach: val })}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                />
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function CueRow({ label, file, onTest }: { label: string; file: string; onTest: () => void }) {
  return (
    <View style={styles.cueRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cueLabel}>{label}</Text>
        <Text style={styles.cueFile}>{file}</Text>
      </View>
      <Pressable style={styles.testBtn} onPress={onTest}>
        <Text style={styles.testBtnText}>Test</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  panel: {
    width: "86%",
    maxWidth: 360,
    height: "100%",
    backgroundColor: COLORS.surface,
    paddingTop: 52,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    fontSize: 20,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  scrollBody: {
    paddingTop: 16,
    gap: 18,
    paddingBottom: 24,
  },
  createBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.button,
    paddingVertical: 14,
    alignItems: "center",
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
  section: {
    gap: 10,
  },
  dividerTop: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
  sectionCount: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontVariant: ["tabular-nums"],
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    paddingVertical: 12,
  },
  routineCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  routineCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  routineName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  routineMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  loadLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  loadLabelActive: {
    color: COLORS.primary,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cueRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
    gap: 10,
  },
  cueLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  cueFile: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  testBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  testBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  prefToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  prefLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
    paddingRight: 8,
  },
});
