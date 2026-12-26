/** Whatever has a door, a lid, a lever or a mind of its own. */
import { COLORS, shade } from "../../drawing/colors.ts";
import { lerp } from "../../drawing/geometry.ts";
import type { Triple } from "../carving.ts";
import { BRASS, DARK_WOOD, IRON, WOOD } from "../houses.ts";
import { bump } from "../layers.ts";
import { between, eased, eyes, grown, held, notes, NEVER, puffs, ringing, rounded, share, SIDES, type Model } from "./craft.ts";

export const fridge: Model = {
  use: { lasts: 4.2, peak: 2, doing: ["wave", "delighted"] },
  build: ({ part }) => {
    const mint = "#a9d8c6";
    part((to) => {
      /** Hollow, with a room in it. */
      to.crate(mint, [0.88, 1.7, 0.1], [0, 0.95, -0.38]).crate(mint, [0.1, 1.7, 0.7], [-0.4, 0.95, -0.02]).crate(mint, [0.1, 1.7, 0.7], [0.4, 0.95, -0.02]).crate(mint, [0.9, 0.12, 0.76], [0, 1.8, -0.02]).crate(mint, [0.9, 0.14, 0.76], [0, 0.15, -0.02])
        .slab("#ffe7a3", [0.7, 1.54, 0.02], [0, 0.98, -0.32], { bare: true, lit: true }).slab("#c26a5a", [0.7, 0.04, 0.5], [0, 0.24, -0.05], { bare: true }).slab(COLORS.white, [0.7, 0.04, 0.4], [0, 1.24, -0.1], { bare: true });
      for (const x of SIDES) to.tube(IRON, [0.05, 0.04, 0.09], [x * 0.34, 0.045, 0.2], { sides: 6 });
      /** Above lives the milk. */
      to.crate(COLORS.white, [0.13, 0.26, 0.13], [-0.18, 1.39, -0.08], { bevel: 0.02 }).ball("#f4c62f", [0.18, 0.18, 0.18], [0.12, 1.35, -0.06], { sides: 7 })
        .tube("#e88132", [0.02, 0.02, 0.3], [0.24, 0.4, -0.18], { sides: 5 }).cone("#f4c62f", [0.12, 0.14, 8], [0.24, 0.6, -0.18]);
    });
    const lodger = part((to) => {
      to.ball("#b7a2dc", [0.36, 0.46, 0.28], [0, 0.22, 0], { sides: 9 }).cone("#3b7fc9", [0.15, 0.3, 9], [0.02, 0.52, 0], { turn: [0, 0, -0.18] }).ball(COLORS.white, [0.09, 0.09, 0.09], [0.06, 0.67, 0], { sides: 6 });
      eyes(to, [0, 0.29, 0.12], { size: 0.1 });
    }, [-0.08, 0.27, -0.06]);
    const door = part((to) => {
      to.crate(mint, [0.9, 1.72, 0.12], [0.45, 0, 0.02], { bevel: 0.035 }).slab(shade(mint, 0.8), [0.86, 0.025, 0.02], [0.45, 0.42, 0.085], { bare: true }).tube(COLORS["light-grey"], [0.025, 0.025, 0.4], [0.78, 0.02, 0.13], { sides: 6 })
        /** A letter box, a bell and a name. */ .crate(BRASS, [0.26, 0.1, 0.03], [0.4, -0.18, 0.09], { bevel: 0.01 }).slab("#26242e", [0.18, 0.025, 0.02], [0.4, -0.18, 0.112], { bare: true }).ball("#cf3f34", [0.06, 0.06, 0.04], [0.14, 0.04, 0.09], { sides: 6 }).crate(COLORS.cream, [0.2, 0.07, 0.02], [0.4, 0.1, 0.09], { bevel: 0.006 })
        .crate(COLORS.white, [0.26, 0.26, 0.03], [0.4, 0.62, 0.09], { bevel: 0.01 }).slab("#ffd76b", [0.2, 0.2, 0.02], [0.4, 0.62, 0.11], { bare: true, lit: true }).slab("#cf3f34", [0.09, 0.2, 0.02], [0.33, 0.62, 0.125], { bare: true }).slab("#cf3f34", [0.09, 0.2, 0.02], [0.47, 0.62, 0.125], { bare: true });
    }, [-0.45, 0.98, 0.35]);
    return ({ since }) => {
      const open = eased(since, 0.4, 0.9) * (1 - eased(since, 3.2, 3.45));
      door.rotation.y = -1.9 * open + 0.03 * ringing(since - 3.45, 30, 6);
      /** Wakes up, looks out, and has had enough. */
      const up = eased(since, 1.1, 1.4);
      lodger.scale.set(1, lerp(0.75, 1, up) + 0.05 * ringing(since - 1.4, 18, 4), 1);
      lodger.position.z = -0.06 + 0.14 * held(since, 2.4, 3.6);
      lodger.rotation.z = 0.12 * held(since, 1.5, 3.1) * Math.sin(since * 6);
      lodger.visible = open > 0.02;
    };
  },
};

