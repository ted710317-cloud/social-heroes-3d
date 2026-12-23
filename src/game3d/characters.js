import * as THREE from 'three';
import { ART_PATHS, loadImage } from './artAssets.js';
import {
  buildExtrudedGeometryFromSource,
  createVoxelMaterial,
  getCachedExtrudedGeometry
} from './voxelExtruder.js';

function createGroundShadow(radius = 0.72) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ color: 0x09111e, transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  return shadow;
}

function mirrorCanvasHorizontal(srcCanvas) {
  const cvs = document.createElement('canvas');
  cvs.width = srcCanvas.width;
  cvs.height = srcCanvas.height;
  const ctx = cvs.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(cvs.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.restore();
  return cvs;
}

async function buildHeroVoxelLayers(heroId, equipped = {}) {
  const size = 192;
  const bodyDirs = ART_PATHS.HERO_BODIES[heroId] || ART_PATHS.HERO_BODIES.zhen;
  const useNoCape = Boolean(equipped.cape && ART_PATHS.HERO_NOCAPE_BODIES[heroId]);
  const noCapeDirs = useNoCape ? ART_PATHS.HERO_NOCAPE_BODIES[heroId] : null;

  const capeCfg = equipped.cape ? ART_PATHS.EQUIP_LAYERS[equipped.cape] : null;
  const headCfg = equipped.head ? ART_PATHS.EQUIP_LAYERS[equipped.head] : null;
  const offCfg = equipped.offhand ? ART_PATHS.EQUIP_LAYERS[equipped.offhand] : null;

  const layersByDir = {};
  const rawCanvases = { body: {}, cape: {}, off: {} };

  await Promise.all(
    ['down', 'up', 'right'].map(async (dir) => {
      const [bodyImg, headImg, capeImg, offImg] = await Promise.all([
        loadImage((noCapeDirs && noCapeDirs[dir]) || bodyDirs[dir]),
        loadImage(headCfg?.[dir]),
        loadImage(capeCfg?.[dir]),
        loadImage(offCfg?.[dir])
      ]);

      // 1. Body + Head (without static weapon so 3D articulated weapon swings freely!)
      const bCvs = document.createElement('canvas');
      bCvs.width = size;
      bCvs.height = size;
      const bCtx = bCvs.getContext('2d');
      bCtx.imageSmoothingEnabled = false;
      if (bodyImg) bCtx.drawImage(bodyImg, 0, 0, size, size);
      if (headImg) bCtx.drawImage(headImg, 0, 0, size, size);
      rawCanvases.body[dir] = bCvs;

      // 2. Cape layer (if equipped)
      if (capeImg) {
        const cCvs = document.createElement('canvas');
        cCvs.width = size;
        cCvs.height = size;
        const cCtx = cCvs.getContext('2d');
        cCtx.imageSmoothingEnabled = false;
        cCtx.drawImage(capeImg, 0, 0, size, size);
        rawCanvases.cape[dir] = cCvs;
      }

      // 3. Offhand shield layer (if equipped)
      if (offImg) {
        const oCvs = document.createElement('canvas');
        oCvs.width = size;
        oCvs.height = size;
        const oCtx = oCvs.getContext('2d');
        oCtx.imageSmoothingEnabled = false;
        oCtx.drawImage(offImg, 0, 0, size, size);
        rawCanvases.off[dir] = oCvs;
      }
    })
  );

  // Mirror 'right' -> 'left'
  if (rawCanvases.body.right) rawCanvases.body.left = mirrorCanvasHorizontal(rawCanvases.body.right);
  if (rawCanvases.cape.right) rawCanvases.cape.left = mirrorCanvasHorizontal(rawCanvases.cape.right);
  if (rawCanvases.off.right) rawCanvases.off.left = mirrorCanvasHorizontal(rawCanvases.off.right);

  for (const dir of ['down', 'up', 'right', 'left']) {
    const bodyKey = `hero_${heroId}_${equipped.head || 'nohead'}_${equipped.cape ? 'nocape' : 'base'}_${dir}`;
    const bodyGeo = rawCanvases.body[dir]
      ? getCachedExtrudedGeometry(bodyKey, rawCanvases.body[dir], {
          gridSize: 64,
          widthMeters: 2.65,
          heightMeters: 2.65,
          depthMeters: 0.30,
          anchorBottom: true
        })
      : null;

    const capeGeo = rawCanvases.cape[dir]
      ? getCachedExtrudedGeometry(`cape_${equipped.cape}_${dir}`, rawCanvases.cape[dir], {
          gridSize: 64,
          widthMeters: 2.65,
          heightMeters: 2.65,
          depthMeters: 0.14,
          anchorBottom: true
        })
      : null;

    const offGeo = rawCanvases.off[dir]
      ? getCachedExtrudedGeometry(`off_${equipped.offhand}_${dir}`, rawCanvases.off[dir], {
          gridSize: 64,
          widthMeters: 2.65,
          heightMeters: 2.65,
          depthMeters: 0.15,
          anchorBottom: true
        })
      : null;

    layersByDir[dir] = { bodyGeo, capeGeo, offGeo };
  }

  return layersByDir;
}

export function createHeroMesh(heroId = 'zhen', equipped = {}) {
  const root = new THREE.Group();
  root.add(createGroundShadow(0.78));

  const billboard = new THREE.Group();
  root.add(billboard);

  const tiltGroup = new THREE.Group();
  billboard.add(tiltGroup);

  const voxelMat = createVoxelMaterial({ roughness: 0.62, metalness: 0.08 });

  const bodyMesh = new THREE.Mesh(new THREE.BufferGeometry(), voxelMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  tiltGroup.add(bodyMesh);

  const capePivot = new THREE.Group();
  const capeMesh = new THREE.Mesh(new THREE.BufferGeometry(), voxelMat);
  capeMesh.castShadow = true;
  capeMesh.visible = false;
  capePivot.add(capeMesh);
  tiltGroup.add(capePivot);

  const offhandMesh = new THREE.Mesh(new THREE.BufferGeometry(), voxelMat);
  offhandMesh.castShadow = true;
  offhandMesh.visible = false;
  tiltGroup.add(offhandMesh);

  // Articulated 3D Extruded Weapon Pivot!
  const weaponArmPivot = new THREE.Group();
  weaponArmPivot.position.set(0.62, 0.92, 0.24);
  tiltGroup.add(weaponArmPivot);

  const wpnKey = equipped.weapon && ART_PATHS.WEAPON_SWING[equipped.weapon] ? equipped.weapon : 'starter';
  const weaponMat = createVoxelMaterial({
    roughness: 0.42,
    metalness: 0.25,
    emissive: wpnKey === 'eq_wpn_ai_saber' ? 0x0284c7 : wpnKey === 'eq_wpn_star_wand' ? 0xdb2777 : 0x000000,
    emissiveIntensity: wpnKey === 'eq_wpn_ai_saber' || wpnKey === 'eq_wpn_star_wand' ? 0.25 : 0
  });
  const weaponMesh = new THREE.Mesh(new THREE.BufferGeometry(), weaponMat);
  weaponMesh.castShadow = true;
  // Offset so hilt sits at pivot origin and blade extends out
  weaponMesh.position.set(0.32, 0.36, 0);
  weaponMesh.rotation.z = -0.25;
  weaponArmPivot.add(weaponMesh);

  const stateObj = {
    billboard,
    tiltGroup,
    bodyMesh,
    capePivot,
    capeMesh,
    offhandMesh,
    weaponArmPivot,
    weaponMesh,
    layersByDir: null,
    currentDir: 'down',
    flipTimer: 0
  };
  root.userData = stateObj;

  // Build 2.5D multi-layer voxel figurines asynchronously
  buildHeroVoxelLayers(heroId, equipped).then((layersByDir) => {
    stateObj.layersByDir = layersByDir;
    applyHeroDirLayer(stateObj, stateObj.currentDir);
  });

  // Build 3D extruded weapon
  loadImage(ART_PATHS.WEAPON_SWING[wpnKey]).then((img) => {
    if (!img) return;
    weaponMesh.geometry = getCachedExtrudedGeometry(`wpn3d_${wpnKey}`, img, {
      gridSize: 32,
      widthMeters: 1.32,
      heightMeters: 1.32,
      depthMeters: 0.14,
      anchorBottom: false
    });
  });

  return root;
}

function applyHeroDirLayer(u, dir) {
  if (!u.layersByDir) return;
  const layer = u.layersByDir[dir] || u.layersByDir.down;
  if (!layer) return;

  if (layer.bodyGeo) u.bodyMesh.geometry = layer.bodyGeo;

  if (layer.capeGeo) {
    u.capeMesh.geometry = layer.capeGeo;
    u.capeMesh.visible = true;
    u.capePivot.position.z = dir === 'up' ? 0.18 : -0.18;
  } else {
    u.capeMesh.visible = false;
  }

  if (layer.offGeo) {
    u.offhandMesh.geometry = layer.offGeo;
    u.offhandMesh.visible = true;
    u.offhandMesh.position.z = dir === 'up' ? -0.18 : 0.18;
  } else {
    u.offhandMesh.visible = false;
  }

  // Position weapon hand side naturally per facing direction
  if (dir === 'left') {
    u.weaponArmPivot.position.set(-0.56, 0.9, 0.22);
    u.weaponMesh.position.set(-0.3, 0.36, 0);
    u.weaponMesh.scale.x = -1;
    u.weaponMesh.rotation.z = 0.25;
  } else if (dir === 'up') {
    u.weaponArmPivot.position.set(0.56, 0.9, -0.2);
    u.weaponMesh.position.set(0.3, 0.36, 0);
    u.weaponMesh.scale.x = 1;
    u.weaponMesh.rotation.z = -0.25;
  } else {
    u.weaponArmPivot.position.set(0.58, 0.9, 0.22);
    u.weaponMesh.position.set(0.3, 0.36, 0);
    u.weaponMesh.scale.x = 1;
    u.weaponMesh.rotation.z = -0.25;
  }
}

function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function animateHero(
  heroMesh,
  { speed = 0, time = 0, dt = 0.016, slashTimer = 0, hurtFlash = false, playerYaw = 0, camYaw = 0 }
) {
  const u = heroMesh.userData;
  if (!u || !u.billboard) return;

  u.billboard.rotation.y = camYaw;

  const rel = normalizeAngle(playerYaw - camYaw);
  let dir = 'down';
  if (Math.abs(rel) < Math.PI * 0.25) {
    dir = 'up';
  } else if (Math.abs(rel) > Math.PI * 0.75) {
    dir = 'down';
  } else if (rel > 0) {
    dir = 'right';
  } else {
    dir = 'left';
  }

  if (dir !== u.currentDir) {
    u.currentDir = dir;
    u.flipTimer = 0.14;
    applyHeroDirLayer(u, dir);
  }

  // 2.5D Paper-Mario style turn flip spring
  let flipAngle = 0;
  if (u.flipTimer > 0) {
    u.flipTimer = Math.max(0, u.flipTimer - dt);
    flipAngle = Math.sin((u.flipTimer / 0.14) * Math.PI) * 0.95;
  }

  const moving = speed > 0.2;
  const stride = Math.sin(time * 14);
  const bob = moving ? Math.abs(stride) * 0.14 : Math.sin(time * 2.8) * 0.025;

  u.tiltGroup.position.y = bob;
  u.capePivot.rotation.x = moving ? 0.14 + Math.abs(stride) * 0.12 : 0.04;

  // Articulated 3D Weapon Swing & Body Lunge!
  if (slashTimer > 0) {
    const p = 1 - slashTimer / 0.28;
    const sweep = Math.sin(p * Math.PI);
    u.tiltGroup.rotation.x = sweep * 0.22; // Hero leans forward into swing
    u.tiltGroup.rotation.y = flipAngle + (dir === 'left' ? -sweep * 0.35 : sweep * 0.35);
    u.tiltGroup.scale.set(1 + sweep * 0.07, 1 - sweep * 0.06, 1 + sweep * 0.07);

    // 3D horizontal/diagonal weapon cleave arc
    u.weaponArmPivot.rotation.x = Math.PI / 2.25;
    if (dir === 'left') {
      u.weaponArmPivot.rotation.y = -1.5 + p * 3.1;
    } else {
      u.weaponArmPivot.rotation.y = 1.5 - p * 3.1;
    }
    u.weaponArmPivot.rotation.z = -0.35 * (1 - p);
  } else {
    u.tiltGroup.rotation.x = moving ? 0.08 : 0;
    u.tiltGroup.rotation.y = flipAngle;
    u.tiltGroup.rotation.z = moving ? stride * 0.05 : 0;
    u.tiltGroup.scale.set(1, 1, 1);

    // Natural idle / walking weapon sway
    u.weaponArmPivot.rotation.x = moving ? stride * 0.32 : Math.sin(time * 2.8) * 0.06;
    u.weaponArmPivot.rotation.y = 0;
    u.weaponArmPivot.rotation.z = 0;
  }

  heroMesh.visible = hurtFlash ? Math.floor(time * 18) % 2 === 0 : true;
}

export function createNpcMesh(npcId) {
  const root = new THREE.Group();
  root.add(createGroundShadow(0.72));

  const billboard = new THREE.Group();
  root.add(billboard);

  const npcMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    createVoxelMaterial({ roughness: 0.65, metalness: 0.05 })
  );
  npcMesh.castShadow = true;
  npcMesh.receiveShadow = true;
  npcMesh.userData.interactType = 'npc';
  npcMesh.userData.interactId = npcId;
  billboard.add(npcMesh);

  const src = ART_PATHS.NPCS[npcId] || ART_PATHS.NPCS.npc_supplier;
  loadImage(src).then((img) => {
    if (!img) return;
    npcMesh.geometry = getCachedExtrudedGeometry(`npc3d_${npcId}`, img, {
      gridSize: 64,
      widthMeters: 2.55,
      heightMeters: 2.55,
      depthMeters: 0.30,
      anchorBottom: true
    });
  });

  // Floating golden indicator diamond
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      flatShading: true
    })
  );
  crystal.position.y = 2.65;
  billboard.add(crystal);

  root.userData = { billboard, sprite: npcMesh, crystal };
  return root;
}

