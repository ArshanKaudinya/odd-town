/** Whatever hangs on the back wall. The wall is at z = 0, and what is in front of it is in the room. */
import { COLORS, shade } from "../../drawing/colors.ts";
import { lerp } from "../../drawing/geometry.ts";
import type { Carving } from "../carving.ts";
import { BRASS, DARK_WOOD, IRON, WOOD } from "../houses.ts";
import { eyes, grown, held, notes, oval, ringing, SIDES, type Model } from "./craft.ts";

const frame = (to: Carving, color: string, [w, h]: readonly [number, number], y: number, thick = 0.09) => {
  for (const x of SIDES) to.crate(color, [thick, h + thick, 0.08], [x * (w / 2), y, 0.05], { bevel: 0.02 });
  for (const up of SIDES) to.crate(color, [w + thick, thick, 0.08], [0, y + up * (h / 2), 0.05], { bevel: 0.02 });
};

const CROOKED = 0.13;
/** It is straight. So the house has to come round to it. */
export const crookedPicture: Model = {
  use: { lasts: 4, peak: 2, doing: ["think", "calm"] },
  build: ({ part, tip }) => {
    const picture = part((to) => {
      to.slab("#9fd0ea", [0.82, 0.6, 0.03], [0, 0, 0.03]).sawn("#7fae5a", [[-0.41, -0.3], [0.41, -0.3], [0.41, -0.02], [0.1, 0.06], [-0.2, -0.06], [-0.41, 0.02]], 0.02, [0, 0, 0.05], { bare: true })
        /** A crooked house, upright. */ .crate("#e8604f", [0.2, 0.2, 0.02], [0.08, 0.1, 0.065], { bevel: 0.005 }).sawn("#6b4430", [[-0.15, 0], [0.15, 0], [0, 0.13]], 0.03, [0.08, 0.2, 0.065], { bare: true }).slab("#ffe7a3", [0.06, 0.07, 0.01], [0.1, 0.1, 0.08], { bare: true }).ball("#f4c62f", [0.11, 0.11, 0.02], [-0.26, 0.17, 0.05], { sides: 8, bare: true });
      frame(to, WOOD, [0.82, 0.6], 0);
    }, [0, 1.75, 0]);
    part((to) => { to.ball(BRASS, [0.05, 0.05, 0.05], [0, 2.3, 0.03], { sides: 6 }); });
    const string = part((to) => { for (const x of SIDES) to.slab(IRON, [0.42, 0.012, 0.012], [x * 0.18, -0.12, 0.02], { bare: true, turn: [0, 0, x * -0.62] }); }, [0, 2.3, 0]);
    return ({ since }) => {
      const straight = held(since, 0.5, 3.8, 0.7);
      picture.rotation.z = -CROOKED;
      string.rotation.z = -CROOKED * 0.4;
      tip(-CROOKED * straight);
    };
  },
};

