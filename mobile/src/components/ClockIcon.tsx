import React from "react";
import Svg, { Circle, Line } from "react-native-svg";

type ClockIconProps = {
  size?: number;
};

export default function ClockIcon({ size = 28 }: ClockIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke="#2563EB" strokeWidth="2.2" />
      <Line x1="12" y1="12" x2="12" y2="7.3" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" />
      <Line x1="12" y1="12" x2="15.8" y2="13.9" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" />
      <Circle cx="12" cy="12" r="1.2" fill="#111827" />
    </Svg>
  );
}