export const stove: Model = {
  use: { lasts: 4.4, peak: 2.4, doing: ["work", "calm"] },
  build: (craft) => {
    const { part } = craft;
    part((to) => {
      const cream = "#f2e3c2";
      to.crate(cream, [0.92, 0.78, 0.78], [0, 0.48, 0], { bevel: 0.05 }).crate(IRON, [0.94, 0.06, 0.8], [0, 0.89, 0]).crate(IRON, [0.6, 0.34, 0.04], [0, 0.4, 0.39], { bevel: 0.02 }).slab("#ff9d42", [0.5, 0.22, 0.02], [0, 0.4, 0.415], { bare: true, lit: true }).tube(COLORS["light-grey"], [0.02, 0.02, 0.6], [0, 0.64, 0.44], { sides: 5, turn: [0, 0, Math.PI / 2] }).crate(cream, [0.92, 0.3, 0.06], [0, 1.05, -0.36], { bevel: 0.02 });
      for (const x of [-0.3, -0.1, 0.1, 0.3]) to.ball(x === 0.3 ? "#cf3f34" : IRON, [0.08, 0.08, 0.05], [x, 0.76, 0.4], { sides: 6 });
      for (const x of SIDES) for (const z of SIDES) to.tube(IRON, [0.045, 0.035, 0.1], [x * 0.38, 0.05, z * 0.3], { sides: 6 });
      to.turned("#b5483a", [[0.26, 0], [0.33, 0.05], [0.33, 0.33], [0.36, 0.33], [0.36, 0.38], [0.3, 0.38], [0.3, 0.3], [0, 0.3]], [0, 0.93, 0.02], { sides: 14 }).tube("#8fa843", [0.3, 0.3, 0.01], [0, 1.245, 0.02], { sides: 14, bare: true });
      for (const x of SIDES) to.ring(IRON, [0.07, 0.022, Math.PI], [x * 0.35, 1.18, 0.02], { turn: [0, 0, x * -Math.PI / 2], sides: 7 });
    });
    const spoon = part((to) => { to.tube(WOOD, [0.022, 0.028, 0.62], [0, 0.16, 0], { sides: 6, turn: [0, 0, -0.28] }); }, [0, 1.24, 0.02]);
    const bubbles = [0, 1, 2].map((i) => part((to) => { to.ball("#b6cc5e", [0.13, 0.1, 0.13], [0, 0, 0], { sides: 7 }); }, [Math.sin(i * 2.2) * 0.17, 1.25, 0.02 + Math.cos(i * 2.2) * 0.15]));
    /** It has been in there as long as the soup. */
    const tenant = part((to) => {
      to.bent("#8a4fc7", [[0, -0.3, 0], [0.02, 0, 0], [-0.03, 0.22, 0], [0.06, 0.42, 0], [0.19, 0.46, 0], [0.22, 0.36, 0]], 0.075, { segments: 12, sides: 7 });
      for (const [x, y] of [[0.055, 0.02], [0.03, 0.14], [0.05, 0.27], [0.12, 0.38]] as const) to.ball("#e3cdf5", [0.05, 0.05, 0.05], [x, y, 0.045], { sides: 5, bare: true });
    }, [-0.1, 0.8, 0.08]);
    const steam = puffs(craft, "#fffdf8", 3, [0, 1.36, 0], { size: 0.16, rises: 0.6, apart: 0.9, lasts: 2.2, spread: 0.08 });
    return ({ since, time }) => {
      spoon.rotation.y = 0.6 + Math.min(since, 4.2) * 3.4 * held(since, 0, 4.4, 0.4) + 0.1 * Math.sin(time);
      const up = held(since, 1.5, 3.8, 0.45);
      tenant.position.y = 0.72 + 0.56 * up; tenant.scale.setScalar(1.25);
      tenant.rotation.set(0, 0.5 * Math.sin(since * 3) * up, 0.14 * Math.sin(since * 8) * up);
      tenant.visible = up > 0.01;
      for (const [i, bubble] of bubbles.entries()) grown(bubble, Math.max(0, Math.sin(time * 2.1 + i * 2.1)) * (since < 4.4 ? 1.2 : 0.8));
      steam(time % 2.7);
    };
  },
};

