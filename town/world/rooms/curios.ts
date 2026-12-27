/** Whatever simply stands or lies about, and has its reasons. */
import { COLORS, shade } from "../../drawing/colors.ts";
import { lerp } from "../../drawing/geometry.ts";
import type { Carving, Pair, Triple } from "../carving.ts";
import { BRASS, DARK_WOOD, IRON, WOOD } from "../houses.ts";
import { LENGTH, LOTS } from "../../src/street.ts";
import { bump } from "../layers.ts";
import { arc, CEILING, eyes, FLAT, grown, held, letters, NEVER, oval, puffs, ringing, rounded, share, SIDES, type Model } from "./craft.ts";

export const table: Model = {
  use: { lasts: 3, peak: 1.45, doing: ["present", "calm"] },
  build: ({ part }) => {
    const top = part((to) => {
      to.crate(WOOD, [1.4, 0.09, 0.88], [0, 0.72, 0], { bevel: 0.025 }).crate(shade(WOOD, 0.85), [1.24, 0.12, 0.72], [0, 0.62, 0], { bevel: 0.02 }).crate(shade(WOOD, 1.15), [0.4, 0.1, 0.03], [0.2, 0.62, 0.36], { bevel: 0.01 }).ball(BRASS, [0.05, 0.05, 0.05], [0.2, 0.62, 0.385], { sides: 5 });
      for (const x of SIDES) for (const z of SIDES) to.crate(DARK_WOOD, [0.09, 0.6, 0.09], [x * 0.6, 0.3, z * 0.34], { bevel: 0.015 });
      /** The proof. */
      to.crate("#f4c62f", [0.5, 0.09, 0.09], [-0.28, 0.81, 0.1], { bevel: 0.015, turn: [0, 0.35, 0] }).slab("#b9ee6a", [0.16, 0.03, 0.095], [-0.28, 0.83, 0.1], { bare: true, lit: true, turn: [0, 0.35, 0] });
    });
    const bubble = part((to) => { to.ball(COLORS.white, [0.05, 0.02, 0.02], [0, 0, 0], { sides: 6, bare: true, lit: true, turn: [0, 0.35, 0] }); }, [-0.265, 0.84, 0.145]);
    const cup = part((to) => { to.tube(COLORS.white, [0.07, 0.055, 0.12], [0, 0.06, 0], { sides: 9 }).tube("#6b4430", [0.058, 0.058, 0.01], [0, 0.118, 0], { sides: 9, bare: true }).ring(COLORS.white, [0.035, 0.012], [0.08, 0.06, 0], { sides: 7 }); }, [0.4, 0.765, -0.12]);
    /** Whoever knocks back. */
    const answer = part((to) => { to.tube("#8a4fc7", [0.05, 0.06, 0.3], [0, -0.15, 0], { sides: 7 }).ball("#e9c7a3", [0.15, 0.13, 0.13], [0, 0.04, 0], { sides: 8 }); for (let i = 0; i < 3; i++) to.ball("#d8a883", [0.04, 0.05, 0.03], [(i - 1) * 0.042, 0.06, 0.055], { sides: 5, bare: true }); }, [0.62, 0.5, 0.5]);
    return ({ since }) => {
      const knocks = [1.2, 1.5, 1.8].reduce((sum, at) => sum + bump(share(since, at, at + 0.22)), 0);
      top.position.y = 0.05 * knocks;
      cup.position.y = 0.765 + 0.13 * knocks; cup.rotation.z = 0.2 * ringing(since - 1.2, 21, 2);
      bubble.position.x = -0.265 + 0.05 * ringing(since - 0.4, 9, 1.6);
      const up = held(since, 0.8, 2.6, 0.25);
      grown(answer, up);
      answer.position.set(0.62, lerp(0.35, 0.62, up) + 0.1 * knocks, 0.52); answer.rotation.x = 0.25 * knocks;
    };
  },
};

export const roundRug: Model = {
  use: { lasts: 3.4, peak: 1.6, stay: { how: "stands", at: [0, 0.03, 0.2], moves: (since) => { const by = held(since, 0.1, 2.8); const step = Math.sin(since * 11) * 0.55 * by; return { legs: [step, -step], leftArm: [-step * 0.6, 0.1], rightArm: [step * 0.6, 0.1], headPitch: 0.25 * by, y: 0.02 * Math.abs(Math.cos(since * 11)) * by, face: { gaze: [0, -0.8] } }; } } },
  build: (craft) => {
    const { part } = craft;
    /** It covers one stain with another, and both of them with itself. */
    part((to) => { to.sawn("#6f4a9e", [[-0.3, -0.12], [-0.05, -0.24], [0.2, -0.16], [0.36, 0], [0.26, 0.2], [0, 0.17], [-0.2, 0.22], [-0.36, 0.06]], 0.006, [0.72, 0.004, 0.62], { bare: true, turn: FLAT }).sawn("#a94f28", oval(0.3, 0.22, 9), 0.006, [0.7, 0.008, 0.6], { bare: true, turn: FLAT }); });
    const rug = part((to) => {
      for (const [i, [w, color]] of ([[2.3, "#e8604f"], [1.9, "#fbeed8"], [1.5, "#3f8f8a"], [0.9, "#f4c03a"], [0.4, "#e8604f"]] as const).entries()) to.sawn(color, oval(w, w * 0.8, 24), 0.03, [0, 0.014 + i * 0.005, 0], { bare: i > 0, turn: FLAT });
    });
    const dust = puffs(craft, "#e6d6b4", 5, [0, 0.12, 0.35], { size: 0.24, rises: 0.35, apart: 0.35, spread: 0.45, lasts: 0.9 });
    return ({ since }) => {
      const slips = held(since, 0.5, 3.1, 0.4);
      rug.position.set(-0.42 * slips + 0.03 * slips * Math.sin(since * 11), 0, -0.14 * slips);
      rug.rotation.y = 0.12 * slips;
      dust(since);
    };
  },
};

