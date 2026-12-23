import * as THREE from 'three';
import { MAP_W, MAP_H, TILE_SIZE, ZONE_1_GRID, ZONE_1_PLACEMENTS } from '../data/chapter1Data.js';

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

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.05,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

function buildHydroPlant() {
  const g = new THREE.Group();
  // Concrete dam base
  const dam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 3.8), flatMat(0x94a3b8));
  dam.position.y = 1.4;
  // Upper turbine house
  const house = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 2.2), flatMat(0xe2e8f0));
  house.position.set(0, 3.55, -0.4);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.35, 2.5), flatMat(0x0284c7));
  roof.position.set(0, 4.4, -0.4);

  // Spinning waterwheel
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.4, 2.05);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 8), flatMat(0x0ea5e9));
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.14), flatMat(0x38bdf8));
    blade.rotation.z = (i * Math.PI) / 3;
    wheel.add(blade);
  }

  // Animated waterfall chute
  const waterfall = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.6, 0.35),
    flatMat(0x38bdf8, { transparent: true, opacity: 0.72, emissive: 0x0284c7, emissiveIntensity: 0.35 })
  );
  waterfall.position.set(1.3, 1.3, 1.9);

  g.add(dam, house, roof, wheel, waterfall);
  g.userData = { animType: 'hydro', wheel, waterfall };
  return g;
}

function buildThermalPlant() {
  const g = new THREE.Group();
  const hall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 4.2), flatMat(0x64748b));
  hall.position.y = 1.2;
  const furnace = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.2, 0.2),
    flatMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.9 })
  );
  furnace.position.set(0, 1.0, 2.12);

  // Twin striped smokestacks
  const stacks = [];
  [-1.3, 1.3].forEach((sx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 4.8, 9), flatMat(0xdc2626));
    stack.position.set(sx, 3.4, -0.8);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.85, 9), flatMat(0xf8fafc));
    band.position.set(sx, 4.6, -0.8);
    g.add(stack, band);
    stacks.push({ x: sx, y: 5.9, z: -0.8 });
  });

  // Rising smoke puffs
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      flatMat(0x94a3b8, { transparent: true, opacity: 0.72 })
    );
    const st = stacks[i % 2];
    puff.position.set(st.x, st.y + (i % 3) * 0.9, st.z);
    g.add(puff);
    puffs.push({ mesh: puff, baseX: st.x, baseZ: st.z, phase: i * 1.1 });
  }

  g.add(hall, furnace);
  g.userData = { animType: 'thermal', puffs };
  return g;
}

function buildNuclearPlant() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.5, 5.2), flatMat(0x475569));
  base.position.y = 0.25;

  // Dome reactor
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 2.2, 12), flatMat(0xe2e8f0));
  cyl.position.set(-1.1, 1.35, 0.6);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), flatMat(0xcbd5e1));
  dome.position.set(-1.1, 2.45, 0.6);

  // Iconic hyperbolic-style cooling tower (two stacked tapered cones)
  const towerLower = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 2.6, 12), flatMat(0xd1d5db));
  towerLower.position.set(1.25, 1.55, -0.7);
  const towerUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.85, 1.7, 12), flatMat(0xe5e7eb));
  towerUpper.position.set(1.25, 3.7, -0.7);

  // Glowing blue Cherenkov ring
  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.09, 6, 16),
    flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9 })
  );
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.set(-1.1, 2.45, 0.6);

  g.add(base, cyl, dome, towerLower, towerUpper, coreRing);
  g.userData = { animType: 'nuclear', coreRing };
  return g;
}

