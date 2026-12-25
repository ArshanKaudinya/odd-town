import { useState, type ReactNode } from "react";
import type { LiveTown, Watching } from "@/town/live/engine";
import { ActionIcon, AroundIcon, CloserIcon, FullIcon, FurtherIcon, PersonIcon, SoundIcon } from "./icons";
import { shortName } from "./wording";

const [CLOSER, FURTHER] = [0.72, 1.38];

export const CameraRail = ({ town, watching, person, onFullScreen }: { town: LiveTown; watching: Watching; /** Whom to follow when nobody is picked. */ person: string; onFullScreen: () => void }) => {
  const [hasSound, setSound] = useState(false);
  const followed = watching.kind === "person" ? town.portrait(watching.who) : undefined;
  const button = (tip: string, label: string, icon: ReactNode, onPress: () => void, isOn?: boolean, isSpare?: boolean) => <button type="button" className={`lv-ico${isOn ? " is-on" : ""}${isSpare ? " is-spare" : ""}`} data-tip={tip} aria-label={label} aria-pressed={isOn} onClick={onPress}>{icon}</button>;
  const toggleSound = () => { void (hasSound ? town.sound.turnOff() : town.sound.turnOn()); setSound(!hasSound); };
  const soundTip = hasSound ? "Sound is on" : "Sound is off";
  return (
    <div className="lv-card lv-cam" role="group" aria-label="Camera">
      {button("Follow the action", "Follow the action", <ActionIcon />, () => town.watch({ kind: "action" }), watching.kind === "action")}
      {button(followed ? `Following ${shortName(followed.name)}` : "Follow one person", "Follow one person", <PersonIcon />, () => town.watch({ kind: "person", who: person }), watching.kind === "person")}
      {button("Look around", "Look around freely", <AroundIcon />, () => town.watch({ kind: "free" }), watching.kind === "free" || watching.kind === "map")}
      <hr />
      {button("Closer", "Closer", <CloserIcon />, () => town.zoom(CLOSER), undefined, true)}
      {button("Further", "Further", <FurtherIcon />, () => town.zoom(FURTHER), undefined, true)}
      <hr />
      {button(soundTip, "Sound", <SoundIcon isOn={hasSound} />, toggleSound, hasSound)}
      {button("Full screen", "Full screen", <FullIcon />, onFullScreen, undefined, true)}
    </div>
  );
};
