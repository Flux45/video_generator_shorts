import * as THREE from "three";
import { createPaintedTexture, createDiegeticSignTexture } from "./paintedTextures.js";
import { createStickman, setStickmanPose } from "./stickmanRig.js";
import { createGodRayMesh } from "./lightingRig.js";

function makePaintedMat(opts, extra = {}) {
  const map = createPaintedTexture(opts);
  return new THREE.MeshStandardMaterial({
    map,
    roughness: extra.roughness ?? 0.78,
    metalness: extra.metalness ?? 0.08,
    ...extra
  });
}

function addShadows(obj, cast = true, receive = true) {
  obj.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = cast;
      n.receiveShadow = receive;
    }
  });
  return obj;
}

// Helper: builds a radiant Prabhamandal sunburst (bright sun + crisp ring behind/above head)
function createSunMandala({ radius = 0.85, spokes = 12, sunColor = 0xffe480, ringColor = 0xffd24c } = {}) {
  const g = new THREE.Group();
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.72, 36),
    new THREE.MeshBasicMaterial({ color: sunColor, transparent: true, opacity: 0.92 })
  );
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.86, radius * 0.96, 40),
    new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  g.add(sunDisc, outerRing);

  const spokeGeo = new THREE.ConeGeometry(radius * 0.11, radius * 0.55, 4);
  const spokeMat = new THREE.MeshBasicMaterial({ color: sunColor, transparent: true, opacity: 0.75 });
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const s = new THREE.Mesh(spokeGeo, spokeMat);
    s.position.set(Math.cos(a) * radius * 1.05, Math.sin(a) * radius * 1.05, -0.01);
    s.rotation.z = a - Math.PI / 2;
    g.add(s);
  }
  return g;
}

