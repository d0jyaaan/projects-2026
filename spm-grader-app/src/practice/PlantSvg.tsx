/** Shows a plant's SVG on a phone, as react-native-svg shapes. Reads only
 * what chapterPlants.js writes. */
import React from "react";
import Svg, { Circle, ClipPath, Ellipse, G, Path, Rect } from "react-native-svg";
import { pathLength } from "./pathLength";

const TAGS: Record<string, React.ComponentType<any>> = { circle: Circle, clipPath: ClipPath, ellipse: Ellipse, g: G, path: Path, rect: Rect };
const camel = (name: string) => name.replace(/-(\w)/g, (_, x: string) => x.toUpperCase());

function shapes(svg: string): React.ReactNode[] {
  const top: React.ReactNode[] = [];
  const open: { tag: string; props: Record<string, string>; inside: React.ReactNode[] }[] = [];
  const add = (tag: string, props: Record<string, string>, inside?: React.ReactNode[]) => {
    const list = open.length ? open[open.length - 1].inside : top;
    list.push(React.createElement(TAGS[tag] ?? G, { key: list.length, ...props }, inside));
  };
  for (const [, close, tag, attrs, self] of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (close) {
      const done = open.pop();
      if (done) add(done.tag, done.props, done.inside);
      continue;
    }
    const props: Record<string, string> = {};
    for (const [, name, value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) props[camel(name)] = value;
    // Phones ignore pathLength, so its dashes are scaled to the real length.
    if (props.pathLength) {
      const scale = pathLength(props.d) / Number(props.pathLength);
      const scaled = (list: string) => list.split(/[ ,]+/).map((x) => Number(x) * scale).join(" ");
      if (props.strokeDasharray) props.strokeDasharray = scaled(props.strokeDasharray);
      if (props.strokeDashoffset) props.strokeDashoffset = scaled(props.strokeDashoffset);
      delete props.pathLength;
    }
    if (self) add(tag, props);
    else open.push({ tag, props, inside: [] });
  }
  return top;
}

export default function PlantSvg({ size, viewBox, svg }: { size: number; viewBox: string; svg: string }) {
  return (
    <Svg width={size} height={size} viewBox={viewBox}>
      {shapes(svg)}
    </Svg>
  );
}
