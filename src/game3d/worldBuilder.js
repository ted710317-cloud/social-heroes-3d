import * as THREE from 'three';
import { MAP_W, MAP_H, TILE_SIZE, ZONE_1_GRID, ZONE_1_PLACEMENTS } from '../data/chapter1Data.js';
import { ART_PATHS, attachPixelShadow, createPixelStandeeMaterial, loadPixelTexture } from './artAssets.js';

export function gridToWorld(gx, gy) {
  return {
    x: (gx - MAP_W / 2 + 0.5) * TILE_SIZE,
    z: (gy - MAP_H / 2 + 0.5) * TILE_SIZE
  };
}

export function worldToGrid(wx, wz) {
  return {
    gx: wx / TILE_SIZE + MAP_W / 2 - 0.5,
    gy: wz / TILE_SIZE + MAP_H / 2 - 0.5
  };
}

function tileMat(src, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: loadPixelTexture(src),
    roughness: opts.roughness ?? 0.88,
    metalness: opts.metalness ?? 0.02,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0.05,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

function buildLandmarkStandee(lmId) {
  const g = new THREE.Group();

  // Subtle mossy stone diorama foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.22, 5.4),
    flatMat(0x5b645c, { roughness: 0.92 })
  );
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(5.56, 0.08, 5.56),
    flatMat(lmId === 'lm_green_energy' ? 0x16a34a : lmId === 'lm_hydro' ? 0x0284c7 : lmId === 'lm_thermal' ? 0xc2410c : 0x0369a1)
  );
  trim.position.y = 0.23;
  g.add(trim);

  // Upright crisp pixel-art landmark standee with true pixel-silhouette shadow
  const billboard = new THREE.Group();
  const standee = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 5.4),
    createPixelStandeeMaterial(ART_PATHS.LANDMARKS[lmId])
  );
  standee.position.y = 2.8;
  attachPixelShadow(standee, ART_PATHS.LANDMARKS[lmId], 0.22);
  billboard.add(standee);
  g.add(billboard);

  // Local HD-2D PointLights & environmental accents per power plant
  const extra = {};
  if (lmId === 'lm_thermal') {
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.38, 0),
        flatMat(0x94a3b8, { transparent: true, opacity: 0.68 })
      );
      puff.position.set(-0.9 + (i % 2) * 1.4, 5.0 + i * 0.6, -0.4);
      g.add(puff);
      puffs.push({ mesh: puff, baseX: puff.position.x, phase: i * 0.9 });
    }
    const furnaceLight = new THREE.PointLight(0xf97316, 2.2, 14, 1.6);
    furnaceLight.position.set(0, 1.8, 2.4);
    g.add(furnaceLight);
    extra.puffs = puffs;
    extra.localLight = furnaceLight;
    extra.baseLightInt = 2.2;
  } else if (lmId === 'lm_hydro') {
    const mist = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 2.2, 0.4, 12),
      flatMat(0x38bdf8, { transparent: true, opacity: 0.35, emissive: 0x0284c7, emissiveIntensity: 0.35 })
    );
    mist.position.set(0, 0.6, 1.8);
    g.add(mist);
    const hydroLight = new THREE.PointLight(0x38bdf8, 1.5, 13, 1.6);
    hydroLight.position.set(0, 2.2, 2.0);
    g.add(hydroLight);
    extra.mist = mist;
    extra.localLight = hydroLight;
    extra.baseLightInt = 1.5;
  } else if (lmId === 'lm_nuclear') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.08, 6, 20),
      flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.65;
    g.add(ring);
    const nucLight = new THREE.PointLight(0x22d3ee, 2.0, 14, 1.6);
    nucLight.position.set(0, 2.4, 1.2);
    g.add(nucLight);
    extra.coreRing = ring;
    extra.localLight = nucLight;
    extra.baseLightInt = 2.0;
  } else {
    const greenLight = new THREE.PointLight(0xfef08a, 1.6, 13, 1.6);
    greenLight.position.set(0, 3.0, 1.5);
    g.add(greenLight);
    extra.localLight = greenLight;
    extra.baseLightInt = 1.6;
  }

  g.userData = { animType: lmId, billboard, ...extra };
  return g;
}

