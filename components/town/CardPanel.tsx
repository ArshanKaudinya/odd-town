import type { ReactNode } from "react";
import type { Card, LiveTown, Moment, Portrait } from "@/town/live/engine";
import { LifeLines } from "./LifeLines";
import { HousePicture, LookPicture } from "./pictures";
import { Who } from "./Who";
import { capital, doingClass, doingLine } from "./wording";

const belonging = ({ isFirstTwelve, belongsToSomebody }: Portrait, isOwn: boolean) => (isOwn ? "This is you" : isFirstTwelve ? "One of the first twelve" : belongsToSomebody ? "Belongs to somebody" : "Came with an idea and stayed");

/** Everything anybody may know about somebody. The page draws it again twice a second, so it is always as things are. `actions` is what the visitor can do about them. */
export const CardPanel = ({ town, id, isOwn, actions, onPerson, onReplay }: { town: LiveTown; id: string; isOwn: boolean; actions: ReactNode; onPerson: (id: string) => void; onReplay: (moment: Moment) => void }) => {
  const who = town.portrait(id);
  if (!who) return isOwn
    ? <div className="lv-body"><p className="lv-want">On the way in, with one suitcase.</p></div>
    : <div className="lv-body"><p className="lv-want">They are only passing through.</p><p className="lv-soft">Somebody’s idea brought them here, and it will take them away again.</p></div>;
  const isNew = who.lately.length === 0 && who.likes.length + who.hates.length + who.life.facts.length === 0;
  const liked = (title: string, all: readonly Card[]) => <section className="lv-stack"><h3>{title}</h3>{all.length === 0 && <p className="lv-soft">Nobody yet</p>}{all.map((one) => <Who key={one.id} town={town} who={one} onPress={onPerson} />)}</section>;
  return (
    <>
      <div className="lv-body">
        <div className="lv-hero"><LookPicture look={who.look} framing="body" /><div><h2>{who.name}</h2><p>{capital(who.job)}</p><p><span className={`lv-tag${isOwn ? "" : " is-quiet"}`}>{belonging(who, isOwn)}</span></p></div></div>
        <p className={doingClass(who)}>{doingLine(who)}</p>
        <LifeLines town={town} life={who.life} isOwn={isOwn} onPerson={onPerson} />
        <div><p className="lv-soft">Wants most</p><p className="lv-want">{capital(who.want)}</p></div>
        {who.house && <div className="lv-home"><HousePicture house={who.house} /><div><h3>Lives on {who.street}</h3>{who.house.sign && <p className="lv-soft">The sign says {who.house.sign}</p>}</div></div>}
        {isNew && <p className="lv-soft">Just moved in. No friends, no enemies and no past. Give it an hour.</p>}
        {!isNew && <div className="lv-two">{liked("Likes", who.likes)}{liked("Cannot stand", who.hates)}</div>}
        {who.lately.length > 0 && <section className="lv-stack"><h3>Lately</h3><ul className="lv-list lv-log">{who.lately.map(({ id: key, clock, told, scene }) => (
          <li key={`${scene ? "scene" : "note"}-${key}`}><time>{clock}</time><div><p>{told}</p>{scene && <button type="button" className="lv-link" onClick={() => onReplay(scene)}>Watch it again</button>}</div></li>
        ))}</ul></section>}
      </div>
      <div className="lv-base">{actions}</div>
    </>
  );
};
