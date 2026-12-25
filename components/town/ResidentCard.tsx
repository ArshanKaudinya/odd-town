import type { LiveTown, Moment } from "@/town/live/engine";

const FEELS = (by: number) => (by >= 3 ? "adores" : by > 0 ? "likes" : by <= -3 ? "cannot stand" : "is cross with");

/** Everything anybody may know about a resident. The page draws it again twice a second, so it is always as things are. */
export const ResidentCard = ({ town, id, onFollow, onPick, onReplay, onClose }: { town: LiveTown; id: string; onFollow: (id: string) => void; onPick: (id: string) => void; onReplay: (moment: Moment) => void; onClose: () => void }) => {
  const who = town.portrait(id);
  if (!who) return null;
  return (
    <section aria-label={who.name}>
      <h2>{who.name}</h2>
      <p>The {who.job}, from {who.home}. Wants {who.want}.</p>
      <p><strong>{who.name} {who.doing}</strong>, near {who.place}.</p>
      {who.feelings.length > 0 && <ul>{who.feelings.map(({ about, by }) => <li key={about.id}>{who.name} {FEELS(by)} <button type="button" className="ot-link" onClick={() => onPick(about.id)}>{about.name}</button></li>)}</ul>}
      {who.lately.length > 0 && <><h3>Lately</h3><ul>{who.lately.map(({ id: key, clock, told, scene }) => <li key={`${scene ? "scene" : "note"}-${key}`}>{clock} {told} {scene && <button type="button" className="ot-link" onClick={() => onReplay(scene)}>Watch</button>}</li>)}</ul></>}
      <div className="tl-controls">
        <button type="button" className="ot-btn" onClick={() => onFollow(id)}>Follow {who.name}</button>
        <button type="button" className="ot-btn" onClick={onClose}>Close</button>
      </div>
    </section>
  );
};
