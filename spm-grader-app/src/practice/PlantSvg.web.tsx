/** Shows a plant's SVG in a browser. */
import React, { useState } from "react";

let count = 0;

export default function PlantSvg({ size, viewBox, svg }: { size: number; viewBox: string; svg: string }) {
  // Clip ids are shared by the whole page, so each picture needs its own.
  const [clip] = useState(() => `plant-clip-${count++}`);
  return <svg width={size} height={size} viewBox={viewBox} style={{ display: "block" }} aria-hidden dangerouslySetInnerHTML={{ __html: svg.replace(/\beC\b/g, clip) }} />;
}
