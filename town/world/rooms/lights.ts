/** Whatever shines. Switched on, it makes it evening. */
import { COLORS } from "../../drawing/colors.ts";
import { lerp, smooth } from "../../drawing/geometry.ts";
import type { Triple } from "../carving.ts";
import { BRASS, DARK_WOOD, IRON, WOOD } from "../houses.ts";
import { eased, FLAT, grown, HALF_DEEP, HALF_WIDE, held, letters, ringing, SIDES, type Model } from "./craft.ts";

/** On when it is off, and when it is on as well. Only the room takes any notice of the switch. */
export const floorLamp: Model = {
  use: { lasts: 1, peak: 1, isSwitch: true, doing: ["shrug", "calm"] },
  light: { at: [0, 1.35, 0.25], color: "#ffc46b", strength: 4.5, isAlwaysOn: true },
  build: ({ part }) => {
    part((to) => { to.turned(IRON, [[0.2, 0], [0.19, 0.05], [0.04, 0.08]], [0, 0, 0], { sides: 12 }).bent(IRON, [[0, 0.05, 0], [-0.05, 0.5, 0], [0.05, 1, 0], [0, 1.4, 0]], 0.025, { segments: 9, sides: 5 }); });
    const shade = part((to) => { to.tube("#ffd76b", [0.13, 0.25, 0.32], [0, 0, 0], { sides: 14, lit: true }).tube("#e88132", [0.252, 0.262, 0.045], [0, -0.14, 0], { sides: 14, bare: true, lit: true }).ball(BRASS, [0.06, 0.06, 0.06], [0, 0.19, 0], { sides: 6 }); }, [0, 1.5, 0]);
    const cord = part((to) => { to.tube(COLORS.cream, [0.008, 0.008, 0.26], [0, -0.13, 0], { sides: 4, bare: true }).ball("#cf3f34", [0.055, 0.075, 0.055], [0, -0.29, 0], { sides: 6 }); }, [0.13, 1.38, 0.1]);
    return ({ since }) => {
      cord.position.y = 1.38 - 0.12 * held(since, 0, 0.35, 0.12);
      cord.rotation.z = ringing(since - 0.3, 9, 1.4) * 0.5;
      shade.rotation.z = ringing(since - 0.3, 11, 2.5) * 0.12;
    };
  },
};

export const moonLamp: Model = {
  use: { lasts: 1.6, peak: 1.6, isSwitch: true, doing: ["look-up", "delighted"] },
  light: { at: [0, 1, 0.75], color: "#e9ecc4", strength: 4.5 },
  build: ({ part }) => {
    part((to) => {
      to.turned(DARK_WOOD, [[0.3, 0], [0.28, 0.06], [0.07, 0.1], [0.06, 0.26], [0.17, 0.32], [0, 0.33]], [0, 0, 0], { sides: 12 });
      /** The wrong pair. */
      for (const x of SIDES) to.ball("#ea6f92", [0.13, 0.1, 0.25], [x * 0.12 + 0.1, 0.05, 0.37 + x * 0.04], { sides: 8, turn: [0, x * 0.25, 0] }).ball(COLORS.white, [0.08, 0.07, 0.07], [x * 0.12 + 0.1 + x * 0.02, 0.1, 0.45 + x * 0.04], { sides: 6 });
    });
    const moon = part((to) => {
      to.ball("#fff3b8", [0.8, 0.8, 0.8], [0, 0, 0], { sides: 20, lit: true });
      for (const [x, y, size] of [[0.2, 0.2, 0.13], [0.26, -0.12, 0.1], [-0.02, -0.25, 0.08], [-0.24, 0.12, 0.09]] as const) to.ball("#ead99a", [size, size, 0.02], [x, y, Math.sqrt(0.16 - x * x - y * y) - 0.004], { sides: 9, bare: true, lit: true, turn: [-y * 2.4, x * 2.4, 0] });
    }, [0, 0.72, 0]);
    const face = part((to) => { for (const x of SIDES) to.ring("#8a6a3a", [0.055, 0.012, Math.PI], [x * 0.11, 0.05, 0.39], { sides: 7, bare: true, lit: true }); to.ring("#8a6a3a", [0.07, 0.014, Math.PI], [0, -0.06, 0.395], { sides: 8, bare: true, lit: true, turn: [0, 0, Math.PI] }); }, [0, 0, 0], moon);
    /** What is not lit of it. It hides the moon as far as it lies over it. */
    const dark = part((to) => { to.ball("#3f4c78", [0.84, 0.84, 0.84], [0, 0, 0], { sides: 20 }); }, [0, 0, 0], moon);
    return ({ since, isOn, time }) => {
      const full = isOn ? eased(since, 0, 1.5) : 1 - eased(since, 0, 0.6);
      dark.position.set(lerp(-0.13, -0.62, full), 0, lerp(0.04, -0.4, full));
      dark.scale.setScalar(Math.max(1e-3, 1 - 0.75 * full));
      dark.visible = full < 0.97;
      face.visible = full > 0.7;
      moon.position.y = 0.72 + 0.05 * full + 0.02 * full * Math.sin(time * 1.4);
      moon.rotation.z = 0.06 * full * Math.sin(time * 0.9);
    };
  },
};