const LEAVES_AT = 1.05;
export const toaster: Model = {
  use: { lasts: 5, peak: LEAVES_AT + 0.42, doing: ["look-up", "shocked"] },
  build: ({ part, home, room }) => {
    part((to) => { to.crate(WOOD, [0.44, 0.07, 0.42], [0, 0.62, 0], { bevel: 0.02 }); for (const x of SIDES) for (const z of SIDES) to.tube(DARK_WOOD, [0.028, 0.022, 0.6], [x * 0.15, 0.3, z * 0.14], { sides: 5, turn: [z * 0.07, 0, x * -0.07] }); });
    const box = part((to) => {
      to.crate("#d8dde3", [0.38, 0.28, 0.25], [0, 0.17, 0], { bevel: 0.07 }).crate(IRON, [0.36, 0.05, 0.24], [0, 0.03, 0], { bevel: 0.015 }).slab("#cf3f34", [0.386, 0.05, 0.254], [0, 0.12, 0], { bare: true }).ball("#26242e", [0.05, 0.05, 0.03], [0.09, 0.21, 0.13], { sides: 5, bare: true }).ball("#26242e", [0.05, 0.05, 0.03], [-0.09, 0.21, 0.13], { sides: 5, bare: true });
      for (const z of SIDES) to.slab("#3a3347", [0.27, 0.01, 0.05], [0, 0.312, z * 0.055], { bare: true });
    }, [0, 0.655, 0]);
    const lever = part((to) => { to.crate("#26242e", [0.06, 0.04, 0.09], [0, 0, 0], { bevel: 0.012 }); }, [0.21, 0.23, 0], box);
    const slices = SIDES.map((z) => part((to) => { to.sawn("#e2aa5c", rounded(0.24, 0.23, 0.05), 0.04).sawn("#f6dda6", rounded(0.18, 0.17, 0.04), 0.045, [0, 0, 0], { bare: true }); }, [0, 0.3, z * 0.055], room));
    return ({ since }) => {
      const down = since < LEAVES_AT ? eased(since, 0, 0.12) : 1 - eased(since, LEAVES_AT, LEAVES_AT + 0.06);
      lever.position.y = 0.23 - 0.13 * down;
      box.rotation.z = 0.05 * held(since, 0.25, LEAVES_AT, 0.2) * Math.sin(since * 50) + 0.1 * ringing(since - LEAVES_AT, 26, 5);
      box.position.y = 0.655 + 0.08 * bump(share(since, LEAVES_AT, LEAVES_AT + 0.25));
      const [x, z] = [home.position.x, home.position.z];
      const side = x > 0 ? -1 : 1;
      for (const [i, slice] of slices.entries()) {
        const k = share(since, LEAVES_AT + i * 0.12, LEAVES_AT + 0.95 + i * 0.12);
        const lies = k >= 1 && since < NEVER / 2;
        /** Four metres, give or take the size of the room. */
        const until: Triple = [Math.min(3.2, Math.max(-3.2, x + side * (4 - i * 0.6))), 0.03, Math.min(2.2, z + 0.7 + i * 0.5)];
        const start: Triple = [x, 0.9 - 0.07 * down * (since < LEAVES_AT ? 1 : 0), z + (i ? 0.055 : -0.055)];
        slice.position.set(...(lies ? until : since >= NEVER / 2 ? start : between(start, until, k, 1.5)));
        slice.rotation.set(lies ? -Math.PI / 2 : k * -Math.PI * 4.5, lies ? 0.4 + i : k * (0.4 + i), 0);
        grown(slice, lies ? 1 - eased(since, 4.4, 4.9) : 1);
        if (since > 4.9) { slice.position.set(...start); slice.rotation.set(0, 0, 0); grown(slice, 1); }
      }
    };
  },
};

