/** Drawings of what somebody can feel and do, in the same line as the other icons. */
import type { Action, Mood } from "@/render/src/story-spec";

const Line = ({ d }: { d: string }) => <path d={d} />;
const Sketch = ({ head, d }: { head: readonly [x: number, y: number, r: number]; d: string }) => <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx={head[0]} cy={head[1]} r={head[2]} /><Line d={d} /></svg>;

const FACES: Readonly<Record<Mood, string>> = {
  happy: "M9 9.500h.01M15 9.500h.01M8 14c.9 1.700 2.300 2.500 4 2.500s3.100-.8 4-2.500",
  calm: "M9 9.500h.01M15 9.500h.01M9 15h6",
  delighted: "M9 9h.01M15 9h.01M7.500 12.800h9c-.3 3-2 4.700-4.500 4.700s-4.200-1.700-4.500-4.700z",
  proud: "M7.700 10.200c.7-1.200 2-1.200 2.700 0M13.600 10.200c.7-1.200 2-1.200 2.700 0M8.500 14.500c1.800 1.600 5.200 1.600 7 0",
  sly: "M7.500 9.800h3M13.500 9.800h3M8.500 15.500c2.600.8 5.400 0 7-2.200",
  shocked: "M8.800 8.500v1.500M15.200 8.500v1.500M12 13.300c1.400 0 2 .9 2 2.100s-.6 2.100-2 2.100-2-.9-2-2.100.6-2.100 2-2.100z",
  worried: "M7.500 8.800 10 7.600M16.500 8.800 14 7.600M9 11h.01M15 11h.01M8.500 16c1.200-1.300 2.300-1.300 3.500 0s2.300 1.300 3.500 0",
  scared: "M8.800 7.800v2.400M15.200 7.800v2.400M8 16.500l1.600-2 1.600 2 1.600-2 1.600 2 1.600-2",
  sad: "M9 10h.01M15 10h.01M8.500 16.500c.8-1.500 2-2.200 3.500-2.200s2.700.7 3.500 2.200",
  angry: "M7.500 8 10.300 9.600M16.500 8l-2.800 1.600M9.300 11.500h.01M14.700 11.500h.01M8.500 16.500c1.800-1.700 5.200-1.700 7 0",
  tired: "M7.500 10.300h3M13.500 10.300h3M12 14.500c.9 0 1.300.5 1.300 1.200S12.900 17 12 17s-1.300-.6-1.300-1.300.4-1.200 1.300-1.200z",
};
export const MoodFace = ({ mood }: { mood: Mood }) => <Sketch head={[12, 12, 9]} d={FACES[mood]} />;