const BALL_AT = 2.25;
const SPOTS = ["#ff5a7a", "#ffd23f", "#5ad1ff", "#7ee06a", "#c78bff"] as const;
export const discoBall: Model = {
  use: { lasts: 1, peak: 1, isSwitch: true, doing: ["dance", "delighted"] },
  light: { at: [0, BALL_AT, 0], color: "#e3b3ff", strength: 5 },
  build: ({ part, home, room }) => {
    const ball = part((to) => {
      to.ball("#cfd6e6", [0.52, 0.52, 0.52], [0, 0, 0], { sides: 14 }).tube(BRASS, [0.05, 0.07, 0.07], [0, 0.28, 0], { sides: 8 });
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
        const [up, around] = [(row - 2) * 0.48, ((i + (row % 2) / 2) * Math.PI * 2) / 9];
        to.within([0, 0, 0], [-up, around, 0]).slab(SPOTS[(i * 2 + row) % SPOTS.length]!, [0.085, 0.085, 0.012], [0, 0, 0.256], { bare: true, lit: (i + row) % 2 === 0 });
      }
    }, [0, BALL_AT, 0]);
    /** Its string goes up and then stops. */
    part((to) => { to.tube(IRON, [0.01, 0.01, 0.24], [0, BALL_AT + 0.43, 0], { sides: 4 }); });
    /** Where it hangs, for whoever wants to walk there. */
    const mark = part((to) => { for (const x of SIDES) to.slab("#f4c62f", [0.3, 0.008, 0.05], [0, 0.006, 0], { bare: true, turn: [0, (x * Math.PI) / 4, 0] }); });
    const spots = Array.from({ length: 15 }, (_, i) => part((to) => { to.tube(SPOTS[i % SPOTS.length]!, [0.15, 0.15, 0.004], [0, 0, 0], { sides: 12, bare: true, lit: true, turn: [Math.PI / 2, 0, 0] }); }, [0, 0, 0], room));
    return ({ time, isOn, since }) => {
      ball.rotation.y = isOn ? time * 0.9 : 0;
      mark.visible = !isOn;
      const on = isOn ? eased(since, 0, 0.4) : 0;
      for (const [i, spot] of spots.entries()) {
        const [angle, steep] = [i * 2.4 + time * 0.55, 0.42 + (i % 5) * 0.24];
        const [dx, dy, dz] = [Math.sin(angle) * Math.cos(steep), -Math.sin(steep), Math.cos(angle) * Math.cos(steep)];
        const { x, z } = home.position;
        /** To the floor, to a side wall and to the back wall, whichever comes first. */
        const [down, across, back] = [-BALL_AT / dy, (HALF_WIDE - Math.sign(dx) * x) / Math.abs(dx), dz < 0 ? (-HALF_DEEP - z) / dz : Infinity];
        const far = Math.min(down, across, back);
        const until = z + dz * far;
        grown(spot, until > HALF_DEEP ? 0 : on * Math.min(1.5, 0.45 + far * 0.24));
        spot.position.set(x + dx * far, BALL_AT + dy * far, until);
        const isDown = far === down;
        spot.position.x -= !isDown && far === across ? Math.sign(dx) * 0.02 : 0;
        spot.position.z += far === back ? 0.02 : 0;
        spot.position.y += isDown ? 0.022 : 0;
        spot.rotation.set(isDown ? FLAT[0] : 0, !isDown && far === across ? (-Math.sign(dx) * Math.PI) / 2 : 0, 0);
      }
    };
  },
};

