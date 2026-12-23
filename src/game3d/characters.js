import * as THREE from 'three';
import {
  ART_PATHS,
  buildComposedHeroTextures,
  createPixelStandeeMaterial,
  loadPixelTexture
} from './artAssets.js';

function createGroundShadow(radius = 0.72) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ color: 0x09111e, transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  return shadow;
}

export function createHeroMesh(heroId = 'zhen', equipped = {}) {
  const root = new THREE.Group();
  root.add(createGroundShadow(0.75));

  const billboard = new THREE.Group();
  root.add(billboard);

  // Anchor sprite so feet sit neatly on ground (sprite anchor in 192x192 is around y=168/192)
  const spriteMat = new THREE.MeshStandardMaterial({
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.0
  });
  const spritePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75), spriteMat);
  spritePlane.position.y = 1.18;
  spritePlane.castShadow = true;
  billboard.add(spritePlane);

  // Weapon swing sprite plane
  const wpnKey = equipped.weapon && ART_PATHS.WEAPON_SWING[equipped.weapon] ? equipped.weapon : 'starter';
  const wpnTex = loadPixelTexture(ART_PATHS.WEAPON_SWING[wpnKey]);
  const wpnMat = new THREE.MeshBasicMaterial({
    map: wpnTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide
  });
  const wpnSwingPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), wpnMat);
  wpnSwingPlane.position.set(0.8, 1.1, 0.45);
  wpnSwingPlane.visible = false;
  billboard.add(wpnSwingPlane);

  const stateObj = {
    billboard,
    spritePlane,
    spriteMat,
    wpnSwingPlane,
    dirTextures: null,
    currentDir: 'down'
  };
  root.userData = stateObj;

  // Asynchronously compose 5-layer paper-doll sprites and attach
  buildComposedHeroTextures(heroId, equipped).then((textures) => {
    stateObj.dirTextures = textures;
    spriteMat.map = textures[stateObj.currentDir] || textures.down;
    spriteMat.needsUpdate = true;
  });

  return root;
}

function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function animateHero(
  heroMesh,
  { speed = 0, time = 0, slashTimer = 0, hurtFlash = false, playerYaw = 0, camYaw = 0 }
) {
  const u = heroMesh.userData;
  if (!u || !u.billboard) return;

  // Keep standee facing camera horizontally (HD-2D upright billboard)
  u.billboard.rotation.y = camYaw;

  // Compute camera-relative facing direction:
  // camYaw=0 means camera sits at -Z looking +Z (hero yaw=0 faces away from camera -> 'up'; yaw=PI faces camera -> 'down')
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

  if (u.dirTextures && dir !== u.currentDir) {
    u.currentDir = dir;
    u.spriteMat.map = u.dirTextures[dir] || u.dirTextures.down;
    u.spriteMat.needsUpdate = true;
  }

  const moving = speed > 0.2;
  const bob = moving ? Math.abs(Math.sin(time * 14)) * 0.14 : Math.sin(time * 2.8) * 0.03;
  u.spritePlane.position.y = 1.18 + bob;
  u.spritePlane.rotation.z = moving ? Math.sin(time * 14) * 0.05 : 0;

  if (slashTimer > 0) {
    const p = 1 - slashTimer / 0.28;
    u.wpnSwingPlane.visible = true;
    u.wpnSwingPlane.rotation.z = 1.2 - p * 2.6;
    u.wpnSwingPlane.position.set(
      Math.cos(p * Math.PI - 0.5) * 1.05,
      1.15 + Math.sin(p * Math.PI) * 0.25,
      0.35
    );
    u.spritePlane.scale.set(1.06, 0.94, 1);
  } else {
    u.wpnSwingPlane.visible = false;
    u.spritePlane.scale.set(1, 1, 1);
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
  sprite.castShadow = true;
  billboard.add(sprite);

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
  sprite.castShadow = true;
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

  root.userData = { billboard, sprite, barrierDome, isBoss, baseY: size * 0.44 };
  return root;
}
