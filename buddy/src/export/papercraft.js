// Papercraft: unfolds the buddy as it stands on screen into a flat net that can be
// printed on A4, cut out and folded back into a 3D figure.
//
// Every visible triangle is a face. Faces that share a vertex edge belong to the same
// piece (an island); a piece is laid out by walking its faces and hinging each one
// onto the edge it shares with a face already placed. Edges inside a piece are fold
// lines (dashed); edges on the rim of a piece are cuts (solid). Texture is mapped
// onto each face with the same affine rule the renderer uses.

const PAGES = { portrait: [1240, 1754], landscape: [1754, 1240] }; // A4 at 150 dpi
const MARGIN = 60;
const SEAM = 0.6;
const GAP_RATIO = 0.02;

const dist3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const dist2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const edgeKey = (mesh, a, b) => (a < b ? `${mesh}:${a}:${b}` : `${mesh}:${b}:${a}`);
// Signed area in the same orientation convention for UV and net space.
const area2 = ([p0, p1, p2]) => (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);

function worldPositions(node, mesh) {
  if (mesh.skin) return mesh.skin.deform(mesh.vertices).map(v => [v.x, v.y, v.z]);
  const e = node.world.e;
  return mesh.vertices.map(({ x, y, z }) => [
    e[0] * x + e[4] * y + e[8] * z + e[12],
    e[1] * x + e[5] * y + e[9] * z + e[13],
    e[2] * x + e[6] * y + e[10] * z + e[14],
  ]);
}

// Mirrors Mesh.draw: same visibility and culling rules, so the net shows what is on screen.
function collectFaces(scene) {
  const faces = [];
  let meshId = 0;
  scene.find(node => {
    const mesh = node.mesh;
    if (!node.visible || !mesh?.decoded || !mesh.material?.bitmap) return false;
    if (!mesh.faceRegions && mesh.meshRegion >= 0 && scene.isCulled(mesh.meshRegion)) return false;
    const { bitmap } = mesh.material;
    const w = bitmap.width - 1;
    const h = bitmap.height - 1;
    const positions = worldPositions(node, mesh);
    const texel = i => [mesh.uvs[2 * i] * w, h - mesh.uvs[2 * i + 1] * h];
    const id = meshId++;
    for (let i = 0; i < mesh.faces.length; i += 3) {
      if (mesh.faceRegions && scene.isCulled(mesh.faceRegions[i / 3])) continue;
      const idx = [mesh.faces[i], mesh.faces[i + 1], mesh.faces[i + 2]];
      const pos = idx.map(v => positions[v]);
      if (Math.abs(area2(pos)) < 1e-12) continue; // zero-area faces cannot be unfolded
      faces.push({ mesh: id, idx, pos, uv: idx.map(texel), bitmap, island: -1, flat: null, fold: [false, false, false] });
    }
    return false;
  });
  return faces;
}

// Places the first face of a piece in the plane, with its winding matching the texture
// so the artwork is not mirrored.
function seedFlat(face) {
  const [p0, p1, p2] = face.pos;
  const d01 = dist3(p0, p1);
  const d02 = dist3(p0, p2);
  const d12 = dist3(p1, p2);
  const x = (d02 * d02 - d12 * d12 + d01 * d01) / (2 * d01);
  const h = Math.sqrt(Math.max(0, d02 * d02 - x * x));
  const side = area2(face.uv) >= 0 ? 1 : -1;
  return [[0, 0], [d01, 0], [x, side * h]];
}

// Hinges the child face over the edge (vp, vq) it shares with its parent, on the side
// opposite to the parent, which is how the surface folds open.
function hinge(child, parent, vp, vq) {
  const cp = child.idx.indexOf(vp);
  const cq = child.idx.indexOf(vq);
  const cr = 3 - cp - cq;
  const pp = parent.flat[parent.idx.indexOf(vp)];
  const pq = parent.flat[parent.idx.indexOf(vq)];
  const pr = parent.flat[3 - parent.idx.indexOf(vp) - parent.idx.indexOf(vq)];
  const P = child.pos;
  const dpq = dist3(P[cp], P[cq]);
  const dpr = dist3(P[cp], P[cr]);
  const dqr = dist3(P[cq], P[cr]);
  const len = dist2(pp, pq);
  const ux = (pq[0] - pp[0]) / len;
  const uy = (pq[1] - pp[1]) / len;
  const along = (dpr * dpr - dqr * dqr + dpq * dpq) / (2 * dpq);
  const across = Math.sqrt(Math.max(0, dpr * dpr - along * along));
  const nx = -uy;
  const ny = ux;
  const side = (pr[0] - pp[0]) * nx + (pr[1] - pp[1]) * ny;
  const s = side > 0 ? -1 : 1;
  const flat = [];
  flat[cp] = [pp[0], pp[1]];
  flat[cq] = [pq[0], pq[1]];
  flat[cr] = [pp[0] + ux * along + s * across * nx, pp[1] + uy * along + s * across * ny];
  child.flat = flat;
}

// Breadth-first unfolding of every connected piece. Returns the number of pieces.
function unfold(faces) {
  const edges = new Map();
  faces.forEach((face, f) => {
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(face.mesh, face.idx[k], face.idx[(k + 1) % 3]);
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push(f);
    }
  });

  let islands = 0;
  faces.forEach((seed, s) => {
    if (seed.flat) return;
    const island = islands++;
    seed.flat = seedFlat(seed);
    seed.island = island;
    const queue = [s];
    for (let head = 0; head < queue.length; head++) {
      const face = faces[queue[head]];
      for (let k = 0; k < 3; k++) {
        const vp = face.idx[k];
        const vq = face.idx[(k + 1) % 3];
        for (const g of edges.get(edgeKey(face.mesh, vp, vq))) {
          const neighbour = faces[g];
          if (neighbour.flat) continue;
          hinge(neighbour, face, vp, vq);
          neighbour.island = island;
          queue.push(g);
        }
      }
    }
  });

  faces.forEach((face, f) => {
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(face.mesh, face.idx[k], face.idx[(k + 1) % 3]);
      face.fold[k] = edges.get(key).some(g => g !== f && faces[g].island === face.island);
    }
  });
  return islands;
}

