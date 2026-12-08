import * as THREE from "three";

// Builds an authentic 2D ink-outlined stickman inside 3D space with swappable expressions,
// articulated stick arms, sitting/standing legs, and real 3D shadow casting via customDepthMaterial.

function createBodyTexture({ torsoColor = "#f4c542", sashColor = "#d9534f", hairColor = "#4a2c18", role = "prince", sitting = false }) {
  const w = 384;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const cx = w / 2;
  const ink = "#111216";

  // Legs (standing or cross-legged padmasana)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (sitting) {
    ctx.beginPath();
    ctx.moveTo(cx - 28, 355);
    ctx.quadraticCurveTo(cx - 78, 375, cx - 22, 405);
    ctx.moveTo(cx + 28, 355);
    ctx.quadraticCurveTo(cx + 78, 375, cx + 22, 405);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 24, 345);
    ctx.lineTo(cx - 32, 468);
    ctx.lineTo(cx - 46, 474);
    ctx.moveTo(cx + 24, 345);
    ctx.lineTo(cx + 32, 468);
    ctx.lineTo(cx + 46, 474);
    ctx.stroke();
  }

  // Pill torso
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 56, 206, 112, 152, 54);
  ctx.fillStyle = torsoColor;
  ctx.fill();

  // Subtle painted highlight + shadow crescent inside torso
  const torsoGrad = ctx.createLinearGradient(cx - 56, 206, cx + 56, 358);
  torsoGrad.addColorStop(0, "rgba(255,255,255,0.28)");
  torsoGrad.addColorStop(0.55, "rgba(255,255,255,0)");
  torsoGrad.addColorStop(1, "rgba(15,20,38,0.26)");
  ctx.fillStyle = torsoGrad;
  ctx.fill();

  ctx.lineWidth = 11;
  ctx.strokeStyle = ink;
  ctx.stroke();

  // Costume details
  if (role === "prince" || role === "king") {
    // Royal sash + medallion
    ctx.strokeStyle = sashColor;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(cx - 42, 224);
    ctx.lineTo(cx + 42, 336);
    ctx.stroke();

    ctx.fillStyle = "#ffe066";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, 250, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === "ascetic") {
    // Simple draped shawl fold
    ctx.strokeStyle = "rgba(20, 18, 28, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 46, 248);
    ctx.quadraticCurveTo(cx, 276, cx + 48, 240);
    ctx.stroke();
  } else {
    // Collar + 3 tiny buttons like reference Shorts
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, 244 + i * 24, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Head circle
  const headY = 136;
  const headR = 76;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = "#eef1f6";
  ctx.fill();

  // Subtle painted rim/inner shading on face
  const faceGrad = ctx.createRadialGradient(cx - 22, headY - 24, 10, cx, headY, headR);
  faceGrad.addColorStop(0, "rgba(255,255,255,0.12)");
  faceGrad.addColorStop(0.72, "rgba(225,232,244,0.18)");
  faceGrad.addColorStop(1, "rgba(135,152,185,0.42)");
  ctx.fillStyle = faceGrad;
  ctx.fill();

  ctx.lineWidth = 12;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.restore();

  // Hair / Headgear
  ctx.save();
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  if (role === "ascetic") {
    // Topknot jata bun
    ctx.beginPath();
    ctx.arc(cx, headY - 78, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, headY - 12, headR + 1, Math.PI * 1.08, Math.PI * 1.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (role === "dancer") {
    ctx.fillStyle = "#2b1d2e";
    ctx.beginPath();
    ctx.arc(cx, headY - 12, headR + 2, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold hair ornament
    ctx.fillStyle = "#ffd24c";
    ctx.beginPath();
    ctx.arc(cx, headY - 82, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Brush-painted hair cap
    ctx.beginPath();
    ctx.moveTo(cx - 66, headY - 26);
    ctx.quadraticCurveTo(cx - 48, headY - 94, cx - 4, headY - 88);
    ctx.lineTo(cx + 8, headY - 96);
    ctx.quadraticCurveTo(cx + 56, headY - 84, cx + 66, headY - 26);
    ctx.quadraticCurveTo(cx + 22, headY - 54, cx - 66, headY - 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Golden crown for king/prince when crowned
  if (role === "king") {
    ctx.fillStyle = "#ffd23f";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 44, headY - 68);
    ctx.lineTo(cx - 38, headY - 114);
    ctx.lineTo(cx - 12, headY - 90);
    ctx.lineTo(cx, headY - 124);
    ctx.lineTo(cx + 12, headY - 90);
    ctx.lineTo(cx + 38, headY - 114);
    ctx.lineTo(cx + 44, headY - 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const exprCache = new Map();
function getExpressionTexture(expr = "serene") {
  if (exprCache.has(expr)) return exprCache.get(expr);
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const ink = "#111216";

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";

  if (expr === "meditate") {
    // Peaceful closed curved eyes
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(92, 118, 16, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(164, 118, 16, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Gentle smile
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 152, 20, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (expr === "shocked") {
    // Wide circle eyes + pupils + O mouth
    ctx.lineWidth = 7;
    ctx.fillStyle = "#ffffff";
    [92, 164].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, 112, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, 112, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
    });
    // Raised eyebrows
    ctx.beginPath();
    ctx.moveTo(74, 80); ctx.lineTo(106, 74);
    ctx.moveTo(150, 74); ctx.lineTo(182, 80);
    ctx.stroke();
    // O mouth
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(128, 164, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === "determined") {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(92, 118, 10, 0, Math.PI * 2);
    ctx.arc(164, 118, 10, 0, Math.PI * 2);
    ctx.fill();
    // Angled determined brows
    ctx.beginPath();
    ctx.moveTo(74, 92); ctx.lineTo(108, 102);
    ctx.moveTo(182, 92); ctx.lineTo(148, 102);
    ctx.stroke();
    // Firm straight mouth
    ctx.beginPath();
    ctx.moveTo(108, 160); ctx.lineTo(148, 158);
    ctx.stroke();
  } else if (expr === "joy" || expr === "talking") {
    ctx.beginPath();
    ctx.arc(92, 114, 11, 0, Math.PI * 2);
    ctx.arc(164, 114, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(76, 90); ctx.quadraticCurveTo(92, 82, 108, 90);
    ctx.moveTo(148, 90); ctx.quadraticCurveTo(164, 82, 180, 90);
    ctx.stroke();
    // Open happy mouth
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(128, 150, 24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e87a7a";
    ctx.beginPath();
    ctx.arc(128, 166, 12, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    // Serene / calm default
    ctx.beginPath();
    ctx.arc(92, 116, 10, 0, Math.PI * 2);
    ctx.arc(164, 116, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(76, 94); ctx.quadraticCurveTo(92, 88, 108, 94);
    ctx.moveTo(148, 94); ctx.quadraticCurveTo(164, 88, 180, 94);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 152, 18, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  exprCache.set(expr, tex);
  return tex;
}

function createArmTexture(lengthPx = 180) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = lengthPx;
  const ctx = canvas.getContext("2d");
  ctx.strokeStyle = "#111216";
  ctx.fillStyle = "#111216";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(32, 14);
  ctx.quadraticCurveTo(38, lengthPx * 0.5, 32, lengthPx - 18);
  ctx.stroke();
  // Round hand dot
  ctx.beginPath();
  ctx.arc(32, lengthPx - 14, 11, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedArmTex = createArmTexture();

export function createStickman({
  torsoColor = "#f4c542",
  sashColor = "#d9534f",
  hairColor = "#4a2c18",
  role = "prince",
  sitting = false,
  scale = 1.0,
  halo = false
} = {}) {
  const group = new THREE.Group();
  const bodyTex = createBodyTexture({ torsoColor, sashColor, hairColor, role, sitting });

  const bodyGeo = new THREE.PlaneGeometry(1.35, 1.8);
  const footOffset = sitting ? 0.376 : 0.134; // align exact bottom pixel of feet/legs to group y = 0
  const bodyMat = new THREE.MeshBasicMaterial({
    map: bodyTex,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  const baseBodyY = 0.9 - footOffset;
  bodyMesh.position.y = baseBodyY;
  bodyMesh.castShadow = true;
  bodyMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: bodyTex,
    alphaTest: 0.45
  });
  group.add(bodyMesh);

  // Face expression plane in front of head
  const exprGeo = new THREE.PlaneGeometry(0.66, 0.66);
  const exprMat = new THREE.MeshBasicMaterial({
    map: getExpressionTexture("serene"),
    transparent: true,
    alphaTest: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const exprMesh = new THREE.Mesh(exprGeo, exprMat);
  const baseExprY = 1.32 - footOffset;
  exprMesh.position.set(0, baseExprY, 0.025);
  exprMesh.renderOrder = 2;
  group.add(exprMesh);

  // Articulated left and right stick arms (shoulder pivots)
  const armGeo = new THREE.PlaneGeometry(0.24, 0.62);
  armGeo.translate(0, -0.27, 0); // pivot at shoulder
  const armMat = new THREE.MeshBasicMaterial({
    map: sharedArmTex,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide
  });

  const baseArmY = 0.98 - footOffset;
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.22, baseArmY, 0.02);
  leftArm.castShadow = true;
  leftArm.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: sharedArmTex,
    alphaTest: 0.4
  });
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.22, baseArmY, 0.02);
  rightArm.castShadow = true;
  rightArm.customDepthMaterial = leftArm.customDepthMaterial;
  group.add(rightArm);

  let haloMesh = null;
  const baseHaloY = 1.36 - footOffset;
  if (halo) {
    const haloGeo = new THREE.RingGeometry(0.42, 0.46, 36);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffdf70,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, baseHaloY, -0.02);
    group.add(haloMesh);
  }

  group.scale.setScalar(scale);

  return {
    group,
    bodyMesh,
    exprMesh,
    leftArm,
    rightArm,
    haloMesh,
    baseBodyY,
    baseExprY,
    baseArmY,
    baseHaloY,
    baseScale: scale,
    currentExpr: "serene"
  };
}

export function setStickmanPose(rig, {
  expr = "serene",
  leftArm = -0.35,
  rightArm = 0.35,
  bobY = 0,
  squashX = 1,
  squashY = 1,
  tiltZ = 0,
  haloOpacity = 0.85
} = {}) {
  if (rig.currentExpr !== expr) {
    rig.exprMesh.material.map = getExpressionTexture(expr);
    rig.exprMesh.material.needsUpdate = true;
    rig.currentExpr = expr;
  }
  rig.leftArm.rotation.z = leftArm;
  rig.rightArm.rotation.z = rightArm;
  rig.group.scale.set(rig.baseScale * squashX, rig.baseScale * squashY, rig.baseScale);
  rig.bodyMesh.position.y = rig.baseBodyY + bobY;
  rig.exprMesh.position.y = rig.baseExprY + bobY;
  rig.leftArm.position.y = rig.baseArmY + bobY;
  rig.rightArm.position.y = rig.baseArmY + bobY;
  rig.group.rotation.z = tiltZ;
  if (rig.haloMesh) {
    rig.haloMesh.material.opacity = haloOpacity;
    rig.haloMesh.position.y = rig.baseHaloY + bobY;
  }
}
