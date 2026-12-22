/** Six-block people with drawn faces. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import { COLORS } from "../../colors.ts";
import { scaled } from "../../design/block.ts";
import { bodyBlocks, headBlocks, headTopOf } from "../../design/costume.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import type { Physique, Role } from "../../pose.ts";
import type { Character, Mood } from "../../story-spec.ts";
import { addBlocks } from "./blocks.ts";
import { box, boxGeometry, canvasTexture, ink, INK, painted, toon } from "./kit.ts";

/** This look is modelled in its own units; the director works in smaller ones. */
export const UNITS = 3.05;

type Mouth = "line" | "smile" | "big" | "smirk" | "o" | "frown";
interface FaceDesign { readonly brow: readonly [inner: number, outer: number]; readonly mouth: Mouth; readonly eye: number; readonly heavyLids?: boolean; readonly drop?: "sweat" | "tear" }
const FACES: Record<Mood, FaceDesign> = {
  calm: { brow: [0, 0], mouth: "line", eye: 1 },
  happy: { brow: [-4, 0], mouth: "smile", eye: 1 },
  proud: { brow: [-10, -4], mouth: "smirk", eye: 1, heavyLids: true },
  sly: { brow: [6, -6], mouth: "smirk", eye: 0.9, heavyLids: true },
  delighted: { brow: [-8, -2], mouth: "big", eye: 1.05 },
  shocked: { brow: [-16, -16], mouth: "o", eye: 1.25 },
  worried: { brow: [-14, 8], mouth: "frown", eye: 1.05, drop: "sweat" },
  scared: { brow: [-20, 4], mouth: "o", eye: 1.3, drop: "sweat" },
  sad: { brow: [-14, 8], mouth: "frown", eye: 0.95, drop: "tear" },
  angry: { brow: [16, -8], mouth: "frown", eye: 0.95 },
  tired: { brow: [2, 4], mouth: "line", eye: 0.95, heavyLids: true },
};
interface FaceState { /** Behind the face, or nothing for a face worn by a living thing. */ readonly skin: string; readonly mood: Mood; readonly talking: boolean; readonly blinking: boolean; readonly gazeX: number; readonly gazeY: number }

