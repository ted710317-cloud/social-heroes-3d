import * as THREE from 'three';
import {
  MAP_W,
  MAP_H,
  TILE_SIZE,
  ZONE_1_GRID,
  WALKABLE_CHARS,
  ZONE_1_PLACEMENTS,
  MONSTERS,
  NPCS,
  LANDMARKS
} from '../data/chapter1Data.js';
import { buildChapter1World, animateWorld, gridToWorld, worldToGrid } from './worldBuilder.js';
import { createHeroMesh, animateHero, createNpcMesh, createMonsterMesh } from './characters.js';
import { ART_PATHS, createPixelStandeeMaterial } from './artAssets.js';
import { createHD2DComposer, LIGHTING_PRESETS } from './hd2dPost.js';

export class Engine3D {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks; // onInteractPrompt, onTriggerLandmark, onTriggerNpc, onOpenShop, onOpenChest, onEnterPortal, onTriggerQuiz, onPlayerHurt, onPickup, onVictoryBoss

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fd3f4);
    this.scene.fog = new THREE.FogExp2(0xbde4f7, 0.006);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 220);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // Warm HD-2D Diorama Lighting
    this.hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.92);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff4d6, 1.55);
    this.sun.position.set(22, 34, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 4;
    this.sun.shadow.camera.far = 90;
    const d = 28;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Decorative floating clouds
    this.clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 });
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), cloudMat);
      const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), cloudMat);
      p2.position.set(1.8, -0.2, 0.4);
      const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), cloudMat);
      p3.position.set(-1.7, -0.3, -0.2);
      c.add(p1, p2, p3);
      c.position.set(-40 + i * 12, 22 + (i % 3) * 3, -25 + (i % 4) * 14);
      this.scene.add(c);
      this.clouds.push({ mesh: c, speed: 0.45 + (i % 3) * 0.18 });
    }

    // Build Chapter 1 World
    this.worldRefs = buildChapter1World(this.scene);

    // HD-2D Post-Processing Composer (Bloom + Tilt-Shift DOF + Vignette + OutputPass)
    this.hd2d = createHD2DComposer(this.renderer, this.scene, this.camera);
    this.lightingIndex = 0;
    this.setLightingPreset(0);

    // Player state
    const spawnPos = gridToWorld(ZONE_1_PLACEMENTS.spawn.x, ZONE_1_PLACEMENTS.spawn.y);
    this.playerPos = new THREE.Vector3(spawnPos.x, 0, spawnPos.z);
    this.playerYaw = Math.PI; // Start facing camera ('down') so paper-doll character is front-facing!
    this.playerSpeed = 0;
    this.heroMesh = null;
    this.slashTimer = 0;
    this.attackCooldown = 0;
    this.invulnTimer = 0;

    // Camera state (HD-2D Miniature Diorama Chase)
    this.cameraMode = 'chase'; // 'chase' | 'overview'
    this.camYaw = 0;
    this.camPitch = 0.60;
    this.camDist = 13.8;
    this.camLookTarget = this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0));
    this.camCurrentPos = new THREE.Vector3(spawnPos.x, 9, spawnPos.z - 12);

    // Slash arc mesh
    this.slashArc = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 2.2, 16, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.slashArc.rotation.x = -Math.PI / 2;
    this.slashArc.visible = false;
    this.scene.add(this.slashArc);

    // 360° Ground Aiming Reticle (2D-style AoV aim indicator rendered in 3D diorama space)
    this.isAiming = false;
    this.aimYaw = this.playerYaw;
    this.aimGroup = new THREE.Group();
    this.aimGroup.visible = false;

    this.aimRangeRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.aimRangeRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 48), this.aimRangeRingMat);
    this.aimRangeRing.rotation.x = -Math.PI / 2;
    this.aimGroup.add(this.aimRangeRing);

    this.aimConeGroup = new THREE.Group();
    this.aimConeGroup.rotation.x = -Math.PI / 2;
    this.aimConeFillMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.aimConeRimMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const coneFill = new THREE.Mesh(new THREE.CircleGeometry(1, 24, -0.92, 1.84), this.aimConeFillMat);
    const coneRim = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 24, 1, -0.92, 1.84), this.aimConeRimMat);
    this.aimConeGroup.add(coneFill, coneRim);
    this.aimGroup.add(this.aimConeGroup);

    this.aimRayGroup = new THREE.Group();
    this.aimRayGroup.rotation.x = -Math.PI / 2;
    const rayStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.34), this.aimConeFillMat);
    rayStrip.position.x = 0.46;
    const rayArrow = new THREE.Mesh(new THREE.CircleGeometry(0.28, 3), this.aimConeRimMat);
    rayArrow.position.set(0.94, 0, 0.01);
    this.aimRayGroup.add(rayStrip, rayArrow);
    this.aimGroup.add(this.aimRayGroup);

    this.scene.add(this.aimGroup);

    // Dynamic entities
    this.npcs = [];
    this.monsters = [];
    this.projectiles = [];
    this.drops = [];
    this.particles = [];
    this.paused = true; // paused on title screen until game starts
    this.quizFreeze = false;
    this.time = 0;

    // Input state
    this.keys = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.screenShake = 0;

    this.spawnNpcs();
    this.spawnMonsters();
    this.rebuildHero('zhen', {});
    this.bindEvents();
  }

  rebuildHero(heroId, equipped) {
    if (this.heroMesh) {
      this.scene.remove(this.heroMesh);
    }
    this.heroMesh = createHeroMesh(heroId, equipped);
    this.heroMesh.position.copy(this.playerPos);
    this.scene.add(this.heroMesh);
  }

  spawnNpcs() {
    for (const np of ZONE_1_PLACEMENTS.npcs) {
      const def = NPCS.find((n) => n.id === np.id);
      const pos = gridToWorld(np.x, np.y);
      const mesh = createNpcMesh(np.id);
      mesh.position.set(pos.x, 0, pos.z);
      mesh.traverse((o) => {
        if (o.isMesh) {
          o.userData.interactType = 'npc';
          o.userData.interactId = np.id;
        }
      });
      this.scene.add(mesh);
      this.npcs.push({ id: np.id, def, x: pos.x, z: pos.z, mesh });
    }
  }

  spawnMonsters() {
    // Clear existing monsters if reset
    for (const m of this.monsters) this.scene.remove(m.mesh);
    this.monsters = [];

    const allSpawns = [
      ...ZONE_1_PLACEMENTS.monsterSpawns,
      ...ZONE_1_PLACEMENTS.basicMobSpawns
    ];
    allSpawns.forEach((sp, idx) => {
      const def = MONSTERS.find((m) => m.id === sp.monsterId);
      if (!def) return;
      const pos = gridToWorld(sp.x, sp.y);
      const mesh = createMonsterMesh(def.id);
      mesh.position.set(pos.x, 0, pos.z);
      this.scene.add(mesh);
      this.monsters.push({
        uid: `mon_${idx}_${def.id}`,
        def,
        isBoss: Boolean(sp.isBoss || def.isBoss),
        noQuiz: Boolean(def.noQuiz),
        isRanged: Boolean(def.isRanged),
        hp: def.hp,
        maxHp: def.hp,
        homeX: pos.x,
        homeZ: pos.z,
        x: pos.x,
        z: pos.z,
        vx: 0,
        vz: 0,
        patrolAngle: idx * 1.4,
        shootTimer: 1.5 + idx * 0.4,
        hitFlash: 0,
        defeated: false,
        mesh
      });
    });
  }

  resetWorldEntities() {
    const spawnPos = gridToWorld(ZONE_1_PLACEMENTS.spawn.x, ZONE_1_PLACEMENTS.spawn.y);
    this.playerPos.set(spawnPos.x, 0, spawnPos.z);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.invulnTimer = 0;
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const d of this.drops) this.scene.remove(d.mesh);
    this.projectiles = [];
    this.drops = [];
    for (const b of this.worldRefs.bushes) {
      b.cut = false;
      b.mesh.visible = true;
    }
    for (const c of this.worldRefs.chests) {
      c.opened = false;
      if (c.standee && c.chestClosedMat) c.standee.material = c.chestClosedMat;
    }
    this.spawnMonsters();
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    if (this.hd2d?.tiltPass) {
      this.hd2d.tiltPass.uniforms.uDofStrength.value = mode === 'overview' ? 0.0 : 1.0;
    }
    return this.cameraMode;
  }

  setLightingPreset(idx) {
    const safeIdx = ((idx % LIGHTING_PRESETS.length) + LIGHTING_PRESETS.length) % LIGHTING_PRESETS.length;
    this.lightingIndex = safeIdx;
    const p = LIGHTING_PRESETS[safeIdx];
    this.scene.background.setHex(p.sky);
    this.scene.fog.color.setHex(p.fog);
    this.scene.fog.density = p.fogDensity;
    this.hemi.color.setHex(p.hemiSky);
    this.hemi.groundColor.setHex(p.hemiGround);
    this.hemi.intensity = p.hemiInt;
    this.sun.color.setHex(p.sunColor);
    this.sun.intensity = p.sunInt;
    if (this.hd2d?.bloomPass) this.hd2d.bloomPass.strength = p.bloomStrength;
    if (this.hd2d?.tiltPass) this.hd2d.tiltPass.uniforms.uVignette.value = p.vignette;
    for (const item of this.worldRefs.localLights || []) {
      item.light.intensity = item.base * p.localLightMult;
    }
    return p;
  }

  cycleLightingPreset() {
    return this.setLightingPreset(this.lightingIndex + 1);
  }

  bindEvents() {
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      if (this.hd2d) this.hd2d.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);

    // Camera orbit via pointer drag on canvas + tap/click raycasting
    let dragging = false;
    let dragDist = 0;
    let lastX = 0;
    let lastY = 0;
    let activePtrId = null;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.paused || this.quizFreeze) return;
      if (activePtrId !== null) return;
      activePtrId = e.pointerId;
      dragging = true;
      dragDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== activePtrId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      if (this.cameraMode === 'chase') {
        this.camYaw -= dx * 0.0065;
        this.camPitch = Math.max(0.22, Math.min(1.05, this.camPitch + dy * 0.005));
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activePtrId) return;
      const wasTap = dragDist < 8;
      dragging = false;
      activePtrId = null;
      if (wasTap && !this.paused && !this.quizFreeze) {
        this.handleCanvasTap(e.clientX, e.clientY);
      }
    });

    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === activePtrId) {
        dragging = false;
        activePtrId = null;
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.paused) return;
        e.preventDefault();
        this.camDist = Math.max(6.5, Math.min(19, this.camDist + e.deltaY * 0.008));
      },
      { passive: false }
    );
  }

  handleCanvasTap(clientX, clientY) {
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hits = ray.intersectObjects(
      [...this.worldRefs.landmarkMeshes, ...this.npcs.map((n) => n.mesh), this.worldRefs.shop.group],
      true
    );
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj && !obj.userData?.interactType) obj = obj.parent;
      if (obj?.userData?.interactType === 'landmark') {
        const lm = LANDMARKS.find((l) => l.id === obj.userData.interactId);
        if (lm) {
          this.callbacks.onTriggerLandmark(lm.id);
          return;
        }
      }
      if (obj?.userData?.interactType === 'npc') {
        this.callbacks.onTriggerNpc(obj.userData.interactId);
        return;
      }
    }
    // Otherwise clicking on the 3D ground aims toward the clicked point and performs a crisp slash!
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
    const groundHit = new THREE.Vector3();
    if (ray.ray.intersectPlane(groundPlane, groundHit)) {
      const dx = groundHit.x - this.playerPos.x;
      const dz = groundHit.z - this.playerPos.z;
      if (Math.hypot(dx, dz) > 0.35) {
        this.triggerAttack(Math.atan2(dx, dz));
        return;
      }
    }
    this.triggerAttack();
  }

  getWeaponAimProfile() {
    const wId = this.callbacks.getEquippedWeapon();
    if (wId === 'eq_wpn_bamboo_brush') {
      return { shape: 'ray', range: 5.5, color: 0x4ade80, accent: 0xbef264 };
    }
    if (wId === 'eq_wpn_star_wand') {
      return { shape: 'ray', range: 6.2, color: 0xf472b6, accent: 0xfef08a };
    }
    if (wId === 'eq_wpn_ai_saber') {
      return { shape: 'cone', range: 2.8, color: 0x38bdf8, accent: 0xe0f2fe };
    }
    if (wId === 'eq_wpn_magnifier') {
      return { shape: 'cone', range: 2.7, color: 0xfacc15, accent: 0xfef9c3 };
    }
    return { shape: 'cone', range: 2.45, color: 0xfacc15, accent: 0xffffff };
  }

  screenVectorToWorldYaw(screenDx, screenDy) {
    const mag = Math.hypot(screenDx, screenDy);
    if (mag < 0.001) return this.playerYaw;
    const nx = screenDx / mag;
    const ny = screenDy / mag;
    const camFwdX = Math.sin(this.camYaw);
    const camFwdZ = Math.cos(this.camYaw);
    const camRightX = -camFwdZ;
    const camRightZ = camFwdX;
    const worldDirX = camRightX * nx + camFwdX * (-ny);
    const worldDirZ = camRightZ * nx + camFwdZ * (-ny);
    return Math.atan2(worldDirX, worldDirZ);
  }

  setAimPreview({ active = false, screenDx = 0, screenDy = 0, moved = false, canceling = false } = {}) {
    if (!active || this.paused || this.quizFreeze) {
      this.isAiming = false;
      this.aimGroup.visible = false;
      return this.playerYaw;
    }

    this.isAiming = true;
    const aimYaw = moved ? this.screenVectorToWorldYaw(screenDx, screenDy) : this.playerYaw;
    this.aimYaw = aimYaw;
    this.playerYaw = aimYaw;

    const prof = this.getWeaponAimProfile();
    const baseHex = canceling ? 0xef4444 : prof.color;
    const accentHex = canceling ? 0xfca5a5 : prof.accent;

    this.aimRangeRingMat.color.setHex(baseHex);
    this.aimConeFillMat.color.setHex(baseHex);
    this.aimConeRimMat.color.setHex(accentHex);

    this.aimGroup.visible = true;
    this.aimGroup.position.set(this.playerPos.x, 0.09, this.playerPos.z);
    this.aimRangeRing.scale.setScalar(prof.range);

    const rotZ = aimYaw - Math.PI / 2;
    if (prof.shape === 'ray') {
      this.aimConeGroup.visible = false;
      this.aimRayGroup.visible = true;
      this.aimRayGroup.scale.set(prof.range, 1, 1);
      this.aimRayGroup.rotation.z = rotZ;
    } else {
      this.aimRayGroup.visible = false;
      this.aimConeGroup.visible = true;
      this.aimConeGroup.scale.setScalar(prof.range);
      this.aimConeGroup.rotation.z = rotZ;
    }
    return aimYaw;
  }

  aimAndAttackFromScreenVector(screenDx, screenDy) {
    const yaw = this.screenVectorToWorldYaw(screenDx, screenDy);
    this.triggerAttack(yaw);
  }

  isTileBlocked(gx, gy) {
    const ix = Math.round(gx);
    const iy = Math.round(gy);
    if (ix < 0 || ix >= MAP_W || iy < 0 || iy >= MAP_H) return true;
    const ch = ZONE_1_GRID[iy][ix];
    if (!WALKABLE_CHARS.has(ch)) return true;

    // Landmark 2x2 footprints
    for (const lm of ZONE_1_PLACEMENTS.landmarks) {
      if (ix >= lm.tileX && ix < lm.tileX + lm.wTiles && iy >= lm.tileY && iy < lm.tileY + lm.hTiles) {
        return true;
      }
    }
    // Uncut bushes
    for (const b of this.worldRefs.bushes) {
      if (!b.cut && b.gx === ix && b.gy === iy) return true;
    }
    return false;
  }

  canStandAt(wx, wz, radius = 0.55) {
    const offsets = [
      [radius, 0],
      [-radius, 0],
      [0, radius],
      [0, -radius]
    ];
    for (const [ox, oz] of offsets) {
      const { gx, gy } = worldToGrid(wx + ox, wz + oz);
      if (this.isTileBlocked(gx, gy)) return false;
    }
    return true;
  }

  spawnParticles(x, y, z, color, count = 10, speed = 4) {
    const geo = new THREE.DodecahedronGeometry(0.14, 0);
    const material = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2 + Math.random() * 4,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35
      });
    }
  }

  spawnDrop(type, x, z, amount = 5) {
    const src = type === 'heart' ? ART_PATHS.PROPS.heart_full : ART_PATHS.PROPS.coin_0;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      createPixelStandeeMaterial(src, {
        emissive: type === 'heart' ? 0xe11d48 : 0xca8a04,
        emissiveIntensity: 0.25
      })
    );
    mesh.position.set(x, 0.72, z);
    this.scene.add(mesh);
    this.drops.push({ type, amount, x, z, mesh, age: 0 });
  }

  triggerAttack(customYaw = null) {
    if (this.paused || this.quizFreeze || this.attackCooldown > 0) return;
    if (typeof customYaw === 'number' && !Number.isNaN(customYaw)) {
      this.playerYaw = customYaw;
    }
    this.attackCooldown = 0.34;
    this.slashTimer = 0.28;
    this.callbacks.onSlashSfx();

    const equippedWeapon = this.callbacks.getEquippedWeapon();
    const slashColor =
      equippedWeapon === 'eq_wpn_ai_saber'
        ? 0x38bdf8
        : equippedWeapon === 'eq_wpn_star_wand'
          ? 0xf472b6
          : equippedWeapon === 'eq_wpn_magnifier'
            ? 0xfacc15
            : equippedWeapon === 'eq_wpn_bamboo_brush'
              ? 0x4ade80
              : 0xe2e8f0;

    this.slashArc.material.color.setHex(slashColor);
    this.slashArc.position.set(this.playerPos.x, 0.9, this.playerPos.z);
    this.slashArc.rotation.z = this.playerYaw - Math.PI / 2;
    this.slashArc.visible = true;

    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);

    // Ranged weapons fire a 3D projectile bolt!
    if (equippedWeapon === 'eq_wpn_bamboo_brush' || equippedWeapon === 'eq_wpn_star_wand') {
      const bolt = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: slashColor })
      );
      bolt.position.set(this.playerPos.x + fwdX * 0.9, 1.0, this.playerPos.z + fwdZ * 0.9);
      this.scene.add(bolt);
      this.projectiles.push({
        fromPlayer: true,
        mesh: bolt,
        vx: fwdX * 14,
        vz: fwdZ * 14,
        life: 1.1
      });
    }

    // Check melee hits on bushes
    for (const b of this.worldRefs.bushes) {
      if (b.cut) continue;
      const dist = Math.hypot(b.x - (this.playerPos.x + fwdX * 1.4), b.z - (this.playerPos.z + fwdZ * 1.4));
      if (dist <= 1.85) {
        b.cut = true;
        b.mesh.visible = false;
        this.spawnParticles(b.x, 0.6, b.z, 0x22c55e, 12, 5);
        this.callbacks.onBushCut(b);
        const r = Math.random();
        if (r < 0.45) this.spawnDrop('heart', b.x, b.z, 20);
        else if (r < 0.9) this.spawnDrop('coin', b.x, b.z, 6);
      }
    }

    // Check melee hits on chests
    for (const c of this.worldRefs.chests) {
      if (c.opened) continue;
      const dist = Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z);
      if (dist <= 2.6) {
        this.openChest(c);
      }
    }

    // Check melee hits on monsters
    this.checkMeleeMonsterHit(this.playerPos.x + fwdX * 1.5, this.playerPos.z + fwdZ * 1.5, 2.35);
  }

  openChest(c) {
    if (c.opened) return;
    c.opened = true;
    if (c.standee && c.chestOpenMat) c.standee.material = c.chestOpenMat;
    this.spawnParticles(c.x, 0.9, c.z, 0xfacc15, 16, 5);
    this.callbacks.onOpenChest(c);
  }

  checkMeleeMonsterHit(hitX, hitZ, baseRadius) {
    for (const m of this.monsters) {
      if (m.defeated) continue;
      const rad = m.isBoss ? baseRadius + 1.15 : baseRadius;
      const dist = Math.hypot(m.x - hitX, m.z - hitZ);
      if (dist <= rad) {
        this.handleMonsterStruck(m);
        return true;
      }
    }
    return false;
  }

  handleMonsterStruck(m) {
    if (m.isBoss && !this.callbacks.isBossUnlocked()) {
      this.spawnParticles(m.x, 1.8, m.z, 0x38bdf8, 12, 4);
      this.callbacks.onBossLockedHit();
      return;
    }

    const baseDmg = this.callbacks.getPlayerAtk();
    if (m.noQuiz || m.hp <= 15) {
      // Direct physical hit / finisher!
      const dmg = m.noQuiz ? Math.max(18, baseDmg * 2) : 25;
      m.hp = Math.max(0, m.hp - dmg);
      m.hitFlash = 0.25;
      this.screenShake = 0.14;
      this.spawnParticles(m.x, 0.9, m.z, 0xfbbf24, 10, 4.5);
      // Knockback away from player
      const ang = Math.atan2(m.z - this.playerPos.z, m.x - this.playerPos.x);
      const nx = m.x + Math.cos(ang) * 1.1;
      const nz = m.z + Math.sin(ang) * 1.1;
      if (this.canStandAt(nx, nz, 0.6)) {
        m.x = nx;
        m.z = nz;
      }
      if (m.hp <= 0) {
        this.defeatMonster(m);
      } else {
        this.callbacks.onPhysicalHit(m, dmg);
      }
      return;
    }

    // Trigger QUIZ_FREEZE!
    this.quizFreeze = true;
    this.callbacks.onTriggerQuiz(m);
  }

  defeatMonster(m) {
    m.defeated = true;
    m.mesh.visible = false;
    this.spawnParticles(m.x, 1.0, m.z, m.isBoss ? 0xfacc15 : 0x38bdf8, m.isBoss ? 30 : 14, 6);
    this.spawnDrop('coin', m.x, m.z, m.def.coins || 15);
    this.callbacks.onMonsterDefeated(m);
  }

  getNearestInteractable() {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    let best = null;
    let bestDist = Infinity;

    // Landmarks
    for (const lm of ZONE_1_PLACEMENTS.landmarks) {
      const pos = gridToWorld(lm.tileX + 0.5, lm.tileY + 0.5);
      const d = Math.hypot(pos.x - px, pos.z - pz);
      if (d < 5.6 && d < bestDist) {
        const def = LANDMARKS.find((l) => l.id === lm.id);
        best = { type: 'landmark', id: lm.id, label: `📖 閱讀「${def.title}」`, dist: d };
        bestDist = d;
      }
    }
    // NPCs
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - px, n.z - pz);
      if (d < 3.4 && d < bestDist) {
        best = { type: 'npc', id: n.id, label: `💬 與${n.def.name}對話`, dist: d };
        bestDist = d;
      }
    }
    // Shop
    const shopD = Math.hypot(this.worldRefs.shop.x - px, this.worldRefs.shop.z - pz);
    if (shopD < 3.5 && shopD < bestDist) {
      best = { type: 'shop', id: 'shop', label: '🛒 開啟「能源補給攤」', dist: shopD };
      bestDist = shopD;
    }
    // Chest
    for (const c of this.worldRefs.chests) {
      if (c.opened) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < 3.0 && d < bestDist) {
        best = { type: 'chest', id: c.id, chest: c, label: '📦 開啟寶箱', dist: d };
        bestDist = d;
      }
    }
    // Portal
    const portalD = Math.hypot(this.worldRefs.portal.x - px, this.worldRefs.portal.z - pz);
    if (portalD < 2.8 && portalD < bestDist) {
      best = { type: 'portal', id: 'portal', label: '🌀 進入通關傳送陣', dist: portalD };
      bestDist = portalD;
    }
    return best;
  }

  triggerNearestInteract() {
    if (this.paused || this.quizFreeze) return;
    const target = this.getNearestInteractable();
    if (!target) return;
    if (target.type === 'landmark') this.callbacks.onTriggerLandmark(target.id);
    else if (target.type === 'npc') this.callbacks.onTriggerNpc(target.id);
    else if (target.type === 'shop') this.callbacks.onOpenShop();
    else if (target.type === 'chest') this.openChest(target.chest);
    else if (target.type === 'portal') this.callbacks.onEnterPortal();
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Gentle cloud drift
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * clampedDt;
      if (c.mesh.position.x > 55) c.mesh.position.x = -55;
    }

    const portalUnlocked = this.callbacks.isPortalUnlocked();
    const readLandmarks = this.callbacks.getReadLandmarks();
    const activeCamYaw = this.paused ? this.time * 0.14 : this.camYaw;
    animateWorld(this.worldRefs, this.time, clampedDt, activeCamYaw, { portalUnlocked, readLandmarks });

    if (this.paused) {
      if (this.isAiming) {
        this.isAiming = false;
        this.aimGroup.visible = false;
      }
      // Title screen slow orbit showcase around Energy Valley
      const angle = this.time * 0.14;
      this.camera.position.set(Math.sin(angle) * 26, 15, Math.cos(angle) * 24);
      this.camera.lookAt(0, 1.5, 0);
      this.updateNpcs(clampedDt, angle);
      this.hd2d.composer.render();
      return;
    }

    if (!this.quizFreeze) {
      this.updatePlayer(clampedDt);
      this.updateMonsters(clampedDt);
      this.updateProjectiles(clampedDt);
      this.updateDrops(clampedDt);
    } else {
      if (this.isAiming) {
        this.isAiming = false;
        this.aimGroup.visible = false;
      }
      animateHero(this.heroMesh, {
        speed: 0,
        time: this.time,
        dt: clampedDt,
        slashTimer: 0,
        hurtFlash: false,
        playerYaw: this.playerYaw,
        camYaw: this.camYaw
      });
    }

    this.updateParticles(clampedDt);
    this.updateNpcs(clampedDt, this.camYaw);
    this.updateCamera(clampedDt);

    // Move directional shadow frustum near player for sharp shadows
    this.sun.position.set(this.playerPos.x + 18, 30, this.playerPos.z + 16);
    this.sun.target.position.copy(this.playerPos);

    this.callbacks.onNearestPrompt(this.getNearestInteractable());
    this.hd2d.composer.render();
  }

  updatePlayer(dt) {
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      if (this.slashTimer <= 0) this.slashArc.visible = false;
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    // Keyboard Q/E camera orbit
    if (this.keys.has('KeyQ')) this.camYaw += 2.1 * dt;
    if (this.keys.has('KeyE')) this.camYaw -= 2.1 * dt;

    // Movement vector in screen/camera space
    let ix = this.joyVec.x;
    let iz = this.joyVec.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const mag = Math.hypot(ix, iz);
    if (mag > 0.08) {
      const nx = ix / Math.max(1, mag);
      const nz = iz / Math.max(1, mag);
      const moveScale = Math.min(1, mag);

      // Forward direction on XZ plane from camera yaw
      const camFwdX = Math.sin(this.camYaw);
      const camFwdZ = Math.cos(this.camYaw);
      const camRightX = -camFwdZ;
      const camRightZ = camFwdX;

      // iz < 0 (up) moves along camera forward
      const worldDirX = camRightX * nx + camFwdX * (-nz);
      const worldDirZ = camRightZ * nx + camFwdZ * (-nz);

      const moveSpeed = 11.2 * moveScale;
      this.playerSpeed = moveSpeed;

      const tryX = this.playerPos.x + worldDirX * moveSpeed * dt;
      const tryZ = this.playerPos.z + worldDirZ * moveSpeed * dt;

      if (this.canStandAt(tryX, this.playerPos.z, 0.55)) this.playerPos.x = tryX;
      if (this.canStandAt(this.playerPos.x, tryZ, 0.55)) this.playerPos.z = tryZ;

      if (!this.isAiming) {
        const targetYaw = Math.atan2(worldDirX, worldDirZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 14);
      }
    } else {
      this.playerSpeed = 0;
    }

    if (this.isAiming) {
      this.aimGroup.position.set(this.playerPos.x, 0.09, this.playerPos.z);
    }

    this.heroMesh.position.copy(this.playerPos);
    animateHero(this.heroMesh, {
      speed: this.playerSpeed,
      time: this.time,
      dt,
      slashTimer: this.slashTimer,
      hurtFlash: this.invulnTimer > 0,
      playerYaw: this.playerYaw,
      camYaw: this.camYaw
    });

    // Auto-enter portal if unlocked and stepped right onto it
    if (this.callbacks.isPortalUnlocked()) {
      const pd = Math.hypot(this.worldRefs.portal.x - this.playerPos.x, this.worldRefs.portal.z - this.playerPos.z);
      if (pd < 1.35) {
        this.callbacks.onEnterPortal();
      }
    }
  }

  updateNpcs(dt, camYaw = this.camYaw) {
    for (const n of this.npcs) {
      if (n.mesh.userData.billboard) {
        n.mesh.userData.billboard.rotation.y = camYaw;
      }
      if (n.mesh.userData.crystal) {
        n.mesh.userData.crystal.rotation.y += dt * 2.2;
        n.mesh.userData.crystal.position.y = 2.65 + Math.sin(this.time * 3 + n.x) * 0.14;
      }
    }
  }

  updateMonsters(dt) {
    const bossUnlocked = this.callbacks.isBossUnlocked();
    for (const m of this.monsters) {
      if (m.defeated) continue;
      if (m.hitFlash > 0) m.hitFlash -= dt;

      if (m.mesh.userData.billboard) {
        m.mesh.userData.billboard.rotation.y = this.camYaw;
      }

      if (m.isBoss && m.mesh.userData.barrierDome) {
        m.mesh.userData.barrierDome.visible = !bossUnlocked;
        m.mesh.userData.barrierDome.rotation.y += dt * 0.9;
      }

      const distToPlayer = Math.hypot(this.playerPos.x - m.x, this.playerPos.z - m.z);
      const aggroRange = m.isBoss ? 10.5 : 8.5;

      let targetX = m.homeX + Math.cos(m.patrolAngle) * 2.4;
      let targetZ = m.homeZ + Math.sin(m.patrolAngle) * 2.4;
      m.patrolAngle += dt * 0.85;

      if (distToPlayer < aggroRange && (!m.isBoss || bossUnlocked)) {
        targetX = this.playerPos.x;
        targetZ = this.playerPos.z;
      }

      const dx = targetX - m.x;
      const dz = targetZ - m.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const spd = m.isBoss ? 2.4 : m.isRanged ? 2.2 : 2.9;
        const stepX = m.x + (dx / d) * spd * dt;
        const stepZ = m.z + (dz / d) * spd * dt;
        if (this.canStandAt(stepX, m.z, 0.55)) m.x = stepX;
        if (this.canStandAt(m.x, stepZ, 0.55)) m.z = stepZ;

        // Flip sprite horizontally relative to camera right vector
        if (m.mesh.userData.sprite) {
          const camRightX = -Math.cos(this.camYaw);
          const camRightZ = Math.sin(this.camYaw);
          const lateral = dx * camRightX + dz * camRightZ;
          if (Math.abs(lateral) > 0.05) {
            m.mesh.userData.sprite.scale.x = lateral >= 0 ? 1 : -1;
          }
        }
      }

      // Ranged Goblin Archer shoots pixel wooden arrows
      if (m.isRanged && distToPlayer < 13) {
        m.shootTimer -= dt;
        if (m.shootTimer <= 0) {
          m.shootTimer = 2.6;
          const ang = Math.atan2(this.playerPos.z - m.z, this.playerPos.x - m.x);
          const arrow = new THREE.Mesh(
            new THREE.PlaneGeometry(1.1, 1.1),
            createPixelStandeeMaterial(ART_PATHS.PROPS.enemy_arrow)
          );
          arrow.rotation.x = -Math.PI / 2;
          arrow.rotation.z = -ang;
          arrow.position.set(m.x, 0.9, m.z);
          this.scene.add(arrow);
          this.projectiles.push({
            fromPlayer: false,
            mesh: arrow,
            vx: Math.cos(ang) * 9.5,
            vz: Math.sin(ang) * 9.5,
            life: 2.0
          });
        }
      }

      m.mesh.position.set(m.x, Math.abs(Math.sin(this.time * 5 + m.homeX)) * (m.isBoss ? 0.14 : 0.2), m.z);
      m.mesh.visible = m.hitFlash > 0 ? Math.floor(this.time * 24) % 2 === 0 : true;

      // Contact damage check (no forced quiz!)
      const contactDist = m.isBoss ? 1.75 : 1.05;
      if (distToPlayer < contactDist && this.invulnTimer <= 0) {
        this.invulnTimer = 1.5;
        this.screenShake = 0.22;
        const pushAng = Math.atan2(m.z - this.playerPos.z, m.x - this.playerPos.x);
        const px = m.x + Math.cos(pushAng) * 1.4;
        const pz = m.z + Math.sin(pushAng) * 1.4;
        if (this.canStandAt(px, pz, 0.55)) {
          m.x = px;
          m.z = pz;
        }
        this.callbacks.onPlayerHurt(10, m.def.name);
      }
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.fromPlayer) p.mesh.rotation.y += dt * 10;

      let remove = p.life <= 0;
      const { gx, gy } = worldToGrid(p.mesh.position.x, p.mesh.position.z);
      if (this.isTileBlocked(gx, gy)) remove = true;

      if (!remove && p.fromPlayer) {
        for (const m of this.monsters) {
          if (m.defeated) continue;
          const hitR = m.isBoss ? 1.7 : 1.0;
          if (Math.hypot(m.x - p.mesh.position.x, m.z - p.mesh.position.z) <= hitR) {
            remove = true;
            this.handleMonsterStruck(m);
            break;
          }
        }
      } else if (!remove && !p.fromPlayer) {
        if (
          this.invulnTimer <= 0 &&
          Math.hypot(this.playerPos.x - p.mesh.position.x, this.playerPos.z - p.mesh.position.z) < 0.85
        ) {
          remove = true;
          this.invulnTimer = 1.35;
          this.screenShake = 0.2;
          this.callbacks.onPlayerHurt(10, '箭手小哥布林');
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateDrops(dt) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.mesh.rotation.y = this.camYaw;
      d.mesh.position.y = 0.72 + Math.sin(this.time * 4 + d.x) * 0.14;
      const dist = Math.hypot(this.playerPos.x - d.x, this.playerPos.z - d.z);
      if (dist < 1.5) {
        this.scene.remove(d.mesh);
        this.drops.splice(i, 1);
        this.callbacks.onPickup(d.type, d.amount);
      }
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.5));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  updateCamera(dt) {
    const targetLook = new THREE.Vector3(this.playerPos.x, 1.35, this.playerPos.z);
    this.camLookTarget.lerp(targetLook, Math.min(1, dt * 10));

    let desiredPos;
    if (this.cameraMode === 'overview') {
      desiredPos = new THREE.Vector3(this.playerPos.x, 21, this.playerPos.z - 11.5);
    } else {
      const horizDist = Math.cos(this.camPitch) * this.camDist;
      const height = Math.sin(this.camPitch) * this.camDist + 1.4;
      desiredPos = new THREE.Vector3(
        this.playerPos.x - Math.sin(this.camYaw) * horizDist,
        height,
        this.playerPos.z - Math.cos(this.camYaw) * horizDist
      );
    }

    if (this.quizFreeze) {
      // Dramatic close-up angle during QUIZ_FREEZE!
      desiredPos.lerp(this.camLookTarget, 0.25);
    }

    this.camCurrentPos.lerp(desiredPos, Math.min(1, dt * 8.5));
    this.camera.position.copy(this.camCurrentPos);

    if (this.screenShake > 0) {
      this.screenShake -= dt;
      this.camera.position.x += (Math.random() - 0.5) * 0.28;
      this.camera.position.y += (Math.random() - 0.5) * 0.2;
    }

    this.camera.lookAt(this.camLookTarget);
  }

  renderMinimap(ctx, w, h, readLandmarks) {
    ctx.clearRect(0, 0, w, h);
    const cw = w / MAP_W;
    const ch = h / MAP_H;

    for (let gy = 0; gy < MAP_H; gy++) {
      for (let gx = 0; gx < MAP_W; gx++) {
        const c = ZONE_1_GRID[gy][gx];
        if (c === '#') ctx.fillStyle = '#3f352c';
        else if (c === 'T') ctx.fillStyle = '#14532d';
        else if (c === '~') ctx.fillStyle = '#0284c7';
        else if (c === '=') ctx.fillStyle = '#a16207';
        else if (c === 'p') ctx.fillStyle = '#d6b888';
        else if (c === 'S') ctx.fillStyle = '#f59e0b';
        else if (c === 'P') ctx.fillStyle = '#38bdf8';
        else ctx.fillStyle = '#2d6a3e';
        ctx.fillRect(gx * cw, gy * ch, Math.ceil(cw), Math.ceil(ch));
      }
    }

    // Landmarks
    for (const lm of ZONE_1_PLACEMENTS.landmarks) {
      ctx.fillStyle = readLandmarks.has(lm.id) ? '#22c55e' : '#facc15';
      ctx.fillRect(lm.tileX * cw, lm.tileY * ch, lm.wTiles * cw, lm.hTiles * ch);
    }

    // Monsters & Boss
    for (const m of this.monsters) {
      if (m.defeated) continue;
      const { gx, gy } = worldToGrid(m.x, m.z);
      ctx.fillStyle = m.isBoss ? '#ef4444' : '#fb923c';
      ctx.beginPath();
      ctx.arc((gx + 0.5) * cw, (gy + 0.5) * ch, m.isBoss ? 4.2 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    const pg = worldToGrid(this.playerPos.x, this.playerPos.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc((pg.gx + 0.5) * cw, (pg.gy + 0.5) * ch, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
