import type { ReactNode } from "react";
import type { LiveTown, Watching } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { ActionIcon, AroundIcon, CameraIcon, CloserIcon, FullIcon, FurtherIcon, PersonIcon, SoundIcon } from "./icons";
import { SOUND_BUTTON, type TownSound } from "./use-sound";

const [CLOSER, FURTHER] = [0.72, 1.38];

interface Props {
  readonly town: LiveTown; readonly watching: Watching; readonly sound: TownSound;
  /** The visitor's own character. */ readonly own?: string; /** Whom to follow without one. */ readonly somebody: string; /** For those with somebody to take a picture of. */ readonly onPhoto?: () => void; readonly isPosing: boolean; readonly onFullScreen: () => void;
}
export const CameraRail = ({ town, watching, sound, own, somebody, onPhoto, isPosing, onFullScreen }: Props) => {
  const person = own ?? somebody;
  const followed = watching.kind === "person" ? watching.who : undefined;
  const name = followed !== undefined && followed !== own ? town.portrait(followed)?.name : undefined;
  const button = (tip: string, icon: ReactNode, onPress: () => void, isOn?: boolean, className = "") => <button type="button" className={`lv-ico ${className}${isOn ? " is-on" : ""}`} data-tip={tip} aria-label={tip} aria-pressed={isOn} onClick={onPress}>{icon}</button>;
  return (
    <div className="lv-card lv-cam" role="group" aria-label="Camera and sound">
      {button(own ? "My character" : name ? `Following ${shortName(name)}` : "Follow one person", <PersonIcon />, () => { town.goLive(); town.watch({ kind: "person", who: person }); }, own ? followed === own : followed !== undefined, "is-key")}
      {button("Follow the action", <ActionIcon />, () => town.watch({ kind: "action" }), watching.kind === "action")}
      {button("Look around freely", <AroundIcon />, () => town.watch({ kind: "free" }), watching.kind === "free" || watching.kind === "map")}
      <hr />
      {button("Closer", <CloserIcon />, () => town.zoom(CLOSER), undefined, "is-spare")}
      {button("Further", <FurtherIcon />, () => town.zoom(FURTHER), undefined, "is-spare")}
      <hr />
      {onPhoto && button("Take a photo", <CameraIcon />, () => { if (!isPosing) onPhoto(); }, isPosing, "is-key")}
      <SoundButton sound={sound} />
      {button("Full screen", <FullIcon />, onFullScreen, undefined, "is-spare")}
    </div>
  );
};
export const SoundButton = ({ sound: { isOn, toggle } }: { sound: TownSound }) => <button type="button" className="lv-ico is-key" {...{ [SOUND_BUTTON]: "" }} data-tip={isOn ? "Sound is on" : "Sound is off"} aria-label="Sound" aria-pressed={isOn} onClick={toggle}><SoundIcon isOn={isOn} /></button>;
