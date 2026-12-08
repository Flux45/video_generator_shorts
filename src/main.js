import * as THREE from "three";
import { TOTAL_DURATION, getShotAtTime, getCaptionAtTime } from "./storyData.js";
import { createLightingAndComposer } from "./lightingRig.js";
import { createAllSets } from "./scenesBuilder.js";

const stageWrap = document.getElementById("stage-wrap");
const captionEl = document.getElementById("caption-text");
const shotBadgeEl = document.getElementById("shot-badge");
const scrubber = document.getElementById("scrubber");
const playBtn = document.getElementById("play-btn");
const timeReadout = document.getElementById("time-readout");
const audioBtn = document.getElementById("audio-btn");
scrubber.max = String(TOTAL_DURATION);

const params = new URLSearchParams(window.location.search);
if (params.get("clean") === "1") {
  document.body.classList.add("clean-mode");
}

const width = stageWrap.clientWidth || 540;
const height = stageWrap.clientHeight || 960;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
stageWrap.insertBefore(renderer.domElement, stageWrap.firstChild);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.1, 500);

const lighting = createLightingAndComposer(renderer, scene, camera, width, height);
const sets = createAllSets(scene);

// Web Audio API subtle procedural SFX (opt-in via button)
let audioEnabled = false;
let audioCtx = null;
function playCueSfx(type) {
  if (!audioEnabled) return;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  if (type === "ding" || type === "chime") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(type === "chime" ? 660 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(type === "chime" ? 990 : 1320, now + 0.18);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.start(now);
    osc.stop(now + 0.36);
  } else {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(type === "pop" ? 420 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(type === "pop" ? 180 : 90, now + 0.12);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

let lastShotId = -1;
let lastCaptionText = "";

function renderAtTime(t) {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION, t));
  const shot = getShotAtTime(clamped);

  if (shot.id !== lastShotId) {
    Object.entries(sets).forEach(([key, setObj]) => {
      setObj.group.visible = key === shot.set;
    });
    lighting.applyPreset(shot.lighting);
    shotBadgeEl.textContent = `Shot ${String(shot.id).padStart(2, "0")} · ${shot.beat}`;
    if (lastShotId !== -1 && shot.sfx) playCueSfx(shot.sfx);
    lastShotId = shot.id;
  }

  // Smoothly eased camera interpolation + brief damped micro-shake on dramatic hits
  const progress = Math.max(0, Math.min(1, (clamped - shot.start) / (shot.end - shot.start)));
  const e = easeInOutCubic(progress);
  const cx = THREE.MathUtils.lerp(shot.camStart[0], shot.camEnd[0], e);
  const cy = THREE.MathUtils.lerp(shot.camStart[1], shot.camEnd[1], e);
  const cz = THREE.MathUtils.lerp(shot.camStart[2], shot.camEnd[2], e);
  const lx = THREE.MathUtils.lerp(shot.lookStart[0], shot.lookEnd[0], e);
  const ly = THREE.MathUtils.lerp(shot.lookStart[1], shot.lookEnd[1], e);
  const lz = THREE.MathUtils.lerp(shot.lookStart[2], shot.lookEnd[2], e);

  let sx = 0;
  let sy = 0;
  if (shot.shakeAt && clamped >= shot.shakeAt && clamped < shot.shakeAt + 0.22) {
    const dt = clamped - shot.shakeAt;
    const amp = 0.08 * (1 - dt / 0.22);
    sx = Math.sin(dt * 120) * amp;
    sy = Math.cos(dt * 95) * amp;
  }

  camera.position.set(cx + sx, cy + sy, cz);
  camera.lookAt(lx, ly, lz);

  // Update active set animation deterministically
  sets[shot.set].update(clamped, shot);

  // Update pop-in captions
  const cue = getCaptionAtTime(clamped);
  const nextText = cue ? cue.text : "";
  if (nextText !== lastCaptionText) {
    captionEl.textContent = nextText;
    if (nextText) {
      captionEl.classList.add("pop");
      setTimeout(() => captionEl.classList.remove("pop"), 75);
    }
    lastCaptionText = nextText;
  }

  scrubber.value = clamped.toFixed(3);
  timeReadout.textContent = `${formatTime(clamped)} / ${formatTime(TOTAL_DURATION)}`;

  lighting.composer.render();
}

// Expose deterministic frame render hook for Playwright / FFmpeg export
window.renderAtTime = (t) => {
  playing = false;
  currentTime = t;
  renderAtTime(t);
};
window.TOTAL_DURATION = TOTAL_DURATION;

let playing = params.get("paused") !== "1";
let currentTime = parseFloat(params.get("t") || "0") || 0;
let lastFrameMs = performance.now();

if (!playing) {
  playBtn.textContent = "Play";
}

function loop(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  if (playing) {
    currentTime += dt;
    if (currentTime >= TOTAL_DURATION) currentTime = 0;
  }
  renderAtTime(currentTime);
  requestAnimationFrame(loop);
}

playBtn.addEventListener("click", () => {
  playing = !playing;
  playBtn.textContent = playing ? "Pause" : "Play";
});

scrubber.addEventListener("input", (e) => {
  currentTime = parseFloat(e.target.value);
  renderAtTime(currentTime);
});

audioBtn.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  audioBtn.textContent = audioEnabled ? "SFX: On" : "SFX: Off";
  if (audioEnabled && audioCtx?.state === "suspended") audioCtx.resume();
});

window.addEventListener("resize", () => {
  const w = stageWrap.clientWidth || 540;
  const h = stageWrap.clientHeight || 960;
  renderer.setSize(w, h);
  lighting.composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});

renderAtTime(currentTime);
requestAnimationFrame(loop);
