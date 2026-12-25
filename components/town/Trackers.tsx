import type { Moment, Snapshot } from "@/town/live/engine";

export const Trackers = ({ looks, onVisit, onReplay, onPick }: { looks: Snapshot; onVisit: (x: number) => void; onReplay: (moment: Moment) => void; onPick: (id: string) => void }) => {
  const person = ({ id, name }: { id: string; name: string }) => <button type="button" className="ot-link" onClick={() => onPick(id)}>{name}</button>;
  const pairs = (title: string, joint: string, all: Snapshot["feuds"]) => all.length > 0 && <section><h2>{title}</h2><ul>{all.map(({ pair: [one, other] }) => <li key={one.id + other.id}>{person(one)} {joint} {person(other)}</li>)}</ul></section>;
  return (
    <>
      <section>
        <h2>Right now</h2>
        {looks.now.length === 0 && <p className="ot-soft">Everybody is going about their day.</p>}
        <ul>{looks.now.map((moment) => <li key={moment.id}><strong>{moment.title}</strong>, {moment.place} <button type="button" className="ot-link" onClick={() => onVisit(moment.x)}>Go there</button></li>)}</ul>
        {looks.next.length > 0 && <><h3>Up next</h3><ul>{looks.next.map((moment) => <li key={moment.id}>In {Math.ceil(moment.in)} seconds: {moment.title}, {moment.place}</li>)}</ul></>}
      </section>
      {looks.gossip.length > 0 && <section><h2>Going round</h2><ul>{looks.gossip.map(({ truth, now, heardBy }) => <li key={truth.id}><strong>{now}</strong> <span className="ot-small ot-soft">Heard by {heardBy}.</span> <button type="button" className="ot-link" onClick={() => onReplay(truth)}>See what really happened</button></li>)}</ul></section>}
      {pairs("Feuds", "against", looks.feuds)}
      {pairs("Friends", "and", looks.friends)}
    </>
  );
};
