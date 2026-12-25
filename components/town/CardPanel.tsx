import type { Card, LiveTown, Moment } from "@/town/live/engine";
import { Face } from "./Face";
import { Who } from "./Who";
import { capital, doingClass, doingLine, shortName } from "./wording";

/** Everything anybody may know about somebody. The page draws it again twice a second, so it is always as things are. */
export const CardPanel = ({ town, id, isFollowed, onFollow, onPerson, onReplay }: { town: LiveTown; id: string; isFollowed: boolean; onFollow: () => void; onPerson: (id: string) => void; onReplay: (moment: Moment) => void }) => {
  const who = town.portrait(id);
  if (!who) return <div className="lv-body"><p className="lv-want">They are only passing through.</p><p className="lv-soft">Somebody’s idea brought them here, and it will take them away again.</p></div>;
  const isNew = who.lately.length === 0 && who.likes.length + who.hates.length === 0;
  const liked = (title: string, all: readonly Card[]) => <section className="lv-stack"><h3>{title}</h3>{all.length === 0 && <p className="lv-soft">Nobody yet</p>}{all.map((one) => <Who key={one.id} town={town} who={one} onPress={onPerson} />)}</section>;
  return (
    <>
      <div className="lv-body">
        <div className="lv-hero"><Face town={town} id={id} /><div><h2>{who.name}</h2><p>{capital(who.job)}</p><p className="lv-soft">{who.home}</p></div></div>
        <p className={doingClass(who)}>{doingLine(who)}</p>
        <div><p className="lv-soft">Wants most</p><p className="lv-want">{capital(who.want)}</p></div>
        {isNew && <p className="lv-soft">Just moved in. No friends, no enemies and no past. Give it an hour.</p>}
        {!isNew && <div className="lv-two">{liked("Likes", who.likes)}{liked("Cannot stand", who.hates)}</div>}
        {who.lately.length > 0 && <section className="lv-stack"><h3>Lately</h3><ul className="lv-list lv-log">{who.lately.map(({ id: key, clock, told, scene }) => (
          <li key={`${scene ? "scene" : "note"}-${key}`}><time>{clock}</time><div><p>{told}</p>{scene && <button type="button" className="lv-link" onClick={() => onReplay(scene)}>Watch it again</button>}</div></li>
        ))}</ul></section>}
      </div>
      <div className="lv-base"><button type="button" className="lv-btn is-pop is-wide" onClick={onFollow}>{isFollowed ? "Following" : "Follow"} {shortName(who.name)}</button></div>
    </>
  );
};
