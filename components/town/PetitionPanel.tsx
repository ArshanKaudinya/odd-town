import type { LifeNow, LiveTown } from "@/town/live/engine";
import { chapterOf, CHAPTERS, FAVOURS, signedBy, stageOf, type Favour } from "@/town/src/petition";
import { shortName } from "@/town/src/residents";
import { Face } from "./Face";
import { TickIcon } from "./icons";

interface Props { readonly town: LiveTown; readonly life: LifeNow; /** Whose favour is next. */ readonly current?: string; readonly onChoose: (who: string) => void }
/** All twelve who have to sign, three at a time, and what each of them is waiting for. */
export const PetitionPanel = ({ town, life, current, onChoose }: Props) => {
  const count = signedBy(life).length;
  const open = chapterOf(life);
  const rowOf = (favour: Favour) => {
    const { who, title } = favour;
    const stage = stageOf(life, favour);
    const name = shortName(town.portrait(who)?.name ?? who);
    const note = { later: "Signs later", unasked: "Has not been asked yet", owed: "Is ready to sign", signed: title, doing: stage.kind === "doing" ? stage.task.label : "" }[stage.kind];
    return (
      <li key={who} className={`is-${stage.kind}`}>
        <Face town={town} id={who} /><div><b>{name}</b><p>{note}</p></div>
        {stage.kind === "signed" ? <TickIcon /> : stage.kind !== "later" && <button type="button" className={`lv-btn${who === current ? " is-pop" : ""}`} onClick={() => onChoose(who)}>{who === current ? "Go on" : "Next"}</button>}
      </li>
    );
  };
  return (
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{count} of {FAVOURS.length} have signed</p><div className="lv-meter" aria-hidden><i style={{ width: `${(100 * count) / FAVOURS.length}%` }} /></div><p className="lv-soft">Whoever gets all twelve is put on the pedestal, in stone. The three of a chapter can be done in any order.</p></div>
      {CHAPTERS.map(({ title, favours }, i) => <section key={title} className={`lv-stack${i > open ? " is-later" : ""}`}><h3>{i + 1}. {title}</h3><ul className="lv-signers">{favours.map(rowOf)}</ul></section>)}
    </div>
  );
};