export const singingFish: Model = {
  use: { lasts: 5, peak: 1.4, doing: ["refuse", "angry"] },
  build: (craft) => {
    const { part } = craft;
    const green = "#5aa08a";
    part((to) => { to.sawn(DARK_WOOD, oval(0.98, 0.56, 16), 0.07, [0, 1.7, 0.035]).sawn(WOOD, oval(0.86, 0.44, 16), 0.03, [0, 1.7, 0.08], { bare: true }).crate(BRASS, [0.3, 0.07, 0.02], [0, 1.5, 0.1], { bevel: 0.006 }).ball("#cf3f34", [0.08, 0.08, 0.05], [0.33, 1.57, 0.1], { sides: 7 }); });
    const middle = part((to) => { to.ball(green, [0.4, 0.25, 0.17], [0, 0, 0], { sides: 11 }).ball("#e4efc6", [0.32, 0.12, 0.16], [0, -0.055, 0.012], { sides: 9, bare: true }).sawn("#e88132", [[-0.12, 0], [0.1, 0], [0.02, 0.12], [-0.08, 0.1]], 0.025, [0, 0.1, 0]); }, [0, 1.72, 0.16]);
    const head = part((to) => {
      to.ball(green, [0.3, 0.24, 0.18], [0.06, 0.01, 0], { sides: 10 });
      for (const z of SIDES) to.ball(COLORS.white, [0.075, 0.075, 0.04], [0.1, 0.07, z * 0.075], { sides: 6, bare: true }).ball("#26242e", [0.035, 0.04, 0.03], [0.11, 0.07, z * 0.092], { sides: 5, bare: true });
    }, [0.13, 0, 0], middle);
    const jaw = part((to) => { to.ball("#f3a0b6", [0.17, 0.07, 0.13], [0.06, 0, 0], { sides: 8 }); }, [0.08, -0.07, 0.01], head);
    const tail = part((to) => { to.cone(green, [0.095, 0.24, 8], [-0.08, 0, 0], { turn: [0, 0, Math.PI / 2] }).sawn("#e88132", [[0, 0.02], [-0.16, 0.13], [-0.12, 0], [-0.16, -0.13], [0, -0.02]], 0.03, [-0.16, 0, 0]); }, [-0.14, 0, 0], middle);
    const music = notes(craft, "#26242e", [0.35, 2, 0.2]);
    return ({ since }) => {
      const sings = held(since, 0.15, 4.8, 0.3);
      /** Its head comes away from the wall to look at you while it does. */
      head.rotation.set(0, -1.05 * sings, 0.1 * sings * Math.sin(since * 7));
      tail.rotation.y = 0.8 * sings * Math.max(0, Math.sin(since * 7));
      jaw.rotation.z = -0.55 * sings * Math.abs(Math.sin(since * 9));
      music(since, since < 4.8);
    };
  },
};

/** Seconds that it is late. */
const LATE = 2.1;
export const cuckooClock: Model = {
  use: { lasts: 5.4, peak: 3.2, doing: ["think", "worried"] },
  build: ({ part }) => {
    const y = 1.75;
    part((to) => {
      to.crate(WOOD, [0.4, 0.46, 0.2], [0, y, 0.1], { bevel: 0.02 });
      for (const x of SIDES) to.crate("#8e3b2f", [0.34, 0.06, 0.28], [x * 0.125, y + 0.3, 0.12], { bevel: 0.015, turn: [0, 0, x * -0.72] });
      to.tube("#fbeed8", [0.115, 0.115, 0.02], [0, y - 0.08, 0.205], { sides: 12, turn: [Math.PI / 2, 0, 0] }).slab("#26242e", [0.016, 0.08, 0.01], [0, y - 0.05, 0.22], { bare: true }).slab("#26242e", [0.05, 0.016, 0.01], [0.02, y - 0.08, 0.22], { bare: true }).crate("#3a2430", [0.16, 0.15, 0.02], [0, y + 0.13, 0.2], { bevel: 0.004 });
      for (const [x, long] of [[-0.08, 0.34], [0.08, 0.46]] as const) to.slab(BRASS, [0.01, long, 0.01], [x, y - 0.23 - long / 2, 0.12], { bare: true }).cone(DARK_WOOD, [0.035, 0.12, 6], [x, y - 0.23 - long, 0.12], { turn: [Math.PI, 0, 0] });
    });
    const doors = SIDES.map((x) => part((to) => { to.slab("#4f9d4a", [0.08, 0.15, 0.02], [x * -0.04, 0, 0]); }, [x * 0.08, y + 0.13, 0.22]));
    const arm = part((to) => { for (let i = 0; i < 5; i++) to.ring(COLORS["light-grey"], [0.028, 0.009], [0, 0, -0.03 - i * 0.05], { sides: 7, bare: true }); }, [0, y + 0.12, 0.2]);
    /** Between two other engagements. */
    const bird = part((to) => {
      to.ball("#4fa3cf", [0.15, 0.16, 0.18], [0, 0, 0], { sides: 8 }).ball("#4fa3cf", [0.12, 0.12, 0.12], [0, 0.11, 0.04], { sides: 8 }).cone("#f4c62f", [0.028, 0.07, 5], [0, 0.1, 0.12], { turn: [Math.PI / 2, 0, 0] }).slab("#cf3f34", [0.03, 0.08, 0.012], [0, 0.005, 0.092], { bare: true, turn: [-0.15, 0, 0] })
        .crate("#6b4430", [0.13, 0.09, 0.05], [0.13, -0.06, 0.03], { bevel: 0.01 }).slab(BRASS, [0.03, 0.015, 0.055], [0.13, -0.03, 0.03], { bare: true });
      for (const x of SIDES) to.ball("#26242e", [0.02, 0.026, 0.015], [x * 0.032, 0.14, 0.092], { sides: 5, bare: true });
    }, [0, y + 0.12, 0.2]);
    const calls = part((to) => { for (const [x, size] of [[0.1, 0.07], [0.19, 0.11]] as const) for (const up of SIDES) to.slab("#26242e", [size, 0.016, 0.01], [x, up * size * 0.7, 0], { bare: true, turn: [0, 0, up * 0.5] }); }, [0.1, y + 0.24, 0.45]);
    return ({ since }) => {
      const out = held(since, LATE, 4.9, 0.22);
      for (const [i, door] of doors.entries()) door.rotation.y = SIDES[i]! * 1.9 * held(since, LATE - 0.1, 5.1, 0.15);
      bird.visible = arm.visible = out > 0.01;
      bird.position.z = 0.17 + 0.3 * out + 0.05 * ringing(since - LATE - 0.2, 20, 3);
      arm.scale.z = Math.max(0.05, out * 1.1); arm.position.z = bird.position.z - 0.06;
      bird.rotation.x = 0.25 * held(since, LATE + 0.35, LATE + 0.75, 0.15) + 0.25 * held(since, LATE + 0.85, LATE + 1.25, 0.15);
      /** Looks at the time, and is off. */
      bird.rotation.y = 0.9 * held(since, LATE + 1.6, 4.9, 0.25);
      grown(calls, held(since, LATE + 0.35, LATE + 1.25, 0.12));
    };
  },
};