function buildGreenEnergyStation() {
  const g = new THREE.Group();
  // Grassy hillock
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 0.8, 10), flatMat(0x4ade80));
  hill.position.y = 0.4;

  // Solar panel arrays
  [-1.2, 0.3].forEach((px) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 6), flatMat(0x64748b));
    stand.position.set(px, 1.0, 1.1);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.08, 1.55),
      flatMat(0x1d4ed8, { metalness: 0.6, roughness: 0.25, emissive: 0x1e40af, emissiveIntensity: 0.25 })
    );
    panel.position.set(px, 1.48, 1.1);
    panel.rotation.x = 0.45;
    g.add(stand, panel);
  });

  // Tall Wind Turbine with rotating 3 blades
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 4.9, 8), flatMat(0xf8fafc));
  pole.position.set(1.25, 2.8, -0.9);
  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.72), flatMat(0xe2e8f0));
  nacelle.position.set(1.25, 5.25, -0.8);

  const rotor = new THREE.Group();
  rotor.position.set(1.25, 5.25, -0.35);
  for (let i = 0; i < 3; i++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.06), flatMat(0xffffff));
    blade.position.y = 1.05;
    bladeHolder.add(blade);
    rotor.add(bladeHolder);
  }

  g.add(hill, pole, nacelle, rotor);
  g.userData = { animType: 'green', rotor };
  return g;
}

