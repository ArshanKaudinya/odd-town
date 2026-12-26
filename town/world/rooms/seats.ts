/** Whatever somebody sits, lies or jumps on. */
import { COLORS, shade } from "../../drawing/colors.ts";
import { lerp } from "../../drawing/geometry.ts";
import type { Triple } from "../carving.ts";
import { BRASS, DARK_WOOD, WOOD } from "../houses.ts";
import { bump } from "../layers.ts";
import { arc, between, CEILING, eased, eyes, grown, held, puffs, ringing, share, SIDES, type Model } from "./craft.ts";

const BLANKET = "#4f8fb8";
export const bed: Model = {
  use: { lasts: 4, peak: 2, stay: { how: "lies", at: [-0.08, 0.72, -0.62] } },
  build: ({ part }) => {
    part((to) => {
      to.crate(WOOD, [1.4, 0.24, 1.84], [0, 0.24, 0.03]).sawn(WOOD, [[-0.72, 0], [0.72, 0], [0.72, 0.86], [0.44, 1.12], [0, 1.2], [-0.44, 1.12], [-0.72, 0.86]], 0.1, [0, 0, -0.92]).crate(WOOD, [1.44, 0.5, 0.09], [0, 0.29, 0.94])
        .crate(COLORS.cream, [1.32, 0.2, 1.76], [0, 0.44, 0.02], { bevel: 0.05 }).crate(COLORS.white, [0.92, 0.17, 0.42], [0, 0.59, -0.62], { bevel: 0.07, turn: [0.12, 0, 0] });
      for (const x of SIDES) to.ball(BRASS, [0.16, 0.16, 0.16], [x * 0.68, 0.94, -0.92], { sides: 7 });
    });
    const blanket = part((to) => { to.crate(BLANKET, [1.44, 0.24, 1.14], [0, 0, 0], { bevel: 0.08 }).crate(COLORS.cream, [1.46, 0.12, 0.2], [0, 0.08, -0.52], { bevel: 0.05 }).slab("#f4c62f", [0.3, 0.02, 0.3], [-0.36, 0.125, 0.2], { bare: true, turn: [0, 0.3, 0] }); }, [0, 0.51, 0.33]);
    /** The first hand. */
    const hand = part((to) => {
      to.tube("#8dbb55", [0.075, 0.085, 0.3], [0, 0.13, 0], { sides: 8 }).tube(COLORS.white, [0.1, 0.1, 0.07], [0, 0.27, 0], { sides: 8 }).ball("#a5cc48", [0.17, 0.2, 0.11], [0, 0.39, 0], { sides: 8 });
      for (const [x, y, turn] of [[-0.075, 0.5, 0.25], [-0.025, 0.53, 0.08], [0.03, 0.53, -0.08], [0.1, 0.42, -0.95]] as const) to.tube("#a5cc48", [0.022, 0.026, 0.13], [x, y, 0], { sides: 5, turn: [0, 0, turn] });
    }, [0.62, 0.5, 0.3]);
    return ({ since, time, taken }) => {
      /** As high as whoever is under it, down to their feet. */
      blanket.scale.y = 1 + taken * 1.5 + 0.06 * taken * Math.sin(time * 1.8); blanket.position.y = 0.51 + taken * 0.2;
      blanket.scale.z = 1 + taken * 0.24; blanket.position.z = 0.33 + taken * 0.22;
      const waves = held(since, 0.7, 3.6);
      hand.rotation.z = -1.05 + 0.75 * waves + 0.35 * waves * Math.sin(since * 11) + 0.04 * Math.sin(time * 1.3);
      hand.position.y = 0.5 + taken * 0.1;
    };
  },
};

