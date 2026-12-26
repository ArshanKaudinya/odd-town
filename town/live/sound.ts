/** Everything there is to hear, made on the spot: voices that babble in time with the bubbles, a small band, and the noises of the street. */
import type { Mood } from "../drawing/vocabulary.ts";
import { chanceFor } from "../src/chance.ts";
import { hourOf } from "../src/clock.ts";
import type { MoveName } from "../src/moves.ts";
import { moveOf } from "../src/movements.ts";
import type { PlaceId } from "../src/places.ts";
import { GETS_THERE, secondsOf, type Step, type Weather } from "../src/script.ts";
import { CRITTERS } from "../src/critters.ts";
import { isOnSquare } from "../src/street.ts";
import { cuesIn } from "../world/acting.ts";
import type { PokeSound } from "../world/pokes.ts";
import type { Drawn } from "../world/world.ts";
import type { Footfall } from "./company.ts";
import type { LetOff } from "./toys.ts";

/** What the page itself can ask for, next to whatever is poked. */
export type SoundName = PokeSound | LetOff | `foot-${Footfall}` | "found" | "paid" | "press" | "step" | "signed" | "chapter" | "end";

const SYLLABLE = 0.115;
const BEAT = 0.42;
type Harmony = readonly (readonly [number, number, number])[];
const HARMONIES: Record<"easy" | "sly" | "tense" | "night", Harmony> = {
  easy: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], sly: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-1, 2, 7]], tense: [[0, 3, 6], [1, 4, 7], [0, 3, 6], [-1, 2, 5]], night: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
};
/** Seconds until it is all there, and until it is gone. */
const [COMES_IN, GOES_OUT] = [2, 0.25];
const LEVELS = { all: 1, street: 1, band: 0.28, underSpeech: 0.14 } as const;
/** How much of the street is still heard from high up. */
const FROM_HIGH_UP = 0.2;
/** Somebody who talks nearby, next to whoever it is about. */
const NEARBY = 0.3;
/** Only so far into something is it still worth starting its noise. */
const TOO_LATE = 0.4;
/** The tune rests after so many beats, for as long as `RESTS`. */
const [PLAYS, RESTS] = [128, 48];
/** Metres along the road from which somebody passing by can still be heard. */
const HEARD_WITHIN = 13;
/** What small steps forward climb, and seconds until they begin at the bottom again. */
const LADDER = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760] as const;
const KEEPS_RISING = 40;
const FEELS: Partial<Record<Mood, keyof typeof HARMONIES>> = { sly: "sly", worried: "sly", angry: "tense", scared: "tense", shocked: "tense", sad: "night", tired: "night" };