function buildPalaceSet() {
  const group = new THREE.Group();
  const marbleMat = makePaintedMat({ baseColor: "#e8dfd2", strokeColor: "#cbbba7", accentColor: "#fff8ee", pattern: "marble", seed: 11, repeatX: 3, repeatY: 3 }, { roughness: 0.55 });
  const sandstoneMat = makePaintedMat({ baseColor: "#d99f6c", strokeColor: "#b87a4a", accentColor: "#f0c492", pattern: "sandstone", seed: 22, repeatX: 2, repeatY: 2 });
  const goldMat = makePaintedMat({ baseColor: "#f0c243", strokeColor: "#c99418", accentColor: "#ffe896", pattern: "brush", seed: 33 }, { roughness: 0.3, metalness: 0.75 });
  const woodMat = makePaintedMat({ baseColor: "#7a4a2b", strokeColor: "#573119", accentColor: "#9c633b", pattern: "wood", seed: 44 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 14), marbleMat);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(14, 0.85, 0.4), sandstoneMat);
  wallBack.position.set(0, 0.425, -2.5);
  addShadows(wallBack);
  group.add(wallBack);

  [-1.85, 1.85].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 5.2, 16), sandstoneMat);
    col.position.set(x, 2.6, -2.4);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.82), goldMat);
    cap.position.set(x, 5.2, -2.4);
    addShadows(col); addShadows(cap);
    group.add(col, cap);
  });

  const skyline = new THREE.Group();
  const cityMat = makePaintedMat({ baseColor: "#8b6f78", strokeColor: "#5c4654", accentColor: "#c79a8b", pattern: "sandstone", seed: 51 });
  for (let i = -4; i <= 4; i++) {
    const h = 1.4 + ((i * 7 + 13) % 5) * 0.42;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 0.9), cityMat);
    b.position.set(i * 1.05, h / 2 - 0.8, -6.5 - Math.abs(i) * 0.25);
    skyline.add(b);
  }
  group.add(skyline);

  const ray = createGodRayMesh({ width: 2.6, height: 7.5, color: 0xffdf9e, opacity: 0.22 });
  ray.position.set(0.9, 5.8, -1.2);
  ray.rotation.z = 0.24;
  group.add(ray);

  const dreamsGroup = new THREE.Group();
  const dreamIcons = [
    { title: "श्वेत वृषभ", icon: "🐂", sub: "स्वप्न १" },
    { title: "गजराज", icon: "🐘", sub: "स्वप्न २" },
    { title: "सिह", icon: "🦁", sub: "स्वप्न ३" },
    { title: "चन्द्रमा", icon: "🌙", sub: "स्वप्न ४" }
  ];
  const dreamCards = dreamIcons.map((d, idx) => {
    const tex = createDiegeticSignTexture({ title: d.title, subtitle: d.sub, icon: d.icon, bg: "#1c233a", accent: "#ffd24c" });
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.62, 0.08),
      [goldMat, goldMat, goldMat, goldMat, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.65 }), goldMat]
    );
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    card.position.set((col - 0.5) * 1.04, 2.95 - row * 0.78, -0.9);
    addShadows(card);
    dreamsGroup.add(card);
    return card;
  });
  group.add(dreamsGroup);

  const cradleGroup = new THREE.Group();
  const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.72), woodMat);
  cradleBase.position.y = 0.21;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.64), makePaintedMat({ baseColor: "#f7d6e0", strokeColor: "#e6a8ba", accentColor: "#fff0f5", pattern: "brush", seed: 47 }));
  cushion.position.y = 0.49;
  [-0.55, 0.55].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.74), goldMat);
    rail.position.set(rx, 0.58, 0);
    addShadows(rail);
    cradleGroup.add(rail);
  });
  addShadows(cradleBase); addShadows(cushion);
  cradleGroup.add(cradleBase, cushion);

  const baby = createStickman({ torsoColor: "#ffd24c", sashColor: "#e85d3f", hairColor: "#3a2214", role: "prince", sitting: true, scale: 0.56, halo: true });
  baby.group.position.set(0, 0.56, 0.04);
  cradleGroup.add(baby.group);
  group.add(cradleGroup);

  const petals = new THREE.Group();
  const petalGeo = new THREE.SphereGeometry(0.07, 8, 8);
  petalGeo.scale(1.4, 0.3, 0.8);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xff9ec4, emissive: 0xff6fa8, emissiveIntensity: 0.45, roughness: 0.5 });
  for (let i = 0; i < 20; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set(((i * 37) % 8 - 4) * 0.45, 1 + (i % 5) * 0.7, ((i * 19) % 5 - 2) * 0.35);
    petals.add(p);
  }
  group.add(petals);

  const prince = createStickman({ torsoColor: "#f4c542", sashColor: "#d94e34", hairColor: "#3a2214", role: "king", scale: 1.0, halo: true });
  prince.group.position.set(0, 0, 0.25);
  const king = createStickman({ torsoColor: "#d45d3b", sashColor: "#f4c542", hairColor: "#634632", role: "king", scale: 0.88 });
  king.group.position.set(-0.92, 0, 0.05);
  const queen = createStickman({ torsoColor: "#b84b7a", sashColor: "#ffd24c", hairColor: "#2e1d1b", role: "dancer", scale: 0.86 });
  queen.group.position.set(0.92, 0, 0.05);

  group.add(prince.group, king.group, queen.group);

  return {
    group,
    update(t, shot) {
      const sub = shot.subScene;
      skyline.visible = sub === "balcony";
      prince.group.visible = sub === "balcony";
      dreamsGroup.visible = sub === "dreams";
      cradleGroup.visible = sub === "cradle";
      petals.visible = sub === "cradle" || sub === "dreams";
      king.group.visible = sub === "cradle";
      queen.group.visible = sub === "cradle" || sub === "dreams";

      if (sub === "balcony") {
        setStickmanPose(prince, { expr: "determined", leftArm: -0.25, rightArm: 0.55 + Math.sin(t * 2.2) * 0.12, bobY: Math.sin(t * 2.4) * 0.03 });
      } else if (sub === "dreams") {
        queen.group.position.set(0, 0, 0.4);
        setStickmanPose(queen, { expr: "joy", leftArm: -1.1, rightArm: 1.1, bobY: Math.sin(t * 2.2) * 0.03 });
        dreamCards.forEach((c, i) => {
          const pop = Math.max(0.01, Math.min(1, (t - shot.start - i * 0.7) * 3));
          c.scale.setScalar(pop);
        });
      } else if (sub === "cradle") {
        queen.group.position.set(0.92, 0, 0.05);
        cradleGroup.rotation.z = Math.sin(t * 2.0) * 0.025;
        setStickmanPose(baby, { expr: "joy", leftArm: -0.9, rightArm: 0.9, bobY: Math.sin(t * 3) * 0.015 });
        setStickmanPose(king, { expr: "joy", leftArm: -0.3, rightArm: 0.85, bobY: Math.sin(t * 2.1) * 0.02 });
        setStickmanPose(queen, { expr: "serene", leftArm: -0.85, rightArm: 0.3, bobY: Math.cos(t * 2.1) * 0.02 });
      }
      petals.children.forEach((p, idx) => {
        p.position.y = 4.4 - ((t * 0.65 + idx * 0.35) % 4.0);
        p.rotation.z = t * 1.4 + idx;
      });
    }
  };
}

