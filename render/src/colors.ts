/** Every colour a story may use, by name. A closed set keeps any reel's colours working together. */
export const COLORS = {
  white: "#fbfaf6", cream: "#f2e3c2", "light-grey": "#c9ccd2", grey: "#8b909b", "dark-grey": "#4a4f5c", black: "#26242e",
  red: "#cf3f34", "dark-red": "#8e2f2f", pink: "#f3a0b6", orange: "#e88132", peach: "#f6bf94", yellow: "#f4c62f", gold: "#d9a430",
  lime: "#a5cc48", green: "#4f9d4a", "dark-green": "#2f6146", teal: "#2f8f8a", "light-blue": "#9fd0ea", blue: "#3b7fc9", navy: "#2b3a63",
  purple: "#6f4a9e", lavender: "#b7a2dc", tan: "#d3a56e", brown: "#8a5a36", "dark-brown": "#523425",
  "skin-light": "#f1c6a4", "skin-tan": "#d9a076", "skin-brown": "#a9714a", "skin-dark": "#74472f",
} as const;
export type Color = keyof typeof COLORS;
export const COLOR_NAMES = Object.keys(COLORS) as [Color, ...Color[]];

/** Red, green and blue, from 0 to 255. */
export const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
/** Above 1 it gets lighter. */
export const shade = (hex: string, k = 0.8) => `#${channels(hex).map((c) => Math.min(255, Math.round(c * k)).toString(16).padStart(2, "0")).join("")}`;
/** The ink that reads best on a colour. */
export const inkOn = (hex: string) => {
  const [r, g, b] = channels(hex) as [number, number, number];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? COLORS.black : COLORS.white;
};