const LEAF = "#4f9d4a";
export const plant: Model = {
  use: { lasts: 4, peak: 1.8, doing: ["whisper", "sly"] },
  build: ({ part }) => {
    part((to) => { to.turned("#c0563f", [[0.14, 0], [0.19, 0.28], [0.22, 0.28], [0.22, 0.35], [0.17, 0.35], [0.17, 0.31], [0, 0.31]], [0, 0, 0], { sides: 11 }).tube("#5a3a2a", [0.17, 0.17, 0.01], [0, 0.315, 0], { sides: 11, bare: true }); });
    const stalk = part((to) => {
      to.bent(LEAF, [[0, 0, 0], [0.03, 0.25, 0], [-0.02, 0.5, 0], [0, 0.72, 0]], 0.03, { segments: 6, sides: 5 });
      for (const [y, around, size] of [[0.22, 0.4, 0.3], [0.3, 2.5, 0.28], [0.42, 4.4, 0.27], [0.5, 1.4, 0.25]] as const) to.within([0, y, 0], [0, around, 0]).ball(LEAF, [size * 0.62, 0.035, size], [0, 0.07, size * 0.55], { sides: 8, turn: [-0.45, 0, 0] });
    }, [0, 0.3, 0]);
    /** Two of its leaves have grown into what it needs most. */
    const head = part((to) => {
      to.ball("#6cb35c", [0.2, 0.2, 0.18], [0, 0.06, 0], { sides: 9 });
      eyes(to, [0, 0.08, 0.08], { size: 0.07, gaze: [0.4, 0] });
      for (const x of SIDES) to.within([x * 0.1, 0.1, 0], [0, 0, x * -0.5]).sawn("#6cb35c", [[0, -0.05], [x * 0.17, 0.02], [x * 0.21, 0.16], [x * 0.1, 0.24], [0, 0.1]], 0.05).sawn("#f3a0b6", [[x * 0.03, 0], [x * 0.13, 0.04], [x * 0.15, 0.14], [x * 0.09, 0.17]], 0.056, [0, 0, 0], { bare: true });
    }, [0, 0.72, 0], stalk);
    const can = part((to) => { to.tube("#3b7fc9", [0.1, 0.12, 0.2], [0, 0, 0], { sides: 9 }).bent("#3b7fc9", [[-0.09, -0.04, 0], [-0.2, 0.04, 0], [-0.26, 0.14, 0]], 0.022, { segments: 4, sides: 5 }).ring("#3b7fc9", [0.08, 0.016], [0.12, 0.02, 0], { sides: 9 }); }, [0.36, 1.25, 0.1]);
    const drops = [0, 1, 2].map(() => part((to) => { to.ball("#5ac8f0", [0.04, 0.07, 0.04], [0, 0, 0], { sides: 5, bare: true, lit: true }); }));
    return ({ since, time, person: [x, , z] }) => {
      const [far, pours] = [Math.hypot(x, z) || 1, held(since, 0.1, 1.7, 0.25)];
      const leans = 0.3 * Math.min(1, 1.4 / far + 0.35);
      stalk.rotation.set((z / far) * leans, 0, (-x / far) * leans + 0.02 * Math.sin(time * 1.3));
      /** It has grown on what it heard. */
      const grew = held(since, 1.4, 3.8, 0.5);
      stalk.scale.set(1 + 0.06 * grew, 1 + 0.28 * grew + 0.05 * ringing(since - 1.8, 16, 3), 1 + 0.06 * grew);
      head.rotation.set(0, Math.atan2(x, z) * 0.45, 0.25 * grew * Math.sin(since * 5));
      grown(can, pours); can.rotation.z = 0.75 * held(since, 0.35, 1.6, 0.25);
      for (const [i, drop] of drops.entries()) { const k = (since * 2.2 + i / 3) % 1; grown(drop, since > 0.6 && since < 1.6 ? 1 : 0); drop.position.set(0.12, 1.24 - k * 0.85, 0.1); }
    };
  },
};

const BOOKS = ["#cf3f34", "#3b7fc9", "#f4c62f", "#4f9d4a", "#6f4a9e", "#e88132", "#2b3a63", "#ea6f92"] as const;
export const bookcase: Model = {
  use: { lasts: 5, peak: 2.4, doing: ["point", "sly"] },
  build: ({ part }) => {
    /** The kitchen, as seen from the passage. */
    part((to) => {
      to.crate("#6b4430", [0.94, 1.86, 0.06], [0, 0.94, -0.21], { bevel: 0.015 }).slab("#3a2430", [0.82, 1.74, 0.02], [0, 0.9, -0.175], { bare: true }).slab("#ffd98a", [0.62, 1.5, 0.02], [0, 0.78, -0.165], { bare: true, lit: true }).slab("#c26a5a", [0.62, 0.24, 0.02], [0, 0.14, -0.16], { bare: true })
        .crate(COLORS.white, [0.34, 0.34, 0.04], [-0.1, 0.42, -0.15], { bevel: 0.01 }).slab("#ff9d42", [0.2, 0.1, 0.02], [-0.1, 0.4, -0.125], { bare: true, lit: true }).crate(IRON, [0.2, 0.05, 0.05], [-0.12, 0.62, -0.13], { bevel: 0.01 }).slab(IRON, [0.16, 0.02, 0.02], [0.04, 0.63, -0.13], { bare: true })
        .ball(COLORS.white, [0.12, 0.05, 0.03], [-0.12, 0.665, -0.12], { sides: 7, bare: true }).ball("#f4a02c", [0.05, 0.04, 0.03], [-0.12, 0.68, -0.11], { sides: 6, bare: true }).tube(IRON, [0.008, 0.008, 0.3], [0.12, 1.4, -0.14], { sides: 4, bare: true }).cone("#cf3f34", [0.1, 0.1, 8], [0.12, 1.24, -0.14]);
    });
    const leaf = part((to) => {
      const at = to.within([0.47, 0, 0]);
      for (const x of SIDES) at.crate(WOOD, [0.06, 1.96, 0.3], [x * 0.45, 0.98, 0], { bevel: 0.012 });
      for (const y of [0.05, 0.5, 0.95, 1.4, 1.94]) at.crate(WOOD, [0.9, 0.06, 0.3], [0, y, 0], { bevel: 0.012 });
      at.slab(DARK_WOOD, [0.86, 1.9, 0.02], [0, 0.98, -0.13], { bare: true });
      for (const [row, y] of [0.08, 0.53, 0.98, 1.43].entries()) {
        let x = -0.4;
        for (let i = 0; x < (row === 2 ? 0.02 : 0.32); i++) {
          const [thick, tall] = [0.06 + ((i * 5 + row * 3) % 4) * 0.012, 0.27 + ((i * 7 + row) % 4) * 0.028];
          if (row !== 1 || i !== 3) at.slab(BOOKS[(i * 3 + row * 2) % BOOKS.length]!, [thick, tall, 0.2], [x + thick / 2, y + tall / 2, 0.02], { bare: i % 2 === 1 });
          x += thick + 0.004;
        }
      }
      /** A skull that is only there for the look of it. */
      at.ball("#fbeed8", [0.19, 0.18, 0.17], [0.22, 1.09, 0.04], { sides: 8 }).ball("#3a2430", [0.045, 0.05, 0.03], [0.185, 1.1, 0.115], { sides: 5, bare: true }).ball("#3a2430", [0.045, 0.05, 0.03], [0.255, 1.1, 0.115], { sides: 5, bare: true }).slab(BOOKS[2], [0.28, 0.07, 0.19], [0.24, 0.57, 0.02], { turn: [0, 0.1, 0] });
    }, [-0.47, 0, 0]);
    /** That one. */
    const book = part((to) => { to.slab("#ffc53f", [0.07, 0.36, 0.2], [0, 0.18, 0]).slab("#8e2f2f", [0.072, 0.04, 0.202], [0, 0.27, 0], { bare: true }); }, [0.29, 0.53, 0.02], leaf);
    return ({ since }) => {
      book.rotation.x = 0.5 * held(since, 0.2, 4.6, 0.3);
      leaf.rotation.y = -1.45 * held(since, 0.9, 4.7, 0.7) - 0.02 * ringing(since - 4.7, 30, 6);
    };
  },
};

