/** A close-up lens over a tiny set: a band in focus, everything before and behind it soft, then the picture is developed warm. */
import * as THREE from "three";
import { HEIGHT, WIDTH } from "../../timing.ts";
import { EXPOSE, UNEXPOSE } from "./shading.ts";

/** The nearest and furthest distances that must stay sharp. */
export interface Focus { readonly near: number; readonly far: number }
export interface Development { /** Multiplies the light of the whole picture. */ readonly tone: readonly [number, number, number]; /** How far the corners darken. */ readonly corners: number }

const SAMPLES = 4;
const target = (width: number, height: number, extras: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, ...extras });
const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({
  uniforms, depthTest: false, depthWrite: false,
  vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `varying vec2 at; ${EXPOSE} ${UNEXPOSE} ${fragmentShader}`,
});
/** 0 in focus, 1 at its softest. */
const SOFTNESS = /* glsl */ `
uniform sampler2D depth;
uniform vec4 lens; // near plane, far plane, nearest and furthest sharp distance
float softness(vec2 p) {
  float z = lens.x * lens.y / (lens.y - texture2D(depth, p).r * (lens.y - lens.x));
  return clamp(max((1.0 - lens.w / z) * 1.25, (lens.z / z - 1.0) * 2.2), 0.0, 1.0);
}`;

export const createLens = (renderer: THREE.WebGLRenderer) => {
  const sharp = target(WIDTH, HEIGHT, { samples: SAMPLES, depthBuffer: true, depthTexture: new THREE.DepthTexture(WIDTH, HEIGHT) });
  const [half, softer, softest] = [target(WIDTH / 2, HEIGHT / 2), target(WIDTH / 4, HEIGHT / 4), target(WIDTH / 4, HEIGHT / 4)];
  const view = { value: new THREE.Vector4() };
  const depth = { value: sharp.depthTexture };
  /** What is in focus never bleeds into the blur: every sample counts for as much as it is out of focus. */
  const gather = pass({ picture: { value: sharp.texture }, depth, lens: view }, /* glsl */ `
    uniform sampler2D picture; ${SOFTNESS}
    void main() {
      vec4 sum = vec4(0.0);
      for (float side = -1.0; side < 2.0; side += 2.0) {
        vec2 p = at + side * vec2(${0.5 / WIDTH}, ${0.5 / HEIGHT});
        vec4 c = texture2D(picture, p);
        float w = c.a > 0.0 ? c.a * softness(p) : 0.0;
        if (w > 0.0) sum += vec4(unexposed(c.rgb), 1.0) * w;
      }
      gl_FragColor = sum.a > 0.0 ? vec4(exposed(sum.rgb / sum.a), sum.a * 0.5) : vec4(0.0);
    }`);
  const spread = pass({ picture: { value: half.texture }, step: { value: new THREE.Vector2() } }, /* glsl */ `
    uniform sampler2D picture; uniform vec2 step;
    void main() {
      vec4 sum = vec4(0.0);
      for (int i = -4; i <= 4; i++) {
        float k = 1.0 - float(i * i) * 0.04;
        k *= k;
        vec4 c = texture2D(picture, at + step * float(i));
        sum += vec4(unexposed(c.rgb), 1.0) * (k * c.a);
      }
      gl_FragColor = sum.a > 0.0 ? vec4(exposed(sum.rgb / sum.a), sum.a / 5.3) : vec4(0.0);
    }`);
  const develop = pass({ picture: { value: sharp.texture }, soft: { value: half.texture }, softest: { value: softest.texture }, depth, lens: view, tone: { value: new THREE.Vector3() }, corners: { value: 0 } }, /* glsl */ `
    uniform sampler2D picture, soft, softest; uniform vec3 tone; uniform float corners; ${SOFTNESS}
    void main() {
      vec4 seen = texture2D(picture, at);
      vec3 c = seen.rgb;
      float blur = seen.a > 0.0 ? seen.a * softness(at) : 0.0;
      if (blur > 0.02) c = blur < 0.4 ? mix(c, texture2D(soft, at).rgb, blur / 0.4) : mix(texture2D(soft, at).rgb, texture2D(softest, at).rgb, (blur - 0.4) / 0.6);
      c = unexposed(c) * tone;
      c = c * (1.0 + 0.22 * c) / (1.0 + 0.62 * c) * 1.2;
      float grey = dot(c, vec3(0.299, 0.587, 0.114));
      c = max(vec3(0.0), mix(vec3(grey), c, 1.16));
      vec2 off = (at - vec2(0.5, 0.54)) * vec2(1.0, 1.15);
      c = mix(c, c * vec3(0.26, 0.13, 0.16), corners * smoothstep(0.32, 0.86, length(off)));
      vec3 root = sqrt(c);
      gl_FragColor = vec4(1.03 * (0.68 * root + 0.32 * sqrt(root)) - 0.03 * step(0.001, c), 1.0);
    }`);

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), develop);
  sheet.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(sheet);
  const eye = new THREE.Camera();
  const run = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { sheet.material = material; renderer.setRenderTarget(to); renderer.render(stage, eye); };
  const spreadInto = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number) => { spread.uniforms.picture!.value = from.texture; spread.uniforms.step!.value.set(x, y); run(spread, to); };

  return (scene: THREE.Scene, camera: THREE.PerspectiveCamera, { near, far }: Focus, { tone, corners }: Development) => {
    renderer.setRenderTarget(sharp);
    renderer.render(scene, camera);
    view.value.set(camera.near, camera.far, near, far);
    develop.uniforms.tone!.value.set(...tone);
    develop.uniforms.corners!.value = corners;
    run(gather, half);
    spreadInto(half, softer, 5 / WIDTH, 0);
    spreadInto(softer, softest, 0, 5 / HEIGHT);
    run(develop, null);
  };
};
