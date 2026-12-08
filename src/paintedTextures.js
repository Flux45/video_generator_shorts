import * as THREE from "three";

// Seeded PRNG so all painterly textures are 100% deterministic frame-to-frame
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const textureCache = new Map();

export function createPaintedTexture({
  baseColor = "#d9c2a3",
  strokeColor = "#c4a882",
  accentColor = "#ebd9bc",
  pattern = "brush",
  seed = 42,
  size = 512,
  repeatX = 1,
  repeatY = 1
}) {
  const key = JSON.stringify({ baseColor, strokeColor, accentColor, pattern, seed, size, repeatX, repeatY });
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Broad painterly gouache brush strokes
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 18 + rand() * 70;
    const h = 4 + rand() * 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.45);
    ctx.globalAlpha = 0.08 + rand() * 0.14;
    ctx.fillStyle = rand() > 0.45 ? strokeColor : accentColor;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.globalAlpha = 1;

  if (pattern === "sandstone" || pattern === "brick") {
    const rows = 8;
    const rowH = size / rows;
    ctx.strokeStyle = "rgba(45, 32, 22, 0.34)";
    ctx.lineWidth = 3;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const cols = 4;
      const offset = (r % 2) * (size / (cols * 2));
      for (let c = 0; c <= cols; c++) {
        const x = (c * (size / cols) + offset) % size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  } else if (pattern === "checkered") {
    const cells = 6;
    const step = size / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? baseColor : strokeColor;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(c * step, r * step, step, step);
      }
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "wood") {
    ctx.strokeStyle = strokeColor;
    for (let i = 0; i < 45; i++) {
      const y = rand() * size;
      ctx.globalAlpha = 0.18 + rand() * 0.2;
      ctx.lineWidth = 1.5 + rand() * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.33, y + (rand() - 0.5) * 14, size * 0.66, y + (rand() - 0.5) * 14, size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "marble") {
    ctx.strokeStyle = accentColor;
    for (let i = 0; i < 16; i++) {
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.5 + rand() * 3;
      ctx.beginPath();
      let x = rand() * size;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < size) {
        y += 32;
        x += (rand() - 0.5) * 44;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "soilStrata") {
    const bands = [
      { h: 0.18, c: "#6b8c42" },
      { h: 0.25, c: "#b57445" },
      { h: 0.25, c: "#e6c373" },
      { h: 0.32, c: "#8c4a2b" }
    ];
    let curY = 0;
    bands.forEach((b) => {
      const bh = b.h * size;
      ctx.fillStyle = b.c;
      ctx.fillRect(0, curY, size, bh);
      curY += bh;
    });
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(35,20,10,0.22)";
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 2 + rand() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === "foliage") {
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.4 ? strokeColor : accentColor;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(rand() * size, rand() * size, 10 + rand() * 18, 6 + rand() * 12, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function createDiegeticSignTexture({
  title = "",
  subtitle = "",
  bg = "#1e2738",
  fg = "#ffffff",
  accent = "#f4c542",
  icon = ""
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 296);

  if (icon) {
    ctx.font = "64px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = accent;
    ctx.fillText(icon, 256, 108);
  }

  ctx.fillStyle = fg;
  ctx.font = (!icon && !subtitle) ? "900 88px Nirmala UI, Inter, Segoe UI, sans-serif" : "900 44px Nirmala UI, Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 256, icon ? 188 : (!subtitle ? 186 : 145));

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = "700 26px Inter, Segoe UI, sans-serif";
    ctx.fillText(subtitle, 256, icon ? 245 : 210);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGodRayTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "rgba(255, 244, 210, 0.72)");
  grad.addColorStop(0.45, "rgba(255, 236, 190, 0.28)");
  grad.addColorStop(1.0, "rgba(255, 236, 190, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Soft horizontal mask so beam edges fade cleanly
  ctx.globalCompositeOperation = "destination-in";
  const hGrad = ctx.createLinearGradient(0, 0, 256, 0);
  hGrad.addColorStop(0.0, "rgba(0,0,0,0)");
  hGrad.addColorStop(0.35, "rgba(0,0,0,1)");
  hGrad.addColorStop(0.65, "rgba(0,0,0,1)");
  hGrad.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