export const rubberDuck: Model = {
  use: { lasts: 3.4, peak: 0.62, doing: ["push", "delighted"] },
  build: ({ part }) => {
    const yellow = "#f7c92e";
    const duck = part((to) => {
      to.ball(yellow, [1.36, 0.98, 1.72], [0, 0.5, -0.04], { sides: 20 }).cone(yellow, [0.3, 0.56, 10], [0, 0.78, -0.84], { turn: [-0.95, 0, 0] });
      for (const x of SIDES) to.ball(shade(yellow, 0.94), [0.3, 0.5, 0.9], [x * 0.62, 0.6, -0.08], { sides: 12, turn: [0.25, 0, x * -0.12] });
      /** From the catalogue. */
      to.crate("#fffdf8", [0.3, 0.2, 0.02], [0.66, 0.96, 0.32], { bevel: 0.006, turn: [0, 0.9, -0.15] }).slab("#cf3f34", [0.18, 0.03, 0.03], [0.665, 0.97, 0.325], { bare: true, turn: [0, 0.9, -0.15] });
    });
    const head = part((to) => {
      to.ball(yellow, [0.92, 0.86, 0.88], [0, 0.32, 0], { sides: 18 });
      for (const x of SIDES) to.ball(COLORS.white, [0.17, 0.21, 0.08], [x * 0.2, 0.44, 0.36], { sides: 9, bare: true, turn: [0, x * 0.45, 0] }).ball("#26242e", [0.1, 0.13, 0.06], [x * 0.2, 0.44, 0.395], { sides: 8, bare: true, turn: [0, x * 0.45, 0] });
      to.bent(yellow, [[0, 0.7, 0], [0.02, 0.85, -0.04], [0.1, 0.9, -0.1]], 0.05, { segments: 5, sides: 6 });
    }, [0, 0.98, 0.4], duck);
    const beaks = SIDES.map((up) => part((to) => { to.ball("#ee7a2a", [0.46, 0.13, 0.4], [0, 0, 0.12], { sides: 10 }); }, [0, 0.26 + up * 0.045, 0.36], head));
    const squeak = part((to) => { for (const y of [-1, 0, 1]) to.slab(IRON, [0.26, 0.035, 0.03], [0.2, y * 0.15, 0], { bare: true, turn: [0, 0, y * 0.4] }); }, [0.5, 1.4, 0.55], duck);
    return ({ since, time }) => {
      const flat = held(since, 0.25, 1, 0.3);
      const wobble = ringing(since - 0.95, 15, 1.8);
      duck.scale.set(1 + 0.16 * flat - 0.08 * wobble, 1 - 0.3 * flat + 0.14 * wobble, 1 + 0.1 * flat - 0.06 * wobble);
      head.rotation.x = 0.1 * wobble - 0.12 * flat; head.rotation.z = 0.025 * Math.sin(time * 1.1);
      const open = Math.max(held(since, 0.35, 0.9, 0.12), held(since, 1.1, 1.5, 0.12));
      for (const [i, beak] of beaks.entries()) beak.rotation.x = SIDES[i]! * -0.32 * open;
      grown(squeak, open);
    };
  },
};

const BEAR = "#8a5a36";
export const bearRug: Model = {
  use: { lasts: 4.6, peak: 2, doing: ["work", "worried"] },
  build: ({ part }) => {
    const body = part((to) => {
      to.sawn(BEAR, oval(1.34, 1.84, 18), 0.09, [0, 0.045, 0], { turn: FLAT }).sawn(shade(BEAR, 1.35), oval(0.92, 1.36, 16), 0.1, [0, 0.05, 0.02], { turn: FLAT, bare: true });
    });
    /** All four of them flat out. */
    const paws = SIDES.flatMap((x) => SIDES.map((z) => part((to) => {
      to.ball(BEAR, [0.66, 0.12, 0.4], [x * 0.16, 0.05, z * 0.1], { sides: 12, turn: [0, -x * z * 0.6, 0] }).ball(BEAR, [0.36, 0.17, 0.36], [x * 0.38, 0.07, z * 0.26], { sides: 11 }).ball(shade(BEAR, 1.35), [0.17, 0.03, 0.15], [x * 0.36, 0.155, z * 0.24], { sides: 7, bare: true });
      for (let i = 0; i < 3; i++) { const angle = 0.05 + i * 0.5; to.cone("#fbeed8", [0.03, 0.1, 5], [x * (0.38 + Math.cos(angle) * 0.19), 0.06, z * (0.26 + Math.sin(angle) * 0.19)], { turn: [(z * Math.PI) / 2, 0, -x * (Math.PI / 2 - angle)], bare: true }); }
    }, [x * 0.5, 0, z * 0.56])));
    const head = part((to) => {
      to.ball(BEAR, [0.56, 0.42, 0.5], [0, 0.12, 0.08], { sides: 13 }).ball("#d3a56e", [0.28, 0.2, 0.24], [0, 0.07, 0.3], { sides: 9 }).ball("#26242e", [0.1, 0.075, 0.07], [0, 0.14, 0.41], { sides: 6, bare: true });
      for (const x of SIDES) to.ball(BEAR, [0.17, 0.17, 0.09], [x * 0.21, 0.31, 0], { sides: 8 }).ball("#d3a56e", [0.09, 0.09, 0.05], [x * 0.21, 0.31, 0.035], { sides: 6, bare: true });
    }, [0, 0.03, 0.86]);
    /** Not even asleep. */
    const awake = part((to) => { eyes(to, [0, 0.2, 0.29], { size: 0.085, apart: 0.2, gaze: [0.5, 0.3] }); }, [0, 0, 0], head);
    const content = part((to) => { for (const x of SIDES) to.ring("#26242e", [0.04, 0.013, Math.PI], [x * 0.1, 0.19, 0.32], { sides: 7, bare: true }); }, [0, 0, 0], head);
    return ({ since, time }) => {
      const breath = 0.5 + 0.5 * Math.sin(time * 1.5);
      const likes = held(since, 0.6, 4.2, 0.4);
      body.scale.y = 1 + 0.5 * breath + 0.7 * likes;
      head.position.y = 0.03 + 0.015 * breath + 0.13 * likes;
      head.rotation.set(-0.25 * likes, 0, 0.12 * likes * Math.sin(since * 4));
      awake.visible = likes < 0.5 && time % 5.3 > 0.14;
      content.visible = !awake.visible;
      /** The left hind leg can not help it. */
      paws[2]!.rotation.y = 0.35 * likes * Math.sin(since * 24);
      paws[2]!.position.y = 0.06 * likes * Math.abs(Math.sin(since * 24));
    };
  },
};

