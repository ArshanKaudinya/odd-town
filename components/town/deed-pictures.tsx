/** Drawings of everything somebody can be told to do, in bold strokes on the colour of their group. They need no engine, so any page can show them. */
import type { Deed } from "@/town/src/deeds";
import "./deed-pictures.css";

type Point = readonly [x: number, y: number];
interface Person { readonly head: Point; readonly body: string }
interface Drawing {
  readonly me?: Person; /** Whoever it is done with. */ readonly them?: Person;
  /** Closed shapes, filled in. */ readonly solid?: string; /** Lines on their own. */ readonly line?: string;
}

/** Arms and legs are steps from the shoulder and the hip, as in a path. */
const person = ([x, y]: Point, arms: readonly string[], legs: readonly string[] = ["-2 6", "2 6"], [across, down]: Point = [0, 6.5]): Person => ({
  head: [x, y], body: [`M${x} ${y + 3}l${across} ${down}`, ...arms.map((arm) => `M${x + across * 0.3} ${y + 4.8}l${arm}`), ...legs.map((leg) => `M${x + across} ${y + 3 + down}l${leg}`)].join(""),
});
const posed = (head: Point, body: string): Person => ({ head, body });
const round = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const note = (x: number, y: number) => `M${x - 1.2} ${y}h1.2V${y - 4.5}l2.4 1`;
const GROUND = "M2.5 21.8h19";
const HEART = "M12 20.5C5 15.5 3 12 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 3.5-2 7-9 12z";
const SMALL_HEART = "M12 6.5C7.5 3.7 7.8-.2 10-.2c1.2 0 2 1 2 1.9 0-.9.8-1.9 2-1.9 2.2 0 2.5 3.9-2 6.7z";
const FACE = round(12, 12, 9);

