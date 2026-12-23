/** The measurements of a cube person. Everything that is sculpted is counted in cubes; the director works in metres. */
/** How wide a cube is, in metres. */
export const CUBE = 0.03;
/** From the floor: the hips, then the chin. */
export const HIP = 15;
export const NECK = 31;
/** `middle` is how high above the chin the middle of the skull is. */
export const HEAD = { width: 24, height: 22, middle: 11 } as const;
export const TORSO = { halfWidth: 9, height: 17, halfDepth: 6.5 } as const;
export const ARM = { x: 9.2, y: 27, length: 17 } as const;
export const LEG = { x: 4.4, length: HIP } as const;
