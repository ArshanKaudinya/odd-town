"use client";
import { useRef, useState } from "react";
import { NARRATORS, type Narrator } from "@/convex/narrators";

export const NarratorPicker = ({ chosen, disabled, onChoose }: { chosen?: Narrator; disabled?: boolean; onChoose: (narrator: Narrator) => void }) => {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState<Narrator | null>(null);
  const [demoSeconds, setDemoSeconds] = useState(0);
  const toggleDemo = async (narrator: Narrator) => {
    const audio = player.current!;
    if (playing === narrator) return audio.pause();
    audio.src = `/voices/${narrator}.mp3`;
    setPlaying(narrator);
    try { await audio.play(); } catch (error) {
      const replacedByAnotherDemo = error instanceof DOMException && error.name === "AbortError";
      if (!replacedByAnotherDemo) setPlaying(null);
    }
  };
  return (
    <fieldset disabled={disabled}>
      <legend className="ot-head">Narrator</legend>
      <audio ref={player} preload="none" onDurationChange={(event) => setDemoSeconds(event.currentTarget.duration)} onPause={() => setPlaying(null)} onEnded={() => setPlaying(null)} />
      <div className="ot-voices">
        {NARRATORS.map(({ id, name, manner }) => {
          const on = playing === id;
          return (
            <div key={id} className="ot-voice">
              <input type="radio" name="narrator" checked={id === chosen} onChange={() => onChoose(id)} aria-label={`${name}, ${manner}`} />
              <div><b>{name}</b><span>{on ? "Playing demo" : manner}</span></div>
              <button type="button" className={on ? "ot-icon is-on" : "ot-icon"} onClick={() => toggleDemo(id)} aria-label={`${on ? "Stop" : "Play"} ${name}’s demo`}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d={on ? "M3 3h10v10H3z" : "M4 2v12l10-6z"} fill="currentColor" /></svg>
              </button>
              {on && demoSeconds > 0 && <i className="ot-voice__time" style={{ animationDuration: `${demoSeconds}s` }} />}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
};
