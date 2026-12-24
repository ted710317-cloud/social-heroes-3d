import * as THREE from 'three';
import {
  ART_PATHS,
  attachPixelShadow,
  buildComposedHeroTextures,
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

  const billboard = new THREE.Group();
  root.add(billboard);

  const tiltGroup = new THREE.Group();
  billboard.add(tiltGroup);

  // 1. Crisp Nearest-Neighbor HD-2D Hero Standee (5-layer paper-doll without static weapon)
  const spriteMat = new THREE.MeshStandardMaterial({
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.02
  });
  const spritePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75), spriteMat);
  spritePlane.position.y = 1.18;
  tiltGroup.add(spritePlane);

  // 2. HD-2D Occlusion Silhouette (glows gently ONLY when hidden behind trees, cliffs, or buildings)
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
  const silhouettePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75), silhouetteMat);
  silhouettePlane.position.y = 1.18;
  silhouettePlane.renderOrder = 5;
  tiltGroup.add(silhouettePlane);

  // 3. Articulated HD-2D Pixel Weapon Pivot (separate Z-depth + 3D swing arc!)
  const weaponArmPivot = new THREE.Group();
  weaponArmPivot.position.set(0.56, 0.92, 0.22);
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
  const weaponPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), wpnMat);
  weaponPlane.position.set(0.32, 0.34, 0);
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
    weaponArmPivot,
    weaponPlane,
    dirTextures: null,
    currentDir: 'down',
    flipTimer: 0
  };
  root.userData = stateObj;

  buildComposedHeroTextures(heroId, equipped, { includeWeapon: false }).then((textures) => {
    stateObj.dirTextures = textures;
    applyHeroTextureDir(stateObj, stateObj.currentDir);
  });

  return root;
}

function applyHeroTextureDir(u, dir) {
  if (!u.dirTextures) return;
  const tex = u.dirTextures[dir] || u.dirTextures.down;
  if (!tex) return;
  u.spriteMat.map = tex;
  u.spriteMat.needsUpdate = true;
  u.silhouetteMat.map = tex;
  u.silhouetteMat.needsUpdate = true;
  attachPixelShadow(u.spritePlane, tex, 0.22);

  if (dir === 'left') {
    u.weaponArmPivot.position.set(-0.54, 0.9, 0.22);
    u.weaponPlane.position.set(-0.3, 0.34, 0);
    u.weaponPlane.scale.x = -1;
    u.weaponPlane.rotation.z = 0.2;
  } else if (dir === 'up') {
    u.weaponArmPivot.position.set(0.54, 0.9, -0.18);
    u.weaponPlane.position.set(0.3, 0.34, 0);
    u.weaponPlane.scale.x = 1;
    u.weaponPlane.rotation.z = -0.2;
  } else {
    u.weaponArmPivot.position.set(0.56, 0.9, 0.22);
    u.weaponPlane.position.set(0.3, 0.34, 0);
    u.weaponPlane.scale.x = 1;
    u.weaponPlane.rotation.z = -0.2;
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
    u.flipTimer = 0.12;
    applyHeroTextureDir(u, dir);
  }

  let flipAngle = 0;
  if (u.flipTimer > 0) {
    u.flipTimer = Math.max(0, u.flipTimer - dt);
    flipAngle = Math.sin((u.flipTimer / 0.12) * Math.PI) * 0.72;
  }

  const moving = speed > 0.2;
  const stride = Math.sin(time * 14);
  const bob = moving ? Math.abs(stride) * 0.14 : Math.sin(time * 2.8) * 0.025;

  u.tiltGroup.position.y = bob;

  if (slashTimer > 0) {
    const p = 1 - slashTimer / 0.28;
    const sweep = Math.sin(p * Math.PI);
    u.tiltGroup.rotation.x = sweep * 0.18;
    u.tiltGroup.rotation.y = flipAngle + (dir === 'left' ? -sweep * 0.3 : sweep * 0.3);
    u.tiltGroup.scale.set(1 + sweep * 0.08, 1 - sweep * 0.07, 1);

    // Real-time 3D HD-2D weapon cleave arc
    u.weaponArmPivot.rotation.x = Math.PI / 2.3;
    if (dir === 'left') {
      u.weaponArmPivot.rotation.y = -1.5 + p * 3.1;
    } else {
      u.weaponArmPivot.rotation.y = 1.5 - p * 3.1;
    }
    u.weaponArmPivot.rotation.z = -0.35 * (1 - p);
  } else {
    u.tiltGroup.rotation.x = moving ? 0.06 : 0;
    u.tiltGroup.rotation.y = flipAngle;
    u.tiltGroup.rotation.z = moving ? stride * 0.045 : 0;
    u.tiltGroup.scale.set(1, 1, 1);

    u.weaponArmPivot.rotation.x = moving ? stride * 0.30 : Math.sin(time * 2.8) * 0.06;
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