function buildCivilizationSet() {
  const group = new THREE.Group();
  const earthFloor = makePaintedMat({ baseColor: "#7ca152", strokeColor: "#5d7d3a", accentColor: "#a1bf69", pattern: "foliage", seed: 61, repeatX: 4, repeatY: 4 });
  const soilMat = makePaintedMat({ baseColor: "#b57445", strokeColor: "#8c4a2b", accentColor: "#e6c373", pattern: "soilStrata", seed: 62 });
  const stoneMat = makePaintedMat({ baseColor: "#c9c3b8", strokeColor: "#9c9488", accentColor: "#ebe5da", pattern: "sandstone", seed: 63 });
  const trunkMat = makePaintedMat({ baseColor: "#825536", strokeColor: "#593720", accentColor: "#a6704b", pattern: "wood", seed: 65 });

  const ground = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 14), earthFloor);
  ground.position.y = -0.25;
  ground.receiveShadow = true;
  group.add(ground);

  const treesGroup = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({
    map: createPaintedTexture({ baseColor: "#f2c14e", strokeColor: "#d49a2a", accentColor: "#ffe680", pattern: "foliage", seed: 66 }),
    emissive: 0xffb833,
    emissiveIntensity: 0.9,
    roughness: 0.7
  });
  [-1.0, 1.0].forEach((tx) => {
    const tr = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.5, 12), trunkMat);
    trunk.position.y = 1.25;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), canopyMat);
    crown.position.y = 2.65;
    addShadows(trunk); addShadows(crown);
    tr.add(trunk, crown);
    tr.position.set(tx, 0, -1.3);
    treesGroup.add(tr);
  });
  group.add(treesGroup);

  const tabletsGroup = new THREE.Group();
  const arts = [
    { title: "असि (ASI)", sub: "रक्षा कला", icon: "⚔" },
    { title: "मसि (MASI)", sub: "लेखन कला", icon: "✍" },
    { title: "कृषि", sub: "खेती", icon: "🌾" },
    { title: "विद्या", sub: "ज्ञान", icon: "📜" },
    { title: "वाणिज्य", sub: "व्यापार", icon: "⚖" },
    { title: "शिल्प", sub: "कला-कौशल", icon: "🏺" }
  ];
  const tabletMeshes = arts.map((a, idx) => {
    const tex = createDiegeticSignTexture({ title: a.title, subtitle: a.sub, icon: a.icon, bg: "#21283b", accent: "#f4c542" });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.66, 0.12),
      [stoneMat, stoneMat, stoneMat, stoneMat, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.58, roughness: 0.4 }), stoneMat]
    );
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    mesh.position.set((col - 0.5) * 1.18, 3.18 - row * 0.78, -0.8);
    addShadows(mesh);
    tabletsGroup.add(mesh);
    return mesh;
  });
  group.add(tabletsGroup);

  const scriptsGroup = new THREE.Group();
  const brahmiTex = createDiegeticSignTexture({ title: "ब्राह्मी लिपि", subtitle: "अ  आ  इ  क  ख", icon: "✒", bg: "#261d36", accent: "#ffd24c" });
  const sundariTex = createDiegeticSignTexture({ title: "अंक विद्या", subtitle: "१ · २ · ३ · ∞", icon: "📐", bg: "#1c2d3a", accent: "#7ee8fa" });
  const bBoard = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 0.1), new THREE.MeshStandardMaterial({ map: brahmiTex, emissiveMap: brahmiTex, emissive: 0xffffff, emissiveIntensity: 0.55 }));
  bBoard.position.set(-0.58, 2.35, -0.6);
  const sBoard = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 0.1), new THREE.MeshStandardMaterial({ map: sundariTex, emissiveMap: sundariTex, emissive: 0xffffff, emissiveIntensity: 0.55 }));
  sBoard.position.set(0.58, 2.35, -0.6);
  addShadows(bBoard); addShadows(sBoard);
  scriptsGroup.add(bBoard, sBoard);
  group.add(scriptsGroup);

  const workshopGroup = new THREE.Group();
  const soilRow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.8), soilMat);
  soilRow.position.set(-1.95, 0.11, 0.55);
  const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.36, 18), stoneMat);
  wheelBase.position.set(0, 0.18, 0.65);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.38, 16), makePaintedMat({ baseColor: "#c86d44", strokeColor: "#9c4d2b", accentColor: "#e69065", pattern: "brush", seed: 67 }));
  pot.position.set(0, 0.55, 0.65);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 0.65), trunkMat);
  desk.position.set(1.95, 0.29, 0.6);
  addShadows(soilRow); addShadows(wheelBase); addShadows(pot); addShadows(desk);
  workshopGroup.add(soilRow, wheelBase, pot, desk);
  group.add(workshopGroup);

  const rishabha = createStickman({ torsoColor: "#f4c542", sashColor: "#d94e34", hairColor: "#3a2214", role: "prince", scale: 0.96, halo: true });
  const cit1 = createStickman({ torsoColor: "#4ea3d1", hairColor: "#3b2c20", role: "citizen", scale: 0.86 });
  const cit2 = createStickman({ torsoColor: "#74b85e", hairColor: "#5c3b28", role: "citizen", scale: 0.86 });
  const cit3 = createStickman({ torsoColor: "#d96b43", hairColor: "#2b201b", role: "citizen", scale: 0.86 });
  const daughter1 = createStickman({ torsoColor: "#e87ea1", hairColor: "#2e1d1b", role: "dancer", scale: 0.78 });
  const daughter2 = createStickman({ torsoColor: "#63b8c9", hairColor: "#2e1d1b", role: "dancer", scale: 0.78 });
  group.add(rishabha.group, cit1.group, cit2.group, cit3.group, daughter1.group, daughter2.group);

  return {
    group,
    update(t, shot) {
      const sub = shot.subScene;
      treesGroup.visible = sub === "kalpavriksha";
      tabletsGroup.visible = sub === "tablets";
      scriptsGroup.visible = sub === "scripts";
      workshopGroup.visible = sub === "workshop";
      daughter1.group.visible = sub === "scripts";
      daughter2.group.visible = sub === "scripts";

      if (sub === "kalpavriksha") {
        const fade = Math.max(0.08, 1.0 - (t - shot.start) / (shot.end - shot.start));
        canopyMat.emissiveIntensity = fade * 1.1;
        rishabha.group.visible = false;
        [cit1, cit2, cit3].forEach((c, idx) => {
          c.group.visible = true;
          c.group.position.set((idx - 1) * 0.9, 0, 0.45);
          setStickmanPose(c, { expr: "shocked", leftArm: -2.1 + Math.sin(t * 6 + idx) * 0.25, rightArm: 2.1 - Math.cos(t * 6 + idx) * 0.25, bobY: Math.abs(Math.sin(t * 5 + idx)) * 0.05 });
        });
      } else if (sub === "tablets") {
        rishabha.group.visible = true;
        rishabha.group.position.set(0, 0, 0.85);
        setStickmanPose(rishabha, { expr: "determined", leftArm: -0.4, rightArm: 1.85 + Math.sin(t * 3) * 0.18, bobY: Math.sin(t * 2.5) * 0.025 });
        cit1.group.visible = true; cit1.group.position.set(-1.05, 0, 1.15);
        cit2.group.visible = true; cit2.group.position.set(1.05, 0, 1.15);
        cit3.group.visible = false;
        setStickmanPose(cit1, { expr: "joy", leftArm: -0.3, rightArm: 0.9 });
        setStickmanPose(cit2, { expr: "joy", leftArm: -0.9, rightArm: 0.3 });
        tabletMeshes.forEach((m, i) => {
          const local = Math.max(0.01, Math.min(1, (t - shot.start - i * 0.55) * 3.0));
          m.scale.setScalar(local);
        });
      } else if (sub === "scripts") {
        rishabha.group.visible = true;
        rishabha.group.position.set(0, 0, 0.2);
        setStickmanPose(rishabha, { expr: "serene", leftArm: -1.1, rightArm: 1.1 });
        cit1.group.visible = false; cit2.group.visible = false; cit3.group.visible = false;
        daughter1.group.position.set(-0.88, 0, 0.55);
        daughter2.group.position.set(0.88, 0, 0.55);
        setStickmanPose(daughter1, { expr: "joy", leftArm: -0.3, rightArm: 1.3 + Math.sin(t * 4) * 0.2 });
        setStickmanPose(daughter2, { expr: "joy", leftArm: -1.3 - Math.cos(t * 4) * 0.2, rightArm: 0.3 });
      } else if (sub === "workshop") {
        rishabha.group.visible = false;
        cit1.group.visible = true; cit1.group.position.set(-1.95, 0, 0.0);
        cit2.group.visible = true; cit2.group.position.set(0, 0, 0.0);
        cit3.group.visible = true; cit3.group.position.set(1.95, 0, 0.0);
        pot.rotation.y = t * 5.0;
        setStickmanPose(cit1, { expr: "determined", leftArm: -1.1 + Math.sin(t * 4) * 0.2, rightArm: 1.1 - Math.sin(t * 4) * 0.2 });
        setStickmanPose(cit2, { expr: "joy", leftArm: -0.9 + Math.cos(t * 5) * 0.15, rightArm: 0.9 - Math.cos(t * 5) * 0.15 });
        setStickmanPose(cit3, { expr: "serene", leftArm: -0.4, rightArm: 1.0 + Math.sin(t * 6) * 0.25 });
      }
    }
  };
}

