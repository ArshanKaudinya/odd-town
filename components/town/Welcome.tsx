import Link from "next/link";
import { useEffect, useState } from "react";
import { signInLink } from "@/lib/sign-in";
import type { LiveTown } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { LookPicture } from "./pictures";

/** They look over the edge of the card, because somebody new is always worth a look. */
const NOSY = ["dot", "gus", "agnes", "tobias"];
/** What people come for, three at a time: something with somebody, something in town, something of their own. */
const EXAMPLES = [
  [["fight", "people", "Throw hands with Kevin"], ["withdraw", "places", "Go to the bank"], ["breakdance", "moves", "Breakdance"]],
  [["propose", "people", "Propose to Nell"], ["human-cannon", "places", "Fly out of a cannon"], ["hold-rubber-duck", "hands", "Always hold a duck"]],
  [["pie", "people", "Throw a pie at the mayor"], ["bounce", "places", "Try the trampoline"], ["moonwalk", "moves", "Moonwalk"]],
] as const;
const EXAMPLES_LAST = 3500;

export const Welcome = ({ town, friend, unfinished, isSignedIn, livesHere, onMake, onWatch }: { town: LiveTown | null; /** The name of whoever sent them the link. */ friend?: string; /** The character of this browser, whose account is signed out. */ livesHere?: string; /** The name of a character that was left half made. */ unfinished?: string; isSignedIn: boolean; onMake: () => void; onWatch: () => void }) => {
  const [turn, setTurn] = useState(0);
  useEffect(() => { const timer = setInterval(() => setTurn((now) => (now + 1) % EXAMPLES.length), EXAMPLES_LAST); return () => clearInterval(timer); }, []);
  return (
    <section className="lv-card lv-hello" aria-labelledby="lv-hello">
      <div className="lv-nosy" aria-hidden>{NOSY.map((id) => { const look = town?.lookOf(id); return look && <LookPicture key={id} look={look} framing="head" />; })}</div>
      <h2 id="lv-hello">{livesHere ? `${shortName(livesHere)} is waiting for you.` : friend ? `${shortName(friend)} lives here. Move in.` : "This town never stops. Move in."}</h2>
      <p>{livesHere ? "Everybody has one character here. Sign in, and you are yours again." : friend ? `Make a character, and you start right beside ${shortName(friend)}. Get all twelve neighbours to sign, and you are the statue on the square.` : "Make a character. Get all twelve neighbours to sign, and you are the statue on the square."}</p>
      <ul key={turn} className="lv-examples">{EXAMPLES[turn]!.map(([id, group, label]) => <li key={id}><DeedPicture deed={{ id, group }} /><span>{label}</span></li>)}</ul>
      {livesHere ? <a className="lv-btn is-pop is-wide is-huge" href={signInLink("/")}>Sign in as {shortName(livesHere)}</a> : <button type="button" className="lv-btn is-pop is-wide is-huge" onClick={onMake}>{unfinished ? `Carry on with ${shortName(unfinished)}` : "Make your character"}</button>}
      <div className="lv-row is-centred"><button type="button" className="lv-link" onClick={onWatch}>Just watch</button>{!isSignedIn && !livesHere && <a className="lv-link" href={signInLink("/")}>I live here already</a>}<Link className="lv-link" href="/things-to-do">Things to do</Link></div>
    </section>
  );
};
