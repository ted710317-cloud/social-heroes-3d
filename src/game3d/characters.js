import * as THREE from 'three';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.08,
    flatShading: opts.flatShading ?? true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

function buildWeaponMesh(weaponId) {
  const g = new THREE.Group();
  if (weaponId === 'eq_wpn_bamboo_brush') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 7), mat(0x22c55e));
    shaft.position.y = 0.52;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 7), mat(0x1e293b));
    tip.position.y = 1.15;
    g.add(shaft, tip);
  } else if (weaponId === 'eq_wpn_ai_saber') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.28, 8), mat(0x334155, { metalness: 0.5 }));
    hilt.position.y = 0.14;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.09), mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.4 }));
    guard.position.y = 0.29;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.02, 0.04), mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.85, roughness: 0.2 }));
    blade.position.y = 0.82;
    g.add(hilt, guard, blade);
  } else if (weaponId === 'eq_wpn_magnifier') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.78, 7), mat(0x78350f));
    handle.position.y = 0.39;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), mat(0xfacc15, { metalness: 0.45, emissive: 0xca8a04, emissiveIntensity: 0.25 }));
    ring.position.y = 0.96;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mat(0xbae6fd, { transparent: true, opacity: 0.72, emissive: 0x38bdf8, emissiveIntensity: 0.3 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.y = 0.96;
    g.add(handle, ring, lens);
  } else if (weaponId === 'eq_wpn_star_wand') {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.92, 8), mat(0xf472b6));
    rod.position.y = 0.46;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.65 }));
    star.position.y = 1.02;
    g.add(rod, star);
  } else {
    // Starter digital short-sword
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.24, 7), mat(0x78350f));
    hilt.position.y = 0.12;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.09), mat(0xfbbf24, { metalness: 0.4 }));
    guard.position.y = 0.25;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.85, 4), mat(0xe2e8f0, { metalness: 0.55, roughness: 0.28 }));
    blade.position.y = 0.69;
    g.add(hilt, guard, blade);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function createHeroMesh(heroId = 'zhen', equipped = {}) {
  const root = new THREE.Group();
  const bodyColor = heroId === 'boy' ? 0x2563eb : heroId === 'girl' ? 0xf43f5e : 0x0f766e;
  const trimColor = heroId === 'boy' ? 0xf97316 : heroId === 'girl' ? 0x14b8a6 : 0xeab308;
  const skinMat = mat(0xfde6c4);
  const tunicMat = mat(bodyColor);
  const trimMat = mat(trimColor);
  const bootMat = mat(0x3f2e21);

  // Shadow ring underneath for crisp spatial grounding
  const footShadow = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  footShadow.rotation.x = -Math.PI / 2;
  footShadow.position.y = 0.02;
  root.add(footShadow);

  const rigor = new THREE.Group();
  root.add(rigor);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.45, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.2), bootMat);
  lLegMesh.position.y = -0.21;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.45, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.2), bootMat);
  rLegMesh.position.y = -0.21;
  rightLeg.add(rLegMesh);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.34), tunicMat);
  torso.position.y = 0.76;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.36), trimMat);
  belt.position.y = 0.54;

  // Cape
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 1.02, -0.18);
  const capeColor =
    equipped.cape === 'eq_cape_ethics'
      ? 0x7c3aed
      : equipped.cape === 'eq_cape_pink_ribbon'
        ? 0xf472b6
        : bodyColor;
  const showCape = heroId === 'zhen' || Boolean(equipped.cape);
  if (showCape) {
    const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.06), mat(capeColor));
    capeMesh.position.y = -0.34;
    capeMesh.rotation.x = 0.14;
    capeGroup.add(capeMesh);
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.44), skinMat);
  headGroup.add(head);

  // Eyes (facing +Z local forward)
  const eyeMat = mat(0x0f172a);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), eyeMat);
  eyeL.position.set(-0.11, 0.02, 0.22);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.11;
  headGroup.add(eyeL, eyeR);

  // Character-specific hair & headgear
  if (heroId === 'zhen') {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.48), mat(0x1e293b));
    hair.position.y = 0.21;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.14), mat(0x1e293b));
    hairBack.position.set(0, 0.04, -0.2);
    headGroup.add(hair, hairBack);
  } else if (heroId === 'boy') {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.46), mat(0x451a03));
    hair.position.y = 0.21;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.52), mat(0x2563eb));
    cap.position.set(0, 0.27, 0.03);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.22), mat(0xf97316));
    visor.position.set(0, 0.22, 0.3);
    headGroup.add(hair, cap, visor);
  } else {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.48), mat(0x3b1d14));
    hair.position.y = 0.21;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.16), mat(0x3b1d14));
    hairBack.position.set(0, -0.02, -0.2);
    const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), mat(0xf43f5e));
    bowL.position.set(-0.28, 0.18, -0.05);
    const bowR = bowL.clone();
    bowR.position.x = 0.28;
    headGroup.add(hair, hairBack, bowL, bowR);
  }

  // Head equipment visuals
  if (equipped.head === 'eq_head_ar') {
    const goggle = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.13, 0.12),
      mat(0x22d3ee, { emissive: 0x06b6d4, emissiveIntensity: 0.65, transparent: true, opacity: 0.88 })
    );
    goggle.position.set(0, 0.05, 0.23);
    headGroup.add(goggle);
  } else if (equipped.head === 'eq_head_star_beret') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.14, 10), mat(0xf472b6));
    beret.position.set(0.05, 0.32, 0);
    beret.rotation.z = -0.15;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.5 }));
    star.position.set(0.08, 0.35, 0.22);
    headGroup.add(beret, star);
  }

  // Left arm (+ optional offhand shield)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.98, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), tunicMat);
  lArmMesh.position.y = -0.2;
  leftArm.add(lArmMesh);

  if (equipped.offhand === 'eq_off_shield') {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.07, 6),
      mat(0x0284c7, { metalness: 0.35, emissive: 0x0369a1, emissiveIntensity: 0.3 })
    );
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.12, -0.22, 0.08);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 5, 6), mat(0xfbbf24, { metalness: 0.5 }));
    rim.rotation.y = Math.PI / 2;
    rim.position.set(-0.16, -0.22, 0.08);
    leftArm.add(shield, rim);
  }

  // Right arm + held 3D weapon
  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.98, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), tunicMat);
  rArmMesh.position.y = -0.2;
  rightArm.add(rArmMesh);

  const weaponGroup = buildWeaponMesh(equipped.weapon);
  weaponGroup.position.set(0, -0.42, 0.12);
  weaponGroup.rotation.x = Math.PI / 2.4;
  rightArm.add(weaponGroup);

  rigor.add(leftLeg, rightLeg, torso, belt, capeGroup, headGroup, leftArm, rightArm);
  rigor.traverse((o) => {
    if (o.isMesh && o !== footShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  root.userData = {
    rigor,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    capeGroup,
    headGroup,
    slashTimer: 0
  };
  return root;
}

export function animateHero(heroMesh, { speed = 0, time = 0, slashTimer = 0, hurtFlash = false }) {
  const u = heroMesh.userData;
  if (!u || !u.leftLeg) return;
  const moving = speed > 0.2;
  const swing = moving ? Math.sin(time * 12) * 0.65 : Math.sin(time * 2.5) * 0.04;
  u.leftLeg.rotation.x = swing;
  u.rightLeg.rotation.x = -swing;
  u.leftArm.rotation.x = -swing * 0.7;

  if (slashTimer > 0) {
    const p = 1 - slashTimer / 0.28;
    u.rightArm.rotation.x = -1.9 + p * 2.5;
    u.rightArm.rotation.z = -0.4 + Math.sin(p * Math.PI) * 0.9;
    u.rigor.rotation.y = Math.sin(p * Math.PI) * 0.35;
  } else {
    u.rightArm.rotation.x = moving ? swing * 0.7 : -0.15 + Math.sin(time * 2.5) * 0.04;
    u.rightArm.rotation.z = 0;
    u.rigor.rotation.y = 0;
  }

  u.rigor.position.y = moving ? Math.abs(Math.sin(time * 12)) * 0.08 : Math.sin(time * 2.5) * 0.02;
  u.capeGroup.rotation.x = moving ? 0.35 + Math.sin(time * 10) * 0.1 : 0.12;
  heroMesh.visible = hurtFlash ? Math.floor(time * 18) % 2 === 0 : true;
}

export function createNpcMesh(npcId) {
  const root = new THREE.Group();
  const bodyColor =
    npcId === 'npc_supplier' ? 0xd97706 : npcId === 'npc_farmer' ? 0x15803d : 0x1d4ed8;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.75, 8), mat(bodyColor));
  body.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.4), mat(0xfde6c4));
  head.position.y = 1.15;

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.04), mat(0x0f172a));
  eyeL.position.set(-0.09, 1.17, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  root.add(body, head, eyeL, eyeR);

  if (npcId === 'npc_farmer') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.22, 10), mat(0xeab308));
    hat.position.y = 1.44;
    root.add(hat);
  } else if (npcId === 'npc_guard') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x94a3b8, { metalness: 0.55 }));
    helm.position.y = 1.24;
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 6), mat(0x78350f));
    spear.position.set(0.36, 0.85, 0.1);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), mat(0xe2e8f0, { metalness: 0.7 }));
    tip.position.set(0.36, 1.75, 0.1);
    root.add(helm, spear, tip);
  } else {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.44), mat(0xf59e0b));
    cap.position.y = 1.38;
    root.add(cap);
  }

  // Floating talk crystal
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    mat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.7 })
  );
  crystal.position.y = 1.95;
  root.add(crystal);

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.userData = { crystal, baseY: 0 };
  return root;
}

