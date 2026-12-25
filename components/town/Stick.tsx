import { useEffect, useRef, type PointerEvent } from "react";
import type { LiveTown } from "@/town/live/engine";

/** In pixels from the middle, and in shares of that. */
const REACH = 46;
const [RESTS, RUNS_FROM] = [0.14, 0.97];

/** Walks one's own character with a thumb. Pushed all the way, they run. */
export const Stick = ({ town }: { town: LiveTown }) => {
  const knob = useRef<HTMLElement>(null);
  const finger = useRef<number>(undefined);
  const push = (across: number, back: number, runs = false) => { town.push({ across, back, runs }); if (knob.current) knob.current.style.translate = `${across * REACH}px ${back * REACH}px`; };
  useEffect(() => () => town.push({ across: 0, back: 0, runs: false }), [town]);
  const follow = ({ pointerId, currentTarget, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
    if (finger.current !== pointerId) return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const [x, y] = [(clientX - left - width / 2) / REACH, (clientY - top - height / 2) / REACH];
    const far = Math.hypot(x, y);
    if (far < RESTS) return push(0, 0);
    const by = 1 / Math.max(1, far);
    push(x * by, y * by, far > RUNS_FROM);
  };
  const letGo = ({ pointerId }: PointerEvent) => { if (finger.current !== pointerId) return; finger.current = undefined; push(0, 0); };
  return (
    <div className="lv-stick" aria-hidden onPointerDown={(event) => { finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); follow(event); }} onPointerMove={follow} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo}><i ref={knob} /></div>
  );
};
