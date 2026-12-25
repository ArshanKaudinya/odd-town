import type { LiveTown } from "@/town/live/engine";
import { CloseIcon } from "./icons";
import type { Wish } from "./use-wish";

/** What the town is busy with until something bigger can begin. */
const ERRANDS = ["Somebody is moving the bench out of the way.", "Kevin is checking the budget. It is nought.", "The mayor has approved it without reading it.", "Gus is fetching the tall ladder.", "The pigeons have been asked to make room.", "Officer Stoop is looking the other way.", "Agnes has already heard about it.", "Dot is selling tickets."] as const;
const ERRAND_LASTS = 4;
/** In seconds. Most of them are ready by then. */
const USUALLY = 10;
const Dots = () => <span className="lv-dots" aria-hidden><i /><i /><i /></span>;

export const WishNote = ({ town, wish: { now, visit, forget } }: { town: LiveTown; wish: Wish }) => {
  if (!now) return null;
  const { step, text, waited, startsIn, scene, isPlain } = now;
  const errand = ERRANDS[(text.length + Math.floor(waited / ERRAND_LASTS)) % ERRANDS.length]!;
  const go = <button type="button" className="lv-btn" onClick={visit}>Take me there</button>;
  const close = <button type="button" className="lv-ico" aria-label="Close" onClick={forget}><CloseIcon /></button>;
  return (
    <div className="lv-card lv-wish" role="status">
      {step === "asked" && <><span className="lv-num is-soft"><Dots /></span><div><b>“{text}”</b><p><span key={errand}>{errand}</span> {waited < USUALLY ? `About ${USUALLY} seconds.` : "Any moment now."}</p></div></>}
      {step === "soon" && <><span className="lv-num" aria-hidden>{startsIn}</span><div><b>{scene?.title ?? "Nearly there"}</b><p>{isPlain ? "The town did its best with the words it knows." : scene ? `At ${scene.place}, once there is room.` : "Once there is room."}</p></div>{go}</>}
      {step === "now" && <><span className="lv-num is-now">Now</span><div><b>{scene?.title ?? "It has begun"}</b><p>{scene ? `Your doing, at ${scene.place}.` : "Your doing."}</p></div>{go}</>}
      {step === "over" && <><div><b>{scene?.title ?? "That was yours"}</b><p>People will bring it up for days.</p></div>{scene && <button type="button" className="lv-btn" onClick={() => town.replay(scene)}>Watch it again</button>}{close}</>}
    </div>
  );
};