export function buildChapter1World(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const animatedObjects = [];
  const landmarkMeshes = [];
  const treeBillboards = [];
  const waterTiles = [];
  const bushes = [];
  const localLights = [];

  // Miniature Diorama outer wooden/earthy tray frame
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 200),
    flatMat(0x163824, { roughness: 0.95 })
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.55;
  outerFloor.receiveShadow = true;
  worldGroup.add(outerFloor);

  // Diorama wooden border base under the 24x16 island
  const dioramaBase = new THREE.Mesh(
    new THREE.BoxGeometry(MAP_W * TILE_SIZE + 1.6, 1.2, MAP_H * TILE_SIZE + 1.6),
    flatMat(0x3e2723, { roughness: 0.85 })
  );
  dioramaBase.position.y = -0.95;
  dioramaBase.receiveShadow = true;
  worldGroup.add(dioramaBase);

  const groundMats = [
    tileMat(ART_PATHS.TILES.ground_0),
    tileMat(ART_PATHS.TILES.ground_1),
    tileMat(ART_PATHS.TILES.ground_2)
  ];
  const pathMat = tileMat(ART_PATHS.TILES.path);
  const bridgeMat = tileMat(ART_PATHS.TILES.bridge);
  const portalTileMat = tileMat(ART_PATHS.TILES.portal, { emissive: 0x0284c7, emissiveIntensity: 0.4 });
  const wallTopMat = tileMat(ART_PATHS.TILES.wall_top);
  const wallFaceMat = tileMat(ART_PATHS.TILES.wall_face);
  const wallBoxMats = [wallFaceMat, wallFaceMat, wallTopMat, wallFaceMat, wallFaceMat, wallFaceMat];

  const waterTex0 = loadPixelTexture(ART_PATHS.TILES.water_0);
  const waterTex1 = loadPixelTexture(ART_PATHS.TILES.water_1);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex0,
    roughness: 0.25,
    metalness: 0.08,
    emissive: 0x0369a1,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.9
  });

  const treeStandeeMat = createPixelStandeeMaterial(ART_PATHS.TILES.tree);
  const stallStandeeMat = createPixelStandeeMaterial(ART_PATHS.TILES.stall);
  const bushStandeeMat = createPixelStandeeMaterial(ART_PATHS.PROPS.bush);
  const chestClosedMat = createPixelStandeeMaterial(ART_PATHS.PROPS.chest_closed);
  const chestOpenMat = createPixelStandeeMaterial(ART_PATHS.PROPS.chest_open);

  const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.5, TILE_SIZE);
  const pathGeo = new THREE.BoxGeometry(TILE_SIZE, 0.56, TILE_SIZE);

  for (let gy = 0; gy < MAP_H; gy++) {
    const row = ZONE_1_GRID[gy];
    for (let gx = 0; gx < MAP_W; gx++) {
      const ch = row[gx];
      const { x, z } = gridToWorld(gx, gy);

      if (ch === '~') {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE), flatMat(0x0c4a6e));
        bed.position.set(x, -0.3, z);
        bed.receiveShadow = true;
        const water = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.24, TILE_SIZE), waterMat);
        water.position.set(x, -0.14, z);
        water.receiveShadow = true;
        worldGroup.add(bed, water);
        waterTiles.push({ mesh: water, phase: gx * 0.5 + gy * 0.7 });
        continue;
      }

      if (ch === '=') {
        const water = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.22, TILE_SIZE), waterMat);
        water.position.set(x, -0.16, z);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.3, TILE_SIZE * 0.88), bridgeMat);
        bridge.position.set(x, 0.06, z);
        bridge.castShadow = true;
        bridge.receiveShadow = true;
        const railN = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.36, 0.12), flatMat(0x78350f));
        railN.position.set(x, 0.32, z - TILE_SIZE * 0.4);
        const railS = railN.clone();
        railS.position.z = z + TILE_SIZE * 0.4;
        worldGroup.add(water, bridge, railN, railS);
        continue;
      }

      const isPath = ch === 'p' || ch === 'S';
      const ground = new THREE.Mesh(
        isPath || ch === 'P' ? pathGeo : tileGeo,
        ch === 'P' ? portalTileMat : isPath ? pathMat : groundMats[(gx * 3 + gy) % groundMats.length]
      );
      ground.position.set(x, isPath || ch === 'P' ? -0.22 : -0.25, z);
      ground.receiveShadow = true;
      worldGroup.add(ground);

      if (ch === '#') {
        const h = 2.5 + ((gx * 7 + gy * 13) % 2) * 0.45;
        const cliff = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, h, TILE_SIZE), wallBoxMats);
        cliff.position.set(x, h / 2, z);
        cliff.castShadow = true;
        cliff.receiveShadow = true;
        worldGroup.add(cliff);
      } else if (ch === 'T') {
        const treeGroup = new THREE.Group();
        treeGroup.position.set(x, 0, z);
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.6), treeStandeeMat);
        plane.position.y = 1.68;
        attachPixelShadow(plane, ART_PATHS.TILES.tree, 0.22);
        treeGroup.add(plane);
        worldGroup.add(treeGroup);
        treeBillboards.push(treeGroup);
      } else if (ch === ',') {
        for (let b = 0; b < 3; b++) {
          const tuft = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.72), bushStandeeMat);
          tuft.position.set(x + (b - 1) * 0.68, 0.32, z + ((b % 2) - 0.5) * 0.65);
          worldGroup.add(tuft);
          treeBillboards.push(tuft);
        }
      }
    }
  }

  // Shop stall at 'S' (x=3, y=3) with warm HD-2D lantern point light
  const shopPos = gridToWorld(ZONE_1_PLACEMENTS.shopSpot.x, ZONE_1_PLACEMENTS.shopSpot.y);
  const shopGroup = new THREE.Group();
  shopGroup.position.set(shopPos.x, 0, shopPos.z);
  const stallDeck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 2.5), flatMat(0x78350f));
  stallDeck.position.y = 0.1;
  stallDeck.receiveShadow = true;
  const stallStandee = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), stallStandeeMat);
  stallStandee.position.y = 1.55;
  attachPixelShadow(stallStandee, ART_PATHS.TILES.stall, 0.22);
  const stallBillboard = new THREE.Group();
  stallBillboard.add(stallStandee);
  const stallLight = new THREE.PointLight(0xfbbf24, 2.4, 14, 1.5);
  stallLight.position.set(0, 2.5, 1.2);
  localLights.push({ light: stallLight, base: 2.4 });
  shopGroup.add(stallDeck, stallBillboard, stallLight);
  worldGroup.add(shopGroup);

  // Portal at 'P' (x=22, y=4)
  const portalPos = gridToWorld(ZONE_1_PLACEMENTS.portal.x, ZONE_1_PLACEMENTS.portal.y);
  const portalGroup = new THREE.Group();
  portalGroup.position.set(portalPos.x, 0.1, portalPos.z);
  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.1, 8, 24),
    flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9 })
  );
  portalRing.rotation.x = Math.PI / 2;
  portalRing.position.y = 0.12;
  const portalBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.0, 4.0, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  portalBeam.position.y = 2.0;
  portalBeam.visible = false;
  const portalLight = new THREE.PointLight(0x38bdf8, 1.8, 12, 1.6);
  portalLight.position.set(0, 1.8, 0);
  localLights.push({ light: portalLight, base: 1.8 });
  portalGroup.add(portalRing, portalBeam, portalLight);
  worldGroup.add(portalGroup);

  // 4 HD-2D Power Plant Landmarks
  for (const lm of ZONE_1_PLACEMENTS.landmarks) {
    const cx = lm.tileX + (lm.wTiles - 1) / 2;
    const cy = lm.tileY + (lm.hTiles - 1) / 2;
    const pos = gridToWorld(cx, cy);
    const mesh = buildLandmarkStandee(lm.id);
    mesh.position.set(pos.x, 0, pos.z);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      flatMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.95 })
    );
    beacon.position.y = 5.9;
    mesh.add(beacon);

    if (mesh.userData.localLight) {
      localLights.push({ light: mesh.userData.localLight, base: mesh.userData.baseLightInt || 1.8 });
    }

    mesh.traverse((o) => {
      if (o.isMesh) {
        o.userData.interactType = 'landmark';
        o.userData.interactId = lm.id;
      }
    });
    mesh.userData.beacon = beacon;
    mesh.userData.id = lm.id;
    worldGroup.add(mesh);
    animatedObjects.push(mesh);
    landmarkMeshes.push(mesh);
  }

  // 7 Pixel-Art Destructible Bushes
  for (const b of ZONE_1_PLACEMENTS.bushes) {
    const pos = gridToWorld(b.x, b.y);
    const bushGroup = new THREE.Group();
    bushGroup.position.set(pos.x, 0, pos.z);
    const standee = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), bushStandeeMat);
    standee.position.y = 0.95;
    attachPixelShadow(standee, ART_PATHS.PROPS.bush, 0.22);
    bushGroup.add(standee);
    worldGroup.add(bushGroup);
    bushes.push({ id: b.id, gx: b.x, gy: b.y, x: pos.x, z: pos.z, mesh: bushGroup, cut: false });
  }

  // 1 Pixel-Art Treasure Chest
  const chests = [];
  for (const c of ZONE_1_PLACEMENTS.chests) {
    const pos = gridToWorld(c.x, c.y);
    const chestGroup = new THREE.Group();
    chestGroup.position.set(pos.x, 0, pos.z);
    const standee = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), chestClosedMat);
    standee.position.y = 0.92;
    attachPixelShadow(standee, ART_PATHS.PROPS.chest_closed, 0.22);
    chestGroup.add(standee);
    worldGroup.add(chestGroup);
    chests.push({
      id: c.id,
      x: pos.x,
      z: pos.z,
      coins: c.coins,
      mesh: chestGroup,
      standee,
      chestOpenMat,
      chestClosedMat,
      opened: false
    });
  }

  // HD-2D Atmospheric Dust Motes / Fireflies
  const fireflies = [];
  const moteGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const bx = (Math.random() - 0.5) * MAP_W * TILE_SIZE * 0.85;
    const bz = (Math.random() - 0.5) * MAP_H * TILE_SIZE * 0.85;
    const by = 0.8 + Math.random() * 3.4;
    m.position.set(bx, by, bz);
    worldGroup.add(m);
    fireflies.push({ mesh: m, bx, by, bz, phase: Math.random() * Math.PI * 2, spd: 0.6 + Math.random() * 0.8 });
  }

  return {
    worldGroup,
    animatedObjects,
    landmarkMeshes,
    treeBillboards,
    stallBillboard,
    bushes,
    chests,
    waterTiles,
    waterMat,
    waterTex0,
    waterTex1,
    localLights,
    fireflies,
    portal: { group: portalGroup, ring: portalRing, beam: portalBeam, x: portalPos.x, z: portalPos.z },
    shop: { group: shopGroup, x: shopPos.x, z: shopPos.z }
  };
}

