import React, { useState } from "react";
import { View, StyleSheet, LayoutChangeEvent, ViewStyle, StyleProp } from "react-native";
import Svg, { Circle } from "react-native-svg";

interface DotTextureProps {
  spacing?: number;
  radius?: number;
  opacity?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** Absolute-fill dot-grid overlay -- lays a subtle repeating pattern over
 * whatever it's placed inside (a gradient card, typically), rather than
 * that surface being a flat, textureless fill. Sized to its parent via
 * onLayout since SVG has no intrinsic "fill parent" sizing. */
export default function DotTexture({
  spacing = 16,
  radius = 1.3,
  opacity = 0.35,
  color = "#ffffff",
  style,
}: DotTextureProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const dots: { x: number; y: number }[] = [];
  for (let y = spacing / 2; y < size.height; y += spacing) {
    for (let x = spacing / 2; x < size.width; x += spacing) {
      dots.push({ x, y });
    }
  }

  return (
    <View style={[StyleSheet.absoluteFill, style]} onLayout={handleLayout} pointerEvents="none">
      {size.width > 0 && (
        <Svg width={size.width} height={size.height}>
          {dots.map((d, i) => (
            <Circle key={i} cx={d.x} cy={d.y} r={radius} fill={color} fillOpacity={opacity} />
          ))}
        </Svg>
      )}
    </View>
  );
}
