"use client";
import { useEffect, useRef } from "react";
import { STYLE_CARDS, type ShownStyle } from "@/lib/styles";
import type { Style } from "../render/src/style-names.ts";

const pictureOf = (style: ShownStyle) => `/examples/${style}.jpg`;

export const StyleStill = ({ style }: { style: ShownStyle }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one small picture, already the right size
  <img src={pictureOf(style)} alt={`An example of ${STYLE_CARDS[style].name}`} />
);

/** An example reel that plays only while it is on screen, and not at all for people who ask for less motion. */
export const StyleLoop = ({ style }: { style: Style }) => {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry!.isIntersecting) element.play().catch(() => {});
      else element.pause();
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <video ref={video} src={`/examples/${style}.mp4`} poster={pictureOf(style)} aria-label={`Example reel in ${STYLE_CARDS[style].name}`} muted loop playsInline preload="none" />;
};
