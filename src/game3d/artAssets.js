// Chapter 1 HD-2D Pixel-Art Asset Manifest, Paper-Doll Compositor & Alpha-Silhouette Depth Shadows
import * as THREE from 'three';

export const ART_PATHS = {
  PORTRAITS: {
    zhen: './assets/portraits/hero-zhen-portrait.png',
    boy: './assets/portraits/hero-boy-portrait.png',
    girl: './assets/portraits/hero-girl-portrait.png'
  },
  HERO_BODIES: {
    zhen: {
      down: './assets/sprites/heroes/zhen-down.png',
      up: './assets/sprites/heroes/zhen-up.png',
      right: './assets/sprites/heroes/zhen-right.png'
    },
    boy: {
      down: './assets/sprites/heroes/boy-down.png',
      up: './assets/sprites/heroes/boy-up.png',
      right: './assets/sprites/heroes/boy-right.png'
    },
    girl: {
      down: './assets/sprites/heroes/girl-down.png',
      up: './assets/sprites/heroes/girl-up.png',
      right: './assets/sprites/heroes/girl-right.png'
    }
  },
  HERO_NOCAPE_BODIES: {
    zhen: {
      down: './assets/sprites/heroes/zhen_nocape-down.png',
      up: './assets/sprites/heroes/zhen_nocape-up.png',
      right: './assets/sprites/heroes/zhen_nocape-right.png'
    }
  },
  DQ_HERO_SHEETS: {
    zhen: './assets/sprites/dq_heroes/zhen_sheet.png',
    boy: './assets/sprites/dq_heroes/boy_sheet.png',
    girl: './assets/sprites/dq_heroes/girl_sheet.png'
  },
  EQUIP_LAYERS: {
    eq_wpn_bamboo_brush: {
      slot: 'weapon',
      down: './assets/sprites/equip/eq_wpn_bamboo_brush-down.png',
      up: './assets/sprites/equip/eq_wpn_bamboo_brush-up.png',
      right: './assets/sprites/equip/eq_wpn_bamboo_brush-right.png'
    },
    eq_wpn_ai_saber: {
      slot: 'weapon',
      down: './assets/sprites/equip/eq_wpn_ai_saber-down.png',
      up: './assets/sprites/equip/eq_wpn_ai_saber-up.png',
      right: './assets/sprites/equip/eq_wpn_ai_saber-right.png'
    },
    eq_wpn_magnifier: {
      slot: 'weapon',
      down: './assets/sprites/equip/eq_wpn_magnifier-down.png',
      up: './assets/sprites/equip/eq_wpn_magnifier-up.png',
      right: './assets/sprites/equip/eq_wpn_magnifier-right.png'
    },
    eq_wpn_star_wand: {
      slot: 'weapon',
      down: './assets/sprites/equip/eq_wpn_star_wand-down.png',
      up: './assets/sprites/equip/eq_wpn_star_wand-up.png',
      right: './assets/sprites/equip/eq_wpn_star_wand-right.png'
    },
    eq_head_ar: {
      slot: 'head',
      down: './assets/sprites/equip/eq_head_ar-down.png',
      up: './assets/sprites/equip/eq_head_ar-up.png',
      right: './assets/sprites/equip/eq_head_ar-right.png'
    },
    eq_head_star_beret: {
      slot: 'head',
      down: './assets/sprites/equip/eq_head_star_beret-down.png',
      up: './assets/sprites/equip/eq_head_star_beret-up.png',
      right: './assets/sprites/equip/eq_head_star_beret-right.png'
    },
    eq_off_shield: {
      slot: 'offhand',
      down: './assets/sprites/equip/eq_off_shield-down.png',
      up: './assets/sprites/equip/eq_off_shield-up.png',
      right: './assets/sprites/equip/eq_off_shield-right.png'
    },
    eq_cape_ethics: {
      slot: 'cape',
      down: './assets/sprites/equip/eq_cape_ethics-down.png',
      up: './assets/sprites/equip/eq_cape_ethics-up.png',
      right: './assets/sprites/equip/eq_cape_ethics-right.png'
    },
    eq_cape_pink_ribbon: {
      slot: 'cape',
      down: './assets/sprites/equip/eq_cape_pink_ribbon-down.png',
      up: './assets/sprites/equip/eq_cape_pink_ribbon-up.png',
      right: './assets/sprites/equip/eq_cape_pink_ribbon-right.png'
    }
  },
  WEAPON_SWING: {
    starter: './assets/sprites/weapons/wpn_starter_sword.png',
    eq_wpn_bamboo_brush: './assets/sprites/weapons/wpn_bamboo_brush.png',
    eq_wpn_ai_saber: './assets/sprites/weapons/wpn_ai_saber.png',
    eq_wpn_magnifier: './assets/sprites/weapons/wpn_magnifier.png',
    eq_wpn_star_wand: './assets/sprites/weapons/wpn_star_wand.png'
  },
  NPCS: {
    npc_supplier: './assets/sprites/npcs/npc_supplier.png',
    npc_farmer: './assets/sprites/npcs/npc_farmer.png',
    npc_guard: './assets/sprites/npcs/npc_guard.png'
  },
  MONSTERS: {
    mon_power_slime: './assets/sprites/monsters/mon_power_slime.png',
    mon_carbon_smog: './assets/sprites/monsters/mon_carbon_smog.png',
    mon_basic_slime: './assets/sprites/monsters/mon_basic_slime.png',
    mon_goblin_archer: './assets/sprites/monsters/mon_goblin_archer.png',
    boss_energy_golem: './assets/sprites/monsters/boss_energy_golem.png'
  },
  MONSTER_PORTRAITS: {
    mon_power_slime: './assets/portraits/mon_power_slime-portrait.png',
    mon_carbon_smog: './assets/portraits/mon_carbon_smog-portrait.png',
    boss_energy_golem: './assets/portraits/boss_energy_golem-portrait.png'
  },
  NPC_PORTRAITS: {
    npc_supplier: './assets/portraits/npc-supplier-portrait.png',
    npc_farmer: './assets/portraits/npc-farmer-portrait.png',
    npc_guard: './assets/portraits/npc-guard-portrait.png'
  },
  LANDMARKS: {
    lm_hydro: './assets/sprites/landmarks/lm_hydro.png',
    lm_thermal: './assets/sprites/landmarks/lm_thermal.png',
    lm_nuclear: './assets/sprites/landmarks/lm_nuclear.png',
    lm_green_energy: './assets/sprites/landmarks/lm_green_energy.png'
  },
  PROPS: {
    bush: './assets/sprites/props/bush.png',
    chest_closed: './assets/sprites/props/chest_closed.png',
    chest_open: './assets/sprites/props/chest_open.png',
    heart_full: './assets/sprites/props/heart_full.png',
    coin_0: './assets/sprites/props/coin_0.png',
    coin_1: './assets/sprites/props/coin_1.png',
    enemy_arrow: './assets/sprites/props/enemy_arrow.png'
  },
  TILES: {
    ground_0: './assets/tiles/zone_1_energy_ground_0.png',
    ground_1: './assets/tiles/zone_1_energy_ground_1.png',
    ground_2: './assets/tiles/zone_1_energy_ground_2.png',
    path: './assets/tiles/zone_1_energy_path.png',
    wall_top: './assets/tiles/zone_1_energy_wall_top.png',
    wall_face: './assets/tiles/zone_1_energy_wall_face.png',
    water_0: './assets/tiles/zone_1_energy_water_0.png',
    water_1: './assets/tiles/zone_1_energy_water_1.png',
    bridge: './assets/tiles/zone_1_energy_bridge.png',
    tree: './assets/tiles/zone_1_energy_tree.png',
    portal: './assets/tiles/zone_1_energy_portal.png',
    stall: './assets/tiles/zone_1_energy_stall.png'
  }
};

