/** Everything there is to hear, made on the spot: voices that babble in time with the bubbles, a small band, and the noises of the street. */
import type { Mood } from "../../render/src/story-spec.ts";
import { chanceFor } from "../src/chance.ts";
import { hourOf } from "../src/clock.ts";
import type { Scene } from "../src/town.ts";
import { setOf } from "../world/acting.ts";

const SYLLABLE = 0.115;
const BEAT = 0.42;
type Harmony = readonly (readonly [number, number, number])[];
const HARMONIES: Record<"easy" | "sly" | "tense" | "night", Harmony> = {
  easy: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], sly: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-1, 2, 7]], tense: [[0, 3, 6], [1, 4, 7], [0, 3, 6], [-1, 2, 5]], night: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
};
const FEELS: Partial<Record<Mood, keyof typeof HARMONIES>> = { sly: "sly", worried: "sly", angry: "tense", scared: "tense", shocked: "tense", sad: "night", tired: "night" };

export const createSound = () => {
  let speaker: AudioContext | undefined;
  let out: GainNode;
  let band: GainNode;
  let hiss: AudioBuffer;
  const played = new Set<string>();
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
  /** One voice a person: how high it is and how it is shaped never change. */
  const babble = (who: string, text: string, mood: Mood, at: number) => {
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
      gain.gain.linearRampToValueAtTime(0.34, start + 0.02);
      gain.gain.linearRampToValueAtTime(0, start + SYLLABLE * 0.94);
      wave.connect(one).connect(gain); wave.connect(two).connect(gain); gain.connect(out);
      wave.start(start); wave.stop(start + SYLLABLE);
    }
  };
  const NOISES: Record<string, (at: number) => void> = {
    "drop-in": (at) => { tone(out, at + 0.3, 0.32, 150, 48, 0.6); breath(at + 0.3, 0.16, 0.35, 500); }, "pop-in": (at) => tone(out, at + 0.3, 0.12, 380, 980, 0.24), "slide-in": (at) => breath(at, 0.4, 0.2, 900),
    "fly-away": (at) => { breath(at + 0.3, 0.8, 0.22, 1200); tone(out, at + 0.3, 0.8, 240, 900, 0.12); }, vanish: (at) => tone(out, at + 0.3, 0.2, 900, 300, 0.2), break: (at) => { breath(at + 0.35, 0.5, 0.5, 3000); for (const f of [2300, 3170, 4090]) tone(out, at + 0.35, 0.5, f, f, 0.05); },
    "tip-over": (at) => tone(out, at + 0.7, 0.3, 130, 50, 0.5), "fall-off": (at) => tone(out, at + 0.7, 0.3, 160, 60, 0.45), grow: (at) => tone(out, at + 0.3, 0.35, 200, 720, 0.24), shrink: (at) => tone(out, at + 0.3, 0.2, 800, 380, 0.2), change: (at) => tone(out, at, 0.35, 220, 760, 0.24),
    sky: (at) => { breath(at, 1.2, 0.2, 300); tone(out, at, 1.1, 60, 130, 0.2); }, arrive: (at) => { for (let i = 0; i < 4; i++) tone(out, at + i * 0.3, 0.07, 300, 150, 0.14); }, all: (at) => { for (const f of [392, 494, 587]) tone(out, at, 0.22, f, f * 1.3, 0.07, "triangle"); },
  };

  const music = (time: number, mood: Mood | undefined) => {
    const now = speaker!.currentTime;
    if (nextBeat < now) nextBeat = now + 0.05;
    while (nextBeat < now + 0.3) {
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

  return {
    /** Browsers only allow sound from inside a click. */
    turnOn: async () => {
      if (!speaker) {
        const session = (navigator as { audioSession?: { type: string } }).audioSession;
        if (session) session.type = "playback";
        speaker = new AudioContext();
        const press = new DynamicsCompressorNode(speaker, { threshold: -16, ratio: 5 });
        out = new GainNode(speaker, { gain: 0.5 });
        band = new GainNode(speaker, { gain: 0.32 });
        out.connect(press); band.connect(out); press.connect(speaker.destination);
        hiss = new AudioBuffer({ length: speaker.sampleRate, sampleRate: speaker.sampleRate });
        const samples = hiss.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      await speaker.resume();
    },
    turnOff: () => speaker?.suspend(),
    isOn: () => speaker?.state === "running",
    /** Keeps the sound in step with the picture. */
    follow: (scene: Scene | undefined, time: number) => {
      if (speaker?.state !== "running") return;
      const into = scene ? time - scene.from : 0;
      const cues = scene ? setOf(scene).cues : [];
      const cue = cues.findLast(({ from }) => from <= into);
      const [step, key] = [cue?.step, cue && `${scene!.id}|${cue.from}`];
      if (cue && key && !played.has(key) && into - cue.from < 0.4) {
        played.add(key);
        const at = speaker.currentTime + 0.02;
        if (step?.kind === "say") babble(step.who, step.text, step.mood, at);
        else if (step) NOISES[step.kind === "thing" ? step.motion : step.kind]?.(at);
      }
      band.gain.setTargetAtTime(step?.kind === "say" && into < cue!.until ? 0.16 : 0.32, speaker.currentTime, 0.15);
      music(time, scene && step && "mood" in step ? step.mood : undefined);
    },
    /** So that a scene can be heard again. */
    forget: () => played.clear(),
  };
};
