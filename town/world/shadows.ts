/** Shadows cost as much as what throws them, so simple solids throw them for whatever has many details. */
import * as THREE from "three";

export const withoutShadow = <Root extends THREE.Object3D>(root: Root): Root => { root.traverse((one) => { one.castShadow = false; }); return root; };
/** It draws nothing but its shadow. */
export const onlyShadow = (mesh: THREE.Mesh) => {
  mesh.castShadow = true;
  mesh.onBeforeRender = () => mesh.geometry.setDrawRange(0, 0);
  mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, Infinity);
  return mesh;
};
