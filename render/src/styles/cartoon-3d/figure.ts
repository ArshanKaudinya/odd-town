/** A character as a drawing standing in the set. Living things keep their solid body and get a drawn face, arms and legs. */
import * as THREE from "three";
import { COLORS } from "../../colors.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { clamp, type Vec3 } from "../../geometry.ts";
import { headTransform, type Role } from "../../pose.ts";
import { BODY_INK, coversChin, drawBody, HEAD_WIDTH, topColor } from "./body.ts";
import { Card } from "./card.ts";
import { drawFace, faceSpot, lineOnThing } from "./face.ts";
import { drawHead, skinTone } from "./head.ts";
import { drawArm, drawLegs, limbColor, type ArmColors } from "./limbs.ts";
import { Model } from "./model.ts";
import { nuanceOf } from "./nuance.ts";
import { Pen } from "./pen.ts";
import { bearingAt, skeletonOf, type Arm } from "./skeleton.ts";

const HEAD_INK = 0.034;
/** Seen from further round than this, a face is hidden. */
const BEHIND = -0.2;
/** Things can be round, so their arms start under the surface. */
const TUCKED = 0.22;
const GLOVE = "#fffaf0";

const softCircle = (() => {
  let texture: THREE.CanvasTexture | undefined;
  return () => {
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const g = canvas.getContext("2d")!;
      const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, "rgba(36,18,52,1)");
      fade.addColorStop(0.45, "rgba(36,18,52,0.85)");
      fade.addColorStop(1, "rgba(36,18,52,0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, 128, 128);
      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
    }
    return texture;
  };
})();
/** The dark patch that plants someone on the floor; it fades as they leave it. */
class Footprint {
  readonly mesh: THREE.Mesh;
  private readonly material = new THREE.MeshBasicMaterial({ map: softCircle(), transparent: true, depthWrite: false });
  constructor() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = -1;
  }
  show(x: number, height: number, z: number, width: number) {
    const near = clamp(1 - Math.max(0, height) / 1.6);
    this.mesh.position.set(x, 0.016, z);
    this.mesh.scale.set(width * (0.7 + 0.3 * near), width * 0.55, 1);
    this.material.opacity = 0.62 * near;
    return this.mesh;
  }
}

/** A face on a living thing: a clear sticker that moves with its body. */
class FaceSticker {
  readonly mesh: THREE.Mesh;
  private static readonly SIZE = 384;
  /** The part of a head, in head widths, that holds a face. */
  private static readonly SPAN = 0.72;
  private readonly canvas = document.createElement("canvas");
  private readonly texture: THREE.CanvasTexture;
  private readonly color: string;
  constructor(design: ThingDesign) {
    const { x, y, z, size, color } = faceSpotOf(design);
    this.color = color;
    this.canvas.width = this.canvas.height = FaceSticker.SIZE;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.1, size * 1.1), new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false }));
    this.mesh.position.set(x, y, z + 0.03);
  }
  draw(performer: Performer) {
    const g = this.canvas.getContext("2d")!;
    const scale = FaceSticker.SIZE / FaceSticker.SPAN;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, FaceSticker.SIZE, FaceSticker.SIZE);
    g.setTransform(scale, 0, 0, -scale, FaceSticker.SIZE / 2, FaceSticker.SIZE / 2 + 0.38 * scale);
    drawFace(new Pen(g), { nuance: nuanceOf(performer), expression: performer.pose.expression, skin: this.color, ink: lineOnThing(this.color), spot: faceSpot(0, 0, 1) });
    this.texture.needsUpdate = true;
  }
}
interface Alive { readonly design: ThingDesign; readonly body: Model; readonly face: FaceSticker; readonly front: Card }

export class Figure {
  private readonly role: Role;
  private readonly card = new Card();
  private readonly footprint = new Footprint();
  private readonly alive: Alive | undefined;
  constructor(role: Role) {
    this.role = role;
    if (role.alive) {
      const [body, face] = [new Model(role.alive), new FaceSticker(role.alive)];
      body.root.add(face.mesh);
      this.alive = { design: role.alive, body, face, front: new Card() };
    }
  }

  perform(performer: Performer, lens: THREE.PerspectiveCamera): THREE.Object3D[] {
    const { pose } = performer;
    const { build, character } = this.role;
    const nuance = nuanceOf(performer);
    const feet: Vec3 = [pose.x, pose.y, pose.z];
    const angle = pose.yaw - Card.angleTo(lens, feet);
    const bearing = bearingAt(angle, pose.yaw);
    const skeleton = skeletonOf(lens, { build, pose, nuance, bearing, solid: this.alive && { tucked: TUCKED } });
    const { area, advance, arms, legs, head } = skeleton;
    const drawn = (draw: (pen: Pen) => void) => (pen: Pen) => pen.within([0, 0], 0, pose.size, () => { pen.ink = BODY_INK; draw(pen); });
    const shadow = this.footprint.show(pose.x, pose.y, pose.z, pose.size * (this.alive ? this.alive.design.width * 1.1 : 0.72));
    const colors: ArmColors = { sleeve: limbColor(topColor(character)), hand: this.alive ? GLOVE : skinTone(character.skin, character.species) };
    const reach = (pen: Pen) => (arm: Arm) => drawArm(pen, arm, nuance.hands[arm.side < 0 ? 0 : 1], colors, bearing);

    if (this.alive) {
      const { design, body, face, front } = this.alive;
      const near = arms.filter((arm) => arm.towardsViewer);
      const distance = Math.hypot(lens.position.x - feet[0], lens.position.z - feet[2]);
      face.draw(performer);
      return [
        shadow,
        this.card.show(lens, feet, area, advance, drawn((pen) => { drawLegs(pen, legs, bearing, COLORS[character.legs]); for (const arm of arms) if (!arm.towardsViewer) reach(pen)(arm); })),
        body.show({ at: headTransform(build, pose), broken: 0 }),
        near.length ? front.show(lens, feet, area, Math.min(0.6, ((design.depth / 2) * pose.size + 0.04) / distance), drawn((pen) => near.forEach(reach(pen)))) : undefined,
      ].filter((part) => part !== undefined);
    }

    const looking = angle + pose.headYaw;
    const drawPerson = (pen: Pen) => {
      const drawnHead = () => pen.within(head.at, head.turn, [head.scale[0] * HEAD_WIDTH, head.scale[1] * HEAD_WIDTH], () => {
        pen.ink = HEAD_INK;
        drawHead(pen, { character, nuance, expression: pose.expression, turn: Math.sin(looking), pitch: pose.headPitch, side: bearing.side, fromBehind: Math.cos(looking) < BEHIND });
        pen.ink = BODY_INK;
      });
      const reaching = () => { for (const arm of arms) if (arm.towardsViewer) reach(pen)(arm); };
      drawLegs(pen, legs, bearing, COLORS[character.legs]);
      drawBody(pen, character, bearing, skeleton, nuance.wag, reach(pen));
      for (const draw of coversChin(skeleton) ? [drawnHead, reaching] : [reaching, drawnHead]) draw();
    };
    return [shadow, this.card.show(lens, feet, area, advance, drawn(drawPerson))].filter((part) => part !== undefined);
  }
}
