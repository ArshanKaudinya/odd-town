/** Solids of many kinds, each of which moves by itself, and yet all are drawn in one go. */
import * as THREE from "three";
import { dusk } from "./ambience.ts";
import { Carving, type Pair, type Triple } from "./carving.ts";
import { isInk, PALES, receding, THINS } from "./outdoors.ts";
import { createPosters, edgesOf, WHITE_SPOT, type Poster } from "./posters.ts";
import { highlight } from "./solids.ts";

/** Something that moves by itself. `tint` is what the colour of all that shines in it is multiplied by. */
export class Piece extends THREE.Object3D { readonly tint = new THREE.Color(1, 1, 1); }

/** What light falls on, what has a colour of its own whatever the hour, the lines round both, and light that lies on the ground. */
type Kind = "paint" | "shine" | "ink" | "glow";
const NEEDS: Readonly<Record<Kind, readonly string[]>> = { paint: ["position", "normal", "color"], shine: ["position", "color", "uv"], ink: ["position", "normal"], glow: ["position", "uv"] };
interface Model { readonly kind: Kind; readonly geometry: THREE.BufferGeometry; readonly pieces: readonly Piece[] }

/** The same paint as everything outdoors has, in as many places as there are pieces. */
const paintFor = (outdoors: THREE.MeshToonMaterial) => {
  const paint = outdoors.clone();
  paint.onBeforeCompile = (shader, renderer) => {
    outdoors.onBeforeCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace("vOutdoors =", "standing = modelMatrix * batchingMatrix;\nvOutdoors =");
  };
  return paint;
};
/** The colour of a piece in this one is how much it is picked, from 0 to 1. */
const inkFor = ({ uniforms: plain }: THREE.ShaderMaterial, { uniforms: picked }: THREE.ShaderMaterial) => new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ink: plain.ink!, width: plain.width!, scale: plain.scale!, receding, pickedInk: picked.ink!, pickedWidth: picked.width! },
  vertexShader: `uniform vec3 ink, pickedInk; uniform float width, pickedWidth, scale; varying vec3 vInk;
${THINS}
#include <batching_pars_vertex>
#include <fog_pars_vertex>
void main() {
#include <batching_vertex>
float isPicked = getBatchingColor(getIndirectIndex(gl_DrawID)).r; vInk = mix(ink, pickedInk, isPicked);
mat4 at = modelViewMatrix * batchingMatrix; vec4 mvPosition = at * vec4(position, 1.); mvPosition.xyz += normalize(mat3(at) * normal) * mix(width * thins(-mvPosition.z), pickedWidth, isPicked) * scale * clamp(-mvPosition.z, 2., 70.); vRecedes *= 1. - isPicked; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `varying vec3 vInk; varying float vRecedes;
#include <fog_pars_fragment>
void main() { gl_FragColor = vec4(vInk, 1.);
#include <colorspace_fragment>
#include <fog_fragment>
${PALES}
}`,
});
const glowMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { dusk },
  vertexShader: `varying vec2 vAt; varying vec3 vTint;
