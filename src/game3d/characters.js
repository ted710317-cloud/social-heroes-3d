import * as THREE from 'three';
import {
  ART_PATHS,
  attachPixelShadow,
  buildDQHeroFrames,
  createPixelStandeeMaterial,
  loadPixelTexture
} from './artAssets.js';

function createGroundShadow(radius = 0.72) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ color: 0x09111e, transparent: true, opacity: 0.30, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  return shadow;
}

export function createHeroMesh(heroId = 'zhen', equipped = {}) {
  const root = new THREE.Group();
  root.add(createGroundShadow(0.76));

  // Optional subtle HD-2D equipment aura ring when wearing cape / head gear
  if (equipped.cape || equipped.head) {
    const auraColor = equipped.cape === 'eq_cape_pink_ribbon' || equipped.head === 'eq_head_star_beret'
      ? 0xf472b6
      : equipped.cape === 'eq_cape_ethics'
        ? 0xa78bfa
        : 0x38bdf8;
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.05;
    root.add(auraRing);
  }

  const billboard = new THREE.Group();
  root.add(billboard);

  const tiltGroup = new THREE.Group();
  billboard.add(tiltGroup);

  // 1. DQ I & II HD-2D Style 2-Head-Tall Multi-Frame Standee
  const spriteMat = new THREE.MeshStandardMaterial({
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02
  });
  const spritePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.65), spriteMat);
  spritePlane.position.y = 1.18;
  tiltGroup.add(spritePlane);

  // 2. HD-2D Occlusion Silhouette (glows ONLY when obstructed behind trees, cliffs, or buildings)
  const silhouetteMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62,
    alphaTest: 0.22,
    depthTest: true,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const silhouettePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.65), silhouetteMat);
  silhouettePlane.position.y = 1.18;
  silhouettePlane.renderOrder = 5;
  tiltGroup.add(silhouettePlane);

  // 3. Optional Offhand Dual-Auth Shield Floating Crest
  let offhandShield = null;
  if (equipped.offhand === 'eq_off_shield') {
    const shieldTex = loadPixelTexture('./assets/sprites/equip/eq_off_shield-down.png');
    offhandShield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshStandardMaterial({
        map: shieldTex,
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25
      })
    );
    offhandShield.position.set(-0.55, 0.85, 0.22);
    tiltGroup.add(offhandShield);
  }

  // 4. Articulated HD-2D Pixel Weapon Pivot (separate Z-depth + 3D swing arc!)
  const weaponArmPivot = new THREE.Group();
  weaponArmPivot.position.set(0.56, 0.88, 0.22);
  tiltGroup.add(weaponArmPivot);

  const wpnKey = equipped.weapon && ART_PATHS.WEAPON_SWING[equipped.weapon] ? equipped.weapon : 'starter';
  const wpnTex = loadPixelTexture(ART_PATHS.WEAPON_SWING[wpnKey]);
  const wpnMat = new THREE.MeshStandardMaterial({
    map: wpnTex,
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.15,
    emissive: wpnKey === 'eq_wpn_ai_saber' ? 0x0284c7 : wpnKey === 'eq_wpn_star_wand' ? 0xdb2777 : 0x000000,
    emissiveIntensity: wpnKey === 'eq_wpn_ai_saber' || wpnKey === 'eq_wpn_star_wand' ? 0.55 : 0
  });
  const weaponPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), wpnMat);
  weaponPlane.position.set(0.3, 0.32, 0);
  weaponPlane.rotation.z = -0.2;
  attachPixelShadow(weaponPlane, wpnTex, 0.2);
  weaponArmPivot.add(weaponPlane);

  const stateObj = {
    billboard,
    tiltGroup,
    spritePlane,
    spriteMat,
    silhouettePlane,
    silhouetteMat,
    offhandShield,
    weaponArmPivot,
    weaponPlane,
    dqFrames: null,
    currentDir: 'down',
    currentTex: null,
    flipTimer: 0
  };
  root.userData = stateObj;

  buildDQHeroFrames(heroId).then((frames) => {
    stateObj.dqFrames = frames;
    applyHeroPose(stateObj, stateObj.currentDir, 'idle');
  });

  return root;
}

function applyHeroPose(u, dir, poseKey) {
  if (!u.dqFrames) return;
  const dirSet = u.dqFrames[dir] || u.dqFrames.down;
  const tex = dirSet?.[poseKey] || dirSet?.idle;
  if (!tex || tex === u.currentTex) return;

  u.currentTex = tex;
  u.spriteMat.map = tex;
  u.spriteMat.needsUpdate = true;
  u.silhouetteMat.map = tex;
  u.silhouetteMat.needsUpdate = true;
  attachPixelShadow(u.spritePlane, tex, 0.22);
}

