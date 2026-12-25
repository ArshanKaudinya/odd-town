import { signInLink } from "@/lib/sign-in";
import type { LiveTown } from "@/town/live/engine";
import { LookPicture } from "./pictures";

/** They look over the edge of the card, because somebody new is always worth a look. */
const NOSY = ["dot", "gus", "agnes", "tobias"];

export const Welcome = ({ town, unfinished, isSignedIn, onMake, onWatch }: { town: LiveTown | null; /** The name of a character that was left half made. */ unfinished?: string; isSignedIn: boolean; onMake: () => void; onWatch: () => void }) => (
  <section className="lv-card lv-hello" aria-labelledby="lv-hello">
    <div className="lv-nosy" aria-hidden>{NOSY.map((id) => { const look = town?.lookOf(id); return look && <LookPicture key={id} look={look} framing="head" />; })}</div>
    <h2 id="lv-hello">This town never stops. Move in.</h2>
    <p>Make a cartoon character, and everybody watching sees what it does.</p>
    <button type="button" className="lv-btn is-pop is-wide is-huge" onClick={onMake}>{unfinished ? `Carry on with ${unfinished}` : "Make your character"}</button>
    <div className="lv-row is-centred"><button type="button" className="lv-link" onClick={onWatch}>Just watch</button>{!isSignedIn && <a className="lv-link" href={signInLink("/live")}>I live here already</a>}</div>
  </section>
);