export const stool: Model = {
  use: { lasts: 3, peak: 0.45, stay: { how: "sits", at: [0, 0.56, 0], moves: (since) => ({ roll: -0.12 * eased(since, 0.15, 0.4) + ringing(since - 0.35, 13, 1.6) * 0.09, leftArm: [0, 0.9 * held(since, 0.1, 1.6)], rightArm: [0, 0.9 * held(since, 0.1, 1.6)] }) } },
  build: ({ part }) => {
    const whole = part((to) => {
      to.crate(COLORS.red, [0.42, 0.09, 0.42], [0, 0.49, 0], { bevel: 0.035 });
      for (const [x, z] of [[-1, 1], [-1, -1], [1, -1]] as const) to.tube(WOOD, [0.035, 0.03, 0.47], [x * 0.15, 0.23, z * 0.15], { sides: 6, turn: [z * -0.06, 0, x * -0.06] });
      /** Where the fourth was. */
      to.tube(shade(COLORS.red, 0.6), [0.045, 0.045, 0.012], [0.14, 0.44, 0.14], { sides: 6, bare: true });
    });
    return ({ since, taken }) => { const by = 0.12 * taken + ringing(since - 0.35, 13, 1.6) * 0.09 * taken; whole.rotation.set(by * 0.6, 0, -by); };
  },
};

/** Eleven of them. */
const PENS = [["#3b7fc9", -0.3], ["#cf3f34", -0.24], ["#f4c62f", -0.19], ["#4f9d4a", -0.13], ["#6f4a9e", -0.06], ["#3b7fc9", 0.01], ["#ea6f92", 0.07], ["#cf3f34", 0.13], ["#26242e", 0.19], ["#4f9d4a", 0.25], ["#f4c62f", 0.31]] as const;
const [PEN_FROM, PEN_TO]: readonly [Triple, Triple] = [[0.1, 0.6, 0], [0.34, 0.03, 0.8]];
export const armchair: Model = {
  use: { lasts: 3.4, peak: 1.5, stay: { how: "sits", at: [0, 0.5, 0.04], moves: (since) => ({ y: -0.1 * held(since, 0.35, 2.6, 0.5) + 0.05 * ringing(since - 1.5, 16, 3), crouch: 0 }) } },
  build: ({ part }) => {
    const body = part((to) => {
      const cloth = "#e08a3c";
      to.crate(cloth, [0.88, 0.3, 0.78], [0, 0.23, 0], { bevel: 0.07 }).crate(cloth, [0.8, 0.86, 0.24], [0, 0.66, -0.3], { bevel: 0.11, turn: [-0.12, 0, 0] });
      for (const x of SIDES) to.crate(cloth, [0.2, 0.5, 0.78], [x * 0.38, 0.39, 0.02], { bevel: 0.09 }).tube(shade(cloth, 1.12), [0.13, 0.13, 0.03], [x * 0.38, 0.54, 0.42], { sides: 12, turn: [Math.PI / 2, 0, 0] }).ball(DARK_WOOD, [0.11, 0.12, 0.11], [x * 0.34, 0.05, 0.3], { sides: 6 });
      for (const [x, y] of [[-0.18, 0.82], [0.18, 0.82], [0, 0.94]] as const) to.ball(shade(cloth, 0.7), [0.06, 0.06, 0.04], [x, y, -0.2], { sides: 6, bare: true });
    });
    const cushion = part((to) => { to.crate("#f0a85c", [0.56, 0.15, 0.62], [0, 0, 0], { bevel: 0.06 }); }, [0, 0.45, 0.08], body);
    /** What sticks out between the cushion and the back of it. */
    const eaten = part((to) => { for (const [i, [color, x]] of PENS.entries()) to.slab(color, [0.03, 0.26, 0.03], [x * 0.8, 0, (i % 2) * 0.03], { turn: [0.2 + (i % 3) * 0.12, 0, x * -1.1], bare: i % 2 === 1 }); }, [0, 0.55, -0.13], body);
    const remote = part((to) => { to.crate("#36363f", [0.1, 0.28, 0.05], [0, 0, 0], { bevel: 0.015 }); for (const y of [0.07, 0, -0.07]) to.slab(y > 0 ? "#cf3f34" : COLORS["light-grey"], [0.05, 0.03, 0.01], [0, y, 0.03], { bare: true }); }, PEN_FROM);
    return ({ since }) => {
      const chews = held(since, 0.5, 1.5) * Math.sin(since * 17);
      body.scale.set(1 + chews * 0.035 + ringing(since - 1.5, 20, 4) * 0.05, 1 - chews * 0.05, 1);
      cushion.position.y = 0.45 - 0.1 * held(since, 0.35, 2.6, 0.5);
      eaten.position.y = 0.55 + 0.05 * Math.max(0, chews);
      const k = share(since, 1.5, 2.15);
      grown(remote, since < 1.5 ? 0 : 1 - eased(since, 3, 3.4));
      remote.position.set(...between(PEN_FROM, PEN_TO, k, 1.1));
      remote.rotation.set(k * (Math.PI * 4 - Math.PI / 2), 0, k * 0.6);
    };
  },
};

