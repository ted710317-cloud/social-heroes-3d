import * as THREE from 'three';

const geometryCache = new Map();

/**
 * Converts a 2D pixel-art image/canvas into a single face-culled, vertex-colored
 * 3D extruded voxel BufferGeometry with real side thickness and cast shadows.
 */
export function buildExtrudedGeometryFromSource(source, {
  gridSize = 64,
  widthMeters = 2.6,
  heightMeters = 2.6,
  depthMeters = 0.28,
  anchorBottom = true
} = {}) {
  const cvs = document.createElement('canvas');
  cvs.width = gridSize;
  cvs.height = gridSize;
  const ctx = cvs.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, gridSize, gridSize);
  ctx.drawImage(source, 0, 0, gridSize, gridSize);

  const imgData = ctx.getImageData(0, 0, gridSize, gridSize).data;

  // Determine occupied voxels (alpha >= 110)
  const occ = new Uint8Array(gridSize * gridSize);
  let minY = gridSize;
  let maxY = -1;
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const a = imgData[(y * gridSize + x) * 4 + 3];
      if (a >= 110) {
        occ[y * gridSize + x] = 1;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const pxW = widthMeters / gridSize;
  const pxH = heightMeters / gridSize;
  const halfD = depthMeters / 2;
  const offsetX = -widthMeters / 2;
  // Anchor lowest opaque pixel right on y = 0 if anchorBottom is true
  const bottomPixelRow = maxY >= 0 ? maxY + 1 : gridSize;
  const offsetY = anchorBottom ? bottomPixelRow * pxH : heightMeters / 2;

  const tmpColor = new THREE.Color();
  let vertCount = 0;

  function pushQuad(v0, v1, v2, v3, nx, ny, nz, r, g, b, shade = 1.0) {
    tmpColor.setRGB((r / 255) * shade, (g / 255) * shade, (b / 255) * shade, THREE.SRGBColorSpace);
    const cr = tmpColor.r;
    const cg = tmpColor.g;
    const cb = tmpColor.b;

    positions.push(...v0, ...v1, ...v2, ...v3);
    for (let k = 0; k < 4; k++) {
      normals.push(nx, ny, nz);
      colors.push(cr, cg, cb);
    }
    indices.push(vertCount, vertCount + 1, vertCount + 2, vertCount, vertCount + 2, vertCount + 3);
    vertCount += 4;
  }

  const isSolid = (x, y) => {
    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) return false;
    return occ[y * gridSize + x] === 1;
  };

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!occ[y * gridSize + x]) continue;
      const idx4 = (y * gridSize + x) * 4;
      const r = imgData[idx4];
      const g = imgData[idx4 + 1];
      const b = imgData[idx4 + 2];

      const x0 = offsetX + x * pxW;
      const x1 = x0 + pxW;
      // Canvas y goes down; 3D Y goes up
      const yTop = offsetY - y * pxH;
      const yBot = offsetY - (y + 1) * pxH;

      // Front (+Z)
      pushQuad(
        [x0, yBot, halfD],
        [x1, yBot, halfD],
        [x1, yTop, halfD],
        [x0, yTop, halfD],
        0, 0, 1, r, g, b, 1.0
      );

      // Back (-Z)
      pushQuad(
        [x1, yBot, -halfD],
        [x0, yBot, -halfD],
        [x0, yTop, -halfD],
        [x1, yTop, -halfD],
        0, 0, -1, r, g, b, 0.94
      );

      // Exposed boundary side faces
      if (!isSolid(x - 1, y)) {
        pushQuad(
          [x0, yBot, -halfD],
          [x0, yBot, halfD],
          [x0, yTop, halfD],
          [x0, yTop, -halfD],
          -1, 0, 0, r, g, b, 0.86
        );
      }
      if (!isSolid(x + 1, y)) {
        pushQuad(
          [x1, yBot, halfD],
          [x1, yBot, -halfD],
          [x1, yTop, -halfD],
          [x1, yTop, halfD],
          1, 0, 0, r, g, b, 0.86
        );
      }
      if (!isSolid(x, y - 1)) {
        pushQuad(
          [x0, yTop, halfD],
          [x1, yTop, halfD],
          [x1, yTop, -halfD],
          [x0, yTop, -halfD],
          0, 1, 0, r, g, b, 1.04
        );
      }
      if (!isSolid(x, y + 1)) {
        pushQuad(
          [x0, yBot, -halfD],
          [x1, yBot, -halfD],
          [x1, yBot, halfD],
          [x0, yBot, halfD],
          0, -1, 0, r, g, b, 0.78
        );
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export function createVoxelMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.08,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0
  });
}

export function getCachedExtrudedGeometry(cacheKey, source, opts) {
  if (geometryCache.has(cacheKey)) return geometryCache.get(cacheKey);
  const geo = buildExtrudedGeometryFromSource(source, opts);
  geometryCache.set(cacheKey, geo);
  return geo;
}