export const doorMat: Model = {
  use: { lasts: 4.2, peak: 2, doing: ["look-down", "sad"] },
  build: ({ part }) => {
    const mat = part((to) => {
      const lies = to.within([0, 0.02, -0.21], FLAT);
      lies.sawn("#b98a4e", [[-0.47, -0.21], [0.47, -0.21], [0.47, 0.21], [-0.47, 0.21]], 0.035).sawn("#8a5a36", rounded(0.86, 0.34, 0.04), 0.01, [0, 0, 0.016], { bare: true }).sawn("#b98a4e", rounded(0.82, 0.3, 0.03), 0.01, [0, 0, 0.019], { bare: true });
      letters(lies, "GO", COLORS.cream, 0.115, [-0.265, 0.02, 0.028], { thick: 0.22 });
      letters(lies, "AWAY", COLORS.cream, 0.115, [0.14, 0.02, 0.028], { thick: 0.22 });
      lies.ball("#ea6f92", [0.05, 0.05, 0.02], [0.32, -0.085, 0.026], { sides: 6, bare: true }).ball("#ea6f92", [0.05, 0.05, 0.02], [0.358, -0.085, 0.026], { sides: 6, bare: true }).cone("#ea6f92", [0.042, 0.06, 4], [0.339, -0.12, 0.026], { bare: true, size: [1, 1, 0.25], turn: [0, 0, Math.PI] });
      for (const x of SIDES) for (let i = 0; i < 5; i++) lies.slab("#d8b070", [0.04, 0.02, 0.015], [x * 0.485, (i - 2) * 0.09, 0], { bare: true });
    }, [0, 0, 0.21]);
    return ({ since }) => {
      /** Stands up to say it to your face, and bows. */
      const up = held(since, 0.5, 3.8, 0.45);
      mat.rotation.x = 1.12 * up + 0.12 * ringing(since - 0.95, 14, 2.5) - 0.4 * held(since, 2.4, 3.2, 0.3);
      mat.position.y = 0.02 * up;
    };
  },
};

const SOCKS = ["#cf3f34", "#f4c62f", "#3b7fc9", "#4f9d4a", "#ea6f92"] as const;
export const sockDrawer: Model = {
  use: { lasts: 4.8, peak: 2.2, doing: ["wave", "happy"] },
  build: ({ part }) => {
    part((to) => {
      to.crate("#7a9fc0", [0.92, 0.6, 0.42], [0, 0.4, -0.02], { bevel: 0.03 }).crate("#5f84a6", [0.96, 0.05, 0.46], [0, 0.93, -0.02], { bevel: 0.015 });
      for (const x of SIDES) to.crate("#7a9fc0", [0.06, 0.22, 0.42], [x * 0.43, 0.8, -0.02], { bevel: 0.015 }).crate("#7a9fc0", [0.1, 0.12, 0.1], [x * 0.38, 0.06, 0.1], { bevel: 0.02 });
      for (const y of [0.24, 0.5]) { to.crate("#a9c4da", [0.8, 0.21, 0.03], [0, y, 0.2], { bevel: 0.01 }); for (const x of SIDES) to.ball(BRASS, [0.06, 0.06, 0.06], [x * 0.2, y, 0.23], { sides: 6 }); }
      to.slab("#36506a", [0.8, 0.2, 0.02], [0, 0.8, -0.2], { bare: true });
    });
    const drawer = part((to) => { to.crate("#a9c4da", [0.8, 0.2, 0.03], [0, 0, 0.2], { bevel: 0.01 }).slab("#5f84a6", [0.76, 0.03, 0.36], [0, -0.09, 0], { bare: true }); for (const x of SIDES) to.ball(BRASS, [0.06, 0.06, 0.06], [x * 0.2, 0, 0.23], { sides: 6 }).slab("#7a9fc0", [0.03, 0.16, 0.36], [x * 0.38, 0, 0.02], { bare: true }); }, [0, 0.79, 0]);
    /** Bernard, Lise, Omar, Other Lise and Jean. */
    const socks = SOCKS.map((color, i) => part((to) => {
      to.tube(color, [0.062, 0.058, 0.26], [0, 0.1, 0], { sides: 8 }).ball(color, [0.125, 0.13, 0.17], [0, 0.25, 0.025], { sides: 8 }).tube(COLORS.white, [0.064, 0.064, 0.03], [0, 0.06 + (i % 2) * 0.05, 0], { sides: 8, bare: true });
      eyes(to, [0, 0.29, 0.085], { size: 0.05, gaze: [i % 2 ? -0.4 : 0.4, 0] });
    }, [(i - 2) * 0.15, -0.08, 0.02], drawer));
    return ({ since }) => {
      const open = held(since, 0.2, 4.6, 0.35);
      drawer.position.z = 0.27 * open;
      for (const [i, sock] of socks.entries()) {
        /** One of them is shy. */
        const up = held(since, 0.6 + i * 0.13, i === 3 ? 1.5 : 4.2 - i * 0.05, 0.25) + (i === 3 ? 0.55 * held(since, 2.4, 4.1, 0.3) : 0);
        sock.position.y = -0.3 + 0.34 * up;
        sock.rotation.set(0, 0.3 * Math.sin(since * 2 + i), 0.16 * Math.sin(since * 5.5 + i * 0.4) * up);
        sock.visible = up > 0.03;
      }
    };
  },
};