/** Whoever is doing it: where their head is, and the lines of the rest. */
const DEEDS = {
  wave: { name: "Wave", head: [11, 6, 2.5], d: "M11 9v6M11 11l-3.500 3M11 11l4.500-1.500 1.500-4M11 15l-2.500 6M11 15l2.500 6M19.500 4l1.500-1M20 7h1.500" },
  dance: { name: "Dance", head: [13, 5, 2.5], d: "M12.500 8 11 14.500M12.200 10 7.500 9 6 5M12.200 10l4.300 2.200L19.500 9M11 14.500 6.500 17l1 4M11 14.500l4.500 2.500 3.500-1.500" },
  cheer: { name: "Cheer", head: [12, 7.500, 2.5], d: "M12 10.500V16M12 12 7.500 9 6.500 4.500M12 12l4.500-3 1-4.500M12 16l-2.500 5M12 16l2.500 5" },
  clap: { name: "Clap", head: [9.5, 5.500, 2.5], d: "M9.500 8.500V15M9.500 10.500l5 1L18 9M9.500 12.500l5 .8L18 11M9.500 15 7 21M9.500 15l2.500 6M20 5.500l1-1.500M20.800 8.500H22" },
  jump: { name: "Jump", head: [12, 4.500, 2.5], d: "M12 7.500v5M12 9 7.500 7M12 9l4.500-2M12 12.500 8.500 14l1 3.500M12 12.500l3.500 1.500-1 3.500M8 21h8" },
  laugh: { name: "Laugh", head: [12, 12, 9], d: "M7.500 9.800 10 8.500M7.500 8.300 10 9.500M16.500 9.800 14 8.500M16.500 8.300 14 9.500M7.500 13h9c-.3 3-2 4.500-4.500 4.500S7.800 16 7.500 13z" },
  cry: { name: "Cry", head: [12, 12, 9], d: "M7.500 9.500h3M13.500 9.500h3M8.500 12v4M15.500 12v4M10.500 17c.8-1 2.200-1 3 0" },
  sulk: { name: "Sulk", head: [12, 6, 2.5], d: "M12 9v6M12 10.500 8.500 12.500l5 1.500M12 10.500l3.500 2-5 1.500M12 15l-1.500 6M12 15l1.500 6M8 3 6.500 4M16 3l1.500 1" },
  panic: { name: "Panic", head: [12, 7, 2.5], d: "M12 10v5.500M12 11.500 8 10l1-4M12 11.500l4-1.500-1-4M12 15.500 8.500 17 8 21M12 15.500l4 1L17 21M4.500 5 3 3.500M19.500 5 21 3.500M4 9H2.500M20 9h1.500" },
  shrug: { name: "Shrug", head: [12, 6, 2.5], d: "M12 9.500V15.500M12 10.500 8 13 5 10.500M12 10.500l4 2.500 3-2.500M12 15.500 9.500 21M12 15.500l2.500 5.500" },
  think: { name: "Think", head: [9.5, 7, 2.5], d: "M9.500 10v5.500M9.500 11.500l4 1.500-1.500-3.500M9.500 11.500 6.500 14.500M9.500 15.500 7.500 21M9.500 15.500l2 5.500M15 7.500h.01M17 5.500h.01M18.500 2.500h2v1.500h-2z" },
  nod: { name: "Say yes", head: [10, 11, 7], d: "M7.500 9.500h.01M12.500 9.500h.01M7.500 13c1.400 1.300 3.600 1.300 5 0M20 7v8M17.800 12.800 20 15l2.200-2.200" },
  refuse: { name: "Say no", head: [12, 10, 7], d: "M9.500 8.500h.01M14.500 8.500h.01M9.500 13c1.400-1.300 3.600-1.300 5 0M6 20.500h12M8 18.500l-2 2 2 2M16 18.500l2 2-2 2" },
  point: { name: "Point", head: [8.5, 6, 2.5], d: "M8.500 9v6M8.500 10.800 14 9.500M8.500 10.800 5.500 14M8.500 15 6 21M8.500 15l2.500 6M16.500 9h4.500M19 6.800 21.200 9 19 11.200" },
  present: { name: "Show off", head: [9, 7, 2.5], d: "M9 10v5.500M9 11.500l4.500-1M9 11.500 5.500 14M9 15.500 6.500 21M9 15.500l2.500 5.500M14 10.500h7M17.500 3l1 2 2.200.3-1.600 1.500.4 2.200-2-1-2 1 .4-2.200L14.300 5.300 16.500 5z" },
  sit: { name: "Sit down", head: [9, 6, 2.5], d: "M9 9v6h5.500V21M9 11l4.500 1.500M5.500 11v10M5.500 17H9" },
  sleep: { name: "Nap", head: [5.5, 15.5, 2.5], d: "M8.500 17H20M3 20.500h18M12 17c.5-2 2-3 4-3s3.500 1 4 3M12 4.500h3.500L12 8.500h3.500M18 3h2.500L18 6h2.500" },
  "fall-over": { name: "Fall over", head: [5, 17, 2.5], d: "M8 17.500l6 1M10 17.700l1-4.500M14 18.500l5-3.500M14 18.500l6 1M3 22h18M5 11.500 3.500 10M8.500 11 9 9" },
} as const satisfies Partial<Record<Action, { readonly name: string; readonly head: readonly [number, number, number]; readonly d: string }>>;
export type Deed = keyof typeof DEEDS;
export const DEED_NAMES = Object.keys(DEEDS) as Deed[];
export const deedName = (deed: Deed) => DEEDS[deed].name;
export const DeedSketch = ({ deed }: { deed: Deed }) => <Sketch head={DEEDS[deed].head} d={DEEDS[deed].d} />;