const imageCache = new Map();
const textureLoader = new THREE.TextureLoader();
const tileTextureCache = new Map();

export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

export function loadPixelTexture(src) {
  if (!src) return null;
  if (tileTextureCache.has(src)) return tileTextureCache.get(src);
  const tex = textureLoader.load(src);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tileTextureCache.set(src, tex);
  return tex;
}

export function createPixelStandeeMaterial(src, opts = {}) {
  const tex = loadPixelTexture(src);
  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: opts.alphaTest ?? 0.22,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0
  });
}

/**
 * Ensures transparent pixel-art standees cast crisp pixel-silhouette shadows
 * instead of solid rectangular card shadows.
 */
export function attachPixelShadow(mesh, textureOrSrc, alphaTest = 0.22) {
  const map = typeof textureOrSrc === 'string' ? loadPixelTexture(textureOrSrc) : textureOrSrc;
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map,
    alphaTest
  });
}

// 5-Layer Paper-Doll Compositor (without static weapon so HD-2D articulated weapon swings freely!)
export async function buildComposedHeroTextures(heroId, equipped = {}, { includeWeapon = false } = {}) {
  const size = 192;
  const bodyDirs = ART_PATHS.HERO_BODIES[heroId] || ART_PATHS.HERO_BODIES.zhen;
  const useNoCape = Boolean(equipped.cape && ART_PATHS.HERO_NOCAPE_BODIES[heroId]);
  const noCapeDirs = useNoCape ? ART_PATHS.HERO_NOCAPE_BODIES[heroId] : null;

  const dirTextures = {};
  const dirCanvases = {};

  await Promise.all(
    ['down', 'up', 'right'].map(async (dir) => {
      const cvs = document.createElement('canvas');
      cvs.width = size;
      cvs.height = size;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      const capeCfg = equipped.cape ? ART_PATHS.EQUIP_LAYERS[equipped.cape] : null;
      const headCfg = equipped.head ? ART_PATHS.EQUIP_LAYERS[equipped.head] : null;
      const wpnCfg = includeWeapon && equipped.weapon ? ART_PATHS.EQUIP_LAYERS[equipped.weapon] : null;
      const offCfg = equipped.offhand ? ART_PATHS.EQUIP_LAYERS[equipped.offhand] : null;

      const [capeImg, bodyImg, headImg, wpnImg, offImg] = await Promise.all([
        loadImage(capeCfg?.[dir]),
        loadImage((noCapeDirs && noCapeDirs[dir]) || bodyDirs[dir]),
        loadImage(headCfg?.[dir]),
        loadImage(wpnCfg?.[dir]),
        loadImage(offCfg?.[dir])
      ]);

      if (dir !== 'up' && capeImg) ctx.drawImage(capeImg, 0, 0, size, size);
      if (bodyImg) ctx.drawImage(bodyImg, 0, 0, size, size);
      if (headImg) ctx.drawImage(headImg, 0, 0, size, size);
      if (wpnImg) ctx.drawImage(wpnImg, 0, 0, size, size);
      if (dir === 'up' && capeImg) ctx.drawImage(capeImg, 0, 0, size, size);
      if (offImg) ctx.drawImage(offImg, 0, 0, size, size);

      dirCanvases[dir] = cvs;
      const tex = new THREE.CanvasTexture(cvs);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      dirTextures[dir] = tex;
    })
  );

  // Left = horizontal mirror of right
  const leftCvs = document.createElement('canvas');
  leftCvs.width = size;
  leftCvs.height = size;
  const lCtx = leftCvs.getContext('2d');
  lCtx.imageSmoothingEnabled = false;
  if (dirCanvases.right) {
    lCtx.save();
    lCtx.translate(size, 0);
    lCtx.scale(-1, 1);
    lCtx.drawImage(dirCanvases.right, 0, 0, size, size);
    lCtx.restore();
  }
  const leftTex = new THREE.CanvasTexture(leftCvs);
  leftTex.magFilter = THREE.NearestFilter;
  leftTex.minFilter = THREE.NearestFilter;
  leftTex.generateMipmaps = false;
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.needsUpdate = true;
  dirTextures.left = leftTex;

  return dirTextures;
}

