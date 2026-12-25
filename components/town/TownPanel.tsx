import Link from "next/link";
import type { ReactNode } from "react";
import type { Snapshot } from "@/town/live/engine";
import { Tabs } from "./Pickers";

export const TOWN_TABS = { now: "Now", map: "Map", gossip: "Gossip", history: "History" } as const;
export type TownTab = keyof typeof TOWN_TABS;

/** Everything about the town that is not in the picture. */
export const TownPanel = ({ looks: { population, awake }, viewers, tab, onTab, children }: { looks: Snapshot; viewers: number; tab: TownTab; onTab: (tab: TownTab) => void; children: ReactNode }) => (
  <>
    <div className="lv-railed"><Tabs tabs={TOWN_TABS} value={tab} onChoose={onTab} /></div>
    {children}
    {tab === "now" && <div className="lv-base"><p className="lv-soft">{population} live here, {awake} {awake === 1 ? "is" : "are"} up, and {viewers > 1 ? `${viewers} are watching` : "only you are watching"}. <Link href="/live/things-to-do" target="_blank">Things to do in town</Link></p></div>}
  </>
);
