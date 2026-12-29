// OJO, DESTRIPA: las piezas de la misión secreta. El muro agrietado, las cuatro salas que no salen en el mapa y lo que hay en ellas. Reglas y textos, en roguelike/origen.js; qué pasa, en roguelike/camara.js.
import * as THREE from '../vendor/three.module.min.js';
import { mat } from '../render/gfx.js';
import { TAU, hex } from '../nucleo/util.js';
import { merge } from './world.js';
import { caja, tubo, bola, cono } from './muebles.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2, NEGRO = 0x07040c;
// Las marcas de los azulejos, en cuadritos
const DIBUJO = { gota: ['...#...', '..##...', '..###..', '.#####.', '.##.##.', '.#####.', '..###..'], hoja: ['....###', '..####.', '.###.#.', '.##.##.', '.#.###.', '..##...', '.#.....'], llama: ['...#...', '..##...', '..###..', '.####.#', '.##.###', '.#...##', '..####.'] };
export const sello = (id, p, color, e = 0) => DIBUJO[id].flatMap((l, j) => [...l].flatMap((q, i) => q === '#' ? [caja(p, p, p * .8, (i - 3) * p, (3 - j) * p, 0, color, e)] : []));
const malla = (L, m) => new THREE.Mesh(merge(L), m);

// ---------- las salas. Van muy lejos del piso y sin puertas: se llega y se sale con un fundido. despacio: por el suelo se camina sin correr al tocar un punto
const redonda = n => Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => Math.hypot(i - (n - 1) / 2, j - (n - 1) / 2) < n / 2 - .1 ? '#' : '.').join(''));
export function salas(semilla) {
  const S = [
    { nombre: 'Un reloj que se equivoca', tema: 'laboratorio.archivo', filas: Array(6).fill('######'), ci: 3, cj: 3, huecos: [{ lado: 'z-', u: 1, a: 1.35, y: 3 }] },
    { nombre: 'El archivo invertido', tema: 'laboratorio.archivo', filas: Array(6).fill('########'), ci: 4, cj: 3, huecos: [{ lado: 'x-', u: 1, a: 1.35, y: 3 }, { lado: 'z-', u: 3, a: 1.35, y: 3 }] },
    { nombre: 'La sala del reflejo', tema: 'laboratorio.camara', filas: Array(11).fill('###'), ci: 1, cj: 5, huecos: [{ lado: 'x-', u: 0, a: 9.6, y: 9 }], despacio: true },
    { nombre: 'El jardín en el subsuelo', tema: 'ruinas.jardin', filas: redonda(9), ci: 4, cj: 4, props: [{ t: 'a', x: -4, z: -4 }] }
  ];
  return S.map((s, k) => ({ puertas: [], props: [], ...s, id: 'origen_' + k, tipo: 'origen', paso: k, oculta: true, sinVasijas: true, sinAdornos: true, prof: 1, orden: 900 + k, semilla: (semilla % 1e6) + 31 * k + 7, x: 400 + k * 70, z: 400, w: s.filas[0].length, h: s.filas.length, rejilla: { x: 200 + k * 20, y: 200 } }));
}

// Punto de un muro del fondo. u: a lo largo; off: separación
const enMuro = (r, lado, c = lado === 'x-' ? r.lim.x0 : r.lim.z0) => (u, y, off = 0) => lado === 'x-' ? V(c + .1 + off, y, u) : V(u, y, c + .1 + off);
const cuelga = (g, r, lado, u, off = 0, c) => { g.position.copy(enMuro(r, lado, c)(u, 0, off)); g.rotation.y = lado === 'x-' ? PI2 : 0; return g; };