export function createMonsterMesh(monsterId) {
  const root = new THREE.Group();
  const isBoss = monsterId === 'boss_energy_golem';
  root.add(createGroundShadow(isBoss ? 1.6 : 0.72));

  const billboard = new THREE.Group();
  root.add(billboard);

  const size = isBoss ? 4.3 : 2.25;
  const depth = isBoss ? 0.56 : 0.32;
  const monMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    createVoxelMaterial({ roughness: 0.58, metalness: 0.1 })
  );
  monMesh.castShadow = true;
  monMesh.receiveShadow = true;
  billboard.add(monMesh);

  const src = ART_PATHS.MONSTERS[monsterId] || ART_PATHS.MONSTERS.mon_power_slime;
  loadImage(src).then((img) => {
    if (!img) return;
    monMesh.geometry = getCachedExtrudedGeometry(`mon3d_${monsterId}`, img, {
      gridSize: isBoss ? 64 : 56,
      widthMeters: size,
      heightMeters: size,
      depthMeters: depth,
      anchorBottom: true
    });
  });

  let barrierDome = null;
  if (isBoss) {
    barrierDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.25, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.65
      })
    );
    barrierDome.position.y = 1.95;
    root.add(barrierDome);
  }

  root.userData = { billboard, sprite: monMesh, barrierDome, isBoss };
  return root;
}
