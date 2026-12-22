import type { Playback } from "@/lib/use-playback";
import { ReelFrame } from "../ReelFrame";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export const Player = ({ src, poster, seconds, playback }: { src: string; poster: string; seconds: number; playback: Playback }) => {
  const { video, playing, muted, time, toggle, toggleSound, seek, events } = playback;
  return (
    <>
      <div className="ot-stage">
        <ReelFrame><video ref={video} src={src} poster={poster} playsInline preload="metadata" onClick={toggle} {...events} /></ReelFrame>
        {!playing && (
          <button type="button" className="ot-play" onClick={toggle} aria-label="Play the reel">
            <span><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden><path d="M10 5.5v23L29 17z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /></svg></span>
          </button>
        )}
      </div>
      <div className="ot-ctrl">
        <button type="button" className="ot-icon" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden><path d={playing ? "M5 3h4v16H5zM13 3h4v16h-4z" : "M5 2.5v17L19 11z"} fill="currentColor" /></svg>
        </button>
        <input type="range" min={0} max={seconds} step={0.1} value={time} onChange={(event) => seek(event.target.valueAsNumber)} aria-label="Position in the reel" aria-valuetext={clock(time)} />
        <span>{clock(time)} / {clock(seconds)}</span>
        <button type="button" className="ot-icon" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 8.5v5h3.5L11 17V5L6.5 8.5z" fill="currentColor" /><path d={muted ? "M15 8.5l5 5M20 8.5l-5 5" : "M14.5 8a4.5 4.5 0 0 1 0 6M17 5.5a8 8 0 0 1 0 11"} />
          </svg>
        </button>
      </div>
    </>
  );
};