const [COUGHS, ERUPTS] = [0.4, 1.3];
export const volcano: Model = {
  use: { lasts: 5.6, peak: 2, doing: ["panic", "scared"] },
  light: { at: [0, 1.4, 0.5], color: "#ff7a2f", strength: 6 },
  build: (craft) => {
    const { part } = craft;
    /** House-trained, mostly. */
    part((to) => { for (const [x, z, turn] of [[-0.28, 0.12, 0.2], [0.3, 0.2, -0.3], [0.04, -0.3, 0.1]] as const) { const sheet = to.within([x, 0.008, z], [0, turn, 0]); sheet.slab("#efe7d2", [0.82, 0.012, 0.62], [0, 0, 0]); for (let i = 0; i < 3; i++) sheet.slab("#a9a294", [0.6, 0.004, 0.03], [0, 0.008, 0.27 - i * 0.07], { bare: true }); } });
    const hill = part((to) => {
      to.turned("#7a5a68", [[0.6, 0], [0.5, 0.2], [0.34, 0.55], [0.23, 0.86], [0.17, 0.86], [0.12, 0.74], [0, 0.74]], [0, 0.02, 0], { sides: 11 }).tube("#ffb52e", [0.145, 0.145, 0.02], [0, 0.82, 0], { sides: 9, bare: true, lit: true });
      for (const [around, long, wide] of [[0.75, 0.36, 0.11], [2.3, 0.2, 0.08], [-0.75, 0.24, 0.09]] as const) { const flows = to.within([Math.sin(around) * 0.235, 0.87, Math.cos(around) * 0.235], [-0.36, around, 0]); flows.slab("#ff7a2f", [wide, long, 0.03], [0, -long / 2, 0.01], { bare: true, lit: true }).ball("#ff7a2f", [wide * 1.25, wide * 1.25, 0.04], [0, -long, 0.012], { sides: 7, bare: true, lit: true }); }
      for (const [around, y] of [[1.4, 0.2], [-1.2, 0.3], [3.4, 0.25]] as const) to.ball("#6a9c45", [0.2, 0.14, 0.2], [Math.sin(around) * (0.52 - y * 0.35), y, Math.cos(around) * (0.52 - y * 0.35)], { sides: 6 });
      eyes(to, [0, 0.46, 0.36], { size: 0.11, apart: 0.17 });
    });
    const balls = Array.from({ length: 7 }, (_, i) => part((to) => { to.ball(i % 2 ? "#ffb52e" : "#ff6a2f", [0.13, 0.13, 0.13], [0, 0, 0], { sides: 7, lit: true }); }));
    const coughs = puffs(craft, "#8b7f8a", 2, [0, 0.95, 0], { size: 0.22, rises: 0.4, apart: 0.35, lasts: 0.8 });
    const smoke = puffs(craft, "#b9aeb8", 5, [0, 1.1, 0], { size: 0.34, rises: 1.3, apart: 0.5, lasts: 1.9, spread: 0.1 });
    /** For afterwards. */
    const napkin = part((to) => { to.tube(DARK_WOOD, [0.012, 0.012, 0.5], [0, 0.25, 0], { sides: 4 }).sawn("#fffdf8", [[0, 0.24], [0.36, 0.26], [0.34, 0.5], [0, 0.5]], 0.02).slab("#f3a0b6", [0.26, 0.03, 0.026], [0.18, 0.45, 0], { bare: true }); }, [0.12, 0.8, 0.04]);
    return ({ since }) => {
      const lively = held(since, COUGHS, 1.2, 0.2) * 0.4 + held(since, ERUPTS, 4, 0.2);
      hill.scale.set(1 - 0.03 * lively * Math.sin(since * 19), 1 + 0.05 * lively * Math.sin(since * 19), 1 - 0.03 * lively * Math.sin(since * 19));
      coughs(since - COUGHS); smoke(since - ERUPTS);
      for (const [i, ball] of balls.entries()) {
        const k = (since - ERUPTS - i * 0.19) / 0.95;
        /** Up, and back in where it came from, except for one. */
        const isLost = i === 5;
        const far = isLost ? 0.62 : 0.05 + 0.05 * i;
        grown(ball, k > 0 && (k < 1 || (isLost && since < 5)) ? 1 : 0);
        const by = Math.min(1, k);
        ball.position.set(Math.sin(i * 2.6) * (isLost ? far * by : far * arc(by) * 2.2), isLost ? lerp(0.85, 0.07, by) + 0.95 * arc(by) : 0.8 + (0.75 + (i % 3) * 0.25) * arc(by), Math.cos(i * 2.6) * (isLost ? far * by : far * arc(by) * 2.2) + (isLost ? 0.1 * by : 0));
      }
      grown(napkin, held(since, 3.9, 5.5, 0.3)); napkin.rotation.z = 0.25 * Math.sin(since * 8);
    };
  },
};

export const cloudBed: Model = {
  use: { lasts: 5, peak: 2, doing: ["work", "happy"] },
  build: ({ part }) => {
    part((to) => {
      to.turned("#c99a5a", [[0.36, 0.02], [0.44, 0.08], [0.46, 0.22], [0.41, 0.24], [0.38, 0.14], [0, 0.12]], [0, 0, 0], { sides: 16 }).ball("#5a7fc0", [0.76, 0.16, 0.76], [0, 0.17, 0], { sides: 12 });
      for (const y of [0.09, 0.17]) to.ring("#a8743f", [0.45, 0.014], [0, y, 0], { turn: [Math.PI / 2, 0, 0], sides: 16, bare: true });
      /** A puddle, as always. */ to.sawn("#7cc4e4", oval(0.5, 0.26, 12), 0.006, [0.2, 0.006, 0.38], { bare: true, turn: FLAT });
    });
    const cloud = part((to) => {
      for (const [x, y, z, size] of [[0, 0, 0, 0.44], [-0.23, -0.03, 0.02, 0.32], [0.23, -0.02, 0, 0.34], [0.06, 0.12, -0.02, 0.32], [-0.1, 0.09, 0.02, 0.28], [0.02, -0.05, 0.12, 0.34]] as const) to.ball("#f4f8fd", [size, size * 0.86, size * 0.9], [x, y, z], { sides: 9 });
      for (const x of SIDES) to.ball("#f3a0b6", [0.06, 0.035, 0.02], [x * 0.13 + 0.02, -0.05, 0.27], { sides: 6, bare: true });
    }, [0, 0.38, 0]);
    const asleep = part((to) => { for (const x of SIDES) to.ring("#4a4f5c", [0.035, 0.011, Math.PI], [x * 0.08 + 0.02, 0, 0.285], { sides: 6, bare: true, turn: [0, 0, Math.PI] }); }, [0, 0, 0], cloud);
    const awake = part((to) => { eyes(to, [0.02, 0.02, 0.27], { size: 0.07, apart: 0.14 }); }, [0, 0, 0], cloud);
    const rain = Array.from({ length: 6 }, () => part((to) => { to.ball("#5ac8f0", [0.03, 0.08, 0.03], [0, 0, 0], { sides: 5, bare: true, lit: true }); }));
    return ({ since, time }) => {
      const up = held(since, 0.9, 4.6, 0.7);
      const plump = 0.09 * held(since, 0.1, 1.1, 0.2) * Math.sin(since * 21);
      cloud.position.y = 0.38 + 0.68 * up + 0.012 * Math.sin(time * 1.4);
      cloud.scale.set(1 + 0.04 * Math.sin(time * 1.4) - plump, 1 + plump, 1 + 0.03 * Math.sin(time * 1.4));
      awake.visible = since > 0.5 && since < 4.7; asleep.visible = !awake.visible;
      /** It gets upset easily. */
      for (const [i, drop] of rain.entries()) { const k = (since * 1.6 + i / 6) % 1; grown(drop, since > 1.7 && since < 4 ? 1 : 0); drop.position.set(Math.sin(i * 2.1) * 0.25, lerp(0.92, 0.2, k), Math.cos(i * 2.1) * 0.15 + 0.05); }
    };
  },
};

