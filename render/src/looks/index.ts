/** Proposed styles, each drawn as one still for approval before it becomes a full renderer. */
export const LOOKS = ["flat-storybook", "voxel-world", "toy-diorama"] as const;
export type LookName = (typeof LOOKS)[number];
export const isLook = (value: string): value is LookName => (LOOKS as readonly string[]).includes(value);
