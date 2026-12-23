/** Keeps what is drawn on a face visible on every colour a face can have. */
import { channels, shade } from "../../colors.ts";

const luminanceOf = (hex: string) => {
  const [r, g, b] = channels(hex).map((value) => (value / 255) ** 2.2) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** From 1, the same, to 21, black on white. */
export const contrastOf = (one: string, other: string) => {
  const [dim, bright] = [luminanceOf(one), luminanceOf(other)].sort((a, b) => a - b) as [number, number];
  return (bright + 0.05) / (dim + 0.05);
};
export const mixed = (one: string, other: string, share: number) => {
  const towards = channels(other);
  return `#${channels(one).map((value, i) => Math.round(value + (towards[i]! - value) * share).toString(16).padStart(2, "0")).join("")}`;
};
const STEPS = 20;
/** `ink` itself where it shows on `ground`; otherwise darker, or a pale tint of the ground where even black would not show. */
export const readable = (ink: string, ground: string, wanted: number) => {
  if (contrastOf(ink, ground) >= wanted) return ink;
  const pale = shade(ground, 3);
  const steps = Array.from({ length: STEPS }, (_, i) => (i + 1) / STEPS);
  const found = [...steps.map((k) => shade(ink, 1 - k)), ...steps.map((k) => mixed(ink, pale, k))].find((tone) => contrastOf(tone, ground) >= wanted);
  return found!;
};