const mushroom = (to: Carving, cap: string, size: number) => { to.tube("#fbeed8", [size * 0.16, size * 0.2, size * 0.5], [0, size * 0.25, 0], { sides: 7 }).turned(cap, [[0, size * 0.42], [size * 0.38, size * 0.44], [size * 0.42, size * 0.54], [size * 0.27, size * 0.8], [0, size * 0.92]], [0, 0, 0], { sides: 10 }); };
export const mushroomTable: Model = {
  use: { lasts: 5, peak: 2.4, doing: ["present", "proud"] },
  build: ({ part }) => {
    const top = part((to) => {
      to.tube("#fbeed8", [0.15, 0.2, 0.52], [0, 0.26, 0], { sides: 10 }).turned("#cf3f34", [[0, 0.46], [0.5, 0.47], [0.56, 0.53], [0.52, 0.6], [0, 0.63]], [0, 0, 0], { sides: 18 });
      for (const [x, z, size] of [[-0.34, -0.16, 0.16], [0.3, -0.28, 0.13], [0.36, 0.14, 0.17], [-0.12, 0.34, 0.14]] as const) to.tube("#fffdf8", [size / 2, size / 2, 0.01], [x, 0.617, z], { sides: 9, bare: true, turn: [0.04 * Math.sign(z), 0, -0.04 * Math.sign(x)] });
      to.crate("#efe7d2", [0.2, 0.01, 0.26], [0.05, 0.64, 0.1], { bevel: 0.002, turn: [0, 0.3, 0] });
    });
    /** Under the wobbly leg, where everybody can find them. */
    part((to) => { for (let i = 0; i < 3; i++) to.slab(i % 2 ? "#efe7d2" : "#fffdf8", [0.3, 0.018, 0.24], [0.12, 0.012 + i * 0.018, 0.1], { turn: [0, 0.3 + i * 0.25, 0], bare: i > 0 }); });
    const gavel = part((to) => { to.tube(WOOD, [0.016, 0.02, 0.26], [0.13, 0, 0], { sides: 5, turn: [0, 0, Math.PI / 2] }).tube(DARK_WOOD, [0.05, 0.05, 0.15], [0, 0, 0], { sides: 8, turn: [Math.PI / 2, 0, 0] }); }, [-0.12, 0.68, -0.08]);
    const members = [["#e88132", -0.52, 0.42, 0.42], ["#f4c62f", 0.56, 0.4, 0.36], ["#8a4fc7", -0.58, -0.3, 0.46], ["#3f8f8a", 0.56, -0.34, 0.4]] as const;
    const seated = members.map(([cap, x, z, size]) => part((to) => { mushroom(to, cap, size); eyes(to, [0, size * 0.27, size * 0.17], { size: size * 0.15 }); }, [x, 0, z]));
    return ({ since, time }) => {
      const raps = [0.4, 0.75, 1.1].reduce((sum, at) => sum + bump(share(since, at, at + 0.3)), 0);
      gavel.position.y = 0.69 + 0.24 * raps; gavel.rotation.z = -0.5 * raps;
      top.rotation.z = 0.05 * ringing(since - 0.55, 14, 1.4);
      for (const [i, member] of seated.entries()) {
        const [, x, z] = members[i]!;
        /** All in favour, one after the other. The last one is against. */
        const votes = bump(share(since, 1.7 + i * 0.42, 2.25 + i * 0.42));
        member.position.y = i === 3 ? 0 : 0.26 * votes;
        member.rotation.set(0, lerp(0, Math.atan2(-x, -z) * 0.5, held(since, 1.2, 4.6, 0.3)) + (i === 3 ? 0.6 * Math.sin(since * 14) * held(since, 2.9, 4, 0.2) : 0), 0.03 * Math.sin(time * 1.2 + i));
      }
    };
  },
};

