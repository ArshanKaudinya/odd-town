import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { Making } from "@/convex/town/shapes";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import { COLOR_NAMES, type Color } from "@/render/src/colors";
import { FACE_WEAR, HAIR, HATS, OUTFITS, SPECIES } from "@/render/src/story-spec";
import { HOURS, JOBS, nameProblem, signProblem, VOICES, WANTS, type Rhythm } from "@/town/src/making";
import { Alert } from "../Alert";
import { Choice } from "./Choice";

const KINDS = SPECIES.filter((one) => one !== "thing") as Making["species"][];
const START: Making = { name: "", species: "person", skin: "skin-tan", top: "teal", legs: "navy", hair: "short", hairColor: "dark-brown", hat: "none", face: "none", outfit: "plain", accent: "yellow", height: 1, job: JOBS[0], want: WANTS[0], voice: "optimist", rhythm: "ordinary", wall: "light-blue", roof: "dark-red", sign: "" };
const LISTS = {
  species: ["What they are", KINDS], skin: ["Skin or coat", COLOR_NAMES], hair: ["Hair", HAIR], hairColor: ["Hair colour", COLOR_NAMES], hat: ["Hat", HATS], face: ["On their face", FACE_WEAR],
  outfit: ["Clothes", OUTFITS], top: ["Top", COLOR_NAMES], legs: ["Trousers", COLOR_NAMES], accent: ["Details", COLOR_NAMES],
  job: ["Job", JOBS], want: ["What they want most", WANTS], voice: ["Temper", VOICES], rhythm: ["Hours", Object.keys(HOURS) as Rhythm[]], wall: ["House", COLOR_NAMES], roof: ["Roof", COLOR_NAMES],
} as const satisfies Partial<Record<keyof Making, readonly [string, readonly string[]]>>;
const anyOf = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)]!;

export const MakeResident = ({ plot, place, onMade }: { plot?: string; place?: string; onMade: (id: string) => void }) => {
  const visitor = useVisitor();
  const moveIn = useMutation(api.town.residents.moveIn);
  const { attempt, problem, busy } = useAttempt();
  const [making, setMaking] = useState(START);
  const [wrong, setWrong] = useState<string>();
  const surprise = () => setMaking({ ...making, ...Object.fromEntries(Object.entries(LISTS).map(([key, [, all]]) => [key, anyOf<string>(all)])), height: 0.7 + Math.random() * 0.5 } as Making);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = nameProblem(making.name) ?? signProblem(making.sign);
    setWrong(found);
    if (found || !visitor) return;
    await attempt(async () => { const { id } = await moveIn({ visitor, making, home: plot }); setMaking(START); onMade(id); });
  };
  return (
    <section>
      <h2>Move somebody in</h2>
      <p className="ot-soft">{place ? `They will live on ${place}, on the plot you picked.` : "They get the first free plot. To choose one, press a free plot on the map."}</p>
      <form className="ot-form" onSubmit={submit}>
        <label htmlFor="resident-name">Name</label>
        <input id="resident-name" className="ot-field" maxLength={25} autoComplete="off" value={making.name} onChange={(event) => setMaking({ ...making, name: event.target.value })} />
        <label htmlFor="resident-sign">Sign on their house</label>
        <input id="resident-sign" className="ot-field" maxLength={10} autoComplete="off" value={making.sign} placeholder="HATS" onChange={(event) => setMaking({ ...making, sign: event.target.value.toUpperCase() })} />
        <div className="tl-choices">
          {(Object.keys(LISTS) as (keyof typeof LISTS)[]).map((key) => <Choice<string> key={key} id={`resident-${key}`} label={LISTS[key][0]} value={making[key]} options={LISTS[key][1]} onChoose={(value) => setMaking({ ...making, [key]: value as Color })} />)}
          <p className="tl-choice"><label htmlFor="resident-height">Height</label><input id="resident-height" type="range" min={0.6} max={1.2} step={0.05} value={making.height} onChange={(event) => setMaking({ ...making, height: Number(event.target.value) })} /></p>
        </div>
        {(wrong || problem) && <Alert>{wrong ?? problem}</Alert>}
        <div className="tl-controls">
          <button type="submit" className="ot-btn ot-btn--pop" disabled={busy || !visitor}>Move them in</button>
          <button type="button" className="ot-btn" onClick={surprise}>Surprise me</button>
        </div>
      </form>
    </section>
  );
};
