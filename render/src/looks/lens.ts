/** Turns a rendered set into a finished picture: ink lines, contact shade, focus blur, glow and colour. */
import * as THREE from "three";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { HEIGHT, WIDTH } from "../timing.ts";

export interface LensLook {
  readonly inkWidth: number; readonly contactShade: number;
  readonly focus: number; readonly aperture: number; readonly maxBlur: number;
  readonly glow: number; readonly exposure: number; readonly saturation: number; readonly contrast: number;
  readonly shadowTint: string; readonly vignette: number;
}

/** Drawn cards block ink lines but never receive them; hidden things (glows, shadows on the floor) are ignored. */
export type InkRole = "card" | "ignored";
export const setInkRole = (object: THREE.Object3D, role: InkRole) => { object.userData.inkRole = role; };

const target = (scale = 1, samples = 0) => new THREE.WebGLRenderTarget(WIDTH * scale, HEIGHT * scale, { type: THREE.HalfFloatType, samples, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragment: string, uniforms: Record<string, unknown>) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
  vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `varying vec2 at; const vec2 px = vec2(1./${WIDTH}., 1./${HEIGHT}.); ${fragment}`,
});

const GUIDE_VERTEX = `varying vec3 n; varying float z; varying vec2 at;
void main(){ mat4 m = mat4(1.);
#ifdef USE_INSTANCING
m = instanceMatrix;
#endif
vec4 p = modelViewMatrix * m * vec4(position, 1.); n = normalMatrix * mat3(m) * normal; z = -p.z; at = uv; gl_Position = projectionMatrix * p; }`;
const surfaceGuide = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: GUIDE_VERTEX, fragmentShader: "varying vec3 n; varying float z; void main(){ gl_FragColor = vec4(normalize(n), z); }" });
const cardGuide = (map: THREE.Texture) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, vertexShader: GUIDE_VERTEX, fragmentShader: "uniform sampler2D map; varying float z; varying vec2 at; void main(){ if (texture2D(map, at).a < .5) discard; gl_FragColor = vec4(0., 0., 0., z); }" });

const renderGuide = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, into: THREE.WebGLRenderTarget) => {
  const undo: (() => void)[] = [];
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const { material, visible } = object;
    undo.push(() => { object.material = material; object.visible = visible; });
    const role = object.userData.inkRole as InkRole | undefined;
    if (role === "ignored") object.visible = false;
    else object.material = role === "card" ? cardGuide((material as THREE.MeshBasicMaterial).map!) : surfaceGuide;
  });
  const { background } = scene;
  scene.background = null;
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(into);
  renderer.clear();
  renderer.shadowMap.autoUpdate = false;
  renderer.render(scene, camera);
  renderer.shadowMap.autoUpdate = true;
  scene.background = background;
  for (const restore of undo) restore();
};