const SOCK: readonly Triple[] = [[-0.16, 0.42, 0], [-0.16, 0, 0], [-0.17, -0.12, 0], [-0.04, -0.24, 0], [0.2, -0.25, 0], [0.3, -0.16, 0], [0.26, -0.05, 0], [0.12, -0.01, 0], [0.09, 0.08, 0], [0.09, 0.42, 0], [-0.16, 0.42, 0]];
export const neonSock: Model = {
  use: { lasts: 1.2, peak: 1.2, isSwitch: true, doing: ["present", "proud"] },
  light: { at: [0, 1.7, 0.7], color: "#ff6fb0", strength: 5 },
  build: ({ part }) => {
    part((to) => { to.crate("#36363f", [0.92, 1.12, 0.06], [0, 1.75, 0.03], { bevel: 0.02 }); });
    const sock = part((to) => { to.bent("#ff5fae", SOCK, 0.028, { segments: 34, sides: 5, lit: true, bare: true }); }, [-0.03, 1.86, 0.1]);
    const stripes = part((to) => { for (const y of [0.32, 0.22]) to.slab("#5ae0ff", [0.2, 0.035, 0.035], [-0.035, y, 0], { lit: true, bare: true }); to.bent("#5ae0ff", [[-0.15, -0.06, 0], [-0.06, -0.08, 0], [-0.04, -0.22, 0]], 0.018, { segments: 5, sides: 4, lit: true, bare: true }); }, [-0.03, 1.86, 0.1]);
    const open = part((to) => letters(to, "OPEN", "#ffe44d", 0.15, [0, 1.37, 0.09], { lit: true, thick: 0.17, deep: 0.03 }));
    return ({ since, isOn, time }) => {
      /** It takes a while to make up its mind. */
      const flickers = since < 1.1 && Math.sin(since * 47) + Math.sin(since * 29) < 0.1;
      const level = isOn && !flickers ? 1 : 0.27;
      sock.tint.setScalar(level);
      stripes.tint.setScalar(isOn && since > 1.3 && Math.sin(time * 5) < -0.2 ? 0.4 : level);
      open.tint.setScalar(isOn && since > 1.3 && time % 7 < 0.15 ? 0.3 : level);
    };
  },
};

const FLIES = 9;
export const fireflyJar: Model = {
  use: { lasts: 2, peak: 2, isSwitch: true, doing: ["wave", "calm"] },
  light: { at: [0, 0.95, 0.5], color: "#d9f27a", strength: 3 },
  build: ({ part, room, home }) => {
    part((to) => {
      to.turned(WOOD, [[0.21, 0], [0.18, 0.08], [0.18, 0.4], [0.2, 0.45], [0, 0.46]], [0, 0, 0], { sides: 10 }).tube("#d3a56e", [0.15, 0.15, 0.01], [0, 0.462, 0], { sides: 10, bare: true })
        .turned("#a9dbe2", [[0, 0.47], [0.13, 0.47], [0.15, 0.52], [0.15, 0.76], [0.11, 0.83], [0.11, 0.87]], [0, 0, 0], { sides: 12 }).tube("#dff5f2", [0.105, 0.105, 0.01], [0, 0.865, 0], { sides: 12, bare: true }).slab("#f2fffd", [0.02, 0.22, 0.01], [-0.07, 0.64, 0.135], { bare: true, turn: [0, -0.45, 0] })
        .bent("#5f9e3d", [[0.02, 0.48, 0.12], [0, 0.6, 0.145], [0.05, 0.68, 0.148]], 0.012, { segments: 5, sides: 4, bare: true });
    });
    /** They kept it. */
    const lid = part((to) => { to.tube("#cf3f34", [0.13, 0.13, 0.05], [0, 0, 0], { sides: 12 }); }, [0, 1.2, 0], room);
    const flies = Array.from({ length: FLIES }, () => part((to) => { to.ball("#f3ff8a", [0.062, 0.062, 0.062], [0, 0, 0], { sides: 7, lit: true, bare: true }); }, [0, 0, 0], room));
    return ({ since, isOn, time }) => {
      const out = isOn ? smooth(since / 2) : 1 - smooth(since / 1.4);
      const { x, z } = home.position;
      const wander = (i: number): Triple => [Math.sin(time * (0.21 + i * 0.017) + i * 2.1) * 2.9, 1.35 + 0.75 * Math.sin(time * (0.33 + i * 0.02) + i * 1.3), Math.cos(time * (0.18 + i * 0.013) + i * 2.9) * 1.8];
      const [lx, ly, lz] = wander(0);
      lid.position.set(lerp(x + 0.02, lx, out), lerp(1.08 + 0.03 * Math.sin(time * 2), ly, out), lerp(z, lz, out));
      lid.rotation.set(0.12 * Math.sin(time * 1.7), 0, 0.15 * Math.sin(time * 2.1));
      for (const [i, fly] of flies.entries()) {
        /** Three of them carry it. */
        const carries = i < 3;
        const [fx, fy, fz] = carries ? [lx + Math.sin(i * 2.1 + 0.5) * 0.15, ly + 0.05, lz + Math.cos(i * 2.1 + 0.5) * 0.15] : wander(i);
        const round = time * (0.9 + i * 0.1) + i * 1.7;
        const inside: Triple = carries ? [x + 0.02 + Math.sin(i * 2.1 + 0.5) * 0.15, 1.13 + 0.03 * Math.sin(time * 2), z + Math.cos(i * 2.1 + 0.5) * 0.15] : [x + Math.sin(round) * 0.13, 0.65 + 0.1 * Math.sin(round * 1.3), z + 0.16 + 0.03 * Math.cos(round)];
        fly.position.set(lerp(inside[0], fx, out), lerp(inside[1], fy, out), lerp(inside[2], fz, out));
        fly.tint.setScalar(0.72 + 0.28 * Math.sin(time * 3 + i * 1.9));
      }
    };
  },
};