const THINGS: Readonly<Record<string, Drawing>> = {
  letter: { solid: "M3 5.5h18v13H3z", line: "m3.5 6 8.5 7 8.5-7" },
  umbrella: { solid: "M2.5 12.5a9.5 9.5 0 0 1 19 0z", line: "M12 3v-.8M12 12.5v6.5a2.5 2.5 0 0 1-5 0" },
  trophy: { solid: "M7 3.5h10V9a5 5 0 0 1-10 0zM8.5 18.5h7v3h-7z", line: "M7 5H3.5c0 3 1.2 4.5 3.8 5M17 5h3.5c0 3-1.2 4.5-3.8 5M12 14v4.5" },
  heart: { solid: HEART },
  gift: { solid: "M4 11h16v10.5H4zM3 7h18v4H3z", line: "M12 7v14.5M12 7C7 7 7 2.5 9.5 2.7 11.3 2.9 12 5 12 7c0-2 .7-4.1 2.5-4.3C17 2.5 17 7 12 7" },
  coin: { solid: round(12, 12, 9), line: "M14.8 9.2a4 4 0 1 0 0 5.6" },
  key: { solid: round(7.5, 8, 4.5), line: "M10.8 11.2 20.5 21M16 16.5l2.8-2.8M18.8 19.3l2-2" },
  hammer: { solid: "M4 4h11.5c2.2 0 3.8 1.2 5 3.8-2.2-1-3.3-1-5-.5V10H4zM8.5 10h4v11.5h-4z" },
  broom: { solid: "M7.5 13h9l1.8 8.5H5.7z", line: "M12 2.5V13M10 17v4.5M14 17v4.5" },
  book: { solid: "M12 6c-2.5-2-5.5-2.5-9-2v14.5c3.5-.5 6.5 0 9 2 2.5-2 5.5-2.5 9-2V4c-3.5-.5-6.5 0-9 2z", line: "M12 6v14.5" },
  phone: { solid: "M7 2.5h10v19H7z", line: "M10.8 18.3h2.4M10.3 5.5h3.4" },
  cup: { solid: "M4 8h12.5v7a5.5 5.5 0 0 1-5.5 5.5H9.5A5.5 5.5 0 0 1 4 15z", line: "M16.5 10H18a2.8 2.8 0 0 1 0 5.6h-1.7M8 5V2.8M12 5V2.8" },
  egg: { solid: "M12 2.5c3.8 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3.2-11 7-11z" },
  microphone: { solid: "M12 2.5A3.5 3.5 0 0 1 15.5 6v5a3.5 3.5 0 0 1-7 0V6A3.5 3.5 0 0 1 12 2.5z", line: "M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" },
  pizza: { solid: "M3 6.5c5.5-3.3 12.5-3.3 18 0l-9 15z", line: "M4.8 9.5c4.5-2.3 9.9-2.3 14.4 0M10 12.5h.01M13.8 13.2h.01M12 16.5h.01" },
  bottle: { solid: "M10 2.5h4v5c2 1.5 3 3 3 5.5v8.5H7V13c0-2.5 1-4 3-5.5z", line: "M7 14h10" },
  "money-bag": { solid: "M9 7.5h6c3 2.5 4.8 5.5 4.8 8.5 0 3.7-2.8 5.5-7.8 5.5S4.2 19.7 4.2 16c0-3 1.8-6 4.8-8.5zM9 7.5l-1.5-5h9l-1.5 5", line: "M14 12.7a2.7 2.7 0 1 0 0 3.8" },
  flowers: { solid: `${round(12, 3.8, 2.2)}${round(15.6, 6.6, 2.2)}${round(14.2, 10.8, 2.2)}${round(9.8, 10.8, 2.2)}${round(8.4, 6.6, 2.2)}${round(12, 7.7, 2)}`, line: "M12 13.5v8M12 19c0-3-2-4.5-5-4.5 0 3 2 4.5 5 4.5z" },
  glass: { solid: "M7 2.5h10V8a5 5 0 0 1-10 0z", line: "M12 13v8.5M8 21.5h8" },
  "ice-cream": { solid: "M7.5 11.5 12 21.8l4.5-10.3zM6.5 11.5a5.5 5.5 0 1 1 11 0z" },
  ring: { solid: "M9 5.5 10.5 2.5h3L15 5.5 12 9z", line: round(12, 15, 6.2) },
  crown: { solid: "M3 20V7l5 4.5L12 4l4 7.5L21 7v13z", line: "M3 16.3h18" },
  fish: { solid: "M2.5 12c3-6.5 10-7.5 15 0-5 7.5-12 6.5-15 0zM17 12l4.5-4.5v9z", line: "M7 10.8h.01M11.5 8.8c1.3 2 1.3 4.4 0 6.4" },
  balloon: { solid: "M12 2c4 0 6.5 2.9 6.5 6.3 0 3.7-3.2 6.9-6.5 7.4-3.3-.5-6.5-3.7-6.5-7.4C5.5 4.9 8 2 12 2z", line: "M12 15.7c-2 2 2 4 0 6.3" },
  "wooden-sword": { solid: "m21 3-1 5-9.5 9L7 13.5 16 4z", line: "m5 11.5 7.5 7.5M8.5 15.5 3 21" },
  lemonade: { solid: "M6 8h12l-1.7 13.5H7.7z", line: "M6.5 12h11M12.5 8 14.5 2h4" },
  bouquet: { solid: `M6.5 11 12 21.8 17.5 11z${round(7.8, 8, 2.8)}${round(16.2, 8, 2.8)}${round(12, 5.5, 2.8)}` },
  pie: { solid: "M4 12.5c0-4.2 3.5-7 8-7s8 2.8 8 7zM2.5 12.5h19l-3 7.5h-13z", line: "m9 9.8.8-1.8M13.5 9.8l.8-1.8" },
};