function updateWeaponAttachment(u, dir) {
  if (dir === 'left') {
    u.weaponArmPivot.position.set(-0.52, 0.86, 0.22);
    u.weaponPlane.position.set(-0.28, 0.32, 0);
    u.weaponPlane.scale.x = -1;
    u.weaponPlane.rotation.z = 0.2;
    if (u.offhandShield) u.offhandShield.position.set(0.45, 0.85, 0.22);
  } else if (dir === 'up') {
    u.weaponArmPivot.position.set(0.52, 0.86, -0.18);
    u.weaponPlane.position.set(0.28, 0.32, 0);
    u.weaponPlane.scale.x = 1;
    u.weaponPlane.rotation.z = -0.2;
    if (u.offhandShield) u.offhandShield.position.set(-0.45, 0.85, -0.18);
  } else {
    u.weaponArmPivot.position.set(0.54, 0.86, 0.22);
    u.weaponPlane.position.set(0.28, 0.32, 0);
    u.weaponPlane.scale.x = 1;
    u.weaponPlane.rotation.z = -0.2;
    if (u.offhandShield) u.offhandShield.position.set(-0.48, 0.85, 0.22);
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
    u.flipTimer = 0.11;
    updateWeaponAttachment(u, dir);
  }

  let flipAngle = 0;
  if (u.flipTimer > 0) {
    u.flipTimer = Math.max(0, u.flipTimer - dt);
    flipAngle = Math.sin((u.flipTimer / 0.11) * Math.PI) * 0.65;
  }

  const moving = speed > 0.2;
  const stride = Math.sin(time * 14);

  // Select authentic multi-frame DQ HD-2D animation frame!
  let poseKey = 'idle';
  if (slashTimer > 0) {
    poseKey = 'attack';
  } else if (moving) {
    const cycle = Math.floor(time * 7.5) % 4;
    poseKey = cycle === 1 ? 'stepA' : cycle === 3 ? 'stepB' : 'idle';
  }
  applyHeroPose(u, dir, poseKey);

  // Subtle step bounce (much gentler now that legs actually animate!)
  const bob = moving ? Math.abs(stride) * 0.06 : Math.sin(time * 2.8) * 0.018;
  u.tiltGroup.position.y = bob;

  if (slashTimer > 0) {
    const p = 1 - slashTimer / 0.28;
    const sweep = Math.sin(p * Math.PI);
    u.tiltGroup.rotation.x = sweep * 0.16;
    u.tiltGroup.rotation.y = flipAngle + (dir === 'left' ? -sweep * 0.28 : sweep * 0.28);
    u.tiltGroup.scale.set(1 + sweep * 0.06, 1 - sweep * 0.05, 1);

    // Real-time 3D HD-2D weapon cleave arc
    u.weaponArmPivot.rotation.x = Math.PI / 2.3;
    if (dir === 'left') {
      u.weaponArmPivot.rotation.y = -1.5 + p * 3.1;
    } else {
      u.weaponArmPivot.rotation.y = 1.5 - p * 3.1;
    }
    u.weaponArmPivot.rotation.z = -0.35 * (1 - p);
  } else {
    u.tiltGroup.rotation.x = moving ? 0.05 : 0;
    u.tiltGroup.rotation.y = flipAngle;
    u.tiltGroup.rotation.z = 0;
    u.tiltGroup.scale.set(1, 1, 1);

    u.weaponArmPivot.rotation.x = moving ? stride * 0.26 : Math.sin(time * 2.8) * 0.05;
    u.weaponArmPivot.rotation.y = 0;
    u.weaponArmPivot.rotation.z = 0;
  }

  heroMesh.visible = hurtFlash ? Math.floor(time * 18) % 2 === 0 : true;
}

export function createNpcMesh(npcId) {
  const root = new THREE.Group();
  root.add(createGroundShadow(0.7));

  const billboard = new THREE.Group();
  root.add(billboard);

  const src = ART_PATHS.NPCS[npcId] || ART_PATHS.NPCS.npc_supplier;
  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 2.65),
    createPixelStandeeMaterial(src)
  );
  sprite.position.y = 1.15;
  attachPixelShadow(sprite, src, 0.22);
  sprite.userData.interactType = 'npc';
  sprite.userData.interactId = npcId;
  billboard.add(sprite);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      flatShading: true
    })
  );
  crystal.position.y = 2.65;
  billboard.add(crystal);

  root.userData = { billboard, sprite, crystal };
  return root;
}

export function createMonsterMesh(monsterId) {
  const root = new THREE.Group();
  const isBoss = monsterId === 'boss_energy_golem';
  root.add(createGroundShadow(isBoss ? 1.55 : 0.72));

  const billboard = new THREE.Group();
  root.add(billboard);

  const size = isBoss ? 4.4 : 2.35;
  const src = ART_PATHS.MONSTERS[monsterId] || ART_PATHS.MONSTERS.mon_power_slime;
  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    createPixelStandeeMaterial(src)
  );
  sprite.position.y = size * 0.44;
  attachPixelShadow(sprite, src, 0.22);
  billboard.add(sprite);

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

  root.userData = { billboard, sprite, barrierDome, isBoss };
  return root;
}
