"use client";
import { useEffect, useState } from "react";
import { useCalmMotion } from "@/lib/calm-motion";
import { ReelFrame } from "./ReelFrame";

/** Stills from the example reels, blurred in the files themselves so the browser has no blurring to do. */
const SCENES = Array.from({ length: 12 }, (_, i) => `/examples/blurred/${i + 1}.jpg`);
const SCENE_MS = 2600;

const anotherScene = (shown: number) => (shown + 1 + Math.floor(Math.random() * (SCENES.length - 1))) % SCENES.length;

/** Stands in for a reel that has no pictures of its own yet, and looks like a video that is still loading. `first` sets neighbours apart. */
export const BlurredScenes = ({ still = false, first = 0 }: { still?: boolean; first?: number }) => {
  const [shown, setShown] = useState(first % SCENES.length);
  const calm = useCalmMotion();
  useEffect(() => {
    if (still || calm) return;
    const timer = setInterval(() => setShown(anotherScene), SCENE_MS);
    return () => clearInterval(timer);
  }, [still, calm]);
  return (
    <ReelFrame>
      <span className={still ? "ot-scenes" : "ot-scenes is-moving"}>
        {/* eslint-disable-next-line @next/next/no-img-element -- pictures of about 1.5 KB each */}
        {SCENES.map((scene, i) => (i === shown || !still) && <img key={scene} src={scene} alt="" className={i === shown ? "is-shown" : undefined} />)}
      </span>
    </ReelFrame>
  );
};
