import React from "react";
import Svg, { Path, Circle } from "react-native-svg";

interface SparklineProps {
  values: number[]; // 0-100
  color: string;
  width?: number;
  height?: number;
}

/** Turns a series of (x, y) pairs into a smooth cubic-bezier path --
 * duplicated from ScoreLineChart's helper since this is a much smaller,
 * axis-less variant meant for a stat card, not worth sharing a prop-heavy
 * component for. */
function smoothPath(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C ${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/** Tiny axis-less trend line for a stat card -- no grid, no labels, just a
 * quiet visual echo of "this number has been moving." Renders nothing for
 * fewer than 2 points (a single dot reads as noise, not a trend). */
export default function Sparkline({ values, color, width = 96, height = 30 }: SparklineProps) {
  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const padY = 4;

  const pts: [number, number][] = values.map((v, i) => [
    (i / (values.length - 1)) * width,
    height - padY - ((v - min) / range) * (height - padY * 2),
  ]);

  return (
    <Svg width={width} height={height}>
      <Path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.75} fill={color} />
    </Svg>
  );
}
