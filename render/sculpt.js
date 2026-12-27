// Escultor: convierte primitivas SDF fundidas en una malla con huesos (surface nets).
// Es la técnica de Dead Cells: modelo 3D animado -> render a baja resolución -> pixel art.
import * as THREE from '../vendor/three.module.min.js';
import { hex, clamp, lerp } from '../nucleo/util.js';

export function surfaceNets(f, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  const I = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) v[I(x, y, z)] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  const P = [], idx = [], c = new Float32Array(8);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let m = 0;
    for (let i = 0; i < 8; i++) { c[i] = v[I(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (c[i] < 0) m |= 1 << i; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); n++;
    }
    id[I(x, y, z)] = P.length / 3;
    P.push(lo[0] + (x + sx / n) * h, lo[1] + (y + sy / n) * h, lo[2] + (z + sz / n) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = v[I(x, y, z)] < 0;
    if (s !== v[I(x + 1, y, z)] < 0) quad(id[I(x, y - 1, z - 1)], id[I(x, y, z - 1)], id[I(x, y, z)], id[I(x, y - 1, z)], !s);
    if (s !== v[I(x, y + 1, z)] < 0) quad(id[I(x - 1, y, z - 1)], id[I(x - 1, y, z)], id[I(x, y, z)], id[I(x, y, z - 1)], !s);
    if (s !== v[I(x, y, z + 1)] < 0) quad(id[I(x - 1, y - 1, z)], id[I(x, y - 1, z)], id[I(x, y, z)], id[I(x - 1, y, z)], !s);
  }
  return { P, idx };
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };

// --- Constructor de un ser: huesos, masas blandas, piezas duras y pintura
export class Sculpt {
  constructor(bones) { this.bones = bones; this.names = Object.keys(bones); this.soft = []; this.hard = []; this.paint = []; }
  _m(b, on, fn) { fn(b, 1); if (on) fn(b.replace(/L$/, 'R'), -1); return this; }
  // cono redondeado de A a B
  cone(b, A, r1, B, r2, col, k = .08, mir = b.endsWith('L')) { return this._m(b, mir, (bb, s) => this.soft.push({ b: bb, t: 0, a: [A[0] * s, A[1], A[2]], c: [B[0] * s, B[1], B[2]], r1, r2, col: hex(col), k })); }
  ball(b, p, r, col, k = .08, mir = b.endsWith('L')) { const R = Array.isArray(r) ? r : [r, r, r]; return this._m(b, mir, (bb, s) => this.soft.push({ b: bb, t: 1, a: [p[0] * s, p[1], p[2]], R, col: hex(col), k })); }
  // mancha de color sobre la piel (elipsoide)
  spot(p, R, col, mir, em = 0) { R = Array.isArray(R) ? R : [R, R, R]; this.paint.push({ p, R, col: hex(col), em }); if (mir) this.paint.push({ p: [-p[0], p[1], p[2]], R, col: hex(col), em }); return this; }
  // piezas duras: esfera/elipsoide, pincho, hoja, caja
  orb(b, p, r, col, em = 0, mir = b.endsWith('L'), rot) { const R = Array.isArray(r) ? r : [r, r, r]; return this._m(b, mir, (bb, s) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(...R); if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1] * s); g.rotateZ(rot[2] * s); } g.translate(p[0] * s, p[1], p[2]); this._h(bb, g, col, em); }); }
  spike(b, A, B, r, col, em = 0, mir = b.endsWith('L'), flat = 1, tip) {
    return this._m(b, mir, (bb, s) => {
      const a = new THREE.Vector3(A[0] * s, A[1], A[2]), c = new THREE.Vector3(B[0] * s, B[1], B[2]), d = c.clone().sub(a), L = d.length();
      const g = new THREE.ConeGeometry(r, L, 6, 3); g.scale(1, 1, flat); g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
      this._h(bb, g, col, em, tip !== undefined && (P => { const t = clamp((P.x - a.x) * d.x + (P.y - a.y) * d.y + (P.z - a.z) * d.z) / L; return t > .55 ? hex(tip) : null; }));
    });
  }
  // hoja/pétalo: rombo aplanado con nervio
  leaf(b, A, B, w, col, em = 0, mir = b.endsWith('L'), up = [0, 1, 0], col2) {
    return this._m(b, mir, (bb, s) => {
      const a = new THREE.Vector3(A[0] * s, A[1], A[2]), c = new THREE.Vector3(B[0] * s, B[1], B[2]);
      const u = new THREE.Vector3(up[0] * s, up[1], up[2]), d = c.clone().sub(a), side = d.clone().cross(u).normalize(), n = side.clone().cross(d).normalize();
      const pts = [], N = 6; const pos = [], ix = [];
      for (let i = 0; i <= N; i++) { const t = i / N, ww = w * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) ** .8, m = a.clone().addScaledVector(d, t).addScaledVector(n, Math.sin(t * Math.PI) * w * .35); pts.push([m, ww]); }
      for (const [m, ww] of pts) for (const k of [-1, 0, 1]) { const q = m.clone().addScaledVector(side, ww * k).addScaledVector(n, k ? 0 : w * .28); pos.push(q.x, q.y, q.z); }
      for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const o = i * 3 + k; ix.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); }
      const nn = pos.length / 3; for (const [m, ww] of pts) for (const k of [-1, 0, 1]) { const q = m.clone().addScaledVector(side, ww * k).addScaledVector(n, k ? -.004 : -w * .12); pos.push(q.x, q.y, q.z); }
      const l = ix.length; for (let i = 0; i < l; i += 3) ix.push(ix[i] + nn, ix[i + 2] + nn, ix[i + 1] + nn);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      this._h(bb, g, col, em, col2 !== undefined && ((P, i) => (i % 3 === 1 ? hex(col2) : null)));
    });
  }
  geo(b, g, col, em = 0) { this._h(b, g, col, em); return this; }
  _h(b, g, col, em, fn) { this.hard.push({ b, g: g.index ? g : g, col: hex(col), em, fn }); }

  build(h = .03) {
    const S = this.soft, n = S.length, D = new Float32Array(n);
    const dist = (p, x, y, z) => {
      if (p.t) { const [a, b, c] = p.R, px = (x - p.a[0]) / a, py = (y - p.a[1]) / b, pz = (z - p.a[2]) / c, k0 = Math.sqrt(px * px + py * py + pz * pz), gx = px / a, gy = py / b, gz = pz / c, k1 = Math.sqrt(gx * gx + gy * gy + gz * gz); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
      const bx = p.c[0] - p.a[0], by = p.c[1] - p.a[1], bz = p.c[2] - p.a[2], qx = x - p.a[0], qy = y - p.a[1], qz = z - p.a[2];
      const t = clamp((qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz + 1e-9)); const ax = qx - bx * t, ay = qy - by * t, az = qz - bz * t;
      return Math.sqrt(ax * ax + ay * ay + az * az) - lerp(p.r1, p.r2, t);
    };
    const f = (x, y, z) => { let d = 1e3; for (let i = 0; i < n; i++) { const e = dist(S[i], x, y, z); d = i ? smin(d, e, S[i].k) : e; } return d; };
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of S) for (let i = 0; i < 3; i++) for (const [c, r] of p.t ? [[p.a, p.R[i]]] : [[p.a, p.r1], [p.c, p.r2]]) { lo[i] = Math.min(lo[i], c[i] - r - h * 3); hi[i] = Math.max(hi[i], c[i] + r + h * 3); }
    const { P, idx } = surfaceNets(f, lo, hi, h);
    const pos = [], nor = [], col = [], si = [], sw = [], ind = idx.slice(), bi = nm => { const i = this.names.indexOf(nm); if (i < 0) throw Error('hueso ' + nm); return i; };
    const nb = this.names.length, W = new Float32Array(nb), pb = S.map(p => bi(p.b));
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], e = h * .6;
      let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1;
      pos.push(x, y, z); nor.push(gx / l, gy / l, gz / l);
      W.fill(0); let best = 1e9, bc = 0;
      for (let j = 0; j < n; j++) { const d = dist(S[j], x, y, z); if (d < best) { best = d; bc = j; } W[pb[j]] = Math.max(W[pb[j]], Math.exp(-Math.max(d, 0) * 26)); }
      let c = S[bc].col, em = 0;
      for (const q of this.paint) { const u = (x - q.p[0]) / q.R[0], v = (y - q.p[1]) / q.R[1], w = (z - q.p[2]) / q.R[2]; if (u * u + v * v + w * w < 1) { c = q.col; em = q.em; } }
      col.push(c[0], c[1], c[2], em);
      const o = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4), s = o.reduce((t, k) => t + W[k], 0);
      for (let k = 0; k < 4; k++) { si.push(o[k] ?? 0); sw.push((W[o[k]] ?? 0) / s); }
    }
    const v3 = new THREE.Vector3();
    for (const { b, g, col: c0, em, fn } of this.hard) {
      const o = pos.length / 3, p = g.attributes.position, q = g.attributes.normal, B = bi(b);
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); const c = fn && fn(v3.fromBufferAttribute(p, i), i) || c0; col.push(c[0], c[1], c[2], em); si.push(B, 0, 0, 0); sw.push(1, 0, 0, 0); }
      if (g.index) for (const i of g.index.array) ind.push(i + o); else for (let i = 0; i < p.count; i++) ind.push(i + o);
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    G.setAttribute('acol', new THREE.Float32BufferAttribute(col, 4)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    G.setIndex(ind); return G;
  }
}

// Instancia animable de una escultura
export function rig(geo, bones, mat) {
  const names = Object.keys(bones), B = {}, list = [];
  for (const nm of names) { const [par, x, y, z] = bones[nm], b = new THREE.Bone(); B[nm] = b; list.push(b); const p = par ? bones[par] : null; b.position.set(x - (p ? p[1] : 0), y - (p ? p[2] : 0), z - (p ? p[3] : 0)); b.rest = b.position.clone(); if (par) B[par].add(b); }
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(B[names[0]]); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.B = B; return mesh;
}