export const footStool: Model = {
  use: { lasts: 4.6, peak: 1.6, doing: ["laugh", "delighted"] },
  build: ({ part }) => {
    const [wool, hoof] = ["#fffdf6", "#4a4458"];
    const legs = SIDES.flatMap((x) => SIDES.map((z) => part((to) => { to.tube(hoof, [0.045, 0.04, 0.28], [0, 0.14, 0], { sides: 7 }); }, [x * 0.22, 0, z * 0.2])));
    const seat = part((to) => {
      to.ball(wool, [0.8, 0.36, 0.7], [0, 0, 0], { sides: 13 });
      for (let i = 0; i < 8; i++) { const angle = (i / 8) * Math.PI * 2; to.ball(wool, [0.28, 0.26, 0.28], [Math.cos(angle) * 0.32, -0.02, Math.sin(angle) * 0.27], { sides: 8 }); }
      to.crate("#e8604f", [0.46, 0.06, 0.4], [0, 0.19, 0], { bevel: 0.025 });
    }, [0, 0.38, 0]);
    const head = part((to) => { to.ball(hoof, [0.24, 0.27, 0.22], [0, 0, 0], { sides: 10 }).ball(wool, [0.22, 0.13, 0.18], [0, 0.14, -0.02], { sides: 8 }); eyes(to, [0.055, 0.03, 0.095], { size: 0.065 }); }, [0.3, 0.42, 0.3]);
    return ({ since, time }) => {
      const out = held(since, 0.4, 4.1, 0.4);
      grown(head, out);
      head.rotation.set(0, 0.5, 0.12 * out * Math.sin(since * 9));
      seat.position.y = 0.38 + 0.015 * Math.sin(time * 1.6) + 0.05 * out * Math.abs(Math.sin(since * 7));
      legs.forEach((leg, i) => { leg.position.y = 0.07 * out * Math.max(0, Math.sin(since * 14 + i * Math.PI)); });
    };
  },
};
export const foldedGhost: Model = {
  use: { lasts: 5, peak: 2, doing: ["panic", "shocked"] },
  build: ({ part }) => {
    part((to) => { to.crate(WOOD, [0.42, 0.06, 0.4], [0, 0.5, 0], { bevel: 0.015 }); for (const x of SIDES) to.slab(DARK_WOOD, [0.035, 0.62, 0.05], [0, 0.25, x * 0.13], { turn: [0, 0, x * 0.45] }).slab(DARK_WOOD, [0.035, 0.62, 0.05], [0, 0.25, x * 0.13 - x * 0.05], { turn: [0, 0, x * -0.45] }); });
    const folded = part((to) => {
      for (let i = 0; i < 4; i++) to.crate(i % 2 ? "#e8ecf4" : "#fbfcff", [0.36 - i * 0.006, 0.055, 0.32], [0, 0.03 + i * 0.056, 0], { bevel: 0.022 });
      to.slab("#9fd0ea", [0.05, 0.235, 0.33], [-0.1, 0.115, 0], { bare: true });
      eyes(to, [0.04, 0.13, 0.155], { size: 0.06, gaze: [0, 0.6] });
      for (const x of SIDES) to.slab(IRON, [0.055, 0.014, 0.01], [0.04 + x * 0.037, 0.18, 0.168], { bare: true, turn: [0, 0, x * 0.35] });
    }, [0, 0.53, 0]);
    const ghost = part((to) => {
      const hem: readonly Pair[] = Array.from({ length: 7 }, (_, i): Pair => [0.3 - (i * 0.6) / 6, i % 2 ? 0.1 : 0]);
      to.turned("#fbfcff", [[0.3, 0.1], [0.27, 0.4], [0.23, 0.7], [0.14, 0.9], [0, 0.96]], [0, 0, 0], { sides: 13 }).ball("#fbfcff", [0.17, 0.3, 0.15], [-0.3, 0.55, 0.05], { sides: 7, turn: [0, 0, -0.9] }).ball("#fbfcff", [0.17, 0.3, 0.15], [0.3, 0.55, 0.05], { sides: 7, turn: [0, 0, 0.9] });
      for (const [i, [x, y]] of hem.entries()) to.ball("#fbfcff", [0.16, 0.2, 0.2], [x * 0.85, y * 0.6 + 0.06, 0.1 + 0.08 * Math.cos(i - 3)], { sides: 6, bare: true });
      eyes(to, [0, 0.68, 0.2], { size: 0.1, iris: "#26242e" });
      to.ball("#26242e", [0.1, 0.13, 0.04], [0, 0.5, 0.235], { sides: 8, bare: true });
      /** The creases stay in. */ for (const y of [0.3, 0.42]) to.slab("#c5cddd", [0.42, 0.012, 0.01], [0, y, 0.262 - (y - 0.3) * 0.08], { bare: true });
    }, [0, 0.55, 0]);
    return ({ since, time }) => {
      const out = held(since, 0.35, 4.5, 0.5);
      grown(ghost, out);
      folded.scale.set(1, Math.max(0.02, 1 - out), 1); folded.visible = out < 0.95;
      ghost.position.set(0.12 * out * Math.sin(since * 1.9), 0.55 + 0.42 * out + 0.06 * Math.sin(since * 2.6), 0.1 * out);
      ghost.rotation.set(0.12 * out, 0.35 * out * Math.sin(since * 1.7), 0.09 * Math.sin(since * 3.1));
      folded.rotation.y = 0.03 * Math.sin(time * 0.7);
    };
  },
};

export const ceilingTree: Model = {
  use: { lasts: 5, peak: 1.9, doing: ["look-up", "delighted"] },
  build: ({ part }) => {
    /** A piece of the ceiling, because that is where it was planted. */
    part((to) => {
      to.crate("#fbf6ea", [0.96, 0.08, 0.96], [0, CEILING - 0.02, 0], { bevel: 0.02 }).turned("#c0563f", [[0, 0], [0.26, 0], [0.26, -0.07], [0.23, -0.07], [0.18, -0.34], [0, -0.34]].map(([r, y]): Pair => [r!, y!]).reverse(), [0, CEILING - 0.06, 0], { sides: 11 });
      /** What it lost, and has not noticed. */
      for (const [x, z, turn] of [[-0.24, 0.2, 0.4], [0.2, 0.3, 1.7], [0.06, -0.24, 2.6]] as const) to.ball("#8dbb55", [0.17, 0.012, 0.09], [x, 0.012, z], { sides: 6, bare: true, turn: [0, turn, 0] });
    });
    const tree = part((to) => {
      to.bent(WOOD, [[0, 0, 0], [0.03, -0.3, 0], [-0.02, -0.62, 0]], 0.07, { segments: 5, sides: 7 }).bent(WOOD, [[0, -0.4, 0], [0.16, -0.56, 0.03], [0.24, -0.68, 0.04]], 0.035, { segments: 4, sides: 5 });
      for (const [x, y, z, size, color] of [[0, -0.92, 0, 0.78, "#6a9c45"], [-0.25, -0.76, 0.05, 0.46, "#4a7d45"], [0.27, -0.8, 0.02, 0.48, "#8dbb55"], [0.03, -0.78, 0.2, 0.5, "#8dbb55"]] as const) to.ball(color, [size, size * 0.8, size * 0.92], [x, y, z], { sides: 9 });
      /** They hang up. */
      for (const [x, y, z] of [[-0.2, -0.82, 0.32], [0.3, -0.98, 0.24], [0.02, -1.08, 0.33]] as const) to.ball("#cf3f34", [0.13, 0.13, 0.13], [x, y, z], { sides: 7 }).slab(DARK_WOOD, [0.015, 0.06, 0.015], [x, y - 0.08, z], { bare: true });
    }, [0, CEILING - 0.38, 0]);
    const apple = part((to) => { to.ball("#cf3f34", [0.13, 0.13, 0.13], [0, 0, 0], { sides: 7 }).slab(DARK_WOOD, [0.015, 0.06, 0.015], [0, -0.08, 0], { bare: true }); });
    const drops = Array.from({ length: 6 }, () => part((to) => { to.ball("#5ac8f0", [0.04, 0.08, 0.04], [0, 0, 0], { sides: 5, bare: true, lit: true }); }));
    return ({ since, time }) => {
      const drinks = held(since, 1, 4.6, 0.5);
      tree.scale.set(1 + 0.05 * drinks, 1 + 0.12 * drinks, 1 + 0.05 * drinks);
      tree.rotation.z = 0.02 * Math.sin(time * 1.1) + 0.05 * ringing(since - 1, 12, 1.5);
      for (const [i, drop] of drops.entries()) { const k = (since * 1.3 + i / 6) % 1; grown(drop, since > 0.2 && since < 2.4 ? 1 : 0); drop.position.set(Math.sin(i * 2.2) * 0.2, 0.3 + k * 1.3, 0.25 + Math.cos(i * 2.2) * 0.12); }
      const falls = share(since, 2.6, 3.3);
      /** Upwards, of course. */
      grown(apple, since > 2.6 && since < 4.8 ? 1 : 0);
      apple.position.set(-0.3 - 0.08 * falls, lerp(1.7, CEILING - 0.13, falls ** 2) - 0.12 * Math.abs(ringing(since - 3.3, 12, 4)), 0.36);
    };
  },
};

