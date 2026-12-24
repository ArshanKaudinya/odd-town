/** Every pixel asks the shadow map whether it is lit. These two changes to how three.js does that look the same and cost less. */
import * as THREE from "three";

/** Five looks on a disc that is turned at random for every pixel. */
const FIVE_LOOKS = /float phi = [\s\S]*?\) \* 0\.2;/;
/** Two looks tell whether a spot is on the soft rim of a shadow; only there are two more worth their cost. */
const TWO_LOOKS = /* glsl */ `
  vec3 along = vec3( radius.x * 0.8, radius.y * 0.4, 0.0 );
  vec3 across = vec3( - radius.x * 0.4, radius.y * 0.8, 0.0 );
  shadow = 0.5 * ( texture( shadowMap, shadowCoord.xyz + along ) + texture( shadowMap, shadowCoord.xyz - along ) );
  if ( shadow > 0.01 && shadow < 0.99 ) shadow = 0.4 * shadow + 0.3 * ( texture( shadowMap, shadowCoord.xyz + across ) + texture( shadowMap, shadowCoord.xyz - across ) );`;

/** Call it before anything is drawn. */
export const makeShadowsThrifty = () => {
  const { shadowmap_pars_fragment: sampling } = THREE.ShaderChunk;
  if (!FIVE_LOOKS.test(sampling)) throw new Error("three.js samples shadows in a new way, so look at this change again");
  THREE.ShaderChunk.shadowmap_pars_fragment = sampling.replace(FIVE_LOOKS, TWO_LOOKS);
  /** Only depth is ever read from a shadow map, so its colours need not be drawn. */
  THREE.Object3D.prototype.onBeforeShadow = (_renderer, _object, _camera, _shadowCamera, _geometry, depthMaterial) => { depthMaterial.colorWrite = false; };
};
