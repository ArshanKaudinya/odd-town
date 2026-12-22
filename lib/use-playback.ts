"use client";
import { useRef, useState } from "react";

/** Drives a video element and follows what it does. Spread `events` onto the element. */
export const usePlayback = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const play = () => video.current!.play().catch(() => setPlaying(false));
  return {
    video, playing, muted, time,
    toggle: () => { if (video.current!.paused) play(); else video.current!.pause(); },
    toggleSound: () => { video.current!.muted = !video.current!.muted; },
    seek: (seconds: number) => { video.current!.currentTime = seconds; setTime(seconds); },
    playFrom: (seconds: number) => { video.current!.currentTime = seconds; play(); },
    events: {
      onPlay: () => setPlaying(true), onPause: () => setPlaying(false),
      onTimeUpdate: () => setTime(video.current!.currentTime), onVolumeChange: () => setMuted(video.current!.muted),
    },
  };
};
export type Playback = ReturnType<typeof usePlayback>;
