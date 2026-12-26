/** All the furniture of a room, drawn in one go. Pieces come and go, and what one is made of is kept for the next of its kind. */
import * as THREE from "three";
import { Carving, type Triple } from "../carving.ts";
import { isInk } from "../outdoors.ts";
import { lamplight, Solids } from "../solids.ts";
import { Piece as Part } from "../workshop.ts";

/** What light falls on, what has a colour of its own, and the lines round both. */
type Kind = "paint" | "shine" | "ink";
const NEEDS: Readonly<Record<Kind, readonly string[]>> = { paint: ["position", "normal", "color"], shine: ["position", "color"], ink: ["position", "normal"] };
const KINDS = Object.keys(NEEDS) as Kind[];
/** For the first so many corners and parts. There is more room as soon as it is needed. */
const [CORNERS, PARTS] = [24_000, 128];
const PICKED = { ink: "#FF7DAF", width: 5 } as const;
const [WHITE, NOT_PICKED] = [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0)];

/** The same paint and ink as everything else, without the weather. */
export const plainMaterials = () => {
  const [solid, line] = new Solids().box("#fff", [1, 1, 1], [0, 0, 0]).done().children as [THREE.Mesh, THREE.Mesh];
  return { paint: (solid.material as THREE.MeshToonMaterial).clone(), ink: line.material as THREE.ShaderMaterial };
};
/** The colour of a part in this one is how much it is picked, from 0 to 1. */
const inkForMany = ({ uniforms: { ink, width, scale } }: THREE.ShaderMaterial) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { ink: ink!, width: width!, scale: scale!, pickedInk: { value: new THREE.Color(PICKED.ink) }, pickedWidth: { value: PICKED.width } },
  vertexShader: `uniform vec3 ink, pickedInk; uniform float width, pickedWidth, scale; varying vec3 vInk;
#include <batching_pars_vertex>
void main() {
#include <batching_vertex>
float isPicked = getBatchingColor(getIndirectIndex(gl_DrawID)).r; vInk = mix(ink, pickedInk, isPicked);
mat4 at = modelViewMatrix * batchingMatrix; vec4 p = at * vec4(position, 1.); p.xyz += normalize(mat3(at) * normal) * mix(width, pickedWidth, isPicked) * scale * clamp(-p.z, 2., 70.); gl_Position = projectionMatrix * p; }`,
  fragmentShader: "varying vec3 vInk; void main() { gl_FragColor = vec4(vInk, 1.);\n#include <colorspace_fragment>\n}",
});

interface Drawn { readonly kind: Kind; readonly id: number }
interface Shown { readonly drawn: readonly Drawn[]; readonly last: THREE.Matrix4; readonly lastTint: THREE.Color }
/** One solid of each kind, by its number in the mesh, and how much room all of it takes. */
interface Laid { readonly shapes: readonly { readonly kind: Kind; readonly shape: number }[]; readonly extent: THREE.Box3 }
const isSeen = (one: THREE.Object3D | null): boolean => !one || (one.visible && isSeen(one.parent));