function buildCourtSet() {
  const group = new THREE.Group();
  const floorMat = makePaintedMat({ baseColor: "#262336", strokeColor: "#1a1726", accentColor: "#3d3752", pattern: "checkered", seed: 71, repeatX: 3, repeatY: 3 }, { roughness: 0.45 });
  const wallMat = makePaintedMat({ baseColor: "#3f2e3e", strokeColor: "#2a1e29", accentColor: "#634659", pattern: "sandstone", seed: 72, repeatX: 3, repeatY: 2 });
  const goldMat = makePaintedMat({ baseColor: "#f4c542", strokeColor: "#bd8815", accentColor: "#ffeb99", pattern: "brush", seed: 73 }, { roughness: 0.25, metalness: 0.8 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 14), floorMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 0.5), wallMat);
  backWall.position.set(0, 3.5, -3.5);
  addShadows(backWall);
  group.add(backWall);

  const portal = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x5c85d6, emissive: 0x3b63b8, emissiveIntensity: 1.3 }));
  portal.position.set(0, 1.65, -3.5);
  group.add(portal);

  const ray = createGodRayMesh({ width: 2.3, height: 6.2, color: 0xffd78c, opacity: 0.25 });
  ray.position.set(0, 6.0, 0.1);
  group.add(ray);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.95, 16), wallMat);
  pedestal.position.set(-0.78, 0.475, 0.55);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 20), goldMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(-0.78, 1.0, 0.55);
  addShadows(pedestal); addShadows(crown);
  group.add(pedestal, crown);

  // Swirling silk ribbons dissolving for Nilanjana (distinct from stars/sun)
  const ribbons = new THREE.Group();
  const ribGeo = new THREE.BoxGeometry(0.22, 0.04, 0.04);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xff75a8, emissive: 0xff4d8d, emissiveIntensity: 1.2 });
  for (let i = 0; i < 18; i++) ribbons.add(new THREE.Mesh(ribGeo, ribMat));
  group.add(ribbons);

  const king = createStickman({ torsoColor: "#f4c542", sashColor: "#d94e34", hairColor: "#3a2214", role: "king", scale: 0.96, halo: true });
  const ascetic = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", scale: 0.96, halo: true });
  const dancer = createStickman({ torsoColor: "#e64f8a", sashColor: "#ffd24c", hairColor: "#2b1d2e", role: "dancer", scale: 0.92 });
  group.add(king.group, ascetic.group, dancer.group);

  return {
    group,
    update(t, shot) {
      const sub = shot.subScene;
      pedestal.visible = sub === "walkAway";
      crown.visible = sub === "walkAway";
      portal.visible = sub === "walkAway";

      if (sub === "dance") {
        king.group.visible = true;
        ascetic.group.visible = false;
        dancer.group.visible = true;
        ribbons.visible = false;
        king.group.position.set(-0.72, 0, 0.45);
        dancer.group.position.set(0.48 + Math.sin(t * 2.2) * 0.25, 0, 0.15);
        setStickmanPose(king, { expr: "serene", leftArm: -0.3, rightArm: 0.3 });
        setStickmanPose(dancer, {
          expr: "joy",
          leftArm: -1.6 + Math.sin(t * 5) * 0.4,
          rightArm: 1.6 + Math.cos(t * 5) * 0.4,
          bobY: Math.abs(Math.sin(t * 4)) * 0.12,
          tiltZ: Math.sin(t * 2.5) * 0.12
        });
      } else if (sub === "vanish") {
        king.group.visible = true;
        ascetic.group.visible = false;
        king.group.position.set(-0.45, 0, 0.6);
        const dt = t - shot.start;
        const vanished = dt > 0.9;
        dancer.group.visible = !vanished;
        ribbons.visible = vanished;
        setStickmanPose(king, {
          expr: vanished ? "shocked" : "serene",
          leftArm: vanished ? -0.9 : -0.3,
          rightArm: vanished ? 0.9 : 0.3,
          squashX: vanished && dt < 1.2 ? 0.92 : 1,
          squashY: vanished && dt < 1.2 ? 1.07 : 1
        });
        if (vanished) {
          const p = Math.min(1, (dt - 0.9) / 4.0);
          ribbons.children.forEach((m, idx) => {
            const ang = idx * 0.6 + t * 2.5;
            m.position.set(0.55 + Math.cos(ang) * p * 1.1, 0.7 + (idx % 6) * 0.2 + p * 1.4, 0.2 + Math.sin(ang) * p * 0.8);
            m.rotation.z = ang;
            m.scale.setScalar(Math.max(0.01, 1 - p));
          });
        }
      } else if (sub === "walkAway") {
        king.group.visible = false;
        dancer.group.visible = false;
        ribbons.visible = false;
        ascetic.group.visible = true;
        const p = Math.min(1, (t - shot.start) / (shot.end - shot.start));
        ascetic.group.position.set(0.15, 0, 0.55 - p * 3.8);
        setStickmanPose(ascetic, {
          expr: "determined",
          leftArm: Math.sin(t * 7) * 0.35,
          rightArm: -Math.sin(t * 7) * 0.35,
          bobY: Math.abs(Math.sin(t * 7)) * 0.05
        });
      }
    }
  };
}

