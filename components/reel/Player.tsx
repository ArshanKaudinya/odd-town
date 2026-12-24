"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Playback } from "@/lib/use-playback";
import { ReelFrame } from "../ReelFrame";

const SKIP_SECONDS = 5;
const TYPED_IN = "input:not([type=range]), textarea, select, [contenteditable]";
const PRESSED_WITH_SPACE = "button, a, summary";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** An iPhone fills its screen with a video only, never with the page around it. */
type PhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export const Player = ({ src, poster, seconds, playback }: { src: string; poster?: string; seconds: number; playback: Playback }) => {
  const { video, playing, buffering, failed, muted, time, toggle, toggleSound, seek, retry, events } = playback;
  const player = useRef<HTMLDivElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const [full, setFull] = useState(false);

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if ("requestFullscreen" in player.current!) player.current!.requestFullscreen().catch((error) => console.error("could not fill the screen:", error));
    else (video.current as PhoneVideo).webkitEnterFullscreen?.();
  };
  const start = () => {
    toggle();
    playButton.current!.focus({ preventScroll: true });
  };
  const again = () => {
    retry();
    playButton.current!.focus({ preventScroll: true });
  };
  const skip = (by: number) => seek(Math.min(seconds, Math.max(0, time + by)));

  const press = useEffectEvent((event: KeyboardEvent) => {
    const { key, target, repeat } = event;
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !(target instanceof Element) || target.closest(TYPED_IN)) return;
    if (key === " " && target.closest(PRESSED_WITH_SPACE)) return;
    const does = new Map([[" ", failed ? retry : toggle], ["ArrowLeft", () => skip(-SKIP_SECONDS)], ["ArrowRight", () => skip(SKIP_SECONDS)], ["m", toggleSound], ["f", toggleFull]]).get(key.length === 1 ? key.toLowerCase() : key);
    if (!does) return;
    event.preventDefault();
    if (!repeat || key.startsWith("Arrow")) does();
  });
  useEffect(() => {
    const follow = () => setFull(document.fullscreenElement === player.current);
    const onKey = (event: KeyboardEvent) => press(event);
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", follow);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", follow);
    };
  }, []);

  return (
    <div className="ot-player" ref={player}>
      <div className="ot-stage">
        <ReelFrame><video ref={video} src={src} poster={poster} playsInline preload="metadata" onClick={toggle} {...events} /></ReelFrame>
        {failed ? (
          <div className="ot-broken" role="alert">
            <p>The video didn’t load.</p>
            <button type="button" className="ot-btn" onClick={again}>Try again</button>
          </div>
        ) : !playing && (
          <button type="button" className="ot-play" onClick={start} aria-label="Play the reel">
            <span><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden><path d="M10 5.5v23L29 17z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /></svg></span>
          </button>
        )}
        <button type="button" className="ot-icon ot-full" onClick={toggleFull} aria-label={full ? "Leave full screen" : "Fill the screen"} aria-keyshortcuts="F">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={full ? "M8 3v5H3M14 3v5h5M8 19v-5H3M14 19v-5h5" : "M3 8V3h5M19 8V3h-5M3 14v5h5M19 14v5h-5"} />
          </svg>
        </button>
        <p className="ot-buffering" role="status">{buffering && <span>Loading</span>}</p>
      </div>
      <div className="ot-ctrl">
        <button type="button" ref={playButton} className="ot-icon" onClick={failed ? retry : toggle} aria-label={playing ? "Pause" : "Play"} aria-keyshortcuts="Space">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden><path d={playing ? "M5 3h4v16H5zM13 3h4v16h-4z" : "M5 2.5v17L19 11z"} fill="currentColor" /></svg>
        </button>
        <input type="range" min={0} max={seconds} step={0.1} value={time} onChange={(event) => seek(event.target.valueAsNumber)} aria-label="Position in the reel" aria-valuetext={clock(time)} aria-keyshortcuts="ArrowLeft ArrowRight" />
        <span>{clock(time)} / {clock(seconds)}</span>
        <button type="button" className="ot-icon" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Turn sound off"} aria-keyshortcuts="M">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 8.5v5h3.5L11 17V5L6.5 8.5z" fill="currentColor" /><path d={muted ? "M15 8.5l5 5M20 8.5l-5 5" : "M14.5 8a4.5 4.5 0 0 1 0 6M17 5.5a8 8 0 0 1 0 11"} />
          </svg>
        </button>
      </div>
    </div>
  );
};
