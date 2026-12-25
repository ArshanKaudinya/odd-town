import { secretNow, type SecretNow } from "@/lib/town-secrets";
import { CRITTERS } from "@/town/src/critters";
import type { LifeNow } from "@/town/live/engine";
import type { ErrandNow } from "@/town/src/errands";
import { FINDS, foundBy, SECRETS, type Find } from "@/town/src/secrets";
import type { Seeker } from "@/town/src/secrets/needs";
import { ErrandList } from "./Errands";
import { SocksToday } from "./SocksToday";

const Found = ({ finds }: { finds: readonly Find[] }) => finds.map(({ id, title, hint }) => <li key={id} className="is-found"><b>{title}</b><p>{hint}</p></li>);
/** The same step several times in a row is one line with a number. */
const linesOf = ({ steps, stepsDone }: SecretNow) => steps.reduce<readonly { readonly label: string; readonly times: number; readonly done: number }[]>((lines, { label }, i) => {
  const [last, done] = [lines.at(-1), Number(i < stepsDone)];
  return last?.label === label ? [...lines.slice(0, -1), { label, times: last.times + 1, done: last.done + done }] : [...lines, { label, times: 1, done }];
}, []);
const waitText = (seconds: number) => (seconds < 60 ? "Comes by in a moment" : `Comes by in ${Math.ceil(seconds / 60)} minutes`);

interface Props {
  /** The golden ones they have. */ readonly socks: LifeNow["socks"];
  readonly errands: readonly ErrandNow[]; readonly busy: boolean; readonly onHelp: (errand: ErrandNow) => void;
  readonly seeking: Seeker; readonly time: number; readonly hunting?: SecretNow; readonly onSeek: (secret: SecretNow) => void; readonly onShow: (critter: string) => void;
}
/** Everything there is to find, with the way to it. */
export const FindsPanel = ({ socks, errands, busy, onHelp, seeking, time, hunting, onSeek, onShow }: Props) => {
  const { done } = seeking.life;
  const count = foundBy({ done }).length;
  const secrets = SECRETS.filter(({ id }) => !done[id]).map((one) => secretNow(one, seeking));
  const passing = CRITTERS.filter(({ id }) => !done[id]).map((one) => ({ ...one, wait: one.comesIn(time) })).toSorted((a, b) => a.wait - b.wait);
  return (
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{count} of {FINDS.length} found</p><div className="lv-meter" aria-hidden><i style={{ width: `${(100 * count) / FINDS.length}%` }} /></div><p className="lv-soft">Secrets pay coins. Press Do it, and your character does the steps.</p></div>
      {errands.length > 0 && <section className="lv-stack"><h3>Errands</h3><ErrandList errands={errands} busy={busy} onHelp={onHelp} /></section>}
      <SocksToday life={{ socks }} time={time} />
      {passing.length > 0 && <section className="lv-stack"><h3>Passing by</h3><ul className="lv-finds">{passing.map(({ id, title, hint, wait }) => (
        <li key={id}><b>{title}</b><p>{hint}</p>{wait ? <span className="lv-soft">{waitText(wait)}</span> : <button type="button" className="lv-btn is-pop" onClick={() => onShow(id)}>Show me</button>}</li>
      ))}</ul></section>}
      {secrets.length > 0 && <section className="lv-stack"><h3>Secrets</h3><ul className="lv-finds">{secrets.map((one) => (
        <li key={one.secret.id}><b>{one.secret.title}</b>
          <ol className="lv-steps">{linesOf(one).map(({ label, times, done: did }, i) => <li key={i} className={did === times ? "is-done" : ""}>{label}{times > 1 && `, ${times} times`}</li>)}</ol>
          <button type="button" className="lv-btn is-pop" disabled={busy || hunting?.secret.id === one.secret.id} onClick={() => onSeek(one)}>{hunting?.secret.id === one.secret.id ? "On it" : "Do it"}</button></li>
      ))}</ul></section>}
      {count > 0 && <section className="lv-stack"><h3>In your book</h3><ul className="lv-finds"><Found finds={foundBy({ done })} /></ul></section>}
    </div>
  );
};
