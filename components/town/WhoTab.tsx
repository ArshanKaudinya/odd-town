import { useQuery } from "convex/react";
import { useEffect, useId, useState } from "react";
import { api } from "@/convex/_generated/api";
import { changed, type LookChange } from "@/town/src/look";
import { LONGEST_NAME, nameProblem } from "@/town/src/making";
import { DiceIcon } from "./icons";
import { anyName, becoming, KINDS, type Draft } from "./making";
import { Group, Options } from "./Pickers";
import { LookPicture } from "./pictures";
import { plainName } from "./wording";

const DONE_TYPING = 350;
/** What is wrong with a name so far. Whether somebody else has it is only asked once the typing stops. */
export const useNameProblem = (name: string) => {
  const [asked, setAsked] = useState(name);
  useEffect(() => { const timer = setTimeout(() => setAsked(name), DONE_TYPING); return () => clearTimeout(timer); }, [name]);
  const wrong = nameProblem(name.trim());
  const answer = useQuery(api.town.characters.nameProblem, wrong || asked !== name ? "skip" : { name: name.trim() });
  return wrong ?? answer ?? undefined;
};

export const WhoTab = ({ draft: { name, look }, problem, onName, onLook }: { draft: Draft; problem?: string; onName: (name: string) => void; onLook: (by: LookChange) => void }) => {
  const field = useId();
  return (
    <>
      <section className="lv-stack">
        <h3><label htmlFor={field}>Name</label></h3>
        <div className="lv-namer"><input id={field} className="lv-in" maxLength={LONGEST_NAME} autoComplete="off" spellCheck={false} value={name} aria-invalid={problem !== undefined} aria-describedby={`${field}-hint`} onChange={(event) => onName(event.target.value)} /><button type="button" className="lv-btn" aria-label="Another name" onClick={() => onName(anyName())}><DiceIcon /></button></div>
        <p id={`${field}-hint`} className={`lv-hint${problem ? " is-wrong" : ""}`} aria-live="polite">{problem ?? "Any name you like, as long as it is yours alone."}</p>
      </section>
      <Group title="Kind" chosen={plainName(look.species)}><Options isBig options={KINDS} isOn={(one) => one === look.species} onPress={(species) => onLook(becoming(species))} picture={(species) => <LookPicture look={species === look.species ? look : changed(look, becoming(species))} framing="head" />} /></Group>
    </>
  );
};