const RAINBOW = ["#ff5a4f", "#ffb52e", "#ffe44d", "#6fdc6a", "#4fc3ff", "#c07bff"] as const;
export const jukebox: Model = {
  use: { lasts: 7, peak: 1.2, doing: ["dance", "delighted"] },
  light: { at: [0, 0.9, 0.7], color: "#ff9d6b", strength: 3 },
  build: (craft) => {
    const { part } = craft;
    const body = part((to) => {
      const shape = (w: number, h: number) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 9 }, (_, i) => { const angle = (i / 8) * Math.PI; return [Math.cos(angle) * (w / 2), h - w / 2 + Math.sin(angle) * (w / 2)] as const; })] as const;
      to.sawn("#8a3b2f", shape(0.94, 1.5), 0.4, [0, 0.06, -0.02]).sawn("#fbeed8", shape(0.62, 1.2), 0.03, [0, 0.12, 0.19], { bare: true }).crate(DARK_WOOD, [0.98, 0.1, 0.46], [0, 0.05, 0], { bevel: 0.02 })
        .crate("#5b2a3a", [0.58, 0.34, 0.03], [0, 0.32, 0.2], { bevel: 0.01 });
      for (let i = 0; i < 5; i++) to.slab(BRASS, [0.03, 0.3, 0.02], [(i - 2) * 0.11, 0.32, 0.22], { bare: true });
      /** Three songs to choose from. */
      for (const x of [-0.18, 0, 0.18]) to.slab("#cf3f34", [0.14, 0.07, 0.03], [x, 0.62, 0.21], { bare: true }).slab(COLORS.white, [0.11, 0.02, 0.03], [x, 0.62, 0.216], { bare: true });
    });
    const tubes = RAINBOW.map((color, i) => part((to) => { to.ring(color, [0.39, 0.035, Math.PI / 6.4], [0, 1.09, 0.2], { sides: 4, turn: [0, 0, (i / 6) * Math.PI], lit: true }); }, [0, 0, 0], body));
    const pillars = SIDES.map((x, i) => part((to) => { to.tube(RAINBOW[i * 5]!, [0.035, 0.035, 0.78], [x * 0.39, 0.68, 0.2], { sides: 6, lit: true }); }, [0, 0, 0], body));
    const record = part((to) => { to.tube("#26242e", [0.22, 0.22, 0.02], [0, 0, 0], { sides: 18, turn: [Math.PI / 2, 0, 0] }).tube("#f4c62f", [0.08, 0.08, 0.025], [0, 0, 0], { sides: 10, turn: [Math.PI / 2, 0, 0], bare: true }).slab(COLORS.white, [0.05, 0.02, 0.03], [0.04, 0, 0], { bare: true }); }, [0, 1, 0.23], body);
    const music = notes(craft, "#26242e", [0, 1.5, 0.15]);
    return ({ since, time }) => {
      const plays = since < 7;
      record.rotation.z = plays ? -since * 5 : 0;
      const beat = plays ? Math.abs(Math.sin(since * 6.5)) : 0;
      body.scale.set(1 + beat * 0.025, 1 - beat * 0.035, 1);
      for (const [i, tube] of tubes.entries()) tube.tint.setScalar(plays ? 0.55 + 0.6 * Math.max(0, Math.sin(since * 9 - i)) : 0.72 + 0.06 * Math.sin(time * 1.5 + i));
      for (const pillar of pillars) pillar.tint.setScalar(plays ? 0.7 + 0.4 * beat : 0.75);
      music(since, plays);
    };
  },
};

