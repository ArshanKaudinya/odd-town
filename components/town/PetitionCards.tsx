import type { LifeNow, LiveTown } from "@/town/live/engine";
import { ACHIEVEMENTS } from "@/town/src/deeds";
import { CHAPTERS, FAVOURS, type Favour } from "@/town/src/petition";
import { shortName } from "@/town/src/residents";
import { FINDS, foundBy } from "@/town/src/secrets";
import { Face } from "./Face";
import { CameraIcon, CoinIcon } from "./icons";

/** Told once, while the camera looks at the pedestal. */
export const PetitionBegins = ({ onBegin }: { onBegin: () => void }) => (
  <section className="lv-card lv-tale" aria-labelledby="lv-tale">
    <h2 id="lv-tale">That could be you.</h2>
    <p>The pedestal goes to whoever gets all twelve neighbours to sign. Nobody here signs for nothing.</p>
    <button type="button" className="lv-btn is-pop is-wide is-huge" autoFocus onClick={onBegin}>I want that statue</button>
  </section>
);

/** Somebody has just signed. It is gone again before anybody has to put it away. */
export const JustSigned = ({ town, favour: { who }, count, pays, chapterDone }: { town: LiveTown; favour: Favour; count: number; pays: number; /** Counted from 0, if this was the last of it. */ chapterDone?: number }) => (
  <section className={`lv-signed${chapterDone === undefined ? "" : " is-chapter"}`} role="status">
    <div className="lv-card">
      <Face town={town} id={who} />
      <div><b>{shortName(town.portrait(who)?.name ?? who)} signed</b><span>{count} of {FAVOURS.length}<i className="lv-price"><CoinIcon />{pays}</i></span></div>
      <em aria-hidden>Signed</em>
    </div>
    {chapterDone !== undefined && <p><b>{CHAPTERS[chapterDone]!.title}</b>{CHAPTERS[chapterDone + 1] ? "That chapter is done. Three more neighbours are waiting." : "That was all of them. Go to the square."}</p>}
  </section>
);

/** Everything has been done that has to be done. */
export const TheEnd = ({ life, onPhoto, onGoOn }: { life: LifeNow; onPhoto: () => void; onGoOn: () => void }) => {
  const done = ACHIEVEMENTS.filter(({ id }) => life.done[id]).length;
  const found = foundBy(life).length;
  return (
    <section className="lv-card lv-tale is-end" aria-labelledby="lv-the-end">
      <h2 id="lv-the-end">You are made of stone.</h2>
      <p>Twelve neighbours signed, and one of them was a fridge. That was the whole game. You live here now.</p>
      <dl><div><dt>Things done</dt><dd>{done} of {ACHIEVEMENTS.length}</dd></div><div><dt>Secrets found</dt><dd>{found} of {FINDS.length}</dd></div><div><dt>Coins left</dt><dd>{life.coins}</dd></div></dl>
      <div className="lv-duo"><button type="button" className="lv-btn is-tall" onClick={onPhoto}><CameraIcon />Take a photo</button><button type="button" className="lv-btn is-pop is-tall" autoFocus onClick={onGoOn}>Keep living here</button></div>
    </section>
  );
};
