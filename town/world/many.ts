/** The same solid in many places, drawn in one go. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { inkInFog, isInk } from "./outdoors.ts";

const known = new WeakMap<THREE.Material, THREE.Material>();
/** Materials of their own, because one that goes to and fro between one and many is set up anew each time. */
const materialForMany = (material: THREE.Material): THREE.Material => {
  let made = known.get(material);
  if (made) return made;
  made = isInk(material) ? inkInFog(material, true) : Object.assign(material.clone(), { onBeforeCompile: material.onBeforeCompile }, material instanceof THREE.ShaderMaterial && { uniforms: material.uniforms });
  known.set(material, made);
  return made;
};
const depthOfMany = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
export interface Many { readonly root: THREE.Group; readonly place: (index: number, at: THREE.Matrix4) => void; /** Only the first so many are drawn. */ readonly keep: (count: number) => void; /** Best on a white model. The ink stays ink. */ readonly tint: (index: number, color: string) => void }
const solidsIn = (model: THREE.Object3D): THREE.Mesh[] => model.children.flatMap((one) => (one instanceof THREE.Mesh ? [one] : solidsIn(one)));
/** `model` is used up. Its fine parts are left out. */
export const manyOf = (model: THREE.Object3D, places: readonly THREE.Matrix4[]): Many => {
  const root = new THREE.Group();
  model.updateMatrixWorld(true);
  const meshes = solidsIn(model).map(({ geometry, material, castShadow, receiveShadow, matrixWorld }) => {
    const many = new THREE.InstancedMesh(geometry.applyMatrix4(matrixWorld), materialForMany(material as THREE.Material), places.length);
    geometry.addEventListener("dispose", () => many.dispose());
    Object.assign(many, { castShadow, receiveShadow, customDepthMaterial: depthOfMany });
    places.forEach((at, i) => many.setMatrixAt(i, at));
    /** Goes by the first places, so nothing should be moved far away from all of them. */
    many.computeBoundingSphere();
    root.add(many);
    return many;
  });
  return {
    root,
    place: (index, at) => { for (const one of meshes) { one.setMatrixAt(index, at); one.instanceMatrix.needsUpdate = true; } },
    keep: (count) => { for (const one of meshes) one.count = count; },
    tint: (index, color) => { for (const one of meshes) if (one.material instanceof THREE.MeshToonMaterial) { one.setColorAt(index, new THREE.Color(color)); one.instanceColor!.needsUpdate = true; } },
  };
};
interface Copied { readonly model: THREE.Object3D; readonly places: readonly THREE.Matrix4[] }
/** Few and simple solids of several kinds, all copied into one mesh for each material. */
export const joinedCopies = (all: readonly Copied[]): THREE.Group => {
  const byMaterial = new Map<THREE.Material, { readonly geometries: THREE.BufferGeometry[]; readonly castShadow: boolean; readonly receiveShadow: boolean }>();
  for (const { model, places } of all) for (const { material, geometry, castShadow, receiveShadow } of solidsIn(model)) {
    const known = byMaterial.get(material as THREE.Material) ?? { geometries: [], castShadow, receiveShadow };
    byMaterial.set(material as THREE.Material, known);
    known.geometries.push(...places.map((at) => geometry.clone().applyMatrix4(at)));
  }
  const root = new THREE.Group();
  for (const [material, { geometries, castShadow, receiveShadow }] of byMaterial) root.add(Object.assign(new THREE.Mesh(mergeGeometries(geometries), material), { castShadow, receiveShadow }));
  return root;
};
export const placed = (x: number, y: number, z: number, size = 1, yaw = 0, tall = size) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(size, tall, size));