export const createSound = () => {
  let speaker: AudioContext | undefined;
  let out: GainNode;
  let band: GainNode;
  /** For the page, which is as near from high up as from the street. */
  let page: GainNode;
  let door: GainNode;
  let hiss: AudioBuffer;
  let air: { readonly filter: BiquadFilterNode; readonly gain: GainNode };
  let isWanted = false;
  /** A town that was closed stays silent, whoever still holds on to it. */
  let isClosed = false;
  let started = "";
  let talking: ReadonlySet<string> = new Set();
  /** How often each of those who pass by was due to be heard this time. */
  const heard = new Map<string, number>();
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  const isOn = () => isWanted && speaker?.state === "running";
  const swing = (gain: AudioParam, to: number, seconds: number) => { const now = speaker!.currentTime; gain.cancelScheduledValues(now); gain.setValueAtTime(gain.value, now); gain.linearRampToValueAtTime(to, now + seconds); };
  let nextBeat = 0;
  let beat = 0;

  const tone = (into: AudioNode, at: number, seconds: number, from: number, to: number, loudness: number, type: OscillatorType = "sine", attack = 0.008) => {
    const [wave, gain] = [speaker!.createOscillator(), speaker!.createGain()];
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + seconds);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loudness, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    wave.connect(gain).connect(into);
    wave.start(at); wave.stop(at + seconds + 0.02);
  };
  const breath = (at: number, seconds: number, loudness: number, pitch: number) => {
    const [source, filter, gain] = [new AudioBufferSourceNode(speaker!, { buffer: hiss, loop: true }), new BiquadFilterNode(speaker!, { type: "bandpass", frequency: pitch, Q: 0.8 }), speaker!.createGain()];
    gain.gain.setValueAtTime(loudness, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(at); source.stop(at + seconds);
  };
  const chime = (at: number, notes: readonly number[], apart: number, into: AudioNode = out, loudness = 0.12) => notes.forEach((f, i) => tone(into, at + i * apart, 0.45, f, f, loudness, "triangle"));
  const steps = (at: number, count: number, apart: number, loudness = 0.14) => { for (let i = 0; i < count; i++) tone(out, at + i * apart, 0.07, 300, 150, loudness); };
  /** One voice a person: how high it is and how it is shaped never change. */
  const babble = (who: string, text: string, mood: Mood, at: number, loudness = 1) => {
    const own = chanceFor("voice", who);
    const [pitch, first, second] = [own.between(120, 330), own.between(420, 760), own.between(1100, 2300)];
    const said = chanceFor(text);
    const syllables = Math.min(26, (text.match(/[aeiouy]+/gi) ?? [""]).length);
    const lift = { angry: 1.12, shocked: 1.3, scared: 1.25, delighted: 1.18, sad: 0.86, tired: 0.8 }[mood as string] ?? 1;
    for (let i = 0; i < syllables; i++) {
      const start = at + i * SYLLABLE;
      const asks = text.endsWith("?") && i > syllables - 3 ? 1.25 : 1;
      const [wave, one, two, gain] = [speaker!.createOscillator(), new BiquadFilterNode(speaker!, { type: "bandpass", frequency: first * said.between(0.7, 1.4), Q: 4 }), new BiquadFilterNode(speaker!, { type: "bandpass", frequency: second * said.between(0.8, 1.2), Q: 6 }), speaker!.createGain()];
      const f = pitch * lift * asks * said.between(0.9, 1.14);
      wave.type = "sawtooth";
      wave.frequency.setValueAtTime(f, start);
      wave.frequency.linearRampToValueAtTime(f * said.between(0.9, 1.08), start + SYLLABLE);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.34 * loudness, start + 0.02);
      gain.gain.linearRampToValueAtTime(0, start + SYLLABLE * 0.94);
      wave.connect(one).connect(gain); wave.connect(two).connect(gain); gain.connect(out);
      wave.start(start); wave.stop(start + SYLLABLE);
    }
  };
  const whoosh = (at: number, seconds = 0.26, loudness = 0.3) => { breath(at, seconds, loudness, 700); breath(at + seconds * 0.4, seconds * 0.6, loudness, 1700); };
  const thump = (at: number, loudness = 0.5) => { tone(out, at, 0.17, 170, 50, loudness); breath(at, 0.05, loudness * 0.6, 1500); };
  const slap = (at: number) => { breath(at, 0.07, 0.55, 2400); breath(at, 0.03, 0.4, 5200); };
  const boing = (at: number) => { tone(out, at, 0.13, 150, 420, 0.24); tone(out, at + 0.12, 0.3, 400, 210, 0.16); };
  const splash = (at: number) => { breath(at, 0.55, 0.36, 1300); for (const [after, high] of [[0.12, 520], [0.24, 760], [0.33, 610]] as const) tone(out, at + after, 0.09, high, high * 1.7, 0.09); };
  const coins = (at: number) => chime(at, [1568, 2093, 1760, 2349], 0.06);
  const clink = (at: number) => { for (const high of [2637, 3951]) tone(out, at, 0.4, high, high, 0.05); };
  const bell = (at: number) => { for (const after of [0, 0.24]) for (const [high, loudness] of [[740, 0.16], [2040, 0.07], [3990, 0.03]] as const) tone(out, at + after, 1.3, high, high, loudness, "sine", 0.002); };
  const shutter = (at: number) => { breath(at, 0.03, 0.4, 4200); breath(at + 0.09, 0.05, 0.3, 2600); };
  const tap = (at: number) => tone(out, at, 0.06, 420, 210, 0.3);
  /** What a movement sounds like each time, and when within it that is, from 0 to 1. */
  const MOVES: Partial<Record<MoveName, readonly [noise: (at: number) => void, ...when: number[]]>> = {
    punch: [thump, 0.42], uppercut: [thump, 0.47], kick: [thump, 0.45], karate: [whoosh, 0.12, 0.33, 0.62], block: [whoosh, 0.18], dodge: [whoosh, 0.15], "high-five": [slap, 0.42], facepalm: [slap, 0.26], spin: [whoosh, 0.1], backflip: [whoosh, 0.3], cartwheel: [whoosh, 0.2],
    "star-jump": [tap, 0.02, 0.4], stomp: [thump, 0.47], tantrum: [tap, 0.02, 0.5], faint: [thump, 0.72], sneeze: [(at) => { breath(at, 0.28, 0.45, 2100); tone(out, at, 0.2, 520, 180, 0.12, "triangle"); }, 0.48], bounce: [boing, 0.03], knock: [tap, 0.28, 0.46, 0.64], hammer: [tap, 0.34],
    drum: [tap, 0.02, 0.5], strum: [(at) => chime(at, [330, 415, 494, 659], 0.025), 0.1, 0.55], sing: [(at) => chime(at, [523, 659, 587], 0.3), 0.1], throw: [whoosh, 0.42], juggle: [tap, 0.02, 0.5], drink: [(at) => { for (const after of [0, 0.22, 0.44]) tone(out, at + after, 0.1, 190, 330, 0.16); }, 0.35], toast: [clink, 0.38], row: [splash, 0.3], fish: [splash, 0.45], dig: [(at) => breath(at, 0.2, 0.3, 1900), 0.24],
  };
  /** What is heard of a place when something begins there. */
  const PLACES: Partial<Record<PlaceId, (at: number) => void>> = {
    ring: bell, "cash-machine": (at) => { for (const after of [0, 0.16, 0.32]) tone(out, at + after, 0.08, 1180, 1180, 0.08, "square"); for (let i = 0; i < 6; i++) breath(at + 0.65 + i * 0.07, 0.05, 0.22, 2800); coins(at + 1.15); }, "letter-box": (at) => { tap(at); thump(at + 0.2, 0.2); },
    lemonade: clink, ices: (at) => chime(at, [1047, 880, 784, 1047], 0.16), fountain: splash, pond: splash, trampoline: boing, "photo-board": (at) => { shutter(at); shutter(at + 0.7); }, campfire: (at) => { for (const after of [0, 0.13, 0.19, 0.42, 0.61]) breath(at + after, 0.03, 0.3, 3600); }, telescope: clink,
  };
  const perform = (step: Extract<Step, { kind: "perform" }>, at: number) => {
    const { id, seconds } = moveOf(step.move);
    const [noise, ...when] = MOVES[id as MoveName] ?? [];
    const begins = step.with === undefined ? 0 : GETS_THERE;
    if (noise) for (let nth = 0; nth < step.times; nth++) for (const share of when) { const after = begins + (nth + share) * seconds; if (after < secondsOf(step)) noise(at + after); }
  };
  const NOISES: Record<string, (at: number) => void> = {
    throw: (at) => { whoosh(at + 0.45); thump(at + 1.1, 0.25); }, give: (at) => tone(out, at + 0.8, 0.12, 440, 660, 0.12, "triangle"),
    brawl: (at) => { breath(at, 3, 0.2, 220); for (const [after, loudness] of [[0.15, 0.3], [0.5, 0.45], [0.72, 0.25], [1.15, 0.5], [1.6, 0.3], [1.85, 0.45], [2.4, 0.3], [2.75, 0.55]] as const) thump(at + after, loudness); slap(at + 0.95); boing(at + 2.1); },
    "drop-in": (at) => { tone(out, at + 0.3, 0.32, 150, 48, 0.6); breath(at + 0.3, 0.16, 0.35, 500); }, "pop-in": (at) => tone(out, at + 0.3, 0.12, 380, 980, 0.24), "slide-in": (at) => breath(at, 0.4, 0.2, 900),
    "fly-away": (at) => { breath(at + 0.3, 0.8, 0.22, 1200); tone(out, at + 0.3, 0.8, 240, 900, 0.12); }, vanish: (at) => tone(out, at + 0.3, 0.2, 900, 300, 0.2), break: (at) => { breath(at + 0.35, 0.5, 0.5, 3000); for (const f of [2300, 3170, 4090]) tone(out, at + 0.35, 0.5, f, f, 0.05); },
    "tip-over": (at) => tone(out, at + 0.7, 0.3, 130, 50, 0.5), "fall-off": (at) => tone(out, at + 0.7, 0.3, 160, 60, 0.45), grow: (at) => tone(out, at + 0.3, 0.35, 200, 720, 0.24), shrink: (at) => tone(out, at + 0.3, 0.2, 800, 380, 0.2), change: (at) => tone(out, at, 0.35, 220, 760, 0.24),
    sky: (at) => { breath(at, 1.2, 0.2, 300); tone(out, at, 1.1, 60, 130, 0.2); }, arrive: (at) => steps(at, 4, 0.3), all: (at) => { for (const f of [392, 494, 587]) tone(out, at, 0.22, f, f * 1.3, 0.07, "triangle"); },
    wear: (at) => { breath(at + 0.55, 0.3, 0.35, 900); chime(at + 0.6, [523, 659, 784, 1047, 1319], 0.055); }, become: (at) => chime(at, [392, 392, 523, 659], 0.13), paint: (at) => { for (let i = 0; i < 4; i++) breath(at + i * 0.22, 0.18, 0.22, 1500 + i * 350); chime(at + 0.95, [784, 1047], 0.09); },
    "move-walk": (at) => steps(at, 5, 0.26), "move-run": (at) => steps(at, 9, 0.14), "move-sneak": (at) => steps(at, 4, 0.36, 0.05), "move-hop": (at) => { for (let i = 0; i < 4; i++) tone(out, at + i * 0.36, 0.2, 180, 420, 0.16); }, "move-fly": (at) => breath(at, 1.4, 0.24, 800), "move-roll": (at) => tone(out, at, 1.3, 90, 140, 0.24),
    "burst-hearts": (at) => chime(at, [659, 880], 0.12), "burst-stars": (at) => chime(at, [1047, 1319, 1568], 0.06), "burst-confetti": (at) => { tone(out, at, 0.12, 300, 900, 0.3); breath(at, 0.4, 0.25, 4000); }, "burst-smoke": (at) => breath(at, 0.6, 0.35, 400), "burst-poof": (at) => breath(at, 0.35, 0.4, 700),
    "burst-notes": (at) => chime(at, [523, 587, 659, 523], 0.14), "burst-fireworks": (at) => { for (const [after, high] of [[0, 1], [0.35, 1.2], [0.7, 0.9]] as const) { tone(out, at + after, 0.3, 400 * high, 1500 * high, 0.06); tone(out, at + after + 0.3, 0.5, 120, 40, 0.6); breath(at + after + 0.3, 0.7, 0.4, 2400 * high); } },
    "burst-sparks": (at) => { for (let i = 0; i < 6; i++) breath(at + i * 0.06, 0.05, 0.3, 5000); }, "burst-splash": splash, "burst-question": (at) => tone(out, at, 0.35, 330, 660, 0.2, "triangle"), "burst-exclamation": (at) => tone(out, at, 0.16, 880, 880, 0.24, "square"),
    "burst-anger": (at) => tone(out, at, 0.4, 130, 90, 0.35, "sawtooth"), "burst-zzz": (at) => { for (const after of [0, 0.7]) tone(out, at + after, 0.5, 110, 80, 0.14, "sawtooth", 0.2); }, "burst-money": coins,
  };
  const noiseOf = (step: Step) => (step.kind === "thing" ? step.motion : step.kind === "move" ? `move-${step.gait}` : step.kind === "burst" ? `burst-${step.burst}` : step.kind);
  const chirp = (at: number, loudness = 0.07) => { for (const [after, high] of [[0, 2100], [0.11, 2500], [0.19, 2250]] as const) tone(out, at + after, 0.08, high, high * 1.25, loudness); };
  /** Through the nose: a reedy note behind two narrow gaps. */
  const nasal = (at: number, seconds: number, from: number, to: number, loudness: number, gaps: readonly [number, number]) => {
    const [first, second] = gaps.map((frequency) => { const gap = new BiquadFilterNode(speaker!, { type: "bandpass", frequency, Q: 3 }); gap.connect(out); return gap; });
    for (const gap of [first!, second!]) tone(gap, at, seconds, from, to, loudness, "sawtooth", Math.min(0.05, seconds / 4));
  };
  const quack = (at: number, loudness: number, pitch = 1) => nasal(at, 0.13, 300 * pitch, 210 * pitch, loudness, [900 * pitch, 1700 * pitch]);
  const hum = (at: number, seconds: number, from: number, to: number, loudness: number, type: OscillatorType = "sine") => tone(out, at, seconds, from, to, loudness, type, seconds * 0.4);
  const chord = (at: number, notes: readonly number[], seconds: number, loudness: number) => { for (const f of notes) tone(page, at, seconds, f, f, loudness, "triangle", 0.02); };
  /** Brass, more or less. */
  const fanfare = (at: number, notes: readonly (readonly [after: number, pitch: number, seconds: number])[]) => { for (const [after, f, seconds] of notes) { tone(page, at + after, seconds, f, f, 0.07, "sawtooth", 0.015); tone(page, at + after, seconds, f * 2.003, f * 2.003, 0.025, "square", 0.02); } };
  let [risesTo, risenAt] = [0, -Infinity];
  const SOUNDS: Record<SoundName, (at: number) => void> = {
    confetti: NOISES["burst-confetti"]!, fireworks: NOISES["burst-fireworks"]!, splash, jet: (at) => { breath(at, 0.55, 0.3, 2600); breath(at + 0.05, 0.4, 0.2, 4800); },
    bubbles: (at) => { for (let i = 0; i < 9; i++) tone(out, at + i * 0.21, 0.07, 480 + (i % 4) * 130, 900 + (i % 3) * 190, 0.07); },
    found: (at) => { chime(at, [523, 659, 784], 0.09, page, 0.09); chime(at + 0.33, [1047, 1319], 0.02, page, 0.08); },
    paid: (at) => chime(at, [1568, 2093, 1760, 2349], 0.06, page, 0.06), press: (at) => tone(page, at, 0.035, 720, 520, 0.05),
    /** A little higher each time, for as long as one follows close upon another. */
    step: (at) => { risesTo = at - risenAt < KEEPS_RISING ? Math.min(risesTo + 1, LADDER.length - 3) : 0; risenAt = at; chime(at, LADDER.slice(risesTo, risesTo + 3), 0.075, page, 0.09); },
    signed: (at) => { for (const [after, pitch] of [[0, 3200], [0.09, 2500], [0.17, 3600], [0.29, 2300], [0.36, 3000]] as const) breath(at + after, 0.08, 0.14, pitch); tone(page, at + 0.62, 0.16, 180, 60, 0.45); chime(at + 0.7, [523, 659, 784, 1047], 0.1, page, 0.1); chord(at + 1.12, [523, 659, 784, 1319], 0.9, 0.055); },
    chapter: (at) => { fanfare(at, [[0, 392, 0.14], [0.15, 392, 0.14], [0.3, 523, 0.3], [0.62, 659, 0.14], [0.78, 784, 0.7]]); chord(at + 0.78, [523, 659, 784], 1.2, 0.05); chime(at + 1.05, [1568, 2093, 2637], 0.09, page, 0.05); },
    end: (at) => { fanfare(at, [[0, 523, 0.14], [0.15, 523, 0.14], [0.3, 523, 0.14], [0.45, 659, 0.35], [0.82, 587, 0.14], [0.98, 659, 0.14], [1.14, 784, 0.4], [1.56, 1047, 1.3]]); for (const [after, notes] of [[0.45, [262, 330, 392]], [1.14, [294, 392, 494]], [1.56, [262, 392, 523, 659]]] as const) chord(at + after, notes, 1.1, 0.06); chime(at + 1.9, [2093, 2637, 3136, 4186], 0.1, page, 0.045); },
    "foot-stone": (at) => tone(out, at, 0.05, 260 + Math.random() * 60, 130, 0.055), "foot-grass": (at) => breath(at, 0.07, 0.045, 1500 + Math.random() * 400), "foot-sand": (at) => breath(at, 0.11, 0.06, 2300 + Math.random() * 700), "foot-wood": (at) => { tone(out, at, 0.08, 210 + Math.random() * 40, 120, 0.12, "triangle"); },
    "foot-leap": (at) => tone(out, at, 0.16, 250, 620, 0.12), "foot-landing": (at) => { tone(out, at, 0.1, 190, 70, 0.22); breath(at, 0.07, 0.07, 900); },
    rustle: (at) => { for (const [after, pitch] of [[0, 2600], [0.09, 3400], [0.2, 2200]] as const) breath(at + after, 0.16, 0.12, pitch); },
    acorn: (at) => { breath(at, 0.16, 0.12, 2800); for (const [after, loudness] of [[0.75, 0.2], [1.02, 0.1], [1.18, 0.05]] as const) tone(out, at + after, 0.05, 760, 480, loudness); },
    chirp: (at) => { breath(at, 0.16, 0.1, 2800); chirp(at + 0.12); chirp(at + 0.55, 0.05); }, tink: (at) => { for (const [high, loudness] of [[1480, 0.08], [2960, 0.03]] as const) tone(out, at, 0.5, high, high, loudness, "sine", 0.002); },
    knock: (at) => { for (const after of [0, 0.16, 0.32]) tone(out, at + after, 0.07, 260, 150, 0.24); }, snore: (at) => { hum(at, 0.8, 70, 105, 0.12, "sawtooth"); breath(at + 0.95, 0.6, 0.07, 900); },
    clonk: (at) => { tone(out, at, 0.12, 240, 170, 0.22, "triangle"); tone(out, at, 0.2, 620, 600, 0.05); }, bicycle: (at) => { for (const after of [0, 0.09, 0.3, 0.39]) tone(out, at + after, 0.35, 1865, 1865, 0.06, "triangle", 0.002); },
    sniff: (at) => { for (const after of [0, 0.2]) breath(at + after, 0.13, 0.13, 1700 + after * 2000); chime(at + 0.45, [880, 1109], 0.08, out, 0.06); }, clock: (at) => { for (const [after, high] of [[0, 659], [0.4, 523]] as const) for (const [times, loudness] of [[1, 0.12], [2.76, 0.03]] as const) tone(out, at + after, 1.1, high * times, high * times, loudness, "sine", 0.003); },
  };
  /** Those who pass by, every so many seconds, as loud as they are near. */
  const PASSING: Readonly<Record<string, readonly [every: number, noise: (at: number, loudness: number) => void]>> = {
    "meet-ducks": [9, (at, loudness) => { quack(at, 0.2 * loudness); quack(at + 0.2, 0.17 * loudness); for (const after of [0.6, 0.78, 0.96]) quack(at + after, 0.07 * loudness, 1.9); }],
    "meet-elephant": [11, (at, loudness) => { nasal(at, 0.5, 240, 330, 0.17 * loudness, [700, 1400]); nasal(at + 0.45, 0.6, 330, 220, 0.14 * loudness, [600, 1200]); }], "meet-cat": [17, (at, loudness) => { nasal(at, 0.22, 420, 620, 0.16 * loudness, [900, 1900]); nasal(at + 0.2, 0.36, 620, 380, 0.16 * loudness, [800, 1500]); }],
    "meet-saucer": [2.4, (at, loudness) => { hum(at, 2.3, 150, 190, 0.07 * loudness); hum(at, 2.3, 304, 376, 0.035 * loudness); }], "meet-vacuum": [2.4, (at, loudness) => { hum(at, 2.4, 118, 124, 0.05 * loudness, "triangle"); if (Math.random() < 0.2) for (const [after, high] of [[0, 880], [0.12, 1175]] as const) tone(out, at + after, 0.1, high, high, 0.05 * loudness, "triangle"); }],
    "meet-ghost": [9, (at, loudness) => hum(at, 1.5, 420, 290, 0.06 * loudness)], "meet-mole": [12, (at, loudness) => { breath(at + 0.1, 0.18, 0.14 * loudness, 900); tone(out, at + 0.3, 0.1, 320, 760, 0.14 * loudness); }], "meet-hedgehog": [8, (at, loudness) => { for (const after of [0, 0.14, 0.34]) breath(at + after, 0.07, 0.1 * loudness, 2400); }],
    "meet-whale": [14, (at, loudness) => { breath(at, 1.2, 0.16 * loudness, 900); hum(at + 1.4, 1.6, 190, 120, 0.09 * loudness); }], "meet-crab": [3, (at, loudness) => { for (const after of [0, 0.1, 0.2, 0.3]) tone(out, at + after, 0.025, 1300, 900, 0.05 * loudness); }], "meet-socks": [4, (at, loudness) => { for (let i = 0; i < 5; i++) tone(out, at + i * 0.17, 0.09, 180 + i * 22, 300 + i * 30, 0.08 * loudness); }],
    "meet-plane": [30, (at, loudness) => breath(at, 0.8, 0.1 * loudness, 1100)], "meet-star": [30, (at, loudness) => { for (let i = 0; i < 6; i++) tone(out, at + i * 0.4, 0.4, 2093 - i * 160, 2093 - i * 160, 0.03 * loudness); chime(at + 2.6, [784, 1047, 1319], 0.07, out, 0.07 * loudness); }],
  };
  const listenToThose = (time: number, middle: number, at: number) => {
    for (const { id, at: whereAt } of CRITTERS) {
      const noise = PASSING[id];
      const spot = noise && whereAt(time);
      if (!spot) { heard.delete(id); continue; }
      const [every, make] = noise;
      const nth = Math.floor(spot.since / every);
      if (heard.get(id) === nth) continue;
      heard.set(id, nth);
      /** The road ends where the square begins, so there it counts as being right in front. */
      const away = isOnSquare(spot.x) ? middle : Math.abs(spot.x - middle);
      const loudness = 1 - away / HEARD_WITHIN;
      if (loudness > 0 && spot.since - nth * every < TOO_LATE) make(at, loudness);
    }
  };
  /** What goes on in the air for as long as the weather lasts. */
  const AIR: Partial<Record<Weather, readonly [loudness: number, pitch: number]>> = { rain: [0.12, 2600], snow: [0.03, 500], leaves: [0.05, 700], fog: [0.025, 250], things: [0.05, 1200] };

  const music = (time: number, mood: Mood | undefined) => {
    const now = speaker!.currentTime;
    if (nextBeat < now) nextBeat = now + 0.05;
    while (nextBeat < now + 0.3) {
      if (beat % (PLAYS + RESTS) >= PLAYS) { beat++; nextBeat += BEAT / 2; continue; }
      const feel = (mood && FEELS[mood]) ?? (hourOf(time) > 20 || hourOf(time) < 6 ? "night" : "easy");
      const chord = HARMONIES[feel][Math.floor(beat / 8) % 4]!;
      const chance = chanceFor("tune", beat, feel);
      const at = nextBeat + (beat % 2 ? BEAT * 0.12 : 0);
      const note = (semitones: number) => 220 * 2 ** (semitones / 12);
      if (beat % 4 === 0) tone(band, at, 1.1, note(chord[0] - 12), note(chord[0] - 12), 0.3, "triangle");
      if (beat % 4 === 2) for (const step of chord.slice(1)) tone(band, at, 0.3, note(step), note(step), 0.09, "triangle");
      if (chance.roll() < (feel === "night" ? 0.3 : 0.5)) { const f = note(chance.pick(chord) + 12); tone(band, at, 0.5, f, f, 0.12); tone(band, at, 0.12, f * 3.9, f * 3.9, 0.03); }
      beat++;
      nextBeat += BEAT / 2;
    }
  };

  const open = () => {
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    speaker = new AudioContext();
    const press = new DynamicsCompressorNode(speaker, { threshold: -16, ratio: 5 });
    const mix = new GainNode(speaker, { gain: LEVELS.all });
    door = new GainNode(speaker, { gain: 0 });
    out = new GainNode(speaker, { gain: LEVELS.street });
    band = new GainNode(speaker, { gain: LEVELS.band });
    page = new GainNode(speaker, { gain: LEVELS.all });
    out.connect(mix); band.connect(mix); page.connect(mix); mix.connect(press).connect(door).connect(speaker.destination);
    hiss = new AudioBuffer({ length: speaker.sampleRate, sampleRate: speaker.sampleRate });
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    air = { filter: new BiquadFilterNode(speaker, { type: "bandpass", frequency: 1000, Q: 0.4 }), gain: new GainNode(speaker, { gain: 0 }) };
    const blowing = new AudioBufferSourceNode(speaker, { buffer: hiss, loop: true });
    blowing.connect(air.filter).connect(air.gain).connect(out);
    blowing.start();
    speaker.onstatechange = tell;
    document.addEventListener("visibilitychange", hush);
  };
  /** Nobody wants to hear a town that they are not looking at. */
  const hush = () => { if (isWanted) void (document.hidden ? speaker?.suspend() : speaker?.resume()); };

  return {
    /** Browsers only allow sound from inside a press, and it comes in softly. */
    turnOn: () => {
      if (isClosed) return;
      if (!speaker) open();
      if (!isWanted) { isWanted = true; swing(door.gain, 1, COMES_IN); tell(); }
      void speaker!.resume();
    },
    turnOff: () => {
      if (!speaker || !isWanted) return;
      isWanted = false;
      swing(door.gain, 0, GOES_OUT);
      setTimeout(() => { if (!isWanted) void speaker?.suspend(); }, GOES_OUT * 1000);
      tell();
    },
    /** Whether it can be heard. */
    isOn,
    onChange: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** Keeps the sound in step with the picture. */
    follow: ({ scene, spoken, height, x, stretch }: Drawn, time: number, weather: Weather | undefined) => {
      if (!isOn() || !speaker) return;
      const at = speaker.currentTime + 0.02;
      const into = scene ? time - scene.from : 0;
      const cue = scene && cuesIn(scene).findLast(({ from }) => from <= into);
      const step = cue?.step;
      const [key, since] = [scene ? `${scene.id}|${cue?.from ?? "opening"}` : "", into - (cue?.from ?? 0)];
      if (scene && key !== started) {
        started = key;
        if (since < TOO_LATE) {
          if (!step) { if (scene.place) PLACES[scene.place]?.(at); }
          else if (step.kind === "say") babble(step.who, step.text, step.mood, at);
          else if (step.kind === "perform") perform(step, at);
          else NOISES[noiseOf(step)]?.(at);
        }
      }
      const others = spoken.filter(({ who }) => !(step?.kind === "say" && step.who === who));
      for (const { who, text } of others) if (!talking.has(`${who}|${text}`)) babble(who, text, "calm", at, NEARBY);
      talking = new Set(spoken.map(({ who, text }) => `${who}|${text}`));
      if (stretch === 0) listenToThose(time, x, at);
      const [loudness, pitch] = (weather && AIR[weather]) ?? [0, 1000];
      air.gain.gain.setTargetAtTime(loudness, speaker.currentTime, 1.2);
      air.filter.frequency.setTargetAtTime(pitch, speaker.currentTime, 1.2);
      out.gain.setTargetAtTime(LEVELS.street * (1 - (1 - FROM_HIGH_UP) * height), speaker.currentTime, 0.3);
      band.gain.setTargetAtTime(step?.kind === "say" && into < cue!.until ? LEVELS.underSpeech : LEVELS.band, speaker.currentTime, 0.15);
      music(time, step && "mood" in step ? step.mood : undefined);
    },
    /** Something short, at once. */
    play: (name: SoundName) => { if (isOn()) SOUNDS[name](speaker!.currentTime + 0.01); },
    /** So that a scene can be heard again. */
    forget: () => { started = ""; },
    close: () => { isClosed = true; isWanted = false; document.removeEventListener("visibilitychange", hush); listeners.clear(); void speaker?.close(); },
  };
};
