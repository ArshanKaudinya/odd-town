import { NARRATORS } from "@/convex/narrators";
import type { Reel, Story } from "./ReelView";

export const narratorName = ({ narrator }: Reel) => NARRATORS.find(({ id }) => id === narrator)!.name;

export const ScriptLines = ({ reel, story }: { reel: Reel; story: Story }) => (
  <section aria-labelledby="script">
    <div className="ot-meta"><h2 id="script" className="ot-head">Script</h2><span className="ot-small ot-soft">Read by {narratorName(reel)}</span></div>
    <ol className="ot-lines is-read">{story.lines.map(({ text }, i) => <li key={i}><p>{text}</p></li>)}</ol>
  </section>
);