const FISH = [["#e88132", 0.26, 0.85, 0.7], ["#cf3f34", -0.3, 1.08, -0.5], ["#f4c62f", 0.02, 1, 0.45]] as const;
export const aquarium: Model = {
  use: { lasts: 4.5, peak: 2, doing: ["wave", "happy"] },
  build: ({ part }) => {
    part((to) => {
      to.crate(WOOD, [1.4, 0.5, 0.42], [0, 0.29, 0], { bevel: 0.03 }).slab(shade(WOOD, 0.8), [0.03, 0.36, 0.02], [0, 0.29, 0.215], { bare: true });
      for (const x of SIDES) to.ball(BRASS, [0.05, 0.05, 0.05], [x * 0.08, 0.3, 0.22], { sides: 5 }).tube(DARK_WOOD, [0.035, 0.03, 0.05], [x * 0.6, 0.025, 0.1], { sides: 5 });
      to.slab("#5cbfe0", [1.32, 0.74, 0.03], [0, 0.93, -0.17], { lit: true }).slab("#8fdcf0", [1.32, 0.1, 0.02], [0, 1.23, -0.15], { lit: true, bare: true }).crate("#f0d69a", [1.32, 0.1, 0.36], [0, 0.59, 0], { bevel: 0.03 });
      for (const y of [0.555, 1.31]) to.crate(IRON, [1.42, 0.06, 0.44], [0, y, 0], { bevel: 0.015 });
      for (const x of SIDES) to.slab(IRON, [0.04, 0.74, 0.04], [x * 0.68, 0.93, 0.19]).slab(IRON, [0.04, 0.74, 0.04], [x * 0.68, 0.93, -0.18]);
      for (const [x, tall] of [[-0.56, 0.42], [-0.48, 0.3], [0.58, 0.36]] as const) to.bent("#4f9d4a", [[x, 0.62, -0.06], [x + 0.05, 0.62 + tall / 2, -0.05], [x - 0.02, 0.62 + tall, -0.06]], 0.028, { segments: 5, sides: 4 });
      /** What you look like from in there: an armchair, a lamp, and somebody in it. */
      to.crate("#c26a8a", [0.2, 0.1, 0.16], [0.24, 0.69, -0.02], { bevel: 0.03 }).crate("#c26a8a", [0.2, 0.2, 0.06], [0.24, 0.76, -0.09], { bevel: 0.025 }).ball("#f1c6a4", [0.09, 0.09, 0.09], [0.24, 0.86, -0.02], { sides: 6 }).crate("#3b7fc9", [0.08, 0.1, 0.07], [0.24, 0.78, -0.02], { bevel: 0.02 })
        .tube(IRON, [0.01, 0.01, 0.26], [0.42, 0.76, -0.05], { sides: 4 }).cone("#f4c62f", [0.07, 0.08, 7], [0.42, 0.91, -0.05]);
    });
    const fish = FISH.map(([color]) => part((to) => {
      to.ball(color, [0.23, 0.17, 0.1], [0, 0, 0], { sides: 9 }).cone(color, [0.08, 0.1, 4], [-0.14, 0, 0], { turn: [0, 0, -Math.PI / 2], size: [1, 1, 0.4] }).cone(shade(color, 1.2), [0.05, 0.08, 4], [0, 0.1, 0], { size: [1, 1, 0.4] });
      for (const z of SIDES) to.ball(COLORS.white, [0.06, 0.06, 0.03], [0.065, 0.025, z * 0.043], { sides: 6, bare: true }).ball("#26242e", [0.03, 0.035, 0.02], [0.075, 0.025, z * 0.056], { sides: 5, bare: true });
    }));
    const bubbles = [0, 1, 2].map(() => part((to) => { to.ball("#e6fbff", [0.05, 0.05, 0.05], [0, 0, 0], { sides: 6, bare: true, lit: true }); }));
    return ({ since, time, person }) => {
      /** They come to the front to have a look at you, all facing the same way. */
      const looks = held(since, 0.3, 4.3, 0.6);
      const side = Math.sign(person[0]) || 1;
      for (const [i, [, x, y, pace]] of FISH.entries()) {
        const one = fish[i]!;
        const swims = Math.sin(time * pace + i * 2) * 0.42;
        one.position.set(lerp(x * 0.4 + swims, side * 0.36 + (i - 1) * 0.2, looks), lerp(y, 0.96 + (i - 1) * 0.08, looks) + 0.02 * Math.sin(time * 2 + i), lerp(0, 0.13, looks));
        const way = Math.cos(time * pace + i * 2) * Math.sign(pace) > 0 ? 0 : Math.PI;
        one.rotation.set(0, lerp(way, side > 0 ? -0.55 : -Math.PI + 0.55, looks), 0.3 * looks * Math.sin(since * 12 + i * 2));
        const k = (time * 0.35 + i / 3) % 1;
        bubbles[i]!.position.set(-0.3 + i * 0.03 + 0.03 * Math.sin(time * 4 + i), 0.66 + k * 0.6, 0.05);
      }
    };
  },
};