// ---------- el muro agrietado
// Un trozo de muro del fondo con sitio delante, lejos de puertas y muebles; null si no hay. Lo pide construirSala antes de repartir los adornos, para que no lo tapen
export function huecoEnMuro(s, r, rnd) {
  const lleno = (i, j) => s.filas[j]?.[i] === '#', L = [];
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (lleno(i, j)) for (const lado of ['x-', 'z-']) {
    const X = lado === 'x-', recto = [-1, 0, 1].every(k => X ? lleno(i, j + k) && !lleno(i - 1, j + k) : lleno(i + k, j) && !lleno(i + k, j - 1)); if (!recto) continue;
    const x = (i - s.ci) * 2, z = (j - s.cj) * 2, c = X ? x - 1 : z - 1, u = X ? z : x, m = X ? V(c, 0, u) : V(u, 0, c), p = X ? V(c + 1.45, 0, u) : V(u, 0, c + 1.45);
    if ([1, 2, 3, 4, 5].some(d => lleno(Math.round((m.x - d * .7 - .2) / 2) + s.ci, Math.round((m.z - d * .7 - .2) / 2) + s.cj))) continue; // muro bajo: hay sala detrás
    const t = r.muretes?.find(t => (t.eje === 'x') === X && Math.abs(t.c - c) < .1 && u > t.a && u < t.b); if (!t || [-.8, 0, .8].some(d => t.cumbre(u + d) < 3.3)) continue; // muro caído: la raja no cabría
    if (r.suelo(p.x, p.z) > -.5 || r.colliders.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + .5) || s.props.some(q => 'jp'.includes(q.t) && Math.hypot(q.x - p.x, q.z - p.z) < (q.t === 'p' ? 2.4 : 1.3)) || r.doors.some(d => Math.hypot(d.pos.x - m.x, d.pos.z - m.z) < 3.4) || r.colliders.some(q => Math.hypot(q.x - m.x, q.z - m.z) < q.r + 1.5) || r.torches.some(t => Math.hypot(t.p.x - m.x, t.p.z - m.z) < 1.1)) continue; L.push({ lado, u, c, p, x: p.x, z: p.z, r: 1.8 });
  }
  return L.length ? rnd.shuffle(L)[0] : null;
}
const RAJA = [[0, .15, .1], [.1, .42, -.35], [-.02, .7, .4], [.1, .98, -.3], [-.04, 1.26, .45], [.08, 1.54, -.25], [.02, 1.8, .2]];
// La raja, los ladrillos movidos y, ya abierto, el hueco con el azulejo (o sin fondo, si lleva a la cámara). Nada de esto brilla hasta que se abre
export function grieta(r, { lado, u, c }, marca) {
  const g = cuelga(new THREE.Group(), r, lado, u, .37, c), m = r.env.mat({}, 0, true), W = r.th.wall, raja = malla([...RAJA.map(([x, y, a]) => caja(.05, .34, .03, x, y, .01, NEGRO, 0, 0, 0, a)), caja(.04, .3, .03, .2, 1.12, .01, NEGRO, 0, 0, 0, -1), caja(.04, .26, .03, -.17, .82, .01, NEGRO, 0, 0, 0, .9), caja(.9, .4, .06, .42, 1.02, -.01, W[2], 0, 0, 0, .05), caja(.66, .38, .06, -.46, .56, -.01, W[2], 0, 0, 0, -.06)], m);
  const alto = marca ? 1.35 : 2.5, ancho = marca ? 1.1 : 1.5, y0 = marca ? .5 : 0, hueco = new THREE.Group(), M = [caja(ancho, alto, .04, 0, y0 + alto / 2, .02, NEGRO)];
  for (let i = 0; i < (marca ? 9 : 15); i++) { const a = i / (marca ? 9 : 15) * TAU, x = Math.cos(a) * ancho * .56, y = y0 + alto / 2 + Math.sin(a) * alto * .52; if (y > .1) M.push(caja(.42, .28, .2, x, y, .06, W[i % 3], 0, 0, 0, Math.sin(i * 7) * .3)); }
  for (let i = 0; i < 6; i++) M.push(caja(.34, .22, .3, Math.sin(i * 5.1) * .85, .1, .45 + (i % 3) * .24, W[i % 3], 0, i * 1.3));
  hueco.add(malla(M, m)); if (marca) { const q = malla([caja(.78, .78, .06, 0, 0, 0, 0x7c7688), ...sello(marca.id, .085, parseInt(marca.color.slice(1), 16), .5)], m); q.position.set(0, y0 + alto / 2, .07); hueco.add(q); }
  hueco.visible = false; g.add(raja, hueco); r.muros.add(g); return { g, abre() { raja.visible = false; hueco.visible = true; } };
}

