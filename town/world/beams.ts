/** Columns of soft light that stand on a ring on the ground, all drawn in one go. They are as bright by day as by night. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const SIDES = 20;
/** Over the ground, so that paving and puddles do not flicker through. */
const CLEAR_OF_GROUND = 0.06;
const everywhere = (geometry: THREE.BufferGeometry, isColumn: number) => geometry.setAttribute("isColumn", new THREE.BufferAttribute(new Float32Array(geometry.getAttribute("position").count).fill(isColumn), 1));
const shapeOf = (radius: number, height: number) => mergeGeometries([
  everywhere(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), 0),
  everywhere(new THREE.CylinderGeometry(radius * 0.8, radius * 0.8, height, SIDES, 1, true).translate(0, height / 2, 0), 1),
]);
const materialOf = (color: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 1 } },
  vertexShader: "attribute float isColumn; varying vec3 vAt; varying float vFacing; void main() { vAt = vec3(uv, isColumn); vFacing = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform vec3 color; uniform float strength; varying vec3 vAt; varying float vFacing;
void main() {
  float far = length(vAt.xy * 2. - 1.);
  float ring = smoothstep(.78, .84, far) * (1. - smoothstep(.94, 1., far)) * .85 + (1. - smoothstep(.7, .84, far)) * .28;
  /** Fades towards its sides, too, so that it has no edges. */
  float column = (1. - vAt.y) * (1. - vAt.y) * vFacing * vFacing * .34;
  gl_FragColor = vec4(color, mix(ring, column, vAt.z) * strength);
#include <colorspace_fragment>
}`,
});

export const createBeams = ({ count, radius, height, color }: { readonly count: number; readonly radius: number; readonly height: number; readonly color: string }) => {
  const [material, at] = [materialOf(color), new THREE.Matrix4()];
  const root = new THREE.InstancedMesh(shapeOf(radius, height), material, count);
  root.frustumCulled = false;
  root.renderOrder = 2;
  return {
    root,
    place: (index: number, x: number, y: number, z: number, size: number) => { root.setMatrixAt(index, at.makeScale(size, size, size).setPosition(x, y + CLEAR_OF_GROUND, z)); root.instanceMatrix.needsUpdate = true; },
    /** Of all of them, from 0 to 1. */
    shine: (strength: number) => { material.uniforms.strength!.value = strength; },
    close: () => { root.removeFromParent(); root.geometry.dispose(); material.dispose(); root.dispose(); },
  };
};