function buildForestSet() {
  const group = new THREE.Group();
  const mossMat = makePaintedMat({ baseColor: "#2f4f38", strokeColor: "#1d3324", accentColor: "#4b7552", pattern: "foliage", seed: 81, repeatX: 4, repeatY: 4 });
  const barkMat = makePaintedMat({ baseColor: "#8c6144", strokeColor: "#69452d", accentColor: "#ab7a58", pattern: "wood", seed: 82 });
  const leafMat = makePaintedMat({ baseColor: "#2d6b3f", strokeColor: "#1b4a29", accentColor: "#4da362", pattern: "foliage", seed: 83 });
  const stoneMat = makePaintedMat({ baseColor: "#7b828c", strokeColor: "#555c66", accentColor: "#a2aab5", pattern: "sandstone", seed: 84 });

  const ground = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 16), mossMat);
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  group.add(ground);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 3.6, 14), barkMat);
  trunk.position.set(0, 1.8, -1.7);
  const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), leafMat);
  canopy.scale.set(1.35, 0.75, 1.1);
  canopy.position.set(0, 4.1, -1.4);
  addShadows(trunk); addShadows(canopy);
  group.add(trunk, canopy);

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.0, 0.32, 18), stoneMat);
  slab.position.set(0, 0.16, 0.1);
  addShadows(slab);
  group.add(slab);

  // Falling painted green leaves for Tapas seasons (replaces repetitive golden dots!)
  const leaves = new THREE.Group();
  const leafGeo = new THREE.SphereGeometry(0.06, 6, 6);
  leafGeo.scale(1.5, 0.25, 0.7);
  const leafDropMat = new THREE.MeshStandardMaterial({ color: 0x76b852, roughness: 0.7 });
  for (let i = 0; i < 22; i++) leaves.add(new THREE.Mesh(leafGeo, leafDropMat));
  group.add(leaves);

  // Radiant Prabhamandal Sun-Ring for Kevala Jnana (Shot 13) — crisp sunburst behind head!
  const enlightenRay = createGodRayMesh({ width: 2.2, height: 7.0, color: 0xffe485, opacity: 0.36 });
  enlightenRay.position.set(0, 6.2, 0.1);
  group.add(enlightenRay);

  const kevalaMandala = createSunMandala({ radius: 0.85, spokes: 12, sunColor: 0xffe480, ringColor: 0xffd24c });
  kevalaMandala.position.set(0, 1.45, -0.15);
  group.add(kevalaMandala);

  const almsProps = new THREE.Group();
  const pitcher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.42, 14),
    makePaintedMat({ baseColor: "#e6b447", strokeColor: "#b8841f", accentColor: "#ffe28a", pattern: "brush", seed: 85 }, { roughness: 0.25, metalness: 0.78 })
  );
  pitcher.position.set(0.24, 1.25, 0.35);
  pitcher.rotation.z = 0.72;
  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.05, 0.46, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffc833, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 })
  );
  stream.position.set(-0.08, 1.0, 0.35);
  stream.rotation.z = -0.32;
  almsProps.add(pitcher, stream);
  group.add(almsProps);

  const rishabhaSit = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", sitting: true, scale: 0.96, halo: true });
  rishabhaSit.group.position.set(0, 0.32, 0.1);
  const rishabhaStand = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", sitting: false, scale: 0.96, halo: true });
  const shreyans = createStickman({ torsoColor: "#5798c9", sashColor: "#f4c542", hairColor: "#3a2214", role: "prince", scale: 0.94 });
  group.add(rishabhaSit.group, rishabhaStand.group, shreyans.group);

  return {
    group,
    update(t, shot) {
      const sub = shot.subScene;
      const isAlms = sub === "alms";
      const isEnlighten = sub === "enlighten";

      slab.visible = !isAlms;
      rishabhaSit.group.visible = !isAlms;
      rishabhaStand.group.visible = isAlms;
      shreyans.group.visible = isAlms;
      almsProps.visible = isAlms;
      leaves.visible = sub === "orbitTapas";
      enlightenRay.visible = isEnlighten;
      kevalaMandala.visible = isEnlighten;

      if (isAlms) {
        rishabhaStand.group.position.set(-0.62, 0, 0.3);
        shreyans.group.position.set(0.68, 0, 0.3);
        stream.scale.y = 0.85 + 0.2 * Math.sin(t * 8);
        setStickmanPose(rishabhaStand, { expr: "serene", leftArm: -0.95, rightArm: 1.05 });
        setStickmanPose(shreyans, { expr: "joy", leftArm: -1.15, rightArm: 0.35 });
      } else {
        setStickmanPose(rishabhaSit, {
          expr: isEnlighten ? "joy" : "meditate",
          leftArm: -0.65,
          rightArm: 0.65,
          bobY: isEnlighten ? Math.sin(t * 2.5) * 0.03 : 0,
          haloOpacity: isEnlighten ? 0.95 : 0.65
        });
        if (isEnlighten) {
          kevalaMandala.rotation.z = t * 0.25;
        }
      }

      if (leaves.visible) {
        leaves.children.forEach((m, i) => {
          m.position.set(Math.sin(t + i) * 1.4, 3.6 - ((t * 0.7 + i * 0.32) % 3.5), Math.cos(t + i * 1.3) * 1.1);
          m.rotation.set(t + i, t * 0.7, i);
        });
      }
    }
  };
}