export function animateWorld(worldRefs, time, dt, camYaw, { portalUnlocked, readLandmarks }) {
  const waterFrame = Math.floor(time * 2.2) % 2;
  const targetTex = waterFrame === 0 ? worldRefs.waterTex0 : worldRefs.waterTex1;
  if (worldRefs.waterMat.map !== targetTex) {
    worldRefs.waterMat.map = targetTex;
    worldRefs.waterMat.needsUpdate = true;
  }

  for (const water of worldRefs.waterTiles) {
    water.mesh.position.y = -0.14 + Math.sin(time * 2.5 + water.phase) * 0.025;
  }

  for (const tb of worldRefs.treeBillboards) {
    tb.rotation.y = camYaw;
  }
  if (worldRefs.stallBillboard) {
    worldRefs.stallBillboard.rotation.y = camYaw;
  }
  for (const b of worldRefs.bushes) {
    if (!b.cut) b.mesh.rotation.y = camYaw;
  }
  for (const c of worldRefs.chests) {
    c.mesh.rotation.y = camYaw;
  }

  for (const f of worldRefs.fireflies) {
    f.mesh.position.x = f.bx + Math.sin(time * f.spd + f.phase) * 1.1;
    f.mesh.position.y = f.by + Math.sin(time * (f.spd * 1.4) + f.phase) * 0.45;
    f.mesh.position.z = f.bz + Math.cos(time * f.spd + f.phase) * 1.1;
  }

  for (const lm of worldRefs.animatedObjects) {
    const u = lm.userData;
    if (u.billboard) u.billboard.rotation.y = camYaw;
    if (u.beacon) {
      const read = readLandmarks.has(u.id);
      u.beacon.rotation.y += dt * 1.8;
      u.beacon.position.y = 5.9 + Math.sin(time * 3) * 0.22;
      u.beacon.material.color.setHex(read ? 0x22c55e : 0xfacc15);
      u.beacon.material.emissive.setHex(read ? 0x16a34a : 0xf59e0b);
    }
    if (u.puffs) {
      for (const p of u.puffs) {
        const cyc = (time * 0.75 + p.phase) % 2.4;
        p.mesh.position.y = 5.1 + cyc * 1.4;
        p.mesh.position.x = p.baseX + Math.sin(time * 1.5 + p.phase) * 0.3;
        p.mesh.scale.setScalar(0.65 + cyc * 0.4);
        p.mesh.material.opacity = Math.max(0, 0.72 - cyc * 0.28);
      }
    }
    if (u.mist) {
      u.mist.material.opacity = 0.28 + Math.sin(time * 4) * 0.1;
    }
    if (u.coreRing) {
      u.coreRing.material.emissiveIntensity = 0.65 + Math.sin(time * 3.5) * 0.3;
    }
  }

  worldRefs.portal.ring.rotation.z += dt * (portalUnlocked ? 2.4 : 0.6);
  worldRefs.portal.beam.visible = portalUnlocked;
  if (portalUnlocked) {
    worldRefs.portal.ring.material.color.setHex(0xfacc15);
    worldRefs.portal.ring.material.emissive.setHex(0xf59e0b);
  }
}