// ---------- arcos con una losa que sube o baja. k: 0 cerrado, 1 abierto
function arco(r, lado, u, abierto) {
  const g = cuelga(new THREE.Group(), r, lado, u), m = r.env.mat({ STONE: 1 }, 0, true), W = r.th.wall, L = []; for (let k = 0; k <= 6; k++) { const a = Math.PI * k / 6; L.push(caja(.6, .5, .9, Math.cos(a) * 1.45, 2 + Math.sin(a) * 1.25, .02, W[1])); } for (const q of [-1, 1]) for (let k = 0; k < 4; k++) L.push(caja(.62, .5, .95, q * 1.5, .25 + k * .5, .02, W[k % 2]));
  const losa = malla(Array.from({ length: 6 }, (_, k) => [caja(1.34, .5, .5, -.68 + (k % 2) * .2, .25 + k * .5, 0, W[k % 3]), caja(1.2, .5, .5, .68 + (k % 2) * .1, .25 + k * .5, 0, W[(k + 1) % 3])]).flat(), m), fondo = malla([caja(2.9, 3.2, .1, 0, 1.6, -.5, NEGRO)], r.env.mat({}, 0, true)); g.add(malla(L, m), losa, fondo); r.muros.add(g);
  const A = { p: enMuro(r, lado)(u, 0, 1.5), k: abierto ? 1 : 0, va: abierto ? 1 : 0, tick(dt) { A.k += Math.max(-dt * 2.2, Math.min(dt * .8, A.va - A.k)); losa.position.y = -3.1 * A.k; losa.visible = A.k < .99; } }; A.tick(0); return A;
}

// ---------- la antesala: tres baldosas y un reloj que anda hacia atrás. marcas: las tres, en el orden en que se encontraron
const apaga = c => [16, 8, 0].reduce((s, k) => s | Math.round((c >> k & 255) * .3 + [50, 46, 60][2 - k / 8] * .7) << k, 0); // el color de la marca, casi borrado
export function antesala(r, marcas) {
  const m = r.env.mat({}, 0), rumbo = Math.PI / 4, B = [], orden = [1, 2, 0];
  orden.forEach((k, i) => { const q = marcas[k], g = new THREE.Group(), pl = malla([caja(1.5, .1, 1.5, 0, 0, 0, 0x7c7886), caja(1.3, .06, 1.3, 0, .04, 0, 0x928d9c), ...sello(q.id, .14, apaga(parseInt(q.color.slice(1), 16))).map(o => o.rotateX(-PI2).translate(0, .06, 0))], m), luz = malla(sello(q.id, .14, parseInt(q.color.slice(1), 16), .45).map(o => o.rotateX(-PI2).translate(0, .075, 0)), r.env.mat({}, 1)), d = (i - 1) * 2.5; g.add(pl, luz); g.rotation.y = rumbo; g.position.set(d * Math.SQRT1_2 + .6, 0, -d * Math.SQRT1_2 + .6); luz.visible = false; r.group.add(g); B.push({ k, g, luz, p: g.position.clone().setY(0), on: false, y: 0 }); });
  const g = new THREE.Group(), y = 2.75, M = [caja(1.7, .3, 1, 0, .15, 0, 0x4a4656), caja(1.3, 3.2, .7, 0, 1.75, 0, 0x5e5a6c), caja(1.6, .22, .9, 0, 3.6, 0, 0x4a4656), tubo(.62, .62, .1, 0, y, .36, 0xb8a888, 0, 20, PI2), tubo(.54, .54, .12, 0, y, .37, 0xe8e0d0, 0, 20, PI2)];
  for (let i = 0; i < 12; i++) M.push(caja(.04, i % 3 ? .06 : .12, .03, Math.sin(i / 12 * TAU) * .46, y + Math.cos(i / 12 * TAU) * .46, .44, 0x4a4656, 0, 0, 0, -i / 12 * TAU));
  marcas.forEach((q, i) => { const x = (i - 1) * .4; M.push(caja(.36, .62, .05, x, 1.42, .36, 0x3a3644), ...sello(q.id, .042, parseInt(q.color.slice(1), 16), .35).map(o => o.translate(x, 1.36, .4)), ...Array.from({ length: i + 1 }, (_, n) => bola(.03, x + (n - i / 2) * .09, 1.64, .4, 0xe8e0d0, .4))); });
  const aguja = (l, w) => { const n = malla([caja(w, l, .03, 0, l / 2 - .05, 0, 0x2a2430)], m); n.position.set(0, y, .46); g.add(n); return n; }, larga = aguja(.46, .05), corta = aguja(.3, .07); g.add(malla(M, m)); g.position.set(-2.6, 0, -2.6); g.rotation.y = rumbo; r.group.add(g); r.colliders.push({ x: -2.6, z: -2.6, r: 1 });
  const sale = arco(r, 'z-', 1, false), entra = grieta(r, { lado: 'x-', u: 2, c: r.lim.x0 }); entra.abre();
  return { baldosas: B, sale, reloj: V(-2.6, 0, -2.6), entrada: enMuro(r, 'x-')(2, 0, 1.6), tick(dt, t) { larga.rotation.z = t * 1.7; corta.rotation.z = t * .14; sale.tick(dt); for (const b of B) { b.y += ((b.on ? -.07 : 0) - b.y) * Math.min(1, dt * 14); b.g.position.y = b.y; b.luz.visible = b.on; } } };
}