export function createMonsterMesh(monsterId) {
  const root = new THREE.Group();

  if (monsterId === 'mon_power_slime' || monsterId === 'mon_basic_slime') {
    const isPower = monsterId === 'mon_power_slime';
    const color = isPower ? 0xfacc15 : 0x4ade80;
    const emissive = isPower ? 0xeab308 : 0x16a34a;
    const slime = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 8),
      mat(color, { transparent: true, opacity: 0.88, emissive, emissiveIntensity: isPower ? 0.35 : 0.12 })
    );
    slime.scale.set(1.08, 0.82, 1.08);
    slime.position.y = 0.44;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), mat(0x0f172a));
    eyeL.position.set(-0.18, 0.52, 0.46);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.18;
    root.add(slime, eyeL, eyeR);
    if (isPower) {
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.8 }));
      bolt.position.y = 1.02;
      root.add(bolt);
      root.userData.extra = bolt;
    }
    root.userData.body = slime;
  } else if (monsterId === 'mon_carbon_smog') {
    const cloud = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.54, 0),
      mat(0x334155, { emissive: 0x1e1b4b, emissiveIntensity: 0.35 })
    );
    cloud.position.y = 0.82;
    const puffL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mat(0x475569));
    puffL.position.set(-0.46, 0.72, 0);
    const puffR = puffL.clone();
    puffR.position.x = 0.46;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), mat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.9 }));
    eyeL.position.set(-0.16, 0.85, 0.48);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.16;
    root.add(cloud, puffL, puffR, eyeL, eyeR);
    root.userData.body = cloud;
  } else if (monsterId === 'mon_goblin_archer') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.32), mat(0x166534));
    body.position.y = 0.55;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.38), mat(0x4ade80));
    head.position.y = 1.05;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), mat(0x4ade80));
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.32, 1.08, 0);
    const earR = earL.clone();
    earR.rotation.z = -Math.PI / 2;
    earR.position.x = 0.32;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.6 }));
    eyeL.position.set(-0.1, 1.08, 0.19);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 5, 10, Math.PI), mat(0x92400e));
    bow.rotation.y = Math.PI / 2;
    bow.position.set(0.32, 0.72, 0.22);
    root.add(body, head, earL, earR, eyeL, eyeR, bow);
    root.userData.body = body;
  } else {
    // BOSS: 能源失衡雙子巨像 (Twin-Core Energy Golem)
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mat(0x475569));
    torso.position.y = 1.75;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.68), mat(0x334155));
    head.position.y = 2.75;

    // Dual eyes (orange thermal vs cyan green-energy)
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), mat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1 }));
    eyeL.position.set(-0.18, 2.78, 0.34);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), mat(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1 }));
    eyeR.position.set(0.18, 2.78, 0.34);

    // Thermal Core (Left) & Green Core (Right)
    const thermalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.9 }));
    thermalCore.position.set(-0.98, 2.05, 0.15);
    const greenCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat(0x10b981, { emissive: 0x06b6d4, emissiveIntensity: 0.9 }));
    greenCore.position.set(0.98, 2.05, 0.15);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.05, 0.45), mat(0x64748b));
    armL.position.set(-1.12, 1.25, 0.1);
    const armR = armL.clone();
    armR.position.x = 1.12;

    // Translucent Boss Barrier Dome (active until 2 landmarks read)
    const barrierDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.95, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.65
      })
    );
    barrierDome.position.y = 1.75;

    root.add(torso, head, eyeL, eyeR, thermalCore, greenCore, armL, armR, barrierDome);
    root.userData = { body: torso, thermalCore, greenCore, barrierDome, isBoss: true };
  }

  root.traverse((o) => {
    if (o.isMesh && o !== root.userData.barrierDome) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}
