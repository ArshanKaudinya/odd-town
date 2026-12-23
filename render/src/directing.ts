import type { Style } from "./style-names.ts";
import { BLOCKY_DIRECTING } from "./styles/blocky-toon/directing.ts";
import { CARTOON_DIRECTING } from "./styles/cartoon-3d/directing.ts";
import { FLAT_DIRECTING } from "./styles/flat-storybook/directing.ts";
import { PAPER_DIRECTING } from "./styles/paper-blocks/directing.ts";
import { TOY_DIRECTING } from "./styles/toy-diorama/directing.ts";
import { VOXEL_DIRECTING } from "./styles/voxel-world/directing.ts";

export const DIRECTING: Record<Style, string> = {
  "blocky-toon": BLOCKY_DIRECTING, "cartoon-3d": CARTOON_DIRECTING, "voxel-world": VOXEL_DIRECTING, "toy-diorama": TOY_DIRECTING, "paper-blocks": PAPER_DIRECTING, "flat-storybook": FLAT_DIRECTING,
};