// ---------- el archivo: estanterías vacías, una camilla de cristal rota y una silla
export function archivo(r) {
  const m = r.env.mat({}, 0), F = 0x8a94a8, estante = (lado, u) => { const L = [caja(.1, 2.7, .6, -1, 1.35, .42, F), caja(.1, 2.7, .6, 1, 1.35, .42, F), caja(2, 2.6, .05, 0, 1.35, .14, 0x4a5468)]; for (let k = 0; k < 5; k++) L.push(caja(2, .08, .6, 0, .12 + k * .62, .42, F, 0, 0, 0, k === 2 && u < -4 ? .14 : 0)); r.group.add(cuelga(malla(L, r.env.mat({}, 0, true)), r, lado, u, .3)); const p = enMuro(r, lado)(u, 0, .8); for (const q of [-.6, .6]) r.colliders.push(lado === 'x-' ? { x: p.x, z: p.z + q, r: .6 } : { x: p.x + q, z: p.z, r: .6 }); };
  estante('z-', -6.2); estante('z-', -3.8); estante('z-', -.2); estante('x-', -4.4);
  const pc = V(-2.6, 0, -1.6), L = [caja(2.5, .12, 1.1, 0, .82, 0, 0xc8d0dc), caja(.5, .14, .8, -.95, .93, 0, 0xf0f0f4), ...[[-1, -.4], [1, -.4], [-1, .4], [1, .4]].map(([x, z]) => caja(.08, .8, .08, x, .4, z, 0x8a94a8)), ...[-1, 1].map(q => caja(.1, .06, 1.1, q * 1.05, .3, 0, 0x8a94a8))], C = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = .2 + .5 * Math.abs(Math.sin(i * 3.7)); C.push(cono(.13, h, Math.cos(a) * 1.15, .88 + h / 2, Math.sin(a) * .5, 0xa8e8f0, .3, 4)); } for (let i = 0; i < 11; i++) C.push(cono(.08, .2, Math.sin(i * 9.1) * 1.7, .05, Math.cos(i * 4.3) * 1.3, 0xa8e8f0, .3, 3, PI2, i));
  const cam = new THREE.Group(); cam.add(malla(L, m), malla(C, r.env.mat({}, 1))); cam.position.copy(pc); cam.rotation.y = .5; r.group.add(cam); r.colliders.push({ x: pc.x - .6, z: pc.z + .3, r: .8 }, { x: pc.x + .6, z: pc.z - .3, r: .8 });
  const ps = V(2.6, 0, 1.6), silla = malla([caja(.6, .08, .6, 0, .5, 0, 0x9a7a58), caja(.6, .75, .08, 0, .9, -.27, 0x8a6a4a), ...[[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]].map(([x, z]) => caja(.07, .5, .07, x, .25, z, 0x6a4a34)), caja(.3, .02, .38, 0, .56, .02, 0xf4ecd8, 0, .3)], m); silla.position.copy(ps); silla.rotation.y = Math.PI * 1.25; r.group.add(silla); r.colliders.push({ x: ps.x, z: ps.z, r: .5 });
  const hojas = []; for (let i = 0; i < 12; i++) hojas.push(caja(.3, .02, .4, Math.sin(i * 12.9) * 6, .02 + i * .001, Math.cos(i * 7.7) * 3 - 1, 0xe8e4d8, 0, i)); r.group.add(malla(hojas, m));
  const entra = arco(r, 'x-', 1, true), sale = arco(r, 'z-', 3, false); return { entra, sale, notas: [V(-.2, 0, -5.4), pc, ps], tick(dt) { entra.tick(dt); sale.tick(dt); } };
}

