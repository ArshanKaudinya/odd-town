/** One sheet of glass over the finished picture: it darkens the edges around the lead and carries the ink lines of a shock. */
import * as THREE from "three";

const material = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, fog: false, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
  uniforms: { middle: { value: new THREE.Vector2() }, edgeColor: { value: new THREE.Color() }, edge: { value: 0 }, burst: { value: 0 }, drawing: { value: 0 } },
  vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `
    uniform vec2 middle; uniform vec3 edgeColor; uniform float edge; uniform float burst; uniform float drawing; varying vec2 at;
    float hash(float n) { return fract(sin(n * 127.1 + drawing * 3.7) * 43758.5453); }
    void main() {
      vec2 away = (at - middle) * vec2(0.85, 1.0);
      float far = length(away);
      vec3 color = mix(vec3(1.0), edgeColor, edge * smoothstep(0.55, 1.45, far));
      float spoke = (atan(away.y, away.x) + 3.14159) * 22.0;
      float id = floor(spoke);
      float starts = mix(0.74, 1.05, hash(id));
      float thick = 0.36 * hash(id + 50.0) * hash(id + 9.0) * smoothstep(starts, starts + 0.7, far);
      color *= 1.0 - burst * step(abs(fract(spoke) - 0.5), thick);
      gl_FragColor = vec4(color, 1.0);
    }`,
});
const DRAWINGS_A_SECOND = 10;

export const createGrade = () => {
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  glass.frustumCulled = false;
  glass.renderOrder = 100;
  const { middle, edgeColor, edge, burst, drawing } = material.uniforms as Record<"middle" | "edgeColor" | "edge" | "burst" | "drawing", THREE.IUniform>;
  return {
    glass,
    /** `x` and `y` are where the lead's face is on the picture, from -1 to 1. The light stays a little nearer the middle than that. */
    set: (x: number, y: number, look: { readonly edge: number; readonly edgeColor: string; readonly burst: number }, t: number) => {
      middle.value.set(x * 0.5, y * 0.4);
      edgeColor.value.set(look.edgeColor);
      edge.value = look.edge;
      burst.value = look.burst;
      drawing.value = Math.floor(t * DRAWINGS_A_SECOND) % 7;
      glass.visible = look.edge > 0 || look.burst > 0;
    },
  };
};