export const sofa: Model = {
  use: { lasts: 4, peak: 2.6, stay: { how: "sits", at: [-0.3, 0.5, 0.06], moves: (since) => ({ headYaw: 0.5 * held(since, 1.4, 3.6), face: { gaze: [0.8 * held(since, 1.2, 3.8), 0] } }) } },
  build: ({ part }) => {
    const cloth = "#3f8f8a";
    part((to) => {
      to.crate(cloth, [1.88, 0.3, 0.8], [0, 0.23, 0], { bevel: 0.07 }).crate(cloth, [1.8, 0.72, 0.24], [0, 0.6, -0.32], { bevel: 0.11, turn: [-0.12, 0, 0] });
      for (const x of SIDES) to.crate(cloth, [0.2, 0.48, 0.8], [x * 0.88, 0.4, 0], { bevel: 0.09 });
      for (const x of SIDES) for (const z of SIDES) to.tube(DARK_WOOD, [0.05, 0.035, 0.1], [x * 0.82, 0.05, z * 0.3], { sides: 6 });
      for (const x of [-0.52, 0, 0.52]) to.crate(shade(cloth, 1.18), [0.5, 0.14, 0.6], [x, 0.44, 0.09], { bevel: 0.05 });
    });
    /** The third guest. */
    const guest = part((to) => {
      to.crate("#f4c62f", [0.46, 0.46, 0.17], [0, 0.23, 0], { bevel: 0.07 });
      eyes(to, [0, 0.27, 0.09], { size: 0.085, apart: 0.14 });
      for (const x of SIDES) for (const y of SIDES) to.cone("#cf3f34", [0.05, 0.1, 5], [x * 0.23, 0.23 + y * 0.23, 0], { turn: [0, 0, x * y * (y > 0 ? 0.8 : -0.8) + (y > 0 ? Math.PI : 0)] });
    }, [0.54, 0.5, 0.04]);
    return ({ since, taken, time }) => {
      const near = taken * eased(since, 0.9, 2.3);
      const hops = held(since, 0.9, 2.3, 0.1) * Math.abs(Math.sin(since * 9)) * 0.06;
      guest.position.set(lerp(0.54, 0.16, near), 0.5 + hops, 0.04);
      guest.rotation.set(-0.12, -0.15 * near, 0.22 * near + 0.02 * Math.sin(time * 1.7));
    };
  },
};

