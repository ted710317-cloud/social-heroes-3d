import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const LIGHTING_PRESETS = [
  {
    id: 'neutral',
    label: '☀️ 中性日光',
    sky: 0x8fd3f4,
    fog: 0xbde4f7,
    fogDensity: 0.006,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3f6212,
    hemiInt: 0.92,
    sunColor: 0xfff4d6,
    sunInt: 1.55,
    bloomStrength: 0.22,
    vignette: 0.16,
    localLightMult: 0.7
  },
  {
    id: 'dusk',
    label: '🌅 黃昏暮色',
    sky: 0xf4a261,
    fog: 0xf6bd60,
    fogDensity: 0.0072,
    hemiSky: 0xffedd5,
    hemiGround: 0x431407,
    hemiInt: 0.78,
    sunColor: 0xfb923c,
    sunInt: 1.7,
    bloomStrength: 0.34,
    vignette: 0.24,
    localLightMult: 1.35
  },
  {
    id: 'lantern',
    label: '🏮 燈夜星光',
    sky: 0x13203d,
    fog: 0x1b2d52,
    fogDensity: 0.0085,
    hemiSky: 0x64748b,
    hemiGround: 0x0f172a,
    hemiInt: 0.65,
    sunColor: 0x93c5fd,
    sunInt: 0.62,
    bloomStrength: 0.52,
    vignette: 0.32,
    localLightMult: 2.35
  },
  {
    id: 'forest',
    label: '🌿 林下清風',
    sky: 0x86efac,
    fog: 0xa7f3d0,
    fogDensity: 0.007,
    hemiSky: 0xdcfce7,
    hemiGround: 0x14532d,
    hemiInt: 0.96,
    sunColor: 0xfef9c3,
    sunInt: 1.35,
    bloomStrength: 0.24,
    vignette: 0.18,
    localLightMult: 0.85
  },
  {
    id: 'coast',
    label: '🌊 海岸晴空',
    sky: 0x60a5fa,
    fog: 0xbae6fd,
    fogDensity: 0.0052,
    hemiSky: 0xf0f9ff,
    hemiGround: 0x4d7c0f,
    hemiInt: 1.02,
    sunColor: 0xffffff,
    sunInt: 1.65,
    bloomStrength: 0.26,
    vignette: 0.14,
    localLightMult: 0.6
  }
];

const HD2DTiltShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uDofStrength: { value: 1.0 },
    uVignette: { value: 0.18 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uDofStrength;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      // Focal band around center-bottom where the hero & active arena sit
      float distFromFocus = abs(vUv.y - 0.48);
      float coc = smoothstep(0.16, 0.48, distFromFocus) * uDofStrength;

      vec2 texel = (1.0 / uResolution) * (coc * 3.2);
      vec4 sum = texture2D(tDiffuse, vUv) * 0.28;
      sum += texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)) * 0.12;
      sum += texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)) * 0.12;
      sum += texture2D(tDiffuse, vUv + vec2(0.0, texel.y)) * 0.12;
      sum += texture2D(tDiffuse, vUv - vec2(0.0, texel.y)) * 0.12;
      sum += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 0.75) * 0.06;
      sum += texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y) * 0.75) * 0.06;
      sum += texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y) * 0.75) * 0.06;
      sum += texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y) * 0.75) * 0.06;

      // Subtle HD-2D diorama vignette
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 1.45;
      sum.rgb *= clamp(vig, 0.65, 1.04);

      gl_FragColor = sum;
    }
  `
};

export function createHD2DComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.22,
    0.45,
    0.88
  );
  composer.addPass(bloomPass);

  const tiltPass = new ShaderPass(HD2DTiltShiftShader);
  tiltPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(tiltPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    bloomPass,
    tiltPass,
    setSize(w, h) {
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
      tiltPass.uniforms.uResolution.value.set(w, h);
    }
  };
}
