import { useState } from "react";
import type { LiveTown } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { LookPicture } from "./pictures";
import { useRefusals } from "./use-refusals";

interface Lodger { readonly id: string; readonly name: string }
interface Props { readonly town: LiveTown; readonly time: number; readonly both: readonly [Lodger, Lodger]; readonly onLater: () => void }
const keep = async (id: string) => {
  const answer = await fetch("/town/keep", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
  if (!answer.ok) throw new Error(((await answer.json().catch(() => null)) as { problem?: string } | null)?.problem ?? "That choice could not be kept.");
};
/** For whoever has a character in their account and another one in this browser. */
export const OneHouse = ({ town, time, both, onLater }: Props) => {
  const { attempt, busy, problem } = useRefusals(time);
  const [stays, setStays] = useState<Lodger>();
  const leaves = both.find(({ id }) => id !== stays?.id)!;
  return (
    <section className="lv-card lv-hello" aria-labelledby="lv-one-house">
      <h2 id="lv-one-house">One house each. Who stays?</h2>
      <p>You have two characters now, and everybody in town has one.</p>
      <div className="lv-duo">{both.map((one) => { const look = town.lookOf(one.id); return <button key={one.id} type="button" className={`lv-tile lv-lodger${one.id === stays?.id ? " is-on" : ""}`} aria-pressed={one.id === stays?.id} onClick={() => setStays(one)}>{look && <LookPicture look={look} framing="body" />}<b>{one.name}</b></button>; })}</div>
      {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
      <button type="button" className="lv-btn is-pop is-wide is-huge" disabled={!stays || busy} onClick={() => void attempt(() => keep(stays!.id))}>{stays ? `Keep ${shortName(stays.name)}` : "Pick one"}</button>
      <p className="lv-soft">{stays ? `${shortName(leaves.name)} moves out for good. This cannot be undone.` : "The other one moves out for good."}</p>
      <div className="lv-row is-centred"><button type="button" className="lv-link" onClick={onLater}>Decide later</button></div>
    </section>
  );
};