// ---------- el espejo. El reflejo es una segunda figura al otro lado del muro, algo más pegada al cristal de lo que tocaría para que quepa en el marco
const HONDO = .6;
export function espejo(r, heroe) {
  const X = r.lim.x0 + .1, a = -9.6, b = 9.6, H = 4.5, D = 4, vuelta = x => X - (x - X) * HONDO, m = r.env.mat({}, 0), g = new THREE.Group(); r.group.add(g);
  // Suelo y pared del otro lado, recortados para que solo se vean por el hueco
  const placa = (P, c, e) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => P[i]), 3)); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); const n = new Float32Array(24), k = hex(c); for (let i = 0; i < 6; i++) n.set([...k, e], i * 4); q.setAttribute('acol', new THREE.BufferAttribute(n, 4)); return q; };
  const T = 1.3, liso = new THREE.Mesh(merge([placa([[X, .02, a], [X, .02, b], [X - D, .02, b - D], [X - D, .02, a - D]], 0x2c4a58, .16), placa([[X - D, 0, a - D], [X - D, 0, b - D], [X - D, T, b - D], [X - D, T, a - D]], 0x1c3442, .12)]), m); g.add(liso);
  const L = [caja(.5, .3, b - a + .6, X, .15, 0, 0xb89a5c), caja(.45, .3, b - a + .8, X, H, 0, 0xc8aa68)]; for (let i = 0; i <= 5; i++) L.push(caja(.34, H, .26, X, H / 2, a + (b - a) * i / 5, 0xb89a5c)); g.add(malla(L, m));
  const velas = [-7.5, -3.6, 3.6, 7.5].map(z => V(2.1, 0, z)), pie = x => velas.flatMap(p => [tubo(.05, .14, 1.1, x(p.x), .55, p.z, 0x6a7488, 0, 6), tubo(.16, .1, .08, x(p.x), 1.12, p.z, 0xb89a5c, 0, 8)]), llama = x => velas.map(p => cono(.09, .32, x(p.x), 1.34, p.z, 0x8af0e0, 1, 5)); g.add(malla([...pie(x => x), ...pie(vuelta)], m), malla([...llama(x => x), ...llama(vuelta)], r.env.mat({}, 1))); for (const p of velas) r.colliders.push({ x: p.x, z: p.z, r: .3 });
  // El centro, marcado en el suelo sin alardes
  g.add(malla([...Array.from({ length: 16 }, (_, i) => { const w = i / 16 * TAU; return caja(.34, .03, .1, Math.cos(w) * 1.15, .02, Math.sin(w) * 1.15, 0x9ab8bc, 0, PI2 - w); })], m));
  const rf = new THREE.SkinnedMesh(heroe.geometry, mat({}, 14)), FL = new THREE.Matrix4(); rf.bind(heroe.skeleton, new THREE.Matrix4()); rf.bindMode = 'detached'; rf.matrixAutoUpdate = false; rf.frustumCulled = false; g.add(rf);
  const cabe = p => p.z + (X - p.x) < b - .5; return { X, velas, vuelta, liso, cabe, tick() { const x = heroe.position.x; heroe.updateMatrixWorld(true); rf.geometry = heroe.geometry; rf.matrix.copy(FL.makeScale(-1, 1, 1).setPosition(x + vuelta(x), 0, 0)); rf.matrixWorldNeedsUpdate = true; rf.visible = cabe({ x: vuelta(x), z: heroe.position.z }); }, quita() { g.remove(rf); rf.material.dispose(); } };
}

// Esferas de luz que dan vueltas a un punto que se mueve
export function esferas(r, n = 5) {
  const C = [0xffc0e8, 0xc0f0ff, 0xfff0b0, 0xd8c0ff, 0xc8ffc8], L = Array.from({ length: n }, (_, i) => { const q = malla([bola(.13, 0, 0, 0, C[i % 5], 1)], r.env.mat({}, 1)); r.group.add(q); return q; });
  return { tick(t, p, k = 1) { L.forEach((q, i) => { const a = t * 1.3 + i / n * TAU; q.position.set(p.x + Math.cos(a) * 1.5 * k, p.y + Math.sin(t * 2 + i * 1.7) * .5, p.z + Math.sin(a) * 1.5 * k); }); }, ve(v) { for (const q of L) q.visible = v; } };
}