function buildTeachingsSet() {
  const group = new THREE.Group();
  const marbleMat = makePaintedMat({ baseColor: "#e6dfd3", strokeColor: "#c7bcab", accentColor: "#fffaf2", pattern: "marble", seed: 91, repeatX: 3, repeatY: 3 });
  const goldMat = makePaintedMat({ baseColor: "#f4c542", strokeColor: "#bf8818", accentColor: "#ffeb99", pattern: "brush", seed: 92 }, { roughness: 0.25, metalness: 0.75 });
  const stoneMat = makePaintedMat({ baseColor: "#8c939e", strokeColor: "#656c78", accentColor: "#b4bcc7", pattern: "sandstone", seed: 93 });
  const vineMat = makePaintedMat({ baseColor: "#3e7a47", strokeColor: "#27522d", accentColor: "#61a86b", pattern: "foliage", seed: 94 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 16), marbleMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  group.add(floor);

  const pavGroup = new THREE.Group();
  [
    { r: 3.1, y: 0.175, m: marbleMat },
    { r: 2.1, y: 0.525, m: marbleMat },
    { r: 1.1, y: 0.875, m: goldMat }
  ].forEach((tier) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r + 0.15, 0.35, 32), tier.m);
    ring.position.y = tier.y;
    addShadows(ring);
    pavGroup.add(ring);
  });
  const listeners = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const c = createStickman({ torsoColor: ["#4ea3d1", "#74b85e", "#d96b43", "#8866c9", "#e09f3e", "#d15c7f"][i], sitting: true, scale: 0.62 });
    const r = i % 2 === 0 ? 2.55 : 1.58;
    const yTop = i % 2 === 0 ? 0.35 : 0.70;
    c.group.position.set(Math.cos(a) * r, yTop, Math.sin(a) * r);
    listeners.push(c);
    pavGroup.add(c.group);
  }
  group.add(pavGroup);

  const ahimsaGroup = new THREE.Group();
  const emblemTex = createDiegeticSignTexture({ title: "अहिंसा", subtitle: "AHIMSA", icon: "✋", bg: "#1c2b3a", accent: "#ffd24c" });
  const emblemRim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.12, 32), goldMat);
  emblemRim.rotation.x = Math.PI / 2;
  const emblemFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.70, 32),
    new THREE.MeshStandardMaterial({ map: emblemTex, emissiveMap: emblemTex, emissive: 0xffffff, emissiveIntensity: 0.72 })
  );
  emblemFace.position.z = 0.07;
  const emblem = new THREE.Group();
  emblem.add(emblemRim, emblemFace);
  emblem.position.set(0, 2.3, -0.75);
  addShadows(emblemRim);
  ahimsaGroup.add(emblem);
  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff7eb6, emissive: 0xff4d94, emissiveIntensity: 0.4 }));
    f.position.set(i * 0.45, 0.1, 0.8 + (i % 2) * 0.25);
    ahimsaGroup.add(f);
  }
  group.add(ahimsaGroup);

  const scaleGroup = new THREE.Group();
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.3, 12), goldMat);
  pillar.position.set(-0.2, 1.15, -0.3);
  const beam = new THREE.Group();
  beam.position.set(-0.2, 2.3, -0.3);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.09), goldMat);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), goldMat);
  chest.position.set(-0.9, -0.38, 0);
  const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), new THREE.MeshStandardMaterial({ color: 0xffb3d9, emissive: 0xff80bf, emissiveIntensity: 1.2 }));
  lotus.position.set(0.9, -0.38, 0);
  addShadows(pillar); addShadows(bar); addShadows(chest);
  beam.add(bar, chest, lotus);
  scaleGroup.add(pillar, beam);
  group.add(scaleGroup);

  const elephantGroup = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.28, 24), marbleMat);
  ped.position.y = 0.14;
  const eBody = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), stoneMat);
  eBody.scale.set(1.25, 0.92, 0.85);
  eBody.position.set(-0.08, 1.12, 0);
  const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), stoneMat);
  eHead.position.set(0.75, 1.32, 0);
  const eTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.72, 12), stoneMat);
  eTrunk.position.set(1.12, 0.98, 0);
  eTrunk.rotation.z = 0.35;
  const eEarL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.44), stoneMat);
  eEarL.position.set(0.62, 1.38, 0.42);
  const eEarR = eEarL.clone(); eEarR.position.z = -0.42;
  const eTail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.52, 8), stoneMat);
  eTail.position.set(-0.92, 0.95, 0);
  eTail.rotation.z = -0.45;
  [[-0.45, 0.3], [-0.45, -0.3], [0.35, 0.3], [0.35, -0.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.62, 10), stoneMat);
    leg.position.set(lx, 0.58, lz);
    addShadows(leg);
    elephantGroup.add(leg);
  });
  addShadows(ped); addShadows(eBody); addShadows(eHead); addShadows(eTrunk); addShadows(eEarL); addShadows(eEarR); addShadows(eTail);
  elephantGroup.add(ped, eBody, eHead, eTrunk, eEarL, eEarR, eTail);

  const elLabels = [
    { pos: [1.4, 2.2, 0.2], text: "भाला?" },
    { pos: [0.35, 2.45, 0.9], text: "पंखा?" },
    { pos: [-1.25, 2.1, 0.2], text: "रस्सी?" }
  ].map((cfg) => {
    const tex = createDiegeticSignTexture({ title: cfg.text, bg: "#ffffff", fg: "#111216", accent: "#f4c542" });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.42), new THREE.MeshBasicMaterial({ map: tex }));
    s.position.set(...cfg.pos);
    elephantGroup.add(s);
    return s;
  });

  const viewers = [
    createStickman({ torsoColor: "#4ea3d1", scale: 0.78 }),
    createStickman({ torsoColor: "#74b85e", scale: 0.78 }),
    createStickman({ torsoColor: "#d96b43", scale: 0.78 })
  ];
  viewers[0].group.position.set(1.55, 0, 0.15);
  viewers[1].group.position.set(0.35, 0, 1.55);
  viewers[2].group.position.set(-1.5, 0, 0.15);
  viewers.forEach((v) => elephantGroup.add(v.group));
  elephantGroup.scale.setScalar(0.86);
  group.add(elephantGroup);

  const brothersGroup = new THREE.Group();
  const bahubali = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", scale: 0.98, halo: true });
  bahubali.group.position.set(-0.55, 0, 0.2);
  const bharata = createStickman({ torsoColor: "#f4c542", sashColor: "#d94e34", hairColor: "#3a2214", role: "king", scale: 0.95 });
  bharata.group.position.set(0.72, 0, 0.35);
  const vine1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 18), vineMat);
  vine1.rotation.x = Math.PI / 2;
  vine1.position.set(-0.55, 0.28, 0.24);
  const vine2 = vine1.clone();
  vine2.position.y = 0.56;
  brothersGroup.add(bahubali.group, bharata.group, vine1, vine2);
  group.add(brothersGroup);

  const teacher = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", sitting: true, scale: 0.95, halo: true });
  const walker = createStickman({ torsoColor: "#63a375", hairColor: "#3a2214", role: "citizen", scale: 0.94 });
  group.add(teacher.group, walker.group);

  return {
    group,
    update(t, shot) {
      const sub = shot.subScene;
      pavGroup.visible = sub === "pavilion";
      ahimsaGroup.visible = sub === "ahimsa";
      scaleGroup.visible = sub === "aparigraha";
      elephantGroup.visible = sub === "elephant";
      brothersGroup.visible = sub === "brothers";

      if (sub === "pavilion") {
        teacher.group.visible = true;
        walker.group.visible = false;
        teacher.group.position.set(0, 1.05, 0);
        setStickmanPose(teacher, { expr: "serene", leftArm: -0.5, rightArm: 0.5, bobY: Math.sin(t * 2) * 0.025 });
        listeners.forEach((c, idx) => setStickmanPose(c, { expr: "serene", bobY: Math.sin(t * 2 + idx) * 0.018 }));
      } else if (sub === "ahimsa") {
        teacher.group.visible = false;
        walker.group.visible = true;
        const p = Math.sin(t * 2.2) * 0.75;
        walker.group.position.set(p, Math.abs(Math.sin(t * 4.4)) * 0.14, 0.45);
        setStickmanPose(walker, { expr: "serene", leftArm: -0.5, rightArm: 0.5 });
        emblem.rotation.y = Math.sin(t * 1.4) * 0.2;
      } else if (sub === "aparigraha") {
        teacher.group.visible = false;
        walker.group.visible = true;
        walker.group.position.set(0.95, 0, 0.65);
        beam.rotation.z = Math.sin(t * 2.5) * 0.12 + 0.24;
        setStickmanPose(walker, { expr: "joy", leftArm: -1.4, rightArm: 1.4, bobY: Math.sin(t * 3) * 0.03 });
      } else if (sub === "elephant") {
        teacher.group.visible = false;
        walker.group.visible = false;
        elLabels.forEach((l, idx) => {
          l.lookAt(0, 2.2, 8);
          l.position.y = (idx === 1 ? 2.45 : 2.15) + Math.sin(t * 3 + idx) * 0.05;
        });
        viewers.forEach((v) => setStickmanPose(v, { expr: "shocked", leftArm: -0.7, rightArm: 1.0 }));
      } else if (sub === "brothers") {
        teacher.group.visible = false;
        walker.group.visible = false;
        setStickmanPose(bahubali, { expr: "meditate", leftArm: -0.15, rightArm: 0.15 });
        setStickmanPose(bharata, { expr: "serene", leftArm: -0.75, rightArm: 0.75, bobY: Math.sin(t * 2) * 0.02 });
      }
    }
  };
}