#include <batching_pars_vertex>
void main() {
#include <batching_vertex>
vAt = uv * 2. - 1.; vTint = getBatchingColor(getIndirectIndex(gl_DrawID)); gl_Position = projectionMatrix * modelViewMatrix * batchingMatrix * vec4(position, 1.); }`,
  fragmentShader: "uniform float dusk; varying vec2 vAt; varying vec3 vTint; void main() { float far = length(vAt); gl_FragColor = vec4(vTint * dusk * (.2 * step(far, .98) + .17 * step(far, .66) + .15 * step(far, .36)), 1.); }",
});

const [WHITE, NOT_PICKED, PICKED] = [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0), new THREE.Color(1, 1, 1)];
const everyCorner = (geometry: THREE.BufferGeometry, name: string, value: readonly number[]) => { const { count } = geometry.getAttribute("position"); return geometry.setAttribute(name, new THREE.Float32BufferAttribute(Array.from({ length: count }, () => value).flat(), value.length)); };
/** With what its kind needs and nothing else. */
const only = (geometry: THREE.BufferGeometry, kind: Kind) => { for (const name of Object.keys(geometry.attributes)) if (!NEEDS[kind].includes(name)) geometry.deleteAttribute(name); return geometry; };

interface Drawn { readonly mesh: THREE.BatchedMesh; readonly id: number; readonly hasTint: boolean }
interface Placed { readonly piece: Piece; readonly drawn: Drawn[]; readonly last: THREE.Matrix4; readonly lastTint: THREE.Color }
const isSeen = (one: THREE.Object3D | null): boolean => !one || (one.visible && isSeen(one.parent));

export const createWorkshop = () => {
  const models: Model[] = [];
  let materials: { readonly paint: THREE.MeshToonMaterial; readonly ink: THREE.ShaderMaterial } | undefined;
  const keep = (kind: Kind, geometry: THREE.BufferGeometry, pieces: readonly Piece[]) => { models.push({ kind, geometry: only(geometry, kind), pieces }); };
  const added = (parent: THREE.Object3D, count: number, [x, y, z]: Triple) => Array.from({ length: count }, () => { const piece = new Piece(); piece.position.set(x, y, z); parent.add(piece); return piece; });
  const several = (parent: THREE.Object3D, count: number, lay: (to: Carving) => void, at: Triple = [0, 0, 0]): readonly Piece[] => {
    const [pieces, to] = [added(parent, count, at), Carving.start()];
    lay(to);
    const model = to.done();
    const [paint, ink] = [(one: THREE.Mesh) => one.material instanceof THREE.MeshToonMaterial, (one: THREE.Mesh) => isInk(one.material)];
    const meshes = model.children as THREE.Mesh[];
    if (!materials && meshes.some(paint) && meshes.some(ink)) {
      const line = meshes.find(ink)!;
      const [plain, picked] = [false, true].map((on) => { highlight(model, on); return line.material as THREE.ShaderMaterial; }) as [THREE.ShaderMaterial, THREE.ShaderMaterial];
      materials = { paint: paintFor(meshes.find(paint)!.material as THREE.MeshToonMaterial), ink: inkFor(plain, picked) };
    }
    for (const one of meshes) { const kind = paint(one) ? "paint" : ink(one) ? "ink" : "shine"; keep(kind, kind === "shine" ? everyCorner(one.geometry, "uv", WHITE_SPOT) : one.geometry, pieces); }
    return pieces;
  };
  return {
    /** The same solid so many times, each of which moves by itself. */ several,
    one: (parent: THREE.Object3D, lay: (to: Carving) => void, at?: Triple): Piece => several(parent, 1, lay, at)[0]!,
    /** Flat in the plane z = 0 and seen from the front, cut out along an outline if there is one. `at` is its middle, or where the outline has its zero. */
    poster: (parent: THREE.Object3D, name: Poster, [w, h]: Pair, at: Triple, outline?: readonly Pair[]): Piece => {
      const pieces = added(parent, 1, at);
      const flat = outline ? new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))) : new THREE.PlaneGeometry(w, h);
      const [points, uv, { left, right, top, bottom }] = [flat.getAttribute("position"), flat.getAttribute("uv"), edgesOf(name)];
      for (let i = 0; i < points.count; i++) uv.setXY(i, left + (points.getX(i) / w + 0.5) * (right - left), bottom + (points.getY(i) / h + (outline ? 0 : 0.5)) * (top - bottom));
      keep("shine", everyCorner(flat, "color", [1, 1, 1]), pieces);
      return pieces[0]!;
    },
    /** Light on the ground that reaches so far, by night. */
    glow: (parent: THREE.Object3D, radius: number, at: Triple): Piece => { const pieces = added(parent, 1, at); keep("glow", new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), pieces); return pieces[0]!; },
    /** Puts it all together. The pieces go on hanging where they hang, and are shown wherever that is. What is smaller than `castsFrom`, in metres from its middle, throws no shadow. */
    finish: ({ castsFrom }: { readonly castsFrom: number }) => {
      const [root, placed] = [new THREE.Group(), new Map<Piece, Placed>()];
      const posters = createPosters();
      const material: Record<Kind, () => THREE.Material> = { paint: () => materials!.paint, ink: () => materials!.ink, shine: () => new THREE.MeshBasicMaterial({ vertexColors: true, map: posters }), glow: glowMaterial };
      const meshes = (Object.keys(NEEDS) as Kind[]).filter((kind) => models.some((one) => one.kind === kind)).map((kind) => {
        const own = models.filter((one) => one.kind === kind);
        const total = (of: (one: Model) => number) => own.reduce((sum, one) => sum + of(one), 0);
        const mesh = new THREE.BatchedMesh(total(({ pieces }) => pieces.length), total(({ geometry }) => geometry.getAttribute("position").count), total(({ geometry }) => geometry.index?.count ?? 0), material[kind]());
        /** Each piece is left out by itself when it is out of the picture. */
        mesh.frustumCulled = false; mesh.sortObjects = false;
        const small: number[] = [];
        for (const { geometry, pieces } of own) {
          geometry.computeBoundingSphere();
          const shape = mesh.addGeometry(geometry);
          for (const piece of pieces) {
            const id = mesh.addInstance(shape);
            if (kind !== "paint") mesh.setColorAt(id, kind === "ink" ? NOT_PICKED : WHITE);
            if (geometry.boundingSphere!.radius < castsFrom) small.push(id);
            const one = placed.get(piece) ?? { piece, drawn: [], last: new THREE.Matrix4().makeScale(0, 0, 0), lastTint: WHITE.clone() };
            one.drawn.push({ mesh, id, hasTint: kind === "shine" || kind === "glow" });
            placed.set(piece, one);
          }
          geometry.dispose();
        }
        if (kind === "glow") mesh.renderOrder = 2;
        if (kind === "paint") {
          mesh.castShadow = mesh.receiveShadow = true;
          mesh.onBeforeShadow = (renderer, _object, _camera, shadowCamera, geometry, depthMaterial) => {
            const hidden = small.filter((id) => mesh.getVisibleAt(id));
            for (const id of hidden) mesh.setVisibleAt(id, false);
            mesh.onBeforeRender(renderer, null as unknown as THREE.Scene, shadowCamera, geometry, depthMaterial, undefined as unknown as THREE.Group);
            for (const id of hidden) mesh.setVisibleAt(id, true);
          };
        }
        root.add(mesh);
        return mesh;
      });
      models.length = 0;
      return {
        root,
        /** Shows every piece where it is by now. */
        settle: () => {
          for (const { piece, drawn, last, lastTint } of placed.values()) {
            const seen = isSeen(piece);
            for (const { mesh, id } of drawn) mesh.setVisibleAt(id, seen);
            if (!seen) continue;
            if (!last.equals(piece.matrixWorld)) { last.copy(piece.matrixWorld); for (const { mesh, id } of drawn) mesh.setMatrixAt(id, last); }
            if (!lastTint.equals(piece.tint)) { lastTint.copy(piece.tint); for (const { mesh, id, hasTint } of drawn) if (hasTint) mesh.setColorAt(id, lastTint); }
          }
        },
        /** The line round everything that hangs on this. */
        pick: (on: THREE.Object3D, isPicked: boolean) => on.traverse((one) => { for (const { mesh, id } of (one instanceof Piece && placed.get(one)?.drawn) || []) if (mesh.material === materials!.ink) mesh.setColorAt(id, isPicked ? PICKED : NOT_PICKED); }),
        close: () => { root.removeFromParent(); for (const mesh of meshes) { mesh.dispose(); (mesh.material as THREE.Material).dispose(); } posters.dispose(); },
      };
    },
  };
};
export type Workshop = ReturnType<typeof createWorkshop>;
