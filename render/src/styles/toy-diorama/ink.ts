/** Colours as a printer mixes them. */
const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
export const INK = "#3a1f2e";
export const PAPER = "#fffaf0";
export const mix = (from: string, to: string, k: number) => {
  const target = channels(to);
  return `#${channels(from).map((c, i) => Math.round(c + (target[i]! - c) * k).toString(16).padStart(2, "0")).join("")}`;
};
export const brightness = (hex: string) => { const [r, g, b] = channels(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** 0 for greys, 1 for the purest colours. */
export const colorfulness = (hex: string) => { const c = channels(hex); return 1 - Math.min(...c) / Math.max(1, ...c); };
export const darker = (hex: string, k = 0.35) => mix(hex, "#4a1638", k);
export const lighter = (hex: string, k = 0.35) => mix(hex, PAPER, k);