export function buildChapter1World(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const animatedObjects = [];
  const bushes = [];
  const landmarkMeshes = [];
  const waterTiles = [];

  // Broad surrounding valley floor so edges never feel void
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 200),
    flatMat(0x1f4d2e, { roughness: 0.95 })
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.35;
  outerFloor.receiveShadow = true;
  worldGroup.add(outerFloor);

  const grassMats = [flatMat(0x2e7d47), flatMat(0x35894f), flatMat(0x297240)];
  const pathMat = flatMat(0xd4b483, { roughness: 0.88 });
  const bridgeMat = flatMat(0x9a6332, { roughness: 0.82 });
  const rockMat = flatMat(0x5b4d3f, { roughness: 0.9 });
  const rockTopMat = flatMat(0x3a6e47, { roughness: 0.85 });
  const waterMat = flatMat(0x0ea5e9, { transparent: true, opacity: 0.82, roughness: 0.2, emissive: 0x0369a1, emissiveIntensity: 0.2 });

  const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.5, TILE_SIZE);
  const pathGeo = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.56, TILE_SIZE * 0.98);

  for (let gy = 0; gy < MAP_H; gy++) {
    const row = ZONE_1_GRID[gy];
    for (let gx = 0; gx < MAP_W; gx++) {
      const ch = row[gx];
      const { x, z } = gridToWorld(gx, gy);

      if (ch === '~') {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE), flatMat(0x0c4a6e));
        bed.position.set(x, -0.25, z);
        bed.receiveShadow = true;
        const water = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.24, TILE_SIZE), waterMat);
        water.position.set(x, -0.1, z);
        water.receiveShadow = true;
        worldGroup.add(bed, water);
        waterTiles.push({ mesh: water, phase: gx * 0.5 + gy * 0.7 });
        continue;
      }

      if (ch === '=') {
        // Water underneath bridge
        const water = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.22, TILE_SIZE), waterMat);
        water.position.set(x, -0.12, z);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.26, TILE_SIZE * 0.84), bridgeMat);
        bridge.position.set(x, 0.08, z);
        bridge.castShadow = true;
        bridge.receiveShadow = true;
        const railN = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.42, 0.14), flatMat(0x78350f));
        railN.position.set(x, 0.36, z - TILE_SIZE * 0.38);
        const railS = railN.clone();
        railS.position.z = z + TILE_SIZE * 0.38;
        worldGroup.add(water, bridge, railN, railS);
        continue;
      }

      // Base ground tile
      const isPath = ch === 'p' || ch === 'S' || ch === 'P';
      const ground = new THREE.Mesh(
        isPath ? pathGeo : tileGeo,
        isPath ? pathMat : grassMats[(gx + gy) % grassMats.length]
      );
      ground.position.set(x, isPath ? -0.22 : -0.25, z);
      ground.receiveShadow = true;
      worldGroup.add(ground);

      if (ch === '#') {
        const h = 2.6 + ((gx * 7 + gy * 13) % 3) * 0.55;
        const cliff = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, h, TILE_SIZE), rockMat);
        cliff.position.set(x, h / 2, z);
        cliff.castShadow = true;
        cliff.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 1.02, 0.35, TILE_SIZE * 1.02), rockTopMat);
        cap.position.set(x, h + 0.15, z);
        cap.receiveShadow = true;
        worldGroup.add(cliff, cap);
      } else if (ch === 'T') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.3, 6), flatMat(0x78350f));
        trunk.position.set(x, 0.65, z);
        trunk.castShadow = true;
        const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.85, 7), flatMat(0x166534));
        crown1.position.set(x, 1.85, z);
        crown1.castShadow = true;
        const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.45, 7), flatMat(0x15803d));
        crown2.position.set(x, 2.75, z);
        crown2.castShadow = true;
        worldGroup.add(trunk, crown1, crown2);
      } else if (ch === ',') {
        // Decorative swaying grass blades
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), flatMat(0x4ade80));
          blade.position.set(x + (b - 1.5) * 0.5, 0.3, z + ((b % 2) - 0.5) * 0.6);
          worldGroup.add(blade);
        }
      }
    }
  }

  // Shop stall at 'S' (x=3, y=3)
  const shopPos = gridToWorld(ZONE_1_PLACEMENTS.shopSpot.x, ZONE_1_PLACEMENTS.shopSpot.y);
  const shopGroup = new THREE.Group();
  shopGroup.position.set(shopPos.x, 0, shopPos.z);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.2), flatMat(0x92400e));
  counter.position.y = 0.45;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 1.8), flatMat(0xf59e0b));
  awning.position.set(0, 2.35, 0);
  awning.rotation.x = 0.15;
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6), flatMat(0x78350f));
  poleL.position.set(-1.0, 1.15, 0.6);
  const poleR = poleL.clone();
  poleR.position.x = 1.0;
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), flatMat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
  lantern.position.set(0, 2.75, 0.6);
  shopGroup.add(counter, awning, poleL, poleR, lantern);
  shopGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  worldGroup.add(shopGroup);

  // Portal at 'P' (x=22, y=4)
  const portalPos = gridToWorld(ZONE_1_PLACEMENTS.portal.x, ZONE_1_PLACEMENTS.portal.y);
  const portalGroup = new THREE.Group();
  portalGroup.position.set(portalPos.x, 0.12, portalPos.z);
  const portalBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.2, 16), flatMat(0x1e293b));
  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.12, 8, 24),
    flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.8 })
  );
  portalRing.rotation.x = Math.PI / 2;
  portalRing.position.y = 0.18;
  const portalBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.95, 3.6, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  portalBeam.position.y = 1.8;
  portalBeam.visible = false;
  portalGroup.add(portalBase, portalRing, portalBeam);
  worldGroup.add(portalGroup);

  // 4 Animated Power Plant Landmarks
  for (const lm of ZONE_1_PLACEMENTS.landmarks) {
    const cx = lm.tileX + (lm.wTiles - 1) / 2;
    const cy = lm.tileY + (lm.hTiles - 1) / 2;
    const pos = gridToWorld(cx, cy);
    let mesh;
    if (lm.id === 'lm_hydro') mesh = buildHydroPlant();
    else if (lm.id === 'lm_thermal') mesh = buildThermalPlant();
    else if (lm.id === 'lm_nuclear') mesh = buildNuclearPlant();
    else mesh = buildGreenEnergyStation();

    mesh.position.set(pos.x, 0, pos.z);
    // Glowing knowledge beacon hovering above each landmark
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      flatMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.85 })
    );
    beacon.position.y = 5.9;
    mesh.add(beacon);

    mesh.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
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

  // 7 Destructible Bushes
  for (const b of ZONE_1_PLACEMENTS.bushes) {
    const pos = gridToWorld(b.x, b.y);
    const bushGroup = new THREE.Group();
    bushGroup.position.set(pos.x, 0, pos.z);
    const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), flatMat(0x22c55e));
    m1.position.y = 0.52;
    const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), flatMat(0x16a34a));
    m2.position.set(0.3, 0.42, 0.2);
    bushGroup.add(m1, m2);
    bushGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    worldGroup.add(bushGroup);
    bushes.push({ id: b.id, gx: b.x, gy: b.y, x: pos.x, z: pos.z, mesh: bushGroup, cut: false });
  }

  // 1 Treasure Chest
  const chests = [];
  for (const c of ZONE_1_PLACEMENTS.chests) {
    const pos = gridToWorld(c.x, c.y);
    const chestGroup = new THREE.Group();
    chestGroup.position.set(pos.x, 0, pos.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.8), flatMat(0x92400e));
    box.position.y = 0.33;
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.65, -0.4);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.32, 0.84), flatMat(0xb45309));
    lid.position.set(0, 0.16, 0.4);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.12), flatMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.4 }));
    clasp.position.set(0, 0.02, 0.84);
    lidPivot.add(lid, clasp);
    chestGroup.add(box, lidPivot);
    chestGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    worldGroup.add(chestGroup);
    chests.push({ id: c.id, x: pos.x, z: pos.z, coins: c.coins, mesh: chestGroup, lidPivot, opened: false });
  }

  return {
    worldGroup,
    animatedObjects,
    landmarkMeshes,
    waterTiles,
    bushes,
    chests,
    portal: { group: portalGroup, ring: portalRing, beam: portalBeam, x: portalPos.x, z: portalPos.z },
    shop: { group: shopGroup, x: shopPos.x, z: shopPos.z }
  };
}

