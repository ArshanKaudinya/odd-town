"use client";
import { useEffect, useRef, useState } from "react";

/** Drives a video element and follows what it does. Spread `events` onto the element. */
export const usePlayback = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  /** A video that came with the page may have failed before anyone was listening. Loading it again says so. */
  useEffect(() => { if (video.current!.error) video.current!.load(); }, []);
  const play = () => video.current!.play().catch(() => setPlaying(false));
  const seek = (seconds: number) => { video.current!.currentTime = seconds; setTime(seconds); };
  const arrived = () => setWaiting(false);
  return {
    video, playing, failed, muted, time, buffering: playing && waiting, seek,
    toggle: () => { if (video.current!.paused) play(); else video.current!.pause(); },
    toggleSound: () => { video.current!.muted = !video.current!.muted; },
    playFrom: (seconds: number) => { seek(seconds); play(); },
    /** Fetches the video again and goes on from where it broke off. */
    retry: () => {
      setFailed(false);
      video.current!.load();
      seek(time);
      play();
    },
    events: {
      onPlay: () => setPlaying(true), onPause: () => setPlaying(false),
      onWaiting: () => setWaiting(true), onPlaying: arrived, onCanPlay: arrived,
      onError: () => { setFailed(true); setPlaying(false); },
      onTimeUpdate: () => setTime(video.current!.currentTime), onVolumeChange: () => setMuted(video.current!.muted),
    },
  };
};
export type Playback = ReturnType<typeof usePlayback>;
