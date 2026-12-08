import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createGodRayTexture } from "./paintedTextures.js";

// Exact 3-layer lighting rig + volumetric god rays + high-threshold bloom matching the Shorts
export const LIGHTING_PRESETS = {
  dawn: {
    bg: 0x1b233d,
    fog: 0x1f2844,
    fogDensity: 0.025,
    hemiSky: 0x9bbcff,
    hemiGround: 0x3b2c2a,
    hemiInt: 0.72,
    keyColor: 0xffddb0,
    keyInt: 2.5,
    keyPos: [6, 9, 5],
    rimColor: 0x7ab8ff,
    rimInt: 1.1,
    bloomStrength: 0.42
  },
  palaceWarm: {
    bg: 0x261d24,
    fog: 0x261d24,
    fogDensity: 0.02,
    hemiSky: 0xffdfba,
    hemiGround: 0x4b3328,
    hemiInt: 0.85,
    keyColor: 0xffe6bd,
    keyInt: 2.8,
    keyPos: [5, 10, 6],
    rimColor: 0xffc670,
    rimInt: 1.0,
    bloomStrength: 0.45
  },
  twilightShift: {
    bg: 0x161a30,
    fog: 0x161a30,
    fogDensity: 0.032,
    hemiSky: 0x627ab8,
    hemiGround: 0x1d1c2e,
    hemiInt: 0.58,
    keyColor: 0xc2d4ff,
    keyInt: 2.1,
    keyPos: [-5, 8, 5],
    rimColor: 0x8cb8ff,
    rimInt: 1.35,
    bloomStrength: 0.48
  },
  daylightTeachings: {
    bg: 0x89b3de,
    fog: 0xa0c2e6,
    fogDensity: 0.014,
    hemiSky: 0xe6f2ff,
    hemiGround: 0x695948,
    hemiInt: 0.95,
    keyColor: 0xfff3dc,
    keyInt: 2.9,
    keyPos: [7, 11, 7],
    rimColor: 0xffffff,
    rimInt: 0.75,
    bloomStrength: 0.34
  },
  courtDramatic: {
    bg: 0x131320,
    fog: 0x131320,
    fogDensity: 0.03,
    hemiSky: 0x6d7aa8,
    hemiGround: 0x2a1f1b,
    hemiInt: 0.55,
    keyColor: 0xffd79e,
    keyInt: 2.4,
    keyPos: [2, 10, 4],
    rimColor: 0xffb357,
    rimInt: 1.25,
    bloomStrength: 0.5
  },
  moonlitForest: {
    bg: 0x0b1224,
    fog: 0x0d162c,
    fogDensity: 0.038,
    hemiSky: 0x5c7fb8,
    hemiGround: 0x16221e,
    hemiInt: 0.62,
    keyColor: 0xb7d4ff,
    keyInt: 2.3,
    keyPos: [-6, 10, 5],
    rimColor: 0x7fb4ff,
    rimInt: 1.3,
    bloomStrength: 0.52
  },
  goldenAwakening: {
    bg: 0x1e1928,
    fog: 0x261f2b,
    fogDensity: 0.022,
    hemiSky: 0xffe4a1,
    hemiGround: 0x3b2d22,
    hemiInt: 0.95,
    keyColor: 0xffdf80,
    keyInt: 3.3,
    keyPos: [0, 12, 4],
    rimColor: 0xfff0aa,
    rimInt: 1.6,
    bloomStrength: 0.62
  },
  samavasaranaGlow: {
    bg: 0x192442,
    fog: 0x1d2b4f,
    fogDensity: 0.018,
    hemiSky: 0xbad5ff,
    hemiGround: 0x453b32,
    hemiInt: 0.9,
    keyColor: 0xfff0cf,
    keyInt: 2.8,
    keyPos: [4, 11, 6],
    rimColor: 0xffde8a,
    rimInt: 1.35,
    bloomStrength: 0.5
  },
  cosmicFinale: {
    bg: 0x050814,
    fog: 0x050814,
    fogDensity: 0.015,
    hemiSky: 0x6286cc,
    hemiGround: 0x121526,
    hemiInt: 0.65,
    keyColor: 0xd9e8ff,
    keyInt: 2.5,
    keyPos: [4, 10, 6],
    rimColor: 0x99ccff,
    rimInt: 1.5,
    bloomStrength: 0.65
  }
};

export function createLightingAndComposer(renderer, scene, camera, width, height) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.background = new THREE.Color(0x1b233d);
  scene.fog = new THREE.FogExp2(0x1f2844, 0.025);

  const hemiLight = new THREE.HemisphereLight(0x9bbcff, 0x3b2c2a, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffddb0, 2.5);
  keyLight.position.set(6, 9, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 35;
  const d = 8.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7ab8ff, 1.1);
  rimLight.position.set(-5, 7, -6);
  scene.add(rimLight);

  // Composer: RenderPass -> high-threshold UnrealBloomPass (>1.0 so LDR white stickmen never bloom) -> OutputPass
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.38, 0.45, 1.05);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  return {
    composer,
    bloomPass,
    hemiLight,
    keyLight,
    rimLight,
    applyPreset(name) {
      const p = LIGHTING_PRESETS[name] || LIGHTING_PRESETS.dawn;
      scene.background.setHex(p.bg);
      scene.fog.color.setHex(p.fog);
      scene.fog.density = p.fogDensity;
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = p.hemiInt;
      keyLight.color.setHex(p.keyColor);
      keyLight.intensity = p.keyInt;
      keyLight.position.set(...p.keyPos);
      rimLight.color.setHex(p.rimColor);
      rimLight.intensity = p.rimInt;
      bloomPass.strength = p.bloomStrength;
    }
  };
}

const sharedGodRayTex = createGodRayTexture();

export function createGodRayMesh({ width = 1.6, height = 6.5, color = 0xffeac2, opacity = 0.22 } = {}) {
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: sharedGodRayTex,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  return new THREE.Mesh(geo, mat);
}
