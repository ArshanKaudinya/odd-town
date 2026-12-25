import type { ErrandNow } from "@/town/src/errands";
import type { Snapshot } from "@/town/live/engine";
import { ErrandList } from "./Errands";
import { CRITTERS } from "@/town/src/critters";
import { FINDS, SECRETS, type Find } from "@/town/src/secrets";
import type { Life } from "@/town/src/lives";

const Page = ({ finds, done }: { finds: readonly Find[]; done: Life["done"] }) => (
  <ul className="lv-finds">{finds.toSorted((a, b) => Number(Boolean(done[b.id])) - Number(Boolean(done[a.id]))).map(({ id, title, hint }) => <li key={id} className={done[id] ? "is-found" : ""}><b>{done[id] ? title : "?"}</b><p>{hint}</p></li>)}</ul>
);
/** The book of what only happens to those who try. */
export const FindsPanel = ({ errands, busy, onHelp, done, passing, onShow }: { errands: readonly ErrandNow[]; busy: boolean; onHelp: (errand: ErrandNow) => void; done: Life["done"]; passing: Snapshot["passing"]; onShow: (id: string) => void }) => {
  const count = FINDS.filter(({ id }) => done[id]).length;
  return (
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{count} of {FINDS.length} found</p><div className="lv-meter" aria-hidden><i style={{ width: `${(100 * count) / FINDS.length}%` }} /></div><p className="lv-soft">Every page has a hint. The right thing in the right place does the rest.</p></div>
      {errands.length > 0 && <section className="lv-stack"><h3>Errands</h3><ErrandList errands={errands} busy={busy} onHelp={onHelp} /></section>}
      {passing.length > 0 && <section className="lv-stack"><h3>Passing by right now</h3><ul className="lv-list">{passing.map(({ id, name }) => <li key={id} className="lv-passing"><b>{name}</b><button type="button" className="lv-btn" onClick={() => onShow(id)}>Show me</button></li>)}</ul></section>}
      <section className="lv-stack"><h3>Secrets</h3><Page finds={SECRETS} done={done} /></section>
      <section className="lv-stack"><h3>Those who pass by</h3><Page finds={CRITTERS} done={done} /></section>
    </div>
  );
};
