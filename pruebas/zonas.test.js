// Zonas: que cada mapa esté bien dibujado y se pueda resolver, entres por donde entres, sin ninguna habilidad
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ZONAS } from '../roguelike/zonas-mapas.js';
import { Terreno, MACIZO, resuelveLosas } from '../roguelike/terreno.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';

const TODO = { surf: 1, trepa: 1, gancho: 1, cascada: 1, buceo: 1, rocas: 1, zarzas: 1 }, lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const crea = z => new Terreno({ mapa: z.filas, alturas: z.alturas, ci: (z.filas[0].length - 1) >> 1, cj: (z.filas.length - 1) >> 1 });
// Losetas de puerta: en el borde, tres seguidas de suelo y limpio delante. Es la misma regla que usa pisos.js
const puertas = T => { const L = []; for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const [i, j] of T.busca('#')) { const [ux, uz] = dx ? [0, 1] : [1, 0], fuera = (a, b) => T.t(a, b) === '.'; if ([-1, 0, 1].every(k => T.suelo(i + ux * k, j + uz * k) && !T.n(i + ux * k, j + uz * k) && fuera(i + ux * k + dx, j + uz * k + dz)) && T.t(i - dx, j - dz) === '#' && !(dx < 0 && i || dx > 0 && i < T.w - 1 || dz < 0 && j || dz > 0 && j < T.h - 1)) L.push([i, j]); } return L; };
const junto = (T, ve, [i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ve.has(`${i + a},${j + b}`) && T.n(i + a, j + b) === T.n(i, j));

test('zonas: rectangulares, con letras conocidas y un solo mecanismo', () => {
  assert.equal(new Set(ZONAS.map(z => z.nombre)).size, ZONAS.length);
  for (const z of ZONAS) {
    const T = crea(z), w = T.w; assert.ok(z.filas.every(l => l.length === w) && z.alturas.every(l => l.length === w), z.nombre + ': filas de distinto largo'); assert.ok(z.filas.every(l => /^[-#,._~bC/HTZzGX^%P:V*Q1234$yRBhdgkl;Ooafjrs]+$/.test(l)), z.nombre);
    const V = T.busca('V').length, L = T.busca('*').length, A = T.busca('1234').length; assert.equal([V, L, A].filter(Boolean).length, 1, z.nombre + ': un mecanismo'); if (L) assert.ok(T.busca('Q').length >= L, z.nombre); if (A) assert.equal(new Set(T.busca('1234').map(q => T.t(...q))).size, A, z.nombre);
    const n = T.busca('dgkl').length + !!T.busca('h').length; // de las hierbas solo se pelea en una
     assert.ok(n >= 1 && n <= 3, `${z.nombre}: de uno a tres combates`); assert.ok(T.busca('b').length % 2 === 0);
    for (const [i, j] of T.busca('/HTC')) assert.ok(T.sube(i, j), `${z.nombre}: ${T.t(i, j)} en ${i},${j} no lleva a ningún sitio`);
    for (const [i, j] of T.busca('hdgkl;')) assert.equal(T.n(i, j), 0, z.nombre + ': los combates, a ras de suelo');
  }
});
test('zonas: desde cualquier puerta se llega al mecanismo y a todas las demás puertas, sin habilidades', () => {
  for (const z of ZONAS) {
    const T = crea(z), P = puertas(T); assert.ok(P.length >= 4, `${z.nombre}: solo ${P.length} puertas`); const meta = T.busca('V1234');
    for (const p of P) { const ve = T.alcanza(p); for (const q of P) assert.ok(ve.has(q.join()), `${z.nombre}: de ${p} no se llega a la puerta ${q}`); for (const m of meta) assert.ok(junto(T, ve, m), `${z.nombre}: de ${p} no se llega a ${T.t(...m)}`); }
    // Y se puede volver desde el mecanismo
    for (const m of meta) { const s = T.junto(...m, ...P[0]), ve = T.alcanza(s); for (const q of P) assert.ok(ve.has(q.join()), `${z.nombre}: desde ${T.t(...m)} no se vuelve a ${q}`); }
  }
});
test('zonas: las losas se pueden tapar todas, y con las habilidades se llega a cada cofre y a cada orilla', () => {
  for (const z of ZONAS) { const T = crea(z), P = puertas(T); if (T.busca('*').length) assert.ok(resuelveLosas(T, P[0]) > 0, z.nombre); const ve = T.alcanza(P[0], TODO); for (const q of T.busca('$')) assert.ok(junto(T, ve, q), `${z.nombre}: cofre en ${q}`); for (const q of T.busca('y')) assert.ok(T.alcanza(P[0]).has(q.join()) , `${z.nombre}: orilla en ${q}`); }
});
test('zonas: cada combate tiene sitio', () => {
  // El claro de 5x5 puede estar algo desplazado respecto al enemigo
  for (const z of ZONAS) { const T = crea(z), libre = (i, j) => T.suelo(i, j) && T.n(i, j) === 0 && !MACIZO.includes(T.t(i, j)) && !'/HT'.includes(T.t(i, j)); for (const [i, j] of T.busca('hdgkl')) { let ok = false; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { let n = 0; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (!libre(i + a + x, j + b + y)) n++; ok ||= n <= 1; } assert.ok(ok, `${z.nombre}: el combate de ${i},${j} no cabe`); } }
});
test('pisos: tres zonas distintas por planta, el guardián solo cuando toca, y se colocan sin atascarse', () => {
  let peor = 0; for (const [f, F] of FLUJOS.entries()) for (let s = 1; s <= 6; s++) for (const guardian of [true, false]) {
    const p = generarPiso({ semilla: s * 131, flujo: f, guardian, guarida: guardian ? 'zarzas' : '', barreras: ['rocas', 'sello'], criaturas: ['a', 'b', 'c', 'd'], secretos: [.9, .35] }), L = p.salas.filter(q => q.tipo === 'zona'); peor = Math.max(peor, p.intentos);
    assert.equal(L.length, 3, F.nombre); assert.equal(new Set(L.map(q => q.nombre)).size, 3); assert.equal(p.salas.some(q => q.tipo === 'guardian'), guardian); const k = p.enlaces.filter(e => e.b === 'k1'); assert.equal(k.length, +guardian); if (guardian) assert.equal(k[0].barrera, 'zarzas');
    for (const z of L) { const T = new Terreno(z); for (const d of z.puertas) if (!d.secreta) { const [dx, dz] = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] }[d.lado], q = T.loseta(d.x - dx, d.z - dz); assert.ok(T.suelo(...q) && T.n(...q) === 0, z.nombre); const ve = T.alcanza(q); assert.ok(T.busca('V1234').every(m => junto(T, ve, m)), z.nombre); } if (z.mapa.some(l => l.includes('h'))) assert.ok(z.criaturas.length); }
  }
  assert.ok(peor < 1500, `intentos: ${peor}`);
});

test('habilidades: cada una que piden las zonas se aprende de alguien, y las plantas existen', async () => {
  const { readFileSync } = await import('node:fs'), lee = r => JSON.parse(readFileSync(new URL('../' + r, import.meta.url), 'utf8')), D = lee('roguelike/dones.json').lista, P = new Set(lee('roguelike/plantas.json').lista.map(p => p.id)), L = lee('roguelike/gimnasios.json').lideres.lista;
  for (const e of ['rompe_rocas', 'quema_zarzas', 'surf', 'gancho', 'cana', 'trepa', 'cascada', 'buceo']) { const d = D.find(q => q.efecto === e); assert.ok(d && (e === 'cana' || P.has(d.planta)), e); } // la caña sale de una misión, no de una medalla
  for (const l of L) assert.equal(D.find(d => d.id === l.don)?.planta, l.planta, l.id); assert.equal(new Set(D.map(d => d.id)).size, D.length);
  for (const id of ['zancada', 'vista_de_cueva', 'cosecha']) assert.ok(D.some(d => d.id === id), `${id}: la conserva quien ya la tenía`);
});
test('partida: dos archivos que añaden métodos al juego no usan el mismo nombre', async () => {
  const { readFileSync } = await import('node:fs'), de = {}, M = ['roguelike/mazmorra.js', 'roguelike/heroe.js', 'roguelike/zona.js', 'roguelike/vigias.js', 'roguelike/gimnasios.js', 'roguelike/capturas.js', 'roguelike/guardian.js', 'roguelike/guarida.js', 'interfaz/rarezas.js', 'roguelike/vasijas.js', 'roguelike/guia.js', 'roguelike/linaje.js'];
  for (const f of M) for (const [, n] of readFileSync(new URL('../' + f, import.meta.url), 'utf8').matchAll(/^  (?:async )?([a-zA-Z_]+)\(/gm)) if (!['constructor'].includes(n)) (de[n] ||= new Set()).add(f);
  assert.deepEqual(Object.entries(de).filter(([, s]) => s.size > 1).map(([n, s]) => n + ': ' + [...s]), []);
});