export const portrait: Model = {
  use: { lasts: 5, peak: 3.3, doing: ["shiver", "shocked"] },
  build: ({ part }) => {
    const y = 1.72;
    part((to) => {
      to.slab("#5a6b4f", [0.72, 0.92, 0.03], [0, y, 0.03]);
      frame(to, "#e0ab3a", [0.74, 0.94], y, 0.12);
      for (const x of SIDES) for (const up of SIDES) to.ball("#e0ab3a", [0.17, 0.17, 0.09], [x * 0.37, y + up * 0.47, 0.07], { sides: 7 });
      to.sawn("#3a2a4e", [[-0.34, -0.45], [0.34, -0.45], [0.27, -0.2], [0.1, -0.12], [-0.1, -0.12], [-0.27, -0.2]], 0.03, [0, y, 0.055], { bare: true });
      for (const [x, up, size] of [[-0.12, -0.14, 0.13], [0, -0.17, 0.15], [0.12, -0.14, 0.13]] as const) to.ball(COLORS.white, [size, size * 0.8, 0.05], [x, y + up, 0.075], { sides: 8, bare: true });
    });
    const head = part((to) => {
      to.ball("#e9c7a3", [0.34, 0.42, 0.08], [0, 0, 0], { sides: 12 }).ball("#5a3a2a", [0.37, 0.2, 0.07], [0, 0.17, -0.005], { sides: 9, bare: true }).ball("#d8a883", [0.06, 0.12, 0.05], [0, -0.02, 0.035], { sides: 6, bare: true });
      /** A moustache that has seen things. */ for (const x of SIDES) to.ball("#5a3a2a", [0.14, 0.05, 0.04], [x * 0.06, -0.09, 0.04], { sides: 6, bare: true, turn: [0, 0, x * -0.3] });
      for (const x of SIDES) to.ball(COLORS.white, [0.1, 0.075, 0.03], [x * 0.08, 0.04, 0.033], { sides: 8, bare: true });
    }, [0, y + 0.08, 0.06]);
    const looks = SIDES.map((x) => part((to) => { to.ball("#26242e", [0.042, 0.05, 0.02], [0, 0, 0], { sides: 6, bare: true }); }, [x * 0.08, 0.04, 0.05], head));
    const lids = SIDES.map((x) => part((to) => { to.ball("#cfa27c", [0.112, 0.088, 0.035], [0, 0, 0], { sides: 8, bare: true }).slab("#5a3a2a", [0.1, 0.012, 0.01], [0, -0.025, 0.017], { bare: true }); }, [x * 0.08, 0.04, 0.045], head));
    const tongue = part((to) => { to.ball("#ea6f92", [0.07, 0.11, 0.03], [0, -0.05, 0], { sides: 7 }); }, [0, -0.115, 0.055], head);
    return ({ since, time, person: [x, , z] }) => {
      const across = Math.max(-1, Math.min(1, Math.atan2(x, Math.max(0.4, z)) / 1.1));
      for (const [i, pupil] of looks.entries()) pupil.position.set(SIDES[i]! * 0.08 + across * 0.024, 0.03, 0.05);
      /** It waits until you are sure, and then does one eye after the other. */
      const winks = [held(since, 2.1, 2.7, 0.15), held(since, 2.9, 3.6, 0.15)];
      const blinks = since > 5 && time % 6.1 < 0.12 ? 1 : 0;
      for (const [i, lid] of lids.entries()) lid.visible = Math.max(winks[i]!, blinks) > 0.4;
      grown(tongue, held(since, 3, 4.4, 0.12));
      head.position.z = 0.06 + 0.05 * held(since, 0.4, 4.6, 0.6);
      head.scale.setScalar(1 + 0.1 * held(since, 0.4, 4.6, 0.8));
    };
  },
};

