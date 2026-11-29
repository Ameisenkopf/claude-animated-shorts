import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen, bodyFront, bodySide, fxScale, fxPuzzle, fxDust, fxSkull, Outfit, FrontOpts } from "../videos/bones/toon";
import { COPE, MARSH, WORKERS, GENTS, KID_A, KID_B, SCI, COPE_OLD } from "../videos/bones/people";
const cells: [Outfit, FrontOpts | null, any?][] = [
  [COPE, { mode: "stand", expr: "proud", prop: ["hold", "tagM", "chest"], facing: 1 }],
  [MARSH, { mode: "stand", expr: "smug", prop: ["hold", "bag", "offer"], facing: -1 }],
  [COPE, { mode: "stand", expr: "angry", prop: ["hold", "none", "hips"] }],
  [MARSH, { mode: "stand", expr: "laugh", prop: ["hold", "none", "point"] }],
  [COPE, { mode: "stand", expr: "nervous", prop: ["hold", "stack", "carry"] }],
  [MARSH, { mode: "stand", expr: "neutral", prop: ["hold", "spyglass", "eye"] }],
  [COPE, null, { mode: "march", phase: 0.2, expr: "grin", carry: "bone" }],
  [MARSH, null, { mode: "march", phase: 0.6, expr: "angry", carry: "bone" }],
  [WORKERS[1], { mode: "stand", expr: "grin", prop: ["hold", "bone", "raise"] }],
  [GENTS[0], { mode: "stand", expr: "laugh" }],
  [KID_A, { mode: "stand", expr: "angry", prop: ["hold", "piece", "chest"] }],
  [COPE_OLD, { mode: "stand", expr: "smug", prop: ["hold", "skull", "offer"] }],
];
export const Sheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.fillStyle = "#d8cbb0"; g.fillRect(0, 0, 1080, 1920);
    cells.forEach(([o, fo, so], i) => {
      g.save(); g.translate((i % 4) * 270, Math.floor(i / 4) * 450); g.scale(0.45, 0.45);
      const p = new Pen(g);
      if (fo) bodyFront(p, o, { seed: i + 1, ...fo }); else bodySide(p, o, { seed: i + 1, ...so });
      g.restore();
    });
    const panel = (x: number, y: number, s: number, fn: (p: Pen) => void) => { g.save(); g.translate(x, y); g.scale(s, s); fn(new Pen(g)); g.restore(); };
    panel(0, 1380, 0.5, (p) => fxScale(p, 0.6, true));
    panel(360, 1380, 0.5, (p) => fxPuzzle(p, 0.8));
    panel(680, 1380, 0.6, (p) => fxDust(p, 0.4));
    panel(700, 1650, 0.9, (p) => fxSkull(p));
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
