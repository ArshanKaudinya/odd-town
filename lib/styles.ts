import type { Style } from "../render/src/style-names.ts";

/** Styles shown to visitors that the studio cannot draw yet. One moves to `STYLES` when its renderer is ready. */
export const UPCOMING_STYLES = ["flat-storybook", "voxel-world", "toy-diorama"] as const;
export type ShownStyle = Style | (typeof UPCOMING_STYLES)[number];

/** How each style is presented. */
export const STYLE_CARDS: Record<ShownStyle, { readonly name: string; readonly look: string }> = {
  "blocky-toon": { name: "Blocky Toon", look: "Toy block people, thick ink lines" },
  "cartoon-3d": { name: "Cartoon 3D", look: "Inked characters in painted 3D sets" },
  "paper-blocks": { name: "Paper Blocks", look: "Folded paper, moved by hand" },
  "flat-storybook": { name: "Flat Storybook", look: "Tall flat characters, sunset skies" },
  "voxel-world": { name: "Voxel World", look: "Everything built from little cubes" },
  "toy-diorama": { name: "Toy Diorama", look: "Paper people in a model town" },
};