const [VIEW_WIDE, VIEW_HIGH, VIEW_AT] = [1.12, 0.86, 1.72];
/** Under the sea, in a desert where somebody hung up their washing, and next door, where somebody looks out as well. */
const VIEWS: readonly ((to: Carving) => void)[] = [
  (to) => {
    to.slab("#3f9fc4", [VIEW_WIDE, VIEW_HIGH, 0.02], [0, 0, 0], { lit: true, bare: true }).slab("#64bcd6", [VIEW_WIDE, 0.2, 0.01], [0, 0.33, 0.012], { lit: true, bare: true }).sawn("#e8cf92", [[-0.56, -0.43], [0.56, -0.43], [0.56, -0.3], [0.2, -0.24], [-0.2, -0.32], [-0.56, -0.26]], 0.02, [0, 0, 0.02], { bare: true });
    for (const [x, tall] of [[-0.42, 0.4], [-0.33, 0.28], [0.44, 0.34]] as const) to.bent("#2f8f6a", [[x, -0.34, 0.03], [x + 0.05, -0.34 + tall / 2, 0.03], [x - 0.02, -0.34 + tall, 0.03]], 0.022, { segments: 5, sides: 4, bare: true });
  },
  (to) => {
    to.slab("#ffcf7a", [VIEW_WIDE, VIEW_HIGH, 0.02], [0, 0, 0], { lit: true, bare: true }).ball("#fff6cf", [0.2, 0.2, 0.02], [0.3, 0.24, 0.01], { sides: 12, lit: true, bare: true }).sawn("#e08a4a", [[-0.56, -0.43], [0.56, -0.43], [0.56, -0.1], [0.24, -0.02], [-0.12, -0.2], [-0.56, -0.12]], 0.02, [0, 0, 0.015], { bare: true }).sawn("#f0a85c", [[-0.56, -0.43], [0.56, -0.43], [0.56, -0.3], [0.1, -0.26], [-0.56, -0.2]], 0.02, [0, 0, 0.03], { bare: true });
    for (const x of [-0.32, 0.22]) to.slab("#4f9d4a", [0.09, 0.5, 0.03], [x, -0.05, 0.05], { bare: true }).slab("#4f9d4a", [0.14, 0.06, 0.03], [x + 0.08 * Math.sign(x), -0.02, 0.05], { bare: true }).slab("#4f9d4a", [0.06, 0.15, 0.03], [x + 0.14 * Math.sign(x), 0.05, 0.05], { bare: true });
    to.slab(COLORS.white, [0.46, 0.012, 0.01], [-0.05, 0.12, 0.07], { bare: true }).sawn("#cf3f34", [[-0.05, 0], [0.05, 0], [0.05, -0.14], [0.14, -0.14], [0.14, -0.22], [-0.05, -0.22]], 0.02, [-0.07, 0.12, 0.07], { bare: true }).slab(COLORS.white, [0.1, 0.03, 0.025], [-0.07, 0.07, 0.07], { bare: true });
  },
  (to) => {
    to.slab("#2b2f5e", [VIEW_WIDE, VIEW_HIGH, 0.02], [0, 0, 0], { lit: true, bare: true });
    for (const [x, y] of [[-0.45, 0.3], [-0.28, 0.36], [0.46, 0.32], [0.36, 0.08], [-0.48, 0]] as const) to.ball("#fff6cf", [0.025, 0.025, 0.01], [x, y, 0.014], { sides: 5, lit: true, bare: true });
    to.sawn("#8a5a6e", [[-0.38, -0.43], [0.4, -0.43], [0.4, 0.22], [0.01, 0.4], [-0.38, 0.22]], 0.02, [0, 0, 0.015], { bare: true }).slab(COLORS.white, [0.42, 0.42, 0.02], [0, -0.04, 0.03], { bare: true }).slab("#ffd76b", [0.36, 0.36, 0.02], [0, -0.04, 0.036], { lit: true, bare: true });
  },
];
export const windowPiece: Model = {
  use: { lasts: 4, peak: 2.4, doing: ["look-up", "delighted"] },
  build: ({ part }) => {
    const views = VIEWS.map((lay) => part(lay, [0, VIEW_AT, 0.02]));
    /** Whoever is out there. */
    const fish = part((to) => { to.ball("#e88132", [0.62, 0.46, 0.05], [0, 0, 0], { sides: 14, bare: true }).ball(COLORS.white, [0.2, 0.2, 0.05], [0.14, 0.06, 0.02], { sides: 10, bare: true }).ball("#26242e", [0.1, 0.11, 0.03], [0.15, 0.05, 0.045], { sides: 8, bare: true }).sawn("#e88132", [[-0.26, 0], [-0.46, 0.18], [-0.46, -0.18]], 0.03, [0, 0, 0], { bare: true }); }, [0, 0, 0.045], views[0]);
    const weed = part((to) => { to.ball("#b98242", [0.2, 0.2, 0.05], [0, 0, 0], { sides: 9, bare: true }); for (let i = 0; i < 5; i++) to.slab("#7a4e28", [0.2, 0.014, 0.02], [0, 0, 0.025], { bare: true, turn: [0, 0, i * 0.63] }); }, [0, -0.28, 0.06], views[1]);
    const neighbour = part((to) => { to.ball("#6f4a9e", [0.2, 0.2, 0.03], [0, -0.13, 0], { sides: 9, bare: true }).ball("#a5cc48", [0.16, 0.18, 0.04], [0, 0, 0], { sides: 9, bare: true }); eyes(to, [0, 0.02, 0.02], { size: 0.045 }); }, [0, -0.1, 0.05], views[2]);
    const wave = part((to) => { to.slab("#a5cc48", [0.035, 0.13, 0.03], [0, 0.065, 0], { bare: true }).ball("#a5cc48", [0.06, 0.06, 0.03], [0, 0.14, 0], { sides: 6, bare: true }); }, [0.08, -0.08, 0], neighbour);
    part((to) => {
      frame(to, "#fbf6ea", [VIEW_WIDE, VIEW_HIGH], VIEW_AT, 0.1);
      to.slab("#fbf6ea", [0.04, VIEW_HIGH, 0.03], [0, VIEW_AT, 0.09]).crate("#fbf6ea", [VIEW_WIDE + 0.24, 0.07, 0.2], [0, VIEW_AT - VIEW_HIGH / 2 - 0.06, 0.1], { bevel: 0.015 }).tube(BRASS, [0.018, 0.018, 1.44], [0, VIEW_AT + 0.56, 0.13], { sides: 6, turn: [0, 0, Math.PI / 2] });
      for (const x of SIDES) to.ball(BRASS, [0.07, 0.07, 0.07], [x * 0.72, VIEW_AT + 0.56, 0.13], { sides: 6 });
    });
    const curtains = SIDES.map((x) => part((to) => { for (let i = 0; i < 4; i++) to.tube(i % 2 ? "#e8604f" : shade("#e8604f", 0.88), [0.085, 0.095, 1.06], [x * -(0.08 + i * 0.15), -0.53, (i % 2) * 0.02], { sides: 6, bare: i % 2 === 1 }); }, [x * 0.71, VIEW_AT + 0.55, 0.15]));
    return ({ since, times, time }) => {
      const shut = held(since, 0.1, 1.35, 0.45);
      /** They change it while nobody can see. */
      const shown = (times + (since < 0.7 ? VIEWS.length - 1 : 0)) % VIEWS.length;
      for (const [i, view] of views.entries()) view.visible = i === shown;
      for (const curtain of curtains) curtain.scale.x = lerp(0.3, 1.2, shut);
      fish.position.x = lerp(-0.95, 0.95, (time * 0.09) % 1);
      const swims = Math.abs(fish.position.x) < 0.34;
      fish.visible = shown === 0 && swims;
      weed.position.x = lerp(-0.45, 0.45, (time * 0.16) % 1); weed.rotation.z = -time * 3;
      neighbour.position.y = -0.1 - 0.12 * (1 - held(time % 6, 0.6, 5.4, 0.4));
      wave.rotation.z = -0.4 + 0.4 * Math.sin(time * 7);
    };
  },
};

