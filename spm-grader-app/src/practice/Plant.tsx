/** The plant that stands for a chapter, designed after its topic. It grows
 * from a seed (0) to full bloom (MAX_LEVEL) in its subject's pot. */
import React, { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useStill } from "../hooks/useStudyMotion";
import { drawPlant, PLANTS, POTS } from "./chapterPlants";
import PlantSvg from "./PlantSvg";
import { MAX_LEVEL } from "./skill";
import { SubjectId } from "./subjects";

const START = Date.now();
/** A moment that shows every plant well when it isn't moving. */
const RESTING = 1.3;
const FRAME_MS = Platform.OS === "web" ? 33 : 50;

/** Seconds since the app opened, ticking while `on`. */
function useClock(on: boolean): number {
  const [now, setNow] = useState(RESTING);
  useEffect(() => {
    if (!on) {
      setNow(RESTING);
      return;
    }
    let last = 0;
    let frame = 0;
    const step = () => {
      const ms = Date.now();
      if (ms - last >= FRAME_MS) {
        last = ms;
        setNow((ms - START) / 1000);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [on]);
  return now;
}

interface Props {
  subject: SubjectId;
  /** The chapter. */
  id: string;
  growth: number;
  size: number;
  /** Sways and plays its animation, unless Study animations is off. */
  moving?: boolean;
  /** Zooms in on a young plant, for small pictures. */
  close?: boolean;
  squash?: number;
  burst?: number;
}

export const PlantPicture = React.memo(function PlantPicture({ subject, id, growth, size, moving = false, close = false, squash = 0, burst = 0 }: Props) {
  const still = useStill();
  const now = useClock(moving && !still);
  const kinds = PLANTS[subject];
  const plant = kinds[id] ?? Object.values(kinds)[0];
  const g = Math.min(MAX_LEVEL, Math.max(0, growth));
  const side = close ? 80 + 38 * Math.min(1, Math.max(0, g - 1)) : 118;
  return <PlantSvg size={size} viewBox={`${50 - side / 2} ${118 - side} ${side} ${side}`} svg={drawPlant(plant, POTS[subject], g, now, squash, burst)} />;
});