// Shelf-packs the pieces onto one sheet, then scales and centres the sheet on the page.
function layout(faces, islandCount) {
  const members = Array.from({ length: islandCount }, () => []);
  for (const face of faces) members[face.island].push(face);
  const boxes = members.map(list => {
    const pts = list.flatMap(f => f.flat);
    const minX = Math.min(...pts.map(p => p[0]));
    const minY = Math.min(...pts.map(p => p[1]));
    const maxX = Math.max(...pts.map(p => p[0]));
    const maxY = Math.max(...pts.map(p => p[1]));
    return { list, minX, minY, w: maxX - minX, h: maxY - minY };
  });
  const area = boxes.reduce((sum, b) => sum + b.w * b.h, 0);
  const rowWidth = Math.max(Math.sqrt(area) * 1.2, ...boxes.map(b => b.w));
  const gap = Math.sqrt(area) * GAP_RATIO;
  boxes.sort((a, b) => b.h - a.h);
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const b of boxes) {
    if (x > 0 && x + b.w > rowWidth) {
      x = 0;
      y += rowHeight + gap;
      rowHeight = 0;
    }
    for (const f of b.list) f.flat = f.flat.map(([px, py]) => [px - b.minX + x, py - b.minY + y]);
    x += b.w + gap;
    rowHeight = Math.max(rowHeight, b.h);
  }

  const pts = faces.flatMap(f => f.flat);
  const minX = Math.min(...pts.map(p => p[0]));
  const minY = Math.min(...pts.map(p => p[1]));
  const sheetW = Math.max(...pts.map(p => p[0])) - minX || 1;
  const sheetH = Math.max(...pts.map(p => p[1])) - minY || 1;
  const [pw, ph] = sheetW > sheetH ? PAGES.landscape : PAGES.portrait;
  const scale = Math.min((pw - 2 * MARGIN) / sheetW, (ph - 2 * MARGIN) / sheetH);
  const ox = (pw - sheetW * scale) / 2 - minX * scale;
  const oy = (ph - sheetH * scale) / 2 - minY * scale;
  for (const f of faces) f.flat = f.flat.map(([px, py]) => [px * scale + ox, py * scale + oy]);
  return { width: pw, height: ph };
}

// Same affine rule as Renderer.paint: maps texel space onto the net for one face.
function textureMatrix(face) {
  const [a, b, c] = face.flat;
  const [ta, tb, tc] = face.uv;
  const du1 = tb[0] - ta[0];
  const dv1 = tb[1] - ta[1];
  const du2 = tc[0] - ta[0];
  const dv2 = tc[1] - ta[1];
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-9) return null;
  const dx1 = b[0] - a[0];
  const dx2 = c[0] - a[0];
  const dy1 = b[1] - a[1];
  const dy2 = c[1] - a[1];
  const l00 = (dx1 * dv2 - dx2 * dv1) / det;
  const l01 = (dx2 * du1 - dx1 * du2) / det;
  const l10 = (dy1 * dv2 - dy2 * dv1) / det;
  const l11 = (dy2 * du1 - dy1 * du2) / det;
  return new DOMMatrix([l00, l10, l01, l11, a[0] - (l00 * ta[0] + l01 * ta[1]), a[1] - (l10 * ta[0] + l11 * ta[1])]);
}

function paint(canvas, faces) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;

  const patterns = new Map();
  for (const face of faces) {
    const [a, b, c] = face.flat;
    const cx = (a[0] + b[0] + c[0]) / 3;
    const cy = (a[1] + b[1] + c[1]) / 3;
    const path = () => {
      ctx.beginPath();
      for (const v of [a, b, c]) {
        const dx = v[0] - cx;
        const dy = v[1] - cy;
        const grow = SEAM / (Math.hypot(dx, dy) || 1);
        ctx.lineTo(v[0] + dx * grow, v[1] + dy * grow);
      }
      ctx.closePath();
    };
    const matrix = textureMatrix(face);
    path();
    if (matrix) {
      if (!patterns.has(face.bitmap)) patterns.set(face.bitmap, ctx.createPattern(face.bitmap, 'repeat'));
      const pattern = patterns.get(face.bitmap);
      pattern.setTransform(matrix);
      ctx.fillStyle = pattern;
    } else {
      ctx.fillStyle = '#ddd';
    }
    ctx.fill();
  }

  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  for (const face of faces) {
    const [p0, p1, p2] = face.flat;
    const pts = [p0, p1, p2];
    for (let k = 0; k < 3; k++) {
      const from = pts[k];
      const to = pts[(k + 1) % 3];
      ctx.setLineDash(face.fold[k] ? [10, 7] : []);
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(to[0], to[1]);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

/**
 * Builds the papercraft net of a scene as it is currently posed and drawn.
 * Returns a canvas sized for A4, or null when nothing is visible.
 */
export function papercraftCanvas(scene) {
  const faces = collectFaces(scene);
  if (!faces.length) return null;
  const islands = unfold(faces);
  const { width, height } = layout(faces, islands);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas, faces);
  return canvas;
}