const TUB = "#fbfaf6";
export const bath: Model = {
  use: { lasts: 5, peak: 3, stay: { how: "sits", at: [-0.06, 0.43, -0.06], faces: Math.PI / 2, moves: (since) => ({ leftArm: [0.2, 0.75], rightArm: [0.2, 0.75], elbows: [0.6, 0.6], headPitch: -0.16 * eased(since, 1, 2), headYaw: -0.8, face: { eyeOpen: since > 1.4 ? 0.3 : 1 } }) } },
  build: (craft) => {
    const { part } = craft;
    const tub = part((to) => {
      const inside = to.within([0, 0, 0], [0, 0, 0], [1.78, 1, 0.92]);
      inside.turned(TUB, [[0.2, 0.15], [0.44, 0.19], [0.53, 0.36], [0.53, 0.68], [0.55, 0.7], [0.55, 0.76], [0.48, 0.76], [0.45, 0.42], [0.36, 0.27], [0, 0.25]], [0, 0, 0], { sides: 16 });
      to.bent(BRASS, [[0.82, 0.7, 0], [0.82, 0.98, 0], [0.68, 1.04, 0], [0.6, 0.94, 0]], 0.04, { segments: 7 });
      for (const [z, color] of [[-0.14, "#cf3f34"], [0.14, "#3b7fc9"]] as const) to.tube(BRASS, [0.03, 0.03, 0.12], [0.84, 0.82, z], { sides: 6 }).ball(color, [0.1, 0.08, 0.1], [0.84, 0.9, z], { sides: 6 });
    });
    /** It is on its feet. They are in boots. */
    const boots = [-0.58, 0.58].flatMap((x) => SIDES.map((z) => part((to) => { to.tube("#5b4a8a", [0.085, 0.08, 0.2], [0, 0.17, 0], { sides: 8 }).ball("#5b4a8a", [0.2, 0.14, 0.32], [0, 0.07, 0.06], { sides: 8 }); }, [x, 0, z * 0.24])));
    const water = part((to) => { to.tube("#8fd0ee", [0.43, 0.43, 0.02], [0, 0, 0], { sides: 16, bare: true, size: [1.78, 1, 0.92] }); }, [0, 0.3, 0]);
    const foam = part((to) => { for (const [x, z, size] of [[0.5, 0.1, 0.34], [0.3, -0.18, 0.3], [0.62, -0.12, 0.28], [0.08, 0.22, 0.28], [-0.1, -0.24, 0.3], [0.32, 0.2, 0.22]] as const) to.ball("#fffdf8", [size, size * 0.8, size], [x, 0.04, z], { sides: 7 }); }, [0, 0.55, 0]);
    const duck = part((to) => { to.ball("#f4c62f", [0.2, 0.14, 0.16], [0, 0.06, 0], { sides: 7 }).ball("#f4c62f", [0.13, 0.13, 0.13], [-0.06, 0.18, 0], { sides: 7 }).cone("#e88132", [0.03, 0.07, 5], [-0.15, 0.17, 0], { turn: [0, 0, Math.PI / 2] }); }, [0.42, 0.55, 0.3]);
    const steam = puffs(craft, "#fffdf8", 4, [0.1, 0.8, 0], { size: 0.17, rises: 0.9, spread: 0.3, apart: 0.7, lasts: 2 });
    return ({ since, taken, time }) => {
      const full = taken * eased(since, 0.2, 1);
      grown(water, full); water.position.y = 0.32 + 0.24 * full;
      grown(foam, full); foam.position.y = 0.52 + 0.06 * full + 0.012 * Math.sin(time * 2);
      grown(duck, full); duck.position.set(0.42 + 0.06 * Math.sin(time), 0.58 + 0.02 * Math.sin(time * 2.3), 0.27); duck.rotation.y = 0.6 * Math.sin(time * 0.7);
      steam(taken > 0.5 ? (since % 3.2) : 0);
      /** They tap along while somebody thinks. */
      for (const [i, boot] of boots.entries()) boot.rotation.x = -0.35 * taken * Math.max(0, Math.sin(since * 6 + i * Math.PI));
      tub.rotation.z = 0.012 * taken * Math.sin(since * 6);
    };
  },
};