export const tinyDoor: Model = {
  use: { lasts: 3.6, peak: 0.9, leadsRound: true },
  build: ({ part }) => {
    part((to) => {
      const arch = (w: number, h: number) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 7 }, (_, i) => { const angle = (i / 6) * Math.PI; return [Math.cos(angle) * (w / 2), h - w / 2 + Math.sin(angle) * (w / 2)] as const; })] as const;
      to.sawn("#fbeed8", arch(0.46, 0.66), 0.07, [0, 0, 0.03]).sawn("#ffd76b", arch(0.34, 0.58), 0.02, [0, 0.01, 0.062], { bare: true, lit: true })
        /** The same room. */ .slab("#d3a56e", [0.34, 0.12, 0.015], [0, 0.07, 0.07], { bare: true }).crate("#4f8fb8", [0.12, 0.05, 0.02], [-0.08, 0.15, 0.075], { bevel: 0.004 }).slab(WOOD, [0.02, 0.12, 0.02], [-0.14, 0.18, 0.075], { bare: true }).ball("#e88132", [0.05, 0.05, 0.02], [0.09, 0.28, 0.075], { sides: 7, bare: true }).slab(IRON, [0.012, 0.16, 0.012], [0.09, 0.18, 0.075], { bare: true }).crate("#cf3f34", [0.26, 0.025, 0.14], [0, 0.012, 0.13], { bevel: 0.008 });
    });
    const door = part((to) => { to.sawn("#3f8f8a", [[0, 0], [0.34, 0], ...Array.from({ length: 7 }, (_, i) => { const angle = (i / 6) * Math.PI; return [0.17 + Math.cos(angle) * 0.17, 0.41 + Math.sin(angle) * 0.17] as const; })], 0.035).ball(BRASS, [0.045, 0.045, 0.045], [0.28, 0.26, 0.03], { sides: 6 }).tube("#fbeed8", [0.05, 0.05, 0.012], [0.17, 0.42, 0.02], { sides: 9, turn: [Math.PI / 2, 0, 0], bare: true }); }, [-0.17, 0.01, 0.085]);
    return ({ since }) => { door.rotation.y = -1.9 * held(since, 0.35, 1.7, 0.3) + 0.05 * ringing(since - 0.05, 40, 9); };
  },
};