export const echoJar: Model = {
  use: { lasts: 4.6, peak: 1.3, doing: ["think", "worried"] },
  build: ({ part }) => {
    part((to) => {
      to.crate("#7a5038", [0.4, 0.42, 0.38], [0, 0.21, 0], { bevel: 0.03 }).slab("#5a3a2a", [0.41, 0.03, 0.39], [0, 0.3, 0], { bare: true }).slab("#5a3a2a", [0.41, 0.03, 0.39], [0, 0.12, 0], { bare: true })
        .turned("#c9b2e6", [[0, 0.42], [0.13, 0.42], [0.17, 0.52], [0.16, 0.7], [0.1, 0.78], [0.1, 0.83]], [0, 0, 0], { sides: 12 }).tube("#5b3a8a", [0.095, 0.095, 0.01], [0, 0.825, 0], { sides: 10, bare: true }).crate("#fbeed8", [0.17, 0.1, 0.015], [0, 0.6, 0.165], { bevel: 0.004, turn: [0.05, 0, 0] });
      for (let i = 0; i < 3; i++) to.ring("#6f4a9e", [0.014 + i * 0.013, 0.004, Math.PI * 0.8], [-0.02, 0.6, 0.175], { sides: 5, bare: true, turn: [0, 0, -1.2] });
    });
    const lid = part((to) => { to.tube(BRASS, [0.115, 0.115, 0.05], [0, 0.025, 0], { sides: 12 }).ball(BRASS, [0.05, 0.05, 0.05], [0, 0.07, 0], { sides: 6 }); }, [0, 0.83, 0]);
    /** Every time a little less sure of it. */
    const words = [0, 1, 2, 3].map((i) => part((to) => letters(to, "SOCK", i % 2 ? "#8a4fc7" : "#5b3a8a", 0.3, [0, 0, 0], { thick: 0.24, deep: 0.05 })));
    return ({ since }) => {
      const open = held(since, 0.2, 4.4, 0.25);
      lid.position.set(0.2 * open, 0.83 + 0.24 * Math.sin(Math.PI * Math.min(1, open)) + 0.1 * open, 0);
      lid.rotation.z = -1.1 * open;
      for (const [i, word] of words.entries()) {
        const k = share(since, 0.45 + i * 0.8, 1.85 + i * 0.8);
        grown(word, k > 0 && k < 1 && since < NEVER / 2 ? Math.sin(Math.PI * Math.sqrt(k)) * (1.15 - i * 0.26) : 0);
        const at: Triple = [Math.sin(i * 2.6) * 0.22 * k, 1.05 + k * 0.95, 0.12];
        word.position.set(...at);
        word.rotation.z = 0.12 * Math.sin(since * 5 + i);
      }
    };
  },
};

/** Metres of it for a metre of the town, and how tall a table it stands on. */
const [AS_SMALL, STANDS_AT] = [0.021, 0.62];
export const smallestTown: Model = {
  use: { lasts: 5, peak: 1.5, doing: ["look-down", "delighted"] },
  build: ({ part }) => {
    part((to) => {
      to.crate(WOOD, [1.62, 0.1, 1.06], [0, STANDS_AT, 0], { bevel: 0.025 }).slab("#8dbb55", [1.52, 0.02, 0.96], [0, STANDS_AT + 0.055, 0], { bare: true }).slab("#f0dcaa", [1.52, 0.02, 0.16], [0, STANDS_AT + 0.062, 0.12], { bare: true }).slab("#4fb0c4", [1.52, 0.02, 0.16], [0, STANDS_AT + 0.062, 0.4], { bare: true });
      for (const x of SIDES) for (const z of SIDES) to.crate(DARK_WOOD, [0.09, STANDS_AT - 0.04, 0.09], [x * 0.7, (STANDS_AT - 0.04) / 2, z * 0.42], { bevel: 0.015 });
      for (const { x, width, height, wall, roof } of LOTS) {
        const [w, h, left] = [width * AS_SMALL, height * AS_SMALL * 1.5, (x - LENGTH / 2) * AS_SMALL];
        to.slab(wall, [w, h, 0.09], [left, STANDS_AT + 0.06 + h / 2, -0.06]).sawn(roof, [[-w * 0.6, 0], [w * 0.6, 0], [0, w * 0.6]], 0.11, [left, STANDS_AT + 0.06 + h, -0.06]);
      }
    });
    /** This, in there, and in front of it whoever looks at it. */
    const smallest = part((to) => { to.crate(WOOD, [0.13, 0.05, 0.09], [0, 0.03, 0], { bevel: 0.01 }).slab("#8dbb55", [0.11, 0.012, 0.07], [0, 0.058, 0], { bare: true }).cone("#f4c62f", [0.022, 0.06, 7], [0.1, 0.03, 0.05], {}).ball("#f3c9a5", [0.036, 0.036, 0.036], [0.1, 0.075, 0.05], { sides: 6 }); }, [0.62, STANDS_AT + 0.06, -0.3]);
    const cloud = part((to) => { to.ball("#fffdf6", [0.2, 0.09, 0.11], [0, 0, 0], { sides: 7 }).ball("#fffdf6", [0.12, 0.1, 0.1], [0.03, 0.04, 0], { sides: 6 }); });
    /** It has found the way in here, too. */
    const hand = part((to) => { to.crate("#e8604f", [0.17, 0.17, 0.08], [0, 0.12, 0], { bevel: 0.03 }).crate("#fbeed8", [0.19, 0.07, 0.1], [0, 0.23, 0], { bevel: 0.015 }).ball("#e8604f", [0.06, 0.13, 0.06], [0.11, 0.12, 0], { sides: 7 }); for (let i = 0; i < 3; i++) to.ball("#e8604f", [0.055, 0.15, 0.07], [(i - 1) * 0.055, 0, 0], { sides: 7 }); });
    return ({ since, time }) => {
      const comes = held(since, 0.3, 4.4, 0.4);
      cloud.position.set(Math.sin(time * 0.17) * 0.6, STANDS_AT + 0.5 + 0.02 * Math.sin(time * 1.3), -0.06);
      grown(hand, comes);
      hand.position.set(0.2 * Math.sin(since * 2.2), STANDS_AT + 0.32 + 0.5 * (1 - comes) + 0.05 * Math.sin(since * 6), 0.1);
      smallest.position.y = STANDS_AT + 0.06 + 0.05 * comes * Math.max(0, Math.sin(since * 9));
    };
  },
};
