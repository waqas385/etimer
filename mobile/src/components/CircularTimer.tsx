import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { COLORS } from "../theme";

type CircularTimerProps = {
  size?: number;
  strokeWidth?: number;
  fraction: number; // 0..1
  color: string;
  timeText: string;
  sublabel: string;
  stepText: string;
};

export default function CircularTimer({
  size = 236,
  strokeWidth = 15,
  fraction,
  color,
  timeText,
  sublabel,
  stepText,
}: CircularTimerProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, fraction));
  const strokeDashoffset = circumference * (1 - clamped);
  const center = size / 2;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={COLORS.track}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>

      <View style={styles.centerOverlay}>
        <Text style={styles.timeText} numberOfLines={1} adjustsFontSizeToFit>
          {timeText}
        </Text>
        <Text style={styles.sublabelText}>{sublabel}</Text>
        <Text style={styles.stepText}>{stepText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  centerOverlay: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  timeText: {
    fontSize: 54,
    fontWeight: "800",
    color: COLORS.textPrimary,
    fontVariant: ["tabular-nums"],
    letterSpacing: -1,
  },
  sublabelText: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: COLORS.textMuted,
    marginTop: 6,
  },
  stepText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
});
