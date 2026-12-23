/** Styles drawn with a 3D engine inside headless Chrome. */
export const BROWSER_STYLES = ["blocky-toon", "cartoon-3d", "voxel-world", "toy-diorama"] as const;
export const STYLES = [...BROWSER_STYLES, "paper-blocks", "flat-storybook"] as const;
export type BrowserStyle = (typeof BROWSER_STYLES)[number];
export type Style = (typeof STYLES)[number];
export const isStyle = (value: string): value is Style => (STYLES as readonly string[]).includes(value);