const FACE = 256;
const drawFace = (g: CanvasRenderingContext2D, { skin, mood, talking, blinking, gazeX, gazeY }: FaceState) => {
  const { brow, mouth, eye, heavyLids, drop } = FACES[mood];
  const px = gazeX * 7;
  const py = gazeY * -9;
  if (skin) {
    g.fillStyle = skin;
    g.fillRect(0, 0, FACE, FACE);
  }
  g.fillStyle = g.strokeStyle = INK;
  g.lineCap = g.lineJoin = "round";
  const curve = (width: number, draw: () => void) => {
    g.lineWidth = width;
    g.beginPath();
    draw();
    g.stroke();
  };
  for (const [side, x] of [[1, 86], [-1, 170]] as const) {
    const y = 112;
    if (blinking) curve(9, () => { g.moveTo(x - 16, y + 4); g.quadraticCurveTo(x, y + 12, x + 16, y + 4); });
    else {
      g.beginPath();
      g.ellipse(x + px, y + py, 14 * eye, 21 * eye, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x + px - 4, y + py - 8, 4.5, 0, Math.PI * 2);
      g.fill();
      if (heavyLids) {
        if (skin) g.fillStyle = skin;
        else g.globalCompositeOperation = "destination-out";
        g.fillRect(x - 24, y + py - 30, 48, 20);
        g.globalCompositeOperation = "source-over";
        curve(6, () => { g.moveTo(x - 17, y + py - 10); g.lineTo(x + 17, y + py - 10); });
      }
      g.fillStyle = INK;
    }
    const inner = 72 + brow[0];
    const outer = 72 + brow[1];
    g.beginPath();
    g.moveTo(x - 22 * side, outer);
    g.lineTo(x + 18 * side, inner);
    g.lineTo(x + 18 * side, inner + 11);
    g.lineTo(x - 22 * side, outer + 11);
    g.fill();
  }
  const y = 178;
  const drawMouth: Record<Mouth | "talk", () => void> = {
    line: () => curve(9, () => { g.moveTo(104, y); g.lineTo(152, y); }),
    smile: () => curve(9, () => { g.moveTo(96, y - 6); g.quadraticCurveTo(128, y + 22, 160, y - 6); }),
    smirk: () => curve(9, () => { g.moveTo(100, y + 2); g.quadraticCurveTo(140, y + 10, 162, y - 12); }),
    frown: () => curve(9, () => { g.moveTo(100, y + 10); g.quadraticCurveTo(128, y - 10, 156, y + 10); }),
    o: () => { g.beginPath(); g.ellipse(128, y + 4, 16, 22, 0, 0, Math.PI * 2); g.fill(); },
    big: () => {
      g.beginPath();
      g.moveTo(90, y - 14);
      g.lineTo(166, y - 14);
      g.quadraticCurveTo(164, y + 30, 128, y + 32);
      g.quadraticCurveTo(92, y + 30, 90, y - 14);
      g.fill();
      g.fillStyle = "#ffffff";
      g.fillRect(98, y - 10, 60, 10);
    },
    talk: () => {
      g.beginPath();
      g.ellipse(128, y + 2, 20, 17, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#c8495a";
      g.beginPath();
      g.ellipse(128, y + 10, 11, 6, 0, 0, Math.PI * 2);
      g.fill();
    },
  };
  drawMouth[talking ? "talk" : mouth]();
  if (drop) {
    const [dx, dy] = drop === "sweat" ? [222, 62] : [66, 138];
    g.fillStyle = "#7cc7ff";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(dx, dy);
    g.quadraticCurveTo(dx + 16, dy + 32, dx, dy + 38);
    g.quadraticCurveTo(dx - 16, dy + 32, dx, dy);
    g.fill();
    g.stroke();
  }
};
const faces = new Map<string, THREE.Texture>();
const faceTexture = (state: FaceState) => {
  const key = Object.values(state).join("|");
  let texture = faces.get(key);
  if (!texture) faces.set(key, (texture = canvasTexture(FACE, FACE, (g) => drawFace(g, state))));
  return texture;
};

const HEAD = 1.25;
const HIP = 2;
export const BLOCKY_PHYSIQUE: Physique = {
  hip: HIP / UNITS, neck: 4 / UNITS, headWidth: HEAD / UNITS, headHeight: HEAD / UNITS, shoulder: 2 / UNITS,
  armJoint: [1.5 / UNITS, 3.9 / UNITS], armLength: 1.95 / UNITS, highestReach: 1.15, headGrowth: 0.85, crownOf: headTopOf,
};
/** Arms hang a hair closer than the shared rest pose. */
const ARM_REST = 0.06;

export class Figure {
  readonly root = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly arms: readonly [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  private readonly legs: readonly [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  private readonly face: THREE.MeshToonMaterial | THREE.MeshBasicMaterial;
  private readonly faceSkin: string;

  constructor({ character, build, alive }: Role) {
    const [skin, top, pants] = [COLORS[character.skin], COLORS[character.top], COLORS[character.legs]];
    this.faceSkin = alive ? "" : skin;
    this.face = alive ? new THREE.MeshBasicMaterial({ transparent: true }) : painted();
    this.root.rotation.order = "YZX";
    this.root.add(...this.legs, ...this.arms, this.head);
    this.legs.forEach((leg, i) => {
      leg.position.set(i ? 0.5 : -0.5, HIP, 0);
      box(leg, alive ? 0.6 : 0.98, HIP, alive ? 0.6 : 1, pants, 0, -HIP / 2, 0);
    });
    const [armX, armY] = build.armJoint;
    this.arms.forEach((arm, i) => {
      arm.position.set((i ? armX : -armX) * UNITS, armY * UNITS, 0);
      arm.rotation.order = "ZXY";
      box(arm, alive ? 0.6 : 0.98, 2, alive ? 0.6 : 1, top, 0, -0.9, 0);
      box(arm, alive ? 0.61 : 0.99, 0.5, alive ? 0.61 : 1.01, skin, 0, -1.68, 0, false);
    });
    if (alive) this.bringToLife(alive);
    else this.dress(character, skin, top);
  }

  private dress(character: Character, skin: string, top: string) {
    const torso = new THREE.Group();
    torso.position.y = HIP;
    box(torso, 2, 2, 1, top, 0, 1, 0);
    addBlocks(torso, scaled(bodyBlocks(character), 2, 2, 1));
    this.head.position.y = 4;
    const side = toon(skin);
    const skull = new THREE.Mesh(boxGeometry(HEAD, HEAD, HEAD), [side, side, side, side, this.face, side]);
    skull.position.y = HEAD / 2;
    skull.castShadow = true;
    this.head.add(ink(skull, HEAD, HEAD, HEAD, 0.04));
    addBlocks(this.head, scaled(headBlocks(character), HEAD));
    this.root.add(torso);
  }

  private bringToLife(design: ThingDesign) {
    this.head.position.y = HIP;
    addBlocks(this.head, scaled(design.blocks, UNITS));
    const { x, y, z, size } = faceSpotOf(design);
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(size * UNITS, size * UNITS), this.face);
    mask.position.set(x * UNITS, y * UNITS, z * UNITS + 0.05);
    this.head.add(mask);
  }

  perform({ pose, mood }: Performer) {
    this.root.position.set(pose.x * UNITS, pose.y * UNITS, pose.z * UNITS);
    this.root.rotation.set(pose.lean, pose.yaw, pose.roll);
    this.root.scale.setScalar(pose.size);
    this.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll, "YXZ");
    this.head.scale.setScalar(pose.headScale);
    this.arms.forEach((arm, i) => {
      const [swing, lift] = i ? pose.rightArm : pose.leftArm;
      arm.rotation.set(-Math.min(BLOCKY_PHYSIQUE.highestReach, swing), 0, (i ? 1 : -1) * (lift - ARM_REST));
    });
    this.legs.forEach((leg, i) => { leg.rotation.x = -pose.legs[i]!; });
    const { mouthOpen, eyeOpen, gaze } = pose.expression;
    this.face.map = faceTexture({ skin: this.faceSkin, mood, talking: mouthOpen > 0.45, blinking: eyeOpen < 0.1, gazeX: Math.round(gaze[0]), gazeY: Math.round(gaze[1]) });
    return this.root;
  }
}
