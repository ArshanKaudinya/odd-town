import { useMutation } from "convex/react";
import { useState, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import type { Making } from "@/convex/town/shapes";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import { FACE_WEAR, HAIR, HATS, OUTFITS } from "@/render/src/story-spec";
import type { LiveTown, Street } from "@/town/live/engine";
import { FIRST_NAMES, JOBS, LAST_NAMES, SIGNS, VOICES, WANTS } from "@/town/src/making";
import { FittingRoom } from "./FittingRoom";
import { anybody, coatOf, KINDS, RHYTHMS, SHORTEST, TALLEST } from "./making";
import { Chips, Inks, Parts, Tabs } from "./Pickers";
import { article, capital } from "./wording";

const TABS = { looks: "Looks", self: "Character", house: "House", name: "Name" } as const;
const LOOKS = ["Kind", "Hair", "Hat", "Face", "Outfit", "Colours", "Height"] as const;
const PAINTED = { skin: "Skin", hairColor: "Hair", top: "Top", legs: "Legs", accent: "Extras" } as const;
const NO_SECOND = "";
const asIs = (one: string) => one;
const heightWord = (height: number) => (height < 0.75 ? "Tiny" : height < 0.92 ? "Short" : height < 1.08 ? "About average" : height < 1.16 ? "Tall" : "A lamp post");

interface Props {
  readonly town: LiveTown; readonly streets: readonly Street[]; readonly hasRoom: boolean; readonly making: Making; readonly plot?: string;
  readonly onChange: (making: Making) => void; readonly onPlot: (plot: string) => void; readonly onMap: () => void; readonly onMine: () => void; readonly onMade: (made: { readonly id: string; readonly home: string }) => void;
}
export const MovePanel = ({ town, streets, hasRoom, making, plot, onChange, onPlot, onMap, onMine, onMade }: Props) => {
  const visitor = useVisitor();
  const moveIn = useMutation(api.town.residents.moveIn);
  const { attempt, problem, busy } = useAttempt();
  const [tab, setTab] = useState<keyof typeof TABS>("looks");
  const [look, setLook] = useState<(typeof LOOKS)[number]>("Kind");
  const [paint, setPaint] = useState<keyof typeof PAINTED>("skin");
  if (!hasRoom) return <div className="lv-body"><p className="lv-want">Three is the most anybody can have.</p><p className="lv-soft">Somebody has to move out before somebody else moves in.</p><button type="button" className="lv-btn is-pop" onClick={onMine}>See my residents</button></div>;

  const change = (by: Partial<Making>) => onChange({ ...making, ...by });
  const [first = "", second = NO_SECOND] = making.name.split(" ");
  const rename = (one: string, other: string) => change({ name: other ? `${one} ${other}` : one });
  const isNameTaken = town.neighbours().some(({ name }) => name === making.name);
  const plots = streets.flatMap(({ name, plots: all }) => all.map(({ id, house }, i) => ({ id, isFree: !house, place: `${name}, plot ${i + 1}` })));
  const at = plots.findIndex(({ id }) => id === plot);
  const picked = plots[at];
  const isPlotTaken = Boolean(picked && !picked.isFree);
  const nextDoor = isPlotTaken ? plots.slice(at).find(({ isFree }) => isFree) : undefined;
  const settle = async () => {
    if (!visitor) return;
    if (nextDoor) onPlot(nextDoor.id);
    await attempt(async () => onMade(await moveIn({ visitor, making, home: (nextDoor ?? picked)?.id })));
  };
  const group = (title: string, chips: ReactNode) => <section className="lv-stack"><h3>{title}</h3>{chips}</section>;
  return (
    <>
      <div className="lv-model"><FittingRoom making={making} /><button type="button" className="lv-btn" onClick={() => onChange(anybody())}>Surprise me</button></div>
      <div className="lv-body">
        <p className="lv-say is-small">{making.name} is {article(making.voice === "showoff" ? "show-off" : making.voice)} and {article(making.species === "person" ? making.job : `${making.species} ${making.job}`)} who wants {making.want}.</p>
        <Tabs tabs={TABS} value={tab} onChoose={setTab} />
        {tab === "looks" && <>
          <Chips options={LOOKS} value={look} onChoose={setLook} />
          {look === "Kind" && <Parts kind="species" options={KINDS} value={making.species} onChoose={(species) => change({ species, skin: coatOf(species) })} />}
          {look === "Hair" && <Parts kind="hair" options={HAIR} value={making.hair} onChoose={(hair) => change({ hair })} />}
          {look === "Hat" && <Parts kind="hat" options={HATS} value={making.hat} onChoose={(hat) => change({ hat })} />}
          {look === "Face" && <Parts kind="face" options={FACE_WEAR} value={making.face} onChoose={(face) => change({ face })} />}
          {look === "Outfit" && <Parts kind="outfit" options={OUTFITS} value={making.outfit} onChoose={(outfit) => change({ outfit })} />}
          {look === "Colours" && <><Tabs tabs={PAINTED} value={paint} onChoose={setPaint} /><Inks value={making[paint]} onChoose={(color) => change({ [paint]: color })} /></>}
          {look === "Height" && <label className="lv-tall"><b>{heightWord(making.height)}</b><input type="range" min={SHORTEST} max={TALLEST} step={0.02} value={making.height} aria-label="Height" onChange={(event) => change({ height: Number(event.target.value) })} /></label>}
        </>}
        {tab === "self" && <>
          {group("Job", <Chips options={JOBS} value={making.job} onChoose={(job) => change({ job })} />)}
          {group("Wants most", <Chips options={WANTS} value={making.want} nameOf={capital} onChoose={(want) => change({ want })} />)}
          {group("Temper", <Chips options={VOICES} value={making.voice} onChoose={(voice) => change({ voice })} />)}
          {group("Hours", <Chips options={RHYTHMS} value={making.rhythm} onChoose={(rhythm) => change({ rhythm })} />)}
        </>}
        {tab === "house" && <>
          {group("Walls", <Inks value={making.wall} onChoose={(wall) => change({ wall })} />)}
          {group("Roof", <Inks value={making.roof} onChoose={(roof) => change({ roof })} />)}
          {group("Sign", <Chips options={SIGNS} value={making.sign} nameOf={asIs} onChoose={(sign) => change({ sign })} />)}
        </>}
        {tab === "name" && <>
          {isNameTaken && <p className="lv-note" role="alert">There is already a {making.name} in town. Change either half of the name.</p>}
          {group("First name", <Chips options={FIRST_NAMES} value={first} nameOf={asIs} onChoose={(one) => rename(one, second)} />)}
          {group("Second name, if you like", <Chips options={[NO_SECOND, ...LAST_NAMES]} value={second} nameOf={(one) => one || "No second name"} onChoose={(other) => rename(first, other)} />)}
        </>}
      </div>
      <div className="lv-base">
        {isPlotTaken && <p className="lv-note" role="alert">Somebody just built there. {nextDoor ? "The next free plot is yours if you want it." : "Pick another plot."}</p>}
        {problem && <p className="lv-note" role="alert">{problem}</p>}
        <div className="lv-row is-apart"><b>{(nextDoor ?? picked)?.place ?? "The first free plot"}</b><button type="button" className="lv-link" onClick={onMap}>Pick a plot</button></div>
        <button type="button" className="lv-btn is-pop is-wide is-tall" disabled={busy || !visitor || isNameTaken || (isPlotTaken && !nextDoor)} onClick={() => void settle()}>{nextDoor ? "Take the next free plot" : `Move ${first} in`}</button>
      </div>
    </>
  );
};