function buildCosmosSet() {
  const group = new THREE.Group();
  const peakMat = makePaintedMat({ baseColor: "#465878", strokeColor: "#2a364d", accentColor: "#89a3cc", pattern: "sandstone", seed: 101 });
  const summitMat = makePaintedMat({ baseColor: "#d9b04a", strokeColor: "#a67b24", accentColor: "#f2d179", pattern: "sandstone", seed: 102 }, { roughness: 0.75, metalness: 0.12 });

  // Mount Ashtapada stepped summit platform (exact top at y = 2.78)
  const mountain = new THREE.Mesh(new THREE.ConeGeometry(3.0, 2.6, 8), peakMat);
  mountain.position.set(0, 1.3, -1.0);
  const summitSlab = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.28, 16), summitMat);
  summitSlab.position.set(0, 2.64, -1.0);
  addShadows(mountain); addShadows(summitSlab);
  group.add(mountain, summitSlab);

  // Bright Sun Mandala + Halo Ring directly behind Rishabhanatha's head for Nirvana (NO repetitive floating dots!)
  const nirvanaSun = createSunMandala({ radius: 0.96, spokes: 16, sunColor: 0xffea94, ringColor: 0xffd24c });
  nirvanaSun.position.set(0, 3.92, -1.25);
  group.add(nirvanaSun);

  // Overhead Siddhashila luminous crescent arc cleanly ABOVE the head and sun-mandala
  const siddhashila = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.075, 12, 40, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffe68a, emissive: 0xffd24c, emissiveIntensity: 1.8 })
  );
  siddhashila.rotation.z = Math.PI;
  siddhashila.position.set(0, 6.45, -1.15);
  group.add(siddhashila);

  // Subtle upward liberation column
  const nirvanaRay = createGodRayMesh({ width: 1.8, height: 4.8, color: 0xffe485, opacity: 0.35 });
  nirvanaRay.position.set(0, 6.2, -1.0);
  group.add(nirvanaRay);

  // Deep-space distant starfield + 24 Tirthankara arch stars (Shot 20 only)
  const archStars = new THREE.Group();
  const starGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffeaa3, emissive: 0xffd54f, emissiveIntensity: 2.0 });
  for (let i = 0; i < 24; i++) {
    const s = new THREE.Mesh(starGeo, starMat);
    const a = Math.PI * 0.15 + (i / 23) * Math.PI * 0.7;
    s.position.set(Math.cos(a) * 2.5, 3.3 + Math.sin(a) * 2.5, -1.8);
    archStars.add(s);
  }
  group.add(archStars);

  const bgStars = new THREE.Group();
  const bgStarGeo = new THREE.SphereGeometry(0.028, 6, 6);
  const bgStarMat = new THREE.MeshBasicMaterial({ color: 0xdce8ff });
  for (let i = 0; i < 70; i++) {
    const bs = new THREE.Mesh(bgStarGeo, bgStarMat);
    bs.position.set(((i * 73) % 18) - 9, ((i * 41) % 12) + 0.5, -7 - (i % 5) * 2);
    bgStars.add(bs);
  }
  group.add(bgStars);

  const asc = createStickman({ torsoColor: "#f0e6d2", hairColor: "#3a2214", role: "ascetic", sitting: true, scale: 0.94, halo: true });
  asc.group.position.set(0, 2.78, -0.95);
  group.add(asc.group);

  return {
    group,
    update(t, shot) {
      const isNirvana = shot.subScene === "nirvana";
      nirvanaSun.visible = true;
      nirvanaSun.rotation.z = t * 0.15;
      archStars.visible = !isNirvana;
      asc.group.position.set(0, 2.78, -0.95);
      setStickmanPose(asc, { expr: "meditate", leftArm: -0.65, rightArm: 0.65, haloOpacity: 0.95 });
    }
  };
}

export function createAllSets(scene) {
  const sets = {
    ayodhya: buildPalaceSet(),
    civilization: buildCivilizationSet(),
    court: buildCourtSet(),
    forest: buildForestSet(),
    teachings: buildTeachingsSet(),
    cosmos: buildCosmosSet()
  };
  Object.values(sets).forEach((s) => {
    s.group.visible = false;
    scene.add(s.group);
  });
  return sets;
}
