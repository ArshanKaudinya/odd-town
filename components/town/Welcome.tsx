import Link from "next/link";
import { useEffect, useState } from "react";
import { signInLink } from "@/lib/sign-in";
import type { LiveTown } from "@/town/live/engine";
import { isKnownName } from "@/town/src/making";
import { shortName } from "@/town/src/residents";
import { DiceIcon } from "./icons";
import { anybody, anyName, keptDraft, type Draft } from "./making";
import { keptBy } from "./Passport";
import { LookPicture } from "./pictures";
import { useMovingIn, type Arrival } from "./use-moving-in";
import { useNameProblem } from "./WhoTab";
import { article, capital, plainName } from "./wording";

/** They look over the edge of the card, because somebody new is always worth a look. */
const NOSY = ["dot", "gus", "agnes", "tobias"];

interface Props {
  readonly town: LiveTown | null; readonly visitor: string | null; readonly time: number; readonly isSignedIn: boolean; /** Free when it was picked on the map. */ readonly plot?: string;
  /** The name of whoever sent them the link. */ readonly friend?: string; /** The character of this browser, whose account is signed out. */ readonly livesHere?: string;
  readonly onMade: (made: Arrival) => void; /** They want to see to every button themselves. */ readonly onMake: () => void; readonly onWatch: () => void;
}
/** Somebody ready to move in as they are, with one press. */
const Ready = ({ visitor, time, isSignedIn, plot, onMade, onMake }: Pick<Props, "visitor" | "time" | "isSignedIn" | "plot" | "onMade" | "onMake">) => {
  const [draft, setDraft] = useState<Draft>(() => keptDraft.read() ?? anybody());
  const { moveIn, busy, problem: refusal } = useMovingIn({ visitor, isSignedIn, time });
  /** A refusal is about whoever was tried, not about whoever is shown next. */
  const [tried, setTried] = useState<Draft>();
  const { name, look, job, want } = draft;
  const nameProblem = useNameProblem(name);
  useEffect(() => keptDraft.write(draft), [draft]);
  const isTakenByChance = nameProblem !== undefined && isKnownName(name);
  if (isTakenByChance) setDraft({ ...draft, name: anyName() });
  const problem = isTakenByChance ? undefined : nameProblem ?? (tried === draft ? refusal : undefined);
  /** A name somebody typed is theirs, and stays. */
  const surprise = () => setDraft({ ...anybody(), ...(!isKnownName(name) && { name }) });
  const settle = () => { setTried(draft); void moveIn(draft, plot).then((made) => { if (made) onMade(made); }); };
  return (
    <>
      <div className="lv-ready">
        <LookPicture look={look} framing="body" />
        <div>
          <b>{name}</b>
          <span>{capital(article(plainName(look.species).toLowerCase()))}, {job}.</span>
          <span>Wants {want}.</span>
          <button type="button" className="lv-btn" disabled={busy} onClick={surprise}><DiceIcon />Somebody else</button>
        </div>
      </div>
      {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
      <div className="lv-stack">
        <button type="button" className="lv-btn is-pop is-wide is-huge" disabled={busy || nameProblem !== undefined} onClick={settle}>{busy ? "Moving in" : `Move in as ${shortName(name)}`}</button>
        <button type="button" className="lv-btn is-tall is-wide" disabled={busy} onClick={onMake}>Make your own</button>
      </div>
      <p className="lv-hello__terms">{keptBy(isSignedIn)} Only clothes, colours, hair and the house can change.</p>
    </>
  );
};
export const Welcome = ({ town, friend, livesHere, onWatch, ...ready }: Props) => (
  <section className="lv-card lv-hello" aria-labelledby="lv-hello">
    <div className="lv-nosy" aria-hidden>{NOSY.map((id) => { const look = town?.lookOf(id); return look && <LookPicture key={id} look={look} framing="head" />; })}</div>
    <h2 id="lv-hello">{livesHere ? `${shortName(livesHere)} is waiting for you.` : friend ? `${shortName(friend)} lives here. Move in.` : "This town never stops. Move in."}</h2>
    {livesHere ? <><p>Everybody has one character here. Sign in, and you are yours again.</p><a className="lv-btn is-pop is-wide is-huge" href={signInLink("/")}>Sign in as {shortName(livesHere)}</a></> : <Ready {...ready} />}
    <div className="lv-row is-centred"><button type="button" className="lv-link" onClick={onWatch}>Just watch</button>{!ready.isSignedIn && !livesHere && <a className="lv-link" href={signInLink("/")}>I live here already</a>}<Link className="lv-link" href="/things-to-do">Things to do</Link></div>
  </section>
);