/** Which way a hand points at this part of a round. */
const hand = (part: number) => -part * Math.PI * 2;
export const grandfatherClock: Model = {
  use: { lasts: 5, peak: 2.6, doing: ["think", "worried"] },
  build: ({ part }) => {
    const body = part((to) => {
      to.crate(DARK_WOOD, [0.48, 0.3, 0.4], [0, 0.15, 0], { bevel: 0.03 }).crate(WOOD, [0.36, 0.95, 0.3], [0, 0.76, 0], { bevel: 0.02 }).slab("#3a2430", [0.2, 0.72, 0.02], [0, 0.78, 0.155], { bare: true });
    });
    const head = part((to) => {
      to.crate(WOOD, [0.48, 0.48, 0.36], [0, 0.24, 0], { bevel: 0.03 }).sawn(DARK_WOOD, [[-0.28, 0], [0.28, 0], [0.2, 0.14], [0, 0.22], [-0.2, 0.14]], 0.4, [0, 0.48, 0]).ball(BRASS, [0.1, 0.12, 0.1], [0, 0.74, 0], { sides: 6 })
        .tube("#fbeed8", [0.18, 0.18, 0.03], [0, 0.25, 0.185], { sides: 16, turn: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 12; i += 3) to.slab(IRON, [0.02, 0.04, 0.01], [Math.sin((i * Math.PI) / 6) * 0.145, 0.25 + Math.cos((i * Math.PI) / 6) * 0.145, 0.205], { bare: true, turn: [0, 0, (-i * Math.PI) / 6] });
      /** It has always had this look. */
      for (const x of SIDES) to.slab(IRON, [0.08, 0.02, 0.01], [x * 0.075, 0.335, 0.206], { bare: true, turn: [0, 0, x * 0.35] });
    }, [0, 1.22, 0], body);
    const [hours, minutes] = [[0.09, 0.028], [0.14, 0.018]].map(([long, wide]) => part((to) => { to.slab("#8e2f2f", [wide!, long!, 0.012], [0, long! / 2 - 0.01, 0], { bare: true }); }, [0, 0.25, 0.212], head)) as [ReturnType<typeof part>, ReturnType<typeof part>];
    const pendulum = part((to) => { to.slab(BRASS, [0.02, 0.5, 0.015], [0, -0.25, 0], { bare: true }).tube(BRASS, [0.075, 0.075, 0.025], [0, -0.52, 0], { sides: 12, turn: [Math.PI / 2, 0, 0] }); }, [0, 1.12, 0.175], body);
    return ({ since, time, hour }) => {
      /** Back through the whole day, to where it went wrong. */
      const goesOver = 6 * eased(since, 0.4, 2.2) * (since < 5 ? 1 : 0);
      hours.rotation.z = hand(hour / 12) + (goesOver * Math.PI) / 3;
      minutes.rotation.z = hand(hour % 1) + goesOver * Math.PI * 2;
      const scolds = held(since, 2.1, 4.8, 0.3);
      head.rotation.set(0.1 * scolds, 0.42 * scolds * Math.sin(since * 7.5), 0);
      body.rotation.x = 0.05 * scolds;
      pendulum.rotation.z = (0.14 + 0.2 * held(since, 0, 4.8)) * Math.sin(time * Math.PI);
    };
  },
};

const KEYS = 14;
export const piano: Model = {
  use: { lasts: 6, peak: 2, stay: { how: "sits", at: [0.06, 0.5, 0.28], faces: Math.PI, moves: (since) => ({ leftArm: [1.05 + 0.12 * Math.sin(since * 13), 0], rightArm: [1.05 + 0.12 * Math.sin(since * 11 + 1), 0], elbows: [0.35, 0.35], headRoll: 0.13 * Math.sin(since * 3.2), headYaw: 0.45, legs: [-0.55, -0.55], face: { mouth: "grin", eyeOpen: 0.3 } }) } },
  build: (craft) => {
    const { part } = craft;
    /** Three feet and a book. */
    part((to) => { to.crate("#3b7fc9", [0.24, 0.07, 0.2], [-0.52, 0.035, -0.2], { bevel: 0.01, turn: [0, 0.2, 0] }).slab(COLORS.cream, [0.23, 0.04, 0.2], [-0.51, 0.035, -0.195], { bare: true, turn: [0, 0.2, 0] }).crate("#5b2a3a", [0.42, 0.09, 0.3], [0.06, 0.45, 0.3], { bevel: 0.03 }); for (const x of SIDES) for (const z of SIDES) to.tube(DARK_WOOD, [0.022, 0.022, 0.42], [0.06 + x * 0.16, 0.21, 0.3 + z * 0.1], { sides: 5 }); });
    const wood = "#6a3b52";
    const body = part((to) => {
      to.crate(wood, [1.36, 1.14, 0.34], [-0.68, 0.61, 0], { bevel: 0.03 }).crate(shade(wood, 1.2), [1.42, 0.07, 0.42], [-0.68, 1.2, 0], { bevel: 0.02 }).crate(wood, [1.36, 0.12, 0.26], [-0.68, 0.62, 0.27], { bevel: 0.02 })
        .slab("#fbeed8", [1.2, 0.03, 0.17], [-0.68, 0.695, 0.29]).crate("#fbeed8", [0.42, 0.3, 0.02], [-0.68, 0.92, 0.19], { bevel: 0.008, turn: [-0.14, 0, 0] });
      for (let i = 0; i < KEYS; i++) if (i % 7 !== 2 && i % 7 !== 6) to.slab("#26242e", [0.045, 0.03, 0.1], [-1.24 + (i + 0.5) * (1.2 / KEYS), 0.715, 0.255], { bare: true });
      for (const y of [0.98, 0.9]) to.slab("#26242e", [0.28, 0.012, 0.01], [-0.68, y, 0.2], { bare: true });
      for (const x of SIDES) to.crate(wood, [0.09, 0.6, 0.1], [-0.68 + x * 0.62, 0.32, 0.34], { bevel: 0.02 });
      to.tube(BRASS, [0.05, 0.06, 0.03], [-1.22, 1.25, 0.02], { sides: 8 }).tube(COLORS.white, [0.03, 0.03, 0.16], [-1.22, 1.34, 0.02], { sides: 6 }).ball("#ffb52e", [0.05, 0.09, 0.05], [-1.22, 1.46, 0.02], { sides: 5, lit: true });
    }, [0.7, 0, -0.26]);
    const music = notes(craft, "#26242e", [0.1, 1.45, 0]);
    return ({ since, taken }) => {
      /** Slightly less than upright. While it plays it goes on trying. */
      const plays = taken > 0.5;
      body.rotation.z = -0.075 - (plays ? 0.02 * Math.sin(since * 6.5) + 0.05 * held(since % 6, 2.5, 5.2, 0.2) : 0);
      music(since, plays);
    };
  },
};

export const globe: Model = {
  use: { lasts: 4.4, peak: 3.4, doing: ["point", "delighted"] },
  build: ({ part }) => {
    part((to) => {
      to.turned(WOOD, [[0.2, 0], [0.19, 0.06], [0.06, 0.12], [0.045, 0.42], [0.08, 0.48], [0, 0.5]], [0, 0, 0], { sides: 9 }).ring(BRASS, [0.25, 0.022, Math.PI * 1.15], [0, 0.78, 0], { sides: 14, turn: [0, 0, 1.9] });
    });
    const tilted = part((to) => { to.tube(BRASS, [0.018, 0.018, 0.56], [0, 0, 0], { sides: 5 }); }, [0, 0.78, 0]);
    tilted.rotation.z = -0.4;
    const ball = part((to) => {
      to.ball("#4fa3cf", [0.42, 0.42, 0.42], [0, 0, 0], { sides: 16 });
      /** The same island eleven times, with the same red roof. */
      for (let i = 0; i < 11; i++) {
        const [up, around] = [Math.asin(1 - (2 * (i + 0.5)) / 11), i * 2.4];
        const spot = to.within([0, 0, 0], [-up, around, 0]);
        spot.ball("#f0d69a", [0.15, 0.1, 0.03], [0, 0, 0.202], { sides: 8, bare: true }).ball("#7fae5a", [0.115, 0.075, 0.035], [0, 0, 0.207], { sides: 7, bare: true }).cone("#cf3f34", [0.02, 0.035, 4], [0.015, 0, 0.235], { bare: true, turn: [Math.PI / 2, 0, 0] });
      }
    }, [0, 0, 0], tilted);
    const pin = part((to) => { to.tube(COLORS["light-grey"], [0.01, 0.004, 0.2], [0, 0.1, 0], { sides: 5 }).ball("#ea6f92", [0.09, 0.09, 0.09], [0, 0.22, 0], { sides: 7 }); }, [0.03, 0.84, 0.2]);
    pin.rotation.x = 1.15;
    return ({ since, times, time }) => {
      const k = share(since, 0, 2.6);
      ball.rotation.y = times * 2.4 + (1 - (1 - k) ** 3) * Math.PI * 10 + time * 0.03;
      /** You are here. */
      grown(pin, since < 2.7 ? 0 : 1 - eased(since, 4, 4.4));
      pin.position.z = 0.2 + 0.5 * (1 - eased(since, 2.7, 2.95)) + 0.01 * ringing(since - 2.95, 40, 8);
    };
  },
};