export const createShowroom = () => {
  const root = new THREE.Group();
  const { paint, ink } = plainMaterials();
  const materials: Record<Kind, THREE.Material> = { paint, shine: lamplight.clone(), ink: inkForMany(ink) };
  const meshes = Object.fromEntries(KINDS.map((kind) => { const mesh = new THREE.BatchedMesh(PARTS, CORNERS, CORNERS, materials[kind]); mesh.frustumCulled = mesh.sortObjects = false; root.add(mesh); return [kind, mesh]; })) as Record<Kind, THREE.BatchedMesh>;
  meshes.paint.castShadow = meshes.paint.receiveShadow = true;
  const [laid, shown] = [new Map<string, Laid>(), new Map<Part, Shown>()];
  const used = Object.fromEntries(KINDS.map((kind) => [kind, { corners: 0, index: 0, room: CORNERS }])) as Record<Kind, { corners: number; index: number; room: number }>;

  const keep = (kind: Kind, geometry: THREE.BufferGeometry) => {
    for (const name of Object.keys(geometry.attributes)) if (!NEEDS[kind].includes(name)) geometry.deleteAttribute(name);
    const [mesh, mine] = [meshes[kind], used[kind]];
    mine.corners += geometry.getAttribute("position").count;
    mine.index += geometry.index!.count;
    const needed = Math.max(mine.corners, mine.index);
    if (needed > mine.room) mesh.setGeometrySize((mine.room = needed * 2), mine.room);
    const shape = mesh.addGeometry(geometry);
    geometry.dispose();
    return { kind, shape };
  };
  const layOnce = (key: string, lay: (to: Carving) => void): Laid => {
    let one = laid.get(key);
    if (one) return one;
    const to = Carving.start();
    lay(to);
    const all = to.done().children as THREE.Mesh[];
    const extent = new THREE.Box3();
    for (const { geometry } of all) { geometry.computeBoundingBox(); extent.union(geometry.boundingBox!); }
    one = { extent, shapes: all.map(({ material, geometry }) => keep(isInk(material) ? "ink" : material === lamplight ? "shine" : "paint", geometry)) };
    laid.set(key, one);
    return one;
  };
  const drawnAs = ({ kind, shape }: Laid["shapes"][number]): Drawn => {
    const mesh = meshes[kind];
    if (mesh.instanceCount >= mesh.maxInstanceCount) mesh.setInstanceCount(mesh.maxInstanceCount * 2);
    const id = mesh.addInstance(shape);
    if (kind !== "paint") mesh.setColorAt(id, kind === "ink" ? NOT_PICKED : WHITE);
    return { kind, id };
  };
  return {
    root,
    /** `key` tells what is laid. Whoever asks for the same one again gets the same solids. */
    part: (key: string, lay: (to: Carving) => void, [x, y, z]: Triple, parent: THREE.Object3D): Part => {
      const part = new Part();
      part.position.set(x, y, z);
      parent.add(part);
      const { shapes, extent } = layOnce(key, lay);
      part.userData.extent = extent;
      shown.set(part, { drawn: shapes.map(drawnAs), last: new THREE.Matrix4().makeScale(0, 0, 0), lastTint: WHITE.clone() });
      return part;
    },
    remove: (parts: readonly Part[]) => { for (const part of parts) { for (const { kind, id } of shown.get(part)?.drawn ?? []) meshes[kind].deleteInstance(id); shown.delete(part); part.removeFromParent(); } },
    pick: (parts: readonly Part[], isPicked: boolean) => { for (const part of parts) for (const { kind, id } of shown.get(part)?.drawn ?? []) if (kind === "ink") meshes.ink.setColorAt(id, isPicked ? WHITE : NOT_PICKED); },
    /** Shows every part where it is by now. */
    settle: () => {
      /** Without a single instance there are no colours yet, which the ink asks for. */
      for (const kind of KINDS) meshes[kind].visible = meshes[kind].instanceCount > 0;
      for (const [part, { drawn, last, lastTint }] of shown) {
        const seen = isSeen(part);
        for (const { kind, id } of drawn) meshes[kind].setVisibleAt(id, seen);
        if (!seen) continue;
        if (!last.equals(part.matrixWorld)) { last.copy(part.matrixWorld); for (const { kind, id } of drawn) meshes[kind].setMatrixAt(id, last); }
        if (!lastTint.equals(part.tint)) { lastTint.copy(part.tint); for (const { kind, id } of drawn) if (kind === "shine") meshes.shine.setColorAt(id, lastTint); }
      }
    },
    close: () => { root.removeFromParent(); for (const kind of KINDS) { meshes[kind].dispose(); materials[kind].dispose(); } },
  };
};
export type Showroom = ReturnType<typeof createShowroom>;