export const develop = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, look: LensLook) => {
  const run = (material: THREE.ShaderMaterial, into: THREE.WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(into);
    renderer.render(quad, flat);
  };
  const picture = target(1, 4);
  renderer.setRenderTarget(picture);
  renderer.render(scene, camera);
  const guide = target();
  guide.texture.minFilter = guide.texture.magFilter = THREE.NearestFilter;
  renderGuide(renderer, scene, camera, guide);

  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const reach = new THREE.Vector2(tan * camera.aspect, tan);
  const shade = target(0.5);
  run(pass(`uniform sampler2D guide; uniform vec2 reach;
    vec4 look(vec2 p){ vec4 g = texture2D(guide, p); if (g.a <= 0.) g.a = 900.; return g; }
    vec3 place(vec2 p, float z){ return vec3((p * 2. - 1.) * reach * z, -z); }
    void main(){ vec4 g = look(at); if (g.a > 800. || dot(g.xyz, g.xyz) < .1) { gl_FragColor = vec4(1.); return; }
      vec3 here = place(at, g.a); vec3 n = g.xyz; float spin = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); float sum = 0.;
      float r = .7 / (g.a * reach.y * 2.);
      for (int i = 0; i < 40; i++) { float k = (float(i) + .5) / 40.; float a = spin + float(i) * 2.4; vec2 q = at + vec2(cos(a) * px.x / px.y, sin(a)) * r * k; vec4 s = look(q); if (s.a > 800.) continue; vec3 v = place(q, s.a) - here; float d = dot(v, v); sum += max(0., dot(v, n) - .02 - g.a * .001) / (d + .03) * step(d, 1.2); }
      gl_FragColor = vec4(vec3(clamp(1. - sum / 40. * 1.5, 0., 1.)), 1.); }`, { guide: guide.texture, reach }), shade);

  const inked = target();
  run(pass(`uniform sampler2D picture, guide, shade; uniform float width, strength;
    vec4 look(vec2 p){ vec4 g = texture2D(guide, p); if (g.a <= 0.) g.a = 900.; return g; }
    void main(){ vec3 c = texture2D(picture, at).rgb; vec4 g = look(at); bool card = dot(g.xyz, g.xyz) < .1 && g.a < 800.;
      float ao = 0.; for (int x = -2; x < 3; x++) for (int y = -2; y < 3; y++) ao += texture2D(shade, at + vec2(x, y) * px * 2.).r; ao /= 25.;
      if (!card) c *= mix(vec3(1.), mix(vec3(.32, .2, .42), vec3(1.), ao), strength);
      if (width > 0. && !card) { float line = 0.; float r = width * mix(1., .55, smoothstep(5., 26., g.a));
        for (int i = 0; i < 16; i++) { float a = float(i) * .3927; vec4 s = look(at + vec2(cos(a), sin(a)) * px * r * (i < 8 ? .5 : 1.)); bool other = dot(s.xyz, s.xyz) < .1 && s.a < 800.; if (other) continue;
          float gap = abs(s.a - g.a) / min(s.a, g.a); float slope = 1. - clamp(abs(g.z) , 0., 1.); line += smoothstep(.02 + slope * .07, .05 + slope * .12, gap); if (g.a < 800. && s.a < 800.) line += smoothstep(.35, .7, 1. - dot(g.xyz, s.xyz)); }
        c = mix(c, vec3(.022, .008, .03), clamp(line / 5., 0., 1.) * mix(1., .55, smoothstep(12., 40., min(g.a, 60.)))); }
      gl_FragColor = vec4(c, 1.); }`, { picture: picture.texture, guide: guide.texture, shade: shade.texture, width: look.inkWidth, strength: look.contactShade }), inked);

  const focused = target();
  run(pass(`uniform sampler2D picture, guide; uniform float focus, aperture, most;
    float blur(float z){ return clamp(abs(1. - focus / z) * aperture, 0., most); }
    float depth(vec2 p){ float z = texture2D(guide, p).a; return z <= 0. ? 900. : z; }
    void main(){ float z = depth(at); float own = blur(z); vec3 sum = texture2D(picture, at).rgb; float total = 1.; float r = .6;
      for (int i = 0; i < 180; i++) { if (r >= most) break; float a = float(i) * 2.39996; vec2 q = at + vec2(cos(a), sin(a)) * px * r; vec3 c = texture2D(picture, q).rgb; float sz = depth(q); float size = blur(sz); if (sz > z) size = clamp(size, 0., own * 2.); float m = smoothstep(r - .7, r + .7, size); sum += mix(sum / total, c, m); total += 1.; r += most * most / 330. / r; }
      gl_FragColor = vec4(sum / total, 1.); }`, { picture: inked.texture, guide: guide.texture, focus: look.focus, aperture: look.aperture, most: Math.max(0.01, look.maxBlur) }), focused);

  let glow = target(0.25);
  run(pass("uniform sampler2D picture; void main(){ vec3 c = texture2D(picture, at).rgb; gl_FragColor = vec4(min(max(c - .82, 0.), 4.), 1.); }", { picture: focused.texture }), glow);
  for (const [x, y] of [[4, 0], [0, 4], [12, 0], [0, 12], [30, 0], [0, 30]] as const) {
    const next = target(0.25);
    run(pass("uniform sampler2D picture; uniform vec2 step_; void main(){ vec3 c = vec3(0.); float t = 0.; for (int i = -12; i <= 12; i++) { float w = exp(-float(i * i) / 60.); c += texture2D(picture, at + step_ * px * float(i)).rgb * w; t += w; } gl_FragColor = vec4(c / t, 1.); }", { picture: glow.texture, step_: new THREE.Vector2(x, y) }), next);
    glow.dispose();
    glow = next;
  }

  const graded = target();
  run(pass(`uniform sampler2D picture, glow; uniform float amount, exposure, saturation, contrast, vignette; uniform vec3 tint;
    void main(){ vec3 c = (texture2D(picture, at).rgb + texture2D(glow, at).rgb * amount) * exposure;
      float peak = max(c.r, max(c.g, c.b)); if (peak > .8) { float soft = 1. - .04 / (peak - .6); c = mix(c * soft / peak, vec3(soft), 1. - 1. / (.15 * (peak - soft) + 1.)); }
      vec2 d = at - .5; c *= 1. - vignette * smoothstep(.25, .85, length(d * vec2(.95, 1.)));
      c = mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, saturation); c = (c - .5) * contrast + .5; c += tint * pow(1. - clamp(l, 0., 1.), 3.);
      gl_FragColor = vec4(c, 1.); }`, { picture: focused.texture, glow: glow.texture, amount: look.glow, exposure: look.exposure, saturation: look.saturation, contrast: look.contrast, vignette: look.vignette, tint: new THREE.Color().setStyle(look.shadowTint, THREE.LinearSRGBColorSpace) }), graded);
  run(new THREE.ShaderMaterial({ ...FXAAShader, depthTest: false, uniforms: { tDiffuse: { value: graded.texture }, resolution: { value: new THREE.Vector2(1 / WIDTH, 1 / HEIGHT) } } }), null);
  for (const t of [picture, guide, shade, inked, focused, glow, graded]) t.dispose();
};