const DRAWINGS: Readonly<Record<string, Drawing>> = {
  ...Object.fromEntries(Object.entries(THINGS).map(([thing, drawing]) => [`hold-${thing}`, drawing])),
  "put-down": { line: "M12 2.5v12M7 10l5 5 5-5M4 20.5h16" },

  twist: { me: person([12, 5], ["-4 1.5-1.5-4", "4-1.5 2 3.5"], ["-3 2.5.5 4", "3.5 2-1.5 4"]), line: note(4.5, 17) + note(20.5, 18) },
  breakdance: { me: posed([6.5, 17], "M9 15.5l5.5-2M14.5 13.5l2-7.5M14.5 13.5l6.5.5M9 15.5l2.5 6M9 15.5 7.5 10"), line: GROUND },
  moonwalk: { me: person([13.5, 5], ["-3 3 .5 3", "3 2.5 2-1"], ["-3.5 6", "1.5 3 3 2.5"]), line: "M7 9.5H2.5M4.5 7.5l-2 2 2 2M7 14.5H4.5" },
  "robot-dance": { solid: "M8.8 2h6.4v5.5H8.8z", line: "M11 4.7h.01M13.2 4.7h.01M12 7.5V15M12 10.5H6.5V5M12 10.5h5.5V16M12 15H9.5v6.5M12 15h2.5v6.5" },
  "chicken-dance": { me: person([12, 6.5], ["-4.5-1.5 2 4.5", "4.5-1.5-2 4.5"], ["-2.5 2.5-1 3", "2.5 2.5 1 3"], [0, 6]), line: "M10 2.3 9.5 1M12 2V.6M14 2.3l.5-1.3M4 6 2.5 5M20 6l1.5-1" },
  worm: { me: posed([19, 12], "M16.5 14.5c-2 2.5-3.5 3-5 1.5s-2.8-4.5-5-4c-1.8.4-2 3-3.5 6"), line: GROUND },
  headbang: { me: posed([16.5, 8.5], "M14 9.5 11 14l-2 7M11 14l3.5 2.5V21M13 10.5l2.5 4 2.5-.5M13 10.5 8 9l-3 2.5"), line: "M19.5 10.5l2 2M20 8l2.5.5M18 12l1 2.5" },
  "air-guitar": { me: person([11, 5], ["-3 3 3.5 2", "5-.5 3-2.5"], ["-3 6", "3 2.5.5 3.5"]), line: `M6 15.5 20 7.5${note(21, 17)}` },
  backflip: { me: posed([12, 17.5], "M12 14.5c-4-.5-5-5-1.5-7M10.5 7.5l4.5-2.5 2 3.5M10.5 7.5l4 1.5v3.5M10 13l5 1.5 2-1.5"), line: "M5 19A9.5 9.5 0 0 1 5.5 5M5.8 8.5 5.5 5 2 5.5" },
  cartwheel: { me: posed([8, 15.5], "M10 13.3 14 9.5M14 9.5l-1.5-7M14 9.5l7.5-.5M10.5 13 13 20.5M10.5 13 3 11"), line: GROUND },
  handstand: { me: posed([12, 16], "M12 13V7.5M12 7.5l-3-5.5M12 7.5 15 2M12 12l-4 2 .5 7M12 12l4 2-.5 7"), line: GROUND },
  karate: { me: posed([7.5, 5], "M8 8l2 6.5-1 7M10 14.5 21 8.5M8.5 9.8l4-1.3 1-3.5M8.5 9.8 4.5 13"), line: "M21.5 4.5l-1 1.5M23 12l-1.8-.6M18.5 13.5l1 1.5" },
  flex: { me: person([12, 6.5], ["-5 .5.5-5 2 1", "5 .5-.5-5-2 1"], ["-2.5 5.5", "2.5 5.5"], [0, 6]), line: "M4 3.5 2.8 2.5M20 3.5l1.2-1M3.5 7H2M20.5 7H22" },
  "push-up": { me: posed([19, 11.5], "M16.5 13 4 18.5M15.5 13.5l.5 7.5M4 18.5 3.5 21"), line: `${GROUND}M9.5 9.5v-6M7 6l2.5-2.5L12 6` },
  "star-jump": { me: person([12, 5], ["-6.5-3.5", "6.5-3.5"], ["-5.5 4.5", "5.5 4.5"], [0, 6]), line: "M9 21.8h6" },
  yoga: { me: posed([12, 8], "M12 11v5.5M12 16.5V22M12 16.5l4.5 1.5-4.5 2M12 12 7 8l5-6.5M12 12l5-4-5-6.5") },
  spin: { me: person([12, 4.5], ["-4 1 1.5 3", "4 1-1.5 3"], ["-.5 5.5", ".8 5.5"]), line: "M5 14.5c-5 3 1.5 7 7 7s12-4 7-7M19 14.5l.5 3M19 14.5l3 .3" },
  sing: { me: person([8.5, 6], ["4.5 1 1-3.5", "-3 4"]), line: `M14 8V6.5${note(18.5, 9)}${note(20.5, 17)}` },
  bow: { me: posed([17.5, 12], "M15 10 9 8.5l.5 13M9 8.5l-2 6.5v6.5M13 9.5l1.5 6.5M10.5 9 4.5 11.5") },
  salute: { me: person([12, 5.5], ["5 0-3-4", "-3 5"], ["-1.2 6.5", "1.2 6.5"]) },
  zombie: { me: person([8, 5.5], ["8.5-1.5", "8 1.5"], ["-2.5 6.5", "3.5 2.5.5 4"]), line: "M20 4.5l1.5-1M21 9h1.5" },
  tiptoe: { me: person([10, 5], ["4 2-1 2.5", "-3.5 2 1 2.5"], ["-1 3.5-3 2", "4.5.5.5 5"]), line: "M19.5 3.5V8M19.5 11h.01" },
  catwalk: { me: person([12, 5], ["-3.5 2.5 2.5 2.5", "3.5 3 1 2.5"], ["1.5 6.5", "-2 6.5"]), line: "M4 5v3M2.5 6.5h3M20 3v3M18.5 4.5h3M4 21.5l2-4M20 21.5l-2-4" },
  tantrum: { me: posed([5.5, 16], "M8.5 17H15M15 17l1-5.5 4 1.5M15 17l6 1.5M10 16.5 8.5 10M11.5 16.5l2.5-6"), line: `${GROUND}M4 10.5 2.5 9M8 7V4.5M14.5 7.5 16 5.5` },
  faint: { me: posed([7, 8], "M9.5 10l5.5 5 4 6.5M15 15l-3 6.5M10.5 11 10 4.5 7 4M10.5 11l-3 5"), line: "M2.5 12.5 4 14M2 8h1.5" },
  facepalm: { me: person([12, 6.5], ["5 1.5-3.8-4", "-3.5 4.5"], ["-2 5.5", "2 5.5"], [0, 6]), line: "M5 3.5l1.5 1.2M4 7.5h2" },
  yawn: { solid: FACE, line: `m7.3 9.5 2.7-1M16.7 9.5 14 8.5${round(12, 15, 2.8)}` },
  juggle: { me: person([12, 9.5], ["-4 2.5-2-2.5", "4 2.5 2-2.5"], ["-2 4.5", "2 4.5"], [0, 5]), solid: `${round(5.5, 6, 1.7)}${round(12, 3, 1.7)}${round(18.5, 6, 1.7)}` },
  stop: { solid: "M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z", line: "M8 12h8" },

  wave: { me: person([11, 5.5], ["-3.5 4", "4.5-1.5 1.5-4.5"]), line: "M19.5 3.5l1.7-1M20 6.8h2" },
  cheer: { me: person([12, 7], ["-4.5-2.5-1-4.5", "4.5-2.5 1-4.5"], ["-2.5 5.5", "2.5 5.5"], [0, 6]), line: "M10 2.2 9.5 1M14 2.2l.5-1.2" },
  clap: { me: person([9, 5.5], ["5 1 3.5-2.5", "5 3 4-1"]), line: "M20 5l1.2-1.5M21.5 8.5H23M20 12l1.5.8" },
  laugh: { solid: FACE, line: "m7.5 10 2.5-1.5L7.5 7.5M16.5 10 14 8.5l2.5-1M7 13.5h10c-.3 3-2.2 4.8-5 4.8s-4.7-1.8-5-4.8z" },
  cry: { solid: FACE, line: "M7.5 9.5h3M13.5 9.5h3M8.5 12v4.5M15.5 12v4.5M10.5 17.5c.8-1 2.2-1 3 0" },
  sulk: { me: person([12, 6.5], ["-3.5 2.5 5.5 1.5", "3.5 2.5-5.5 1.5"], ["-1.5 6", "1.5 6"], [0, 6]), line: "M8.5 1.5l1.5 1.3M15.5 1.5 14 2.8" },
  shrug: { me: person([12, 6], ["-4 3-3-3", "4 3 3-3"]), line: "M4 6l-1-1.5M20 6l1-1.5" },
  think: { me: person([9.5, 7.5], ["4.5 1.5-2-3.5", "-3 4"], ["-2 5.5", "2 5.5"], [0, 6]), line: `M14.5 6h.01M17 4.5h.01${round(20, 3.2, 1.3)}` },
  sleep: { me: posed([5.5, 16], "M8.5 18H21M12.5 18c.5-2.5 2-3.5 4-3.5s3.8 1 4.5 3.5"), line: `${GROUND}M12 4.5h4L12 9h4M19 2.5h2.5L19 5.5h2.5` },
  panic: { me: person([12, 7], ["-4-1.5 1-4.5", "4-1.5-1-4.5"], ["-3 2-.5 4", "4 1.5 1 4"], [0, 6]), line: "M4 5 2.5 3.5M20 5l1.5-1.5M4 9.5H2M20 9.5h2" },

  fight: { me: person([6, 5.5], ["4 1.5 3-2.5", "2.5 3 2.5-2"], ["-2.5 6", "3.5 6"]), them: person([18.5, 7], ["-3-2", "2.5 3"], ["-3.5 5", "2 5.5"], [-1, 6]), line: "M13.5 4 12 2M15.5 3.5l.3-2M12 6 10 5" },
  "high-five": { me: person([5.5, 7], ["3.5-2 3-4"], ["-1.5 5.5", "2 5.5"], [0, 6]), them: person([18.5, 7], ["-3.5-2-3-4"], ["1.5 5.5", "-2 5.5"], [0, 6]), line: "M12 3V1M8.8 3.5l-1-1.3M15.2 3.5l1-1.3" },
  hug: { me: person([8.5, 8.5], ["6 1.5"], ["-1.5 5", "1.5 5"], [0, 5.5]), them: person([15.5, 9], ["-6 2.8"], ["-1.5 4.5", "1.5 4.5"], [0, 5.5]), solid: SMALL_HEART },
  handshake: { me: person([5, 6], ["3.5 3h3.5"], ["-1.5 6", "2 6"]), them: person([19, 6], ["-3.5 3h-3.5"], ["1.5 6", "-2 6"]) },
  waltz: { me: person([8.5, 5.5], ["-5-1", "5.5 1.5"], ["-2.5 6", "2 6"]), them: posed([15.5, 6], "M15.5 9 12.8 17h6.5L15.5 9M14.5 17v5M17.5 17v5M15.5 10.8l5.5-2") },
  tickle: { me: person([5.5, 6], ["4 1 3-1", "3.5 3.5 3-.5"], ["-2 6", "2.5 6"]), them: person([18, 6.5], ["2.5-2.5-.5-3", "-2-1"], ["-2 5.5", "2.5 5.5"], [-1.5, 6]), line: "M12.5 4.5 11 3M14.5 3.5l-.2-2" },
  "arm-wrestle": { me: posed([5.5, 6.5], "M5.5 9.5V15M5.5 11.5l3.5 3 3-5.5"), them: posed([18.5, 6.5], "M18.5 9.5V15M18.5 11.5l-3.5 3L12 9"), line: "M2.5 15.5h19M6 15.5v6M18 15.5v6" },
  pie: { me: person([5, 6], ["4-1.5 1-3", "-2 4"], ["-1.5 6", "2.5 6"]), them: person([20, 8], ["-2 3", "1.5 3.5"], ["-1.5 5", "1.5 5"], [0, 5.5]), solid: "M11 6.5h6.5L16.2 10h-4z", line: "M9.5 9.5l-2 .5" },
  give: { me: person([4.5, 6], ["3 3h3"], ["-1 6", "2 6"]), them: person([19.5, 6], ["-3 3h-1.5"], ["1 6", "-2 6"]), solid: "M9.5 11h6v5h-6z", line: "M12.5 11v5M12.5 11c-3 0-3-3-1.2-2.8.9.2 1.2 1.5 1.2 2.8 0-1.3.3-2.6 1.2-2.8 1.8-.2 1.8 2.8-1.2 2.8" },
  serenade: { me: person([6.5, 10], ["3.5 1 1-3", "-2.5 3"], ["-1.5 4.5", "1.5 4.5"], [0, 5]), them: posed([18, 6.5], "M15.5 11c.5-1.5 4.5-1.5 5 0"), line: `M14 2h8v9.5h-8z${note(11, 6)}${note(16.5, 19)}` },
  race: { me: posed([15, 5], "M14 8l-2.5 6 3.5 2 .5 5.5M11.5 14 9 17.5 5 17M13.5 9.5l3 2.5 2.5-1.5M13.5 9.5 9.5 10l-1 2.5"), line: "M6.5 5.5h-4M5.5 9h-4M4 13H2.5" },
  secret: { me: posed([7, 7.5], "M2.5 20c0-4 2-6.5 4.5-6.5s4.5 2.5 4.5 6.5"), them: posed([17, 7.5], "M12.5 20c0-4 2-6.5 4.5-6.5s4.5 2.5 4.5 6.5"), line: "M11 6.5h2M10.8 9h2.4" },
  sorry: { me: posed([11, 11.5], "M8.8 9.5 4 8.5l1 13M4 8.5 2.5 15v6.5M7.5 9.3l.5 6"), them: person([18.5, 5.5], ["-3.5 3", "2.5 4.5"]) },
  befriend: { me: person([7.5, 6.5], ["4.5 0", "-3.5-4"], ["-1.5 5.5", "1.5 5.5"], [0, 6]), them: person([16.5, 6.5], ["-4.5 0", "3.5-4"], ["-1.5 5.5", "1.5 5.5"], [0, 6]) },
  piggyback: { them: person([12, 10.5], ["-3 3", "3 3"], ["-3 5", "2 5.5"], [0, 4.5]), me: posed([12, 3], "M12 5.5v2.5M12 8l-3.5 2M12 8l3.5 2M12 6l-4-1.5M12 6l4-1.5"), line: "M3 14.5H.8M4 18H1.5" },
  part: { me: person([5, 6], ["-2.5 4", "3 3.5"], ["-3 6", "1.5 6.5"]), them: person([19, 6], ["2.5 4", "-3 3.5"], ["3 6", "-1.5 6.5"]), line: "M12 3l-1.5 4 3 3-3 3 1.5 4" },
  propose: { me: posed([6.5, 9], "M6.5 12v5.5M6.5 17.5l-4 .5-.5 3.5M6.5 17.5h4v4M6.5 13.5l4.5-1.5"), them: person([19.5, 5], ["-3 1.5 1.5-3.5", "2 4"], ["-1.5 6.5", "1.5 6.5"]), solid: "m10.5 6.5 1.3-2.3h3l1.3 2.3-2.8 3.5z" },
  marry: { me: person([7.5, 10], ["4.5 2.5"], ["-1.5 4", "1.5 4"], [0, 5]), them: posed([16.5, 10], "M16.5 13 13.5 21.5h6L16.5 13M16.5 14.8 12 17.3"), solid: SMALL_HEART },
  box: { me: posed([7, 5], "M7 8v6M7 10l4-1.5M7 11.5l3.5 1"), them: posed([17, 5], "M17 8v6M17 10l-4-1.5M17 11.5l-3.5 1"), line: "M2.5 14.5h19M2.5 18.5h19M3 11v10.5M21 11v10.5" },
  chess: { solid: `M10.5 11c0 3.5-1 5-2.8 7h8.6c-1.8-2-2.8-3.5-2.8-7zM6 18h12v3.5H6z${round(12, 6, 3.5)}`, line: "M8.5 10.8h7" },

  withdraw: { solid: "M4 2.5h16V13H4zM7.5 13h9v8.5h-9z", line: "M7.5 8.5h9M12 16v3" },
  ice: THINGS["ice-cream"]!, "pie-to-go": THINGS.pie!, lemonade: THINGS.lemonade!, bouquet: THINGS.bouquet!,
  post: { solid: "M6.5 9.5h11v9h-11zM5 9.5a7 6.5 0 0 1 14 0zM4.5 18.5h15v3h-15z", line: "M9.5 13h5" },
  wish: { solid: `M3.5 16.5h17l-2 5h-13z${round(12, 4.8, 2.6)}`, line: "M12 16.5v-6M12 12c-3 0-5-.8-5.8-3M12 12c3 0 5-.8 5.8-3" },
  busk: { me: posed([12, 12], "M12 15v4M12 15.5l3 1.5M12 15.5 9 17"), solid: "M2.5 8.5 12 2l9.5 6.5zM2.5 19h19v2.5h-19z", line: "M5 8.5V19M19 8.5V19" },
  bounce: { me: person([12, 4], ["-5.5-1.5", "5.5-1.5"], ["-2.5 2.5 1 2", "2.5 2.5-1 2"], [0, 4.5]), line: "M3 18.5c5 2.5 13 2.5 18 0M3 18v3.8M21 18v3.8" },
  disco: { solid: round(12, 13, 7), line: "M12 2v4M5 13h14M12 6c-4 4-4 10 0 14M12 6c4 4 4 10 0 14M3 6l1.5 1M21 6l-1.5 1M2 20.5l1.7-1.2M22 20.5l-1.7-1.2" },
  fish: { solid: "M13 17.5c1.8-3 5.5-3 7.5 0-2 3-5.7 3-7.5 0zM13.2 17.5l-2.7-2v4z", line: "M3 21.5 15.5 3c3 2.5 3.5 6 2.5 11.5M18 17h.01" },
  campfire: { solid: "M12 2c.5 3.5 5.5 5.5 5.5 10a5.5 5.5 0 0 1-11 0c0-2.2 1-3.5 2.2-4.5.3 1.5 1 2.3 1.8 2.3C11.2 7.5 10.5 5 12 2z", line: "m4 21.5 16-3M4 18.5l16 3" },
  stargaze: { solid: "M2.5 12.5 16.5 5l2.5 4.5L5 17zM16.5 5l3-1.5 3 5.5-3.5.5z", line: "M10.5 14.5 7 21.5M11.5 14l4 7.5M5 3v4M3 5h4" },
  photo: { solid: "M2.5 7.5H7L8.5 5h7L17 7.5h4.5V20h-19z", line: `${round(12, 13.5, 3.8)}M18.5 10.5h.01` },
  rest: { me: posed([10, 5.5], "M10 8.5V15h5v6.5M10 10.5l4.5 2"), line: "M4.5 9v12.5M4.5 15.5H9M19.5 15.5v6M16 15.5h3.5" },
};
export const hasPicture = (deed: string) => Object.hasOwn(DRAWINGS, deed);

const HEAD = 2.7;
const Figure = ({ who: { head: [x, y], body }, name }: { who: Person; name: string }) => <g className={name}><path d={body} /><circle cx={x} cy={y} r={HEAD} /></g>;
export const DeedPicture = ({ deed: { id, group } }: { deed: Pick<Deed, "id" | "group"> }) => {
  const { me, them, solid, line } = DRAWINGS[id]!;
  return (
    <svg className={`deed-picture is-${group}`} viewBox="-1 -1 26 26" aria-hidden>
      {solid && <path className="is-solid" d={solid} />}{line && <path d={line} />}{them && <Figure who={them} name="is-them" />}{me && <Figure who={me} name="is-me" />}
    </svg>
  );
};