const [SLUNG_FROM, HANGS] = [1.02, 0.95];
export const hammock: Model = {
  use: { lasts: 4, peak: 1.2, stay: { how: "lies", at: [-0.62, 0.62, 0], faces: Math.PI / 2, moves: (since) => ({ z: 0.16 * Math.sin(since * 2.1), roll: 0 }) } },
  build: ({ part }) => {
    const flamingo = part((to) => {
      to.bent("#ea6f92", [[0.02, 0, 0], [0, 0.3, 0.02], [0.04, 0.68, 0]], 0.03, { segments: 5, sides: 5 }).bent("#ea6f92", [[0.04, 0.68, 0], [0.16, 0.45, 0], [0.04, 0.38, 0]], 0.03, { segments: 5, sides: 5 }).slab("#ea6f92", [0.17, 0.03, 0.15], [0.05, 0.02, 0])
        .ball("#f3a0b6", [0.44, 0.34, 0.3], [0, 0.82, 0], { sides: 9 }).ball("#ea6f92", [0.2, 0.18, 0.22], [-0.2, 0.86, 0], { sides: 6 }).bent("#f3a0b6", [[0.14, 0.9, 0], [0.24, 1.16, 0], [0.06, 1.36, 0], [0.1, 1.58, 0]], 0.055, { segments: 9, sides: 7 })
        .ball("#f3a0b6", [0.23, 0.2, 0.19], [0.12, 1.62, 0], { sides: 8 }).cone("#26242e", [0.05, 0.16, 6], [0.26, 1.55, 0], { turn: [0, 0, -2.2] });
      eyes(to.within([0.14, 1.66, 0], [0, 0.7, 0]), [0, 0, 0.1], { size: 0.075, apart: 0.09 });
    }, [-1.06, 0, 0]);
    const cactus = part((to) => {
      const green = "#5c9a5a";
      to.turned("#c0563f", [[0.15, 0], [0.2, 0.26], [0.23, 0.26], [0.23, 0.32], [0, 0.32]], [0, 0, 0], { sides: 10 }).turned(green, [[0.13, 0.3], [0.16, 0.6], [0.16, 1.2], [0.12, 1.42], [0, 1.52]], [0, 0, 0], { sides: 9 })
        .bent(green, [[0.1, 0.8, 0], [0.18, 0.82, 0], [0.19, 1.04, 0]], 0.065, { segments: 6, sides: 7 }).ball("#f3a0b6", [0.15, 0.1, 0.15], [0, 1.54, 0], { sides: 6 });
      eyes(to, [-0.02, 1.2, 0.16], { size: 0.1, gaze: [-0.8, 0] });
      for (const [x, y] of [[-0.09, 0.95], [0.07, 0.74], [-0.05, 0.6], [0.09, 1.02]] as const) to.slab(COLORS.cream, [0.015, 0.05, 0.015], [x, y, 0.16], { bare: true, turn: [0.5, 0, 0] });
    }, [1.04, 0, 0]);
    const cloth = part((to) => {
      const at = (k: number): Triple => [lerp(-HANGS, HANGS, k), -0.52 * arc(k), 0];
      for (let i = 0; i < 9; i++) { const [a, b] = [at(i / 9), at((i + 1) / 9)]; to.slab(i % 2 ? "#fbeed8" : "#e8604f", [Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.06, 0.045, i === 0 || i === 8 ? 0.34 : 0.72], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], { turn: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])] }); }
    }, [0, SLUNG_FROM, 0]);
    return ({ since, taken, time }) => {
      const swing = taken * Math.sin(since * 2.1);
      cloth.rotation.x = -0.32 * swing + 0.02 * Math.sin(time);
      cloth.scale.y = 1 + 0.1 * taken;
      flamingo.rotation.z = -0.13 * taken - 0.02 * swing;
      cactus.rotation.z = 0.1 * taken + 0.02 * swing;
    };
  },
};

const BOUNCE = 1.15;
const MAT = 0.42;
export const trampoline: Model = {
  use: { lasts: 3.4, peak: BOUNCE / 2, stay: { how: "stands", at: [0, MAT, 0], moves: (since, tall) => {
    const k = (since % BOUNCE) / BOUNCE;
    /** Their hat gets as far as the ceiling, and a little less far after that. */
    const up = arc(k) * Math.max(0.5, CEILING - MAT - tall + 0.05);
    const hits = bump((k - 0.4) / 0.2);
    return { y: up, stretch: 0.1 * Math.abs(1 - 2 * k) - 0.16 * hits, headPitch: 0.1 * hits, leftArm: [0.1, 1.7 * arc(k)], rightArm: [0.1, 1.7 * arc(k)], legs: [0.3 * arc(k), -0.3 * arc(k)], face: { mouth: hits > 0.3 ? "round" : "grin", mouthOpen: 0.6 } };
  } } },
  build: ({ part }) => {
    part((to) => {
      to.ring("#e8604f", [0.62, 0.075], [0, MAT, 0], { turn: [Math.PI / 2, 0, 0], sides: 22 });
      for (let i = 0; i < 6; i++) { const angle = ((i + 0.5) * Math.PI) / 3; to.tube(COLORS["dark-grey"], [0.028, 0.034, MAT], [Math.sin(angle) * 0.62, MAT / 2, Math.cos(angle) * 0.62], { sides: 5 }); }
    });
    const mat = part((to) => { to.tube("#36363f", [0.59, 0.59, 0.03], [0, 0, 0], { sides: 22 }).tube("#f4c62f", [0.17, 0.17, 0.004], [0, 0.017, 0], { sides: 14, bare: true }); }, [0, MAT - 0.02, 0]);
    /** What the ceiling has to say. */
    const plaster = [0, 1, 2, 3].map(() => part((to) => { to.crate("#fffdf8", [0.12, 0.05, 0.1], [0, 0, 0], { bevel: 0.015 }); }));
    return ({ since, taken }) => {
      const k = (since % BOUNCE) / BOUNCE;
      mat.position.y = MAT - 0.02 - taken * 0.13 * Math.max(0, 1 - Math.min(k, 1 - k) * 9);
      const falls = ((since + BOUNCE / 2) % BOUNCE) / 0.75;
      for (const [i, bit] of plaster.entries()) {
        grown(bit, taken > 0.5 && since > BOUNCE / 2 && falls < 1 ? 1 : 0);
        bit.position.set(Math.sin(i * 1.9 + 0.4) * (0.3 + falls * 0.35), CEILING - (CEILING - 0.04) * falls ** 2, Math.cos(i * 1.9 + 0.4) * (0.3 + falls * 0.3));
        bit.rotation.set(falls * 5 + i, i, falls * 4);
      }
    };
  },
};