export function animateWorld(worldRefs, time, dt, { portalUnlocked, readLandmarks }) {
  for (const water of worldRefs.waterTiles) {
    water.mesh.position.y = -0.11 + Math.sin(time * 2.5 + water.phase) * 0.035;
  }

  for (const lm of worldRefs.animatedObjects) {
    const u = lm.userData;
    if (u.beacon) {
      const read = readLandmarks.has(u.id);
      u.beacon.rotation.y += dt * 1.8;
      u.beacon.position.y = 5.9 + Math.sin(time * 3) * 0.22;
      u.beacon.material.color.setHex(read ? 0x22c55e : 0xfacc15);
      u.beacon.material.emissive.setHex(read ? 0x16a34a : 0xf59e0b);
    }
    if (u.animType === 'hydro' && u.wheel) {
      u.wheel.rotation.z -= dt * 2.2;
      u.waterfall.material.opacity = 0.65 + Math.sin(time * 8) * 0.12;
    } else if (u.animType === 'thermal' && u.puffs) {
      for (const p of u.puffs) {
        const cyc = (time * 0.7 + p.phase) % 2.4;
        p.mesh.position.y = 5.8 + cyc * 1.6;
        p.mesh.position.x = p.baseX + Math.sin(time * 1.5 + p.phase) * 0.35;
        const s = 0.7 + cyc * 0.45;
        p.mesh.scale.setScalar(s);
        p.mesh.material.opacity = Math.max(0, 0.78 - cyc * 0.3);
      }
    } else if (u.animType === 'nuclear' && u.coreRing) {
      u.coreRing.material.emissiveIntensity = 0.65 + Math.sin(time * 3.5) * 0.3;
    } else if (u.animType === 'green' && u.rotor) {
      u.rotor.rotation.z -= dt * 2.8;
    }
  }

  worldRefs.portal.ring.rotation.z += dt * (portalUnlocked ? 2.4 : 0.5);
  worldRefs.portal.beam.visible = portalUnlocked;
  if (portalUnlocked) {
    worldRefs.portal.ring.material.color.setHex(0xfacc15);
    worldRefs.portal.ring.material.emissive.setHex(0xf59e0b);
  }
}