const dqFrameCache = new Map();

/**
 * Slices a 576x576 (3 cols x 3 rows, 192x192 each) DQ HD-2D chibi spritesheet
 * into directional textures:
 * - down:  { idle, stepA, stepB }
 * - up:    { idle, stepA, stepB }
 * - right: { idle, stepA, attack }
 * - left:  mirrored { idle, stepA, attack }
 */
export async function buildDQHeroFrames(heroId) {
  if (dqFrameCache.has(heroId)) return dqFrameCache.get(heroId);
  const src = ART_PATHS.DQ_HERO_SHEETS[heroId] || ART_PATHS.DQ_HERO_SHEETS.boy;
  const sheetImg = await loadImage(src);
  if (!sheetImg) return null;

  const size = 192;
  function makeCellTex(col, row, mirror = false) {
    const cvs = document.createElement('canvas');
    cvs.width = size;
    cvs.height = size;
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (mirror) {
      ctx.save();
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sheetImg, col * size, row * size, size, size, 0, 0, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(sheetImg, col * size, row * size, size, size, 0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const frames = {
    down: {
      idle: makeCellTex(0, 0),
      stepA: makeCellTex(1, 0),
      stepB: makeCellTex(2, 0),
      attack: makeCellTex(1, 0)
    },
    up: {
      idle: makeCellTex(0, 1),
      stepA: makeCellTex(1, 1),
      stepB: makeCellTex(2, 1),
      attack: makeCellTex(1, 1)
    },
    right: {
      idle: makeCellTex(0, 2),
      stepA: makeCellTex(1, 2),
      stepB: makeCellTex(0, 2),
      attack: makeCellTex(2, 2)
    },
    left: {
      idle: makeCellTex(0, 2, true),
      stepA: makeCellTex(1, 2, true),
      stepB: makeCellTex(0, 2, true),
      attack: makeCellTex(2, 2, true)
    }
  };

  dqFrameCache.set(heroId, frames);
  return frames;
}

