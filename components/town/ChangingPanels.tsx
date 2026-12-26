/** What somebody can still change once they live here. Nothing is different in the town until they say so, and nothing the town does meanwhile gets in the way. */
import { useState } from "react";
import type { House } from "@/town/src/house";
import { changed, type Look, type LookChange } from "@/town/src/look";
import type { BelongingId } from "@/town/src/shop";
import { FittingRoom } from "./FittingRoom";
import { HouseTab } from "./HouseTab";
import { BodyTab, ClothesTab, ColoursTab, FaceTab } from "./LookTabs";
import { changeInto } from "./making";
import { Tabs } from "./Pickers";
import type { OwnCharacter } from "./use-own-character";

const RAILS = { clothes: "Clothes", colours: "Colours", face: "Face", body: "Body" } as const;
const BODIES = { clothes: ClothesTab, colours: ColoursTab, face: FaceTab, body: BodyTab } as const;
const Base = ({ character, isSame, save, label, onReset }: { character: OwnCharacter; isSame: boolean; save: () => void; label: string; onReset: () => void }) => (
  <div className="lv-base">
    {character.problem && <p className="lv-note is-kind" role="alert">{character.problem}</p>}
    <div className="lv-duo"><button type="button" className="lv-btn is-tall" disabled={isSame || character.busy} onClick={onReset}>Start over</button><button type="button" className="lv-btn is-pop is-tall" disabled={isSame || character.busy} onClick={save}>{character.busy ? "Looking it over" : label}</button></div>
  </div>
);

export const ClothesPanel = ({ look: lookNow, house, owns, character, onDone }: { look: Look; house: House; owns?: readonly BelongingId[]; character: OwnCharacter; onDone: () => void }) => {
  const [worn] = useState(lookNow);
  const [look, setLook] = useState(worn);
  const [rail, setRail] = useState<keyof typeof RAILS>("clothes");
  const Rail = BODIES[rail];
  const save = async () => { if (await character.tell({ do: "wear", change: changeInto(worn, look) })) onDone(); };
  return (
    <>
      <div className="lv-model"><FittingRoom look={look} house={house} /></div>
      <div className="lv-railed"><Tabs tabs={RAILS} value={rail} onChoose={setRail} /></div>
      <div className="lv-body"><Rail look={look} owns={owns} onChange={(by: LookChange) => setLook((now) => changed(now, by))} /></div>
      <Base character={character} isSame={look === worn} save={() => void save()} label="Put it on" onReset={() => setLook(worn)} />
    </>
  );
};
export const HousePanel = ({ look, house: houseNow, character, onDone }: { look: Look; house: House; character: OwnCharacter; onDone: () => void }) => {
  const [built] = useState(houseNow);
  const [house, setHouse] = useState(built);
  const save = async () => {
    const { sign, ...paint } = house;
    const isRepainted = (Object.keys(paint) as (keyof typeof paint)[]).some((part) => paint[part] !== built[part]);
    if (isRepainted && !(await character.tell({ do: "build", change: paint }))) return;
    if (sign.trim() !== built.sign && !(await character.putUpSign(sign.trim()))) return;
    onDone();
  };
  return (
    <>
      <div className="lv-model"><FittingRoom look={look} house={house} isAboutHouse /></div>
      <div className="lv-body"><HouseTab house={house} onChange={(by) => setHouse((now) => ({ ...now, ...by }))} /></div>
      <Base character={character} isSame={house === built} save={() => void save()} label="Build it" onReset={() => setHouse(built)} />
    </>
  );
};