export const throne: Model = {
  use: { lasts: 4, peak: 2, stay: { how: "sits", at: [0, 0.62, 0.02], moves: (since) => ({ headPitch: -0.1 * eased(since, 1, 1.6), leftArm: [0.5, 0.2], rightArm: [0.5, 0.2], elbows: [0.5, 0.5], face: { mouth: "smile", eyeOpen: 0.7, browRaise: 0.7 } }) } },
  build: ({ part }) => {
    const [gold, velvet] = ["#e0ab3a", "#8a4fc7"];
    part((to) => {
      to.crate(velvet, [0.96, 0.12, 0.96], [0, 0.06, 0], { bevel: 0.04 }).crate(gold, [0.8, 0.36, 0.68], [0, 0.3, -0.06], { bevel: 0.05 }).crate(velvet, [0.6, 0.12, 0.58], [0, 0.54, -0.02], { bevel: 0.05 })
        .sawn(gold, [[-0.4, 0], [0.4, 0], [0.42, 1.24], [0.24, 1.12], [0, 1.44], [-0.24, 1.12], [-0.42, 1.24]], 0.14, [0, 0.42, -0.36]).crate(velvet, [0.5, 0.74, 0.08], [0, 0.98, -0.28], { bevel: 0.03 });
      for (const x of SIDES) to.crate(gold, [0.12, 0.1, 0.6], [x * 0.37, 0.8, -0.02], { bevel: 0.03 }).tube(gold, [0.05, 0.05, 0.3], [x * 0.37, 0.64, 0.22], { sides: 7 }).ball(gold, [0.16, 0.16, 0.16], [x * 0.37, 0.86, 0.26], { sides: 7 }).ball("#cf3f34", [0.13, 0.13, 0.13], [x * 0.42, 1.7, -0.36], { sides: 7 });
      to.ball("#cf3f34", [0.16, 0.16, 0.16], [0, 1.9, -0.36], { sides: 7 });
    });
    /** It waits above for whoever comes. */
    const crown = part((to) => { to.sawn("#f4c62f", [[-0.21, 0], [0.21, 0], [0.26, 0.26], [0.12, 0.13], [0, 0.3], [-0.12, 0.13], [-0.26, 0.26]], 0.05, [0, 0, 0.16]).tube("#f4c62f", [0.22, 0.21, 0.13], [0, 0.065, 0], { sides: 12 }).ball("#cf3f34", [0.07, 0.07, 0.04], [0, 0.09, 0.2], { sides: 6, bare: true }); }, [0, 2.4, -0.02]);
    /** The whole of the kingdom, with its flag. */
    const flag = part((to) => { to.tube(DARK_WOOD, [0.018, 0.018, 0.62], [0, 0.31, 0], { sides: 5 }).sawn(velvet, [[0, 0.36], [0.34, 0.36], [0.26, 0.47], [0.34, 0.58], [0, 0.58]], 0.02).slab("#7fae5a", [0.3, 0.04, 0.24], [0, 0.02, 0]); }, [0.3, 0.12, 0.34]);
    return ({ since, taken, top, time }) => {
      const comes = taken * eased(since, 0.5, 1.4);
      crown.position.y = lerp(2.35 + 0.05 * Math.sin(time * 1.6), top - 0.03, comes) + 0.05 * ringing(since - 1.4, 18, 4) * taken;
      crown.rotation.y = 0.5 * (1 - comes) * Math.sin(time * 0.8);
      grown(flag, taken * eased(since, 1.5, 1.9));
      flag.rotation.y = 0.2 * Math.sin(time * 3);
    };
  },
};
