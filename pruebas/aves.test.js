// OJO, DESTRIPA las tres salas de las aves
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, resto, J } from './util.js';
import { partida } from './partida-util.js';
import { rng } from '../nucleo/util.js';
import { crearMotor } from '../motor/motor.js';
import { GANCHOS } from '../motor/habilidades.js';
import { encuentro } from '../roguelike/equilibrio.js';
import { premios, sorteaPremio } from '../roguelike/origen.js';
import { avance } from '../roguelike/talentos.js';
import { SALAS, ORDEN, PASIVAS, HIELO, RUMBOS, RAYO, FUEGO, PASOS, MARGEN, nuevo, pasivasAves, ganchosAves, tocan, enArmonia, saleHielo, patina, nuevoRayo, abiertosRayo, sueloRayo, pisaBoton, arranca, cuarto, botonRayo, generadorRayo, teDa, isla, nuevoFuego, cruza, cortado, sueloFuego, chorrosDe, teQuema, chorro, bordeDe, mide, estorba } from '../roguelike/aves.js';
import { combate, elegibles, ensaya } from '../roguelike/ensayo.js';

const PISO = J('roguelike/partida.json').piso, K = PISO.aves, RUINAS = J('escenario/estilos/ruinas.json'), D = montar(await abre('umbral')), C = D.criaturas, de = (...hechas) => ({ hechas, armonia: enArmonia(hechas) });
const ave = id => Object.keys(C).find(i => C[i].num === K.salas[id].numero && !C[i].formaDe), LEG = PISO.legendarios.numeros;

test('aves: cada sala tiene su criatura, su ambiente y su sitio entre las ocho medallas', () => {
  assert.deepEqual(Object.keys(K.salas), ORDEN); for (const id of ORDEN) { assert.ok(ave(id), id); assert.notEqual(C[ave(id)].rareza, 'jefe'); assert.ok(LEG.includes(K.salas[id].numero)); assert.ok(JSON.stringify(RUINAS).includes(`"${SALAS[id].tema.split('.')[1]}"`)); for (const t of K.salas[id].tipos) assert.ok(D.tipos[t], t); assert.ok(PASIVAS[SALAS[id].pasiva]); }
  const o = nuevo(), L = []; for (let i = 0; i < 9; i++) { const T = tocan(K, o, i, true); L.push(T.join()); if (T.length) o.hechas.push(T[0]); } assert.deepEqual(L, ['', 'hielo', '', 'rayo', '', 'fuego', '', '', ''], 'una cada dos gimnasios');
  assert.ok(enArmonia(o.hechas), 'quien no se salta ninguna las hace en orden'); assert.deepEqual(tocan(K, nuevo(), 7, true), ORDEN, 'las que se te pasan esperan'); assert.deepEqual(tocan(K, nuevo(), 7, false), []); assert.deepEqual(tocan(undefined, nuevo(), 3, true), []); assert.deepEqual(tocan(K, nuevo(), 8, true), []);
});

// Recorre todos los estados de una sala. vecinos(e): lista de estados, 'gana' o 'sale' (la que te devuelve al principio). Devuelve lo que cuesta la salida más corta, cuántas hay así de cortas y desde cuántos estados ya no se puede salir
function recorre(ini, clave, vecinos) {
  const E = new Map([[clave(ini), { d: 0, n: 1 }]]), Q = [ini], atras = new Map(), buenas = new Set(); let meta = Infinity, cuantas = 0;
  for (let i = 0; i < Q.length; i++) {
    const k = clave(Q[i]), A = E.get(k); for (const q of vecinos(Q[i])) {
      if (q === 'gana') { buenas.add(k); if (A.d + 1 < meta) { meta = A.d + 1; cuantas = A.n; } else if (A.d + 1 === meta) cuantas += A.n; continue; } if (q === 'sale') { buenas.add(k); continue; }
      const c = clave(q), B = E.get(c); (atras.get(c) ?? atras.set(c, []).get(c)).push(k); if (!B) { E.set(c, { d: A.d + 1, n: A.n }); Q.push(q); } else if (B.d === A.d + 1) B.n += A.n;
    }
  }
  const P = [...buenas]; while (P.length) for (const a of atras.get(P.pop()) ?? []) if (!buenas.has(a)) { buenas.add(a); P.push(a); } return { meta, cuantas, atascos: E.size - buenas.size };
}
test('aves: los laberintos de hielo tienen una sola solución corta, piden dejar el bloque en la losa y nunca dejan atascado', () => {
  assert.equal(HIELO.length, 3); for (const M of HIELO) {
    let sinLosa = false; const vecinos = (sin = false) => e => Object.values(RUMBOS).flatMap(r => { const q = patina(M, e, r); if (!q) return []; if (q.llega) { if (!q.abierta) sinLosa = true; return ['gana']; } return [q.sale ? 'sale' : sin ? { ...q, abierta: false } : q]; }), clave = e => [e.x, e.y, e.bx, e.by, e.abierta].join();
    const m = recorre(saleHielo(M), clave, vecinos()); assert.ok(m.meta >= 16 && m.meta <= 24, `${m.meta} movimientos`); assert.equal(m.cuantas, 1); assert.equal(m.atascos, 0); assert.equal(sinLosa, false, 'con la verja cerrada no se llega'); assert.equal(recorre(saleHielo(M), clave, vecinos(true)).meta, Infinity);
  }
  // Pasar por encima de la losa no abre: hay que pararse
  const pasa = patina(['.BX..#', '#####P'], { x: 0, y: 0, bx: 1, by: 0, abierta: false }, [1, 0]), para = patina(['.B.X#', '####P'], { x: 0, y: 0, bx: 1, by: 0, abierta: false }, [1, 0]); assert.equal(pasa.abierta, false); assert.equal(para.abierta, true); assert.equal(para.abre, true);
});

const pisable = (L, u, v) => bordeDe(L)(u, v) <= -MARGEN + .01;
// ¿Se llega andando de P a Q por ese suelo?
const llega = (L, P, Q, cerca = .25) => { const p = .2, V = new Set(), C = [P.map(x => Math.round(x / p))]; while (C.length) { const [a, b] = C.pop(), k = a + ',' + b; if (V.has(k) || !pisable(L, a * p, b * p)) continue; V.add(k); if (Math.hypot(a * p - Q[0], b * p - Q[1]) < cerca) return true; C.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return false; };
test('aves: los interruptores tienen una sola solución corta, siempre hay salida y lo que se ve es lo que se pisa', () => {
  assert.equal(RAYO.planos.length, 3); for (const P of RAYO.planos) {
    assert.equal(P.arcos.length, PASOS.length); assert.ok(P.A !== 1 && P.B !== 1 && P.A !== P.B); const clave = e => [e.i, e.a, e.o, e.A, e.B].join();
    // Una chispa te devuelve al principio con todo como estaba: tampoco así se queda uno encerrado, ni sirve de gran atajo
    const vecinos = chispa => e => { const L = [], ab = abiertosRayo(P, e); PASOS.forEach(([a, b], k) => { if (ab[k] && (a === e.i || b === e.i)) L.push({ ...e, i: a === e.i ? b : a }); }); if (P.botones[e.i]) L.push(pisaBoton(e, P.botones[e.i])); for (const g of ['A', 'B']) if (P[g] === e.i) L.push(arranca(e, g)); if (e.i === 4 && ab[PASOS.length]) L.push('gana'); if (chispa) L.push({ ...e, i: 1 }); return L; };
    const ini = { ...nuevoRayo(), i: 1 }, m = recorre(ini, clave, vecinos(false)), z = recorre(ini, clave, vecinos(true)); assert.ok(m.meta >= 18 && m.meta <= 26, `${m.meta} pasos`); assert.equal(m.cuantas, 1); assert.equal(m.atascos + z.atascos, 0); assert.ok(z.meta >= 18, `${z.meta} con chispas`);
    for (const e of [nuevoRayo(), { ...nuevoRayo(), a: true }, { ...nuevoRayo(), o: true }, { a: true, o: true, A: true, B: true }]) { const ab = abiertosRayo(P, e), L = sueloRayo(ab); PASOS.forEach(([a, b], k) => { const solo = sueloRayo(ab.map((_, j) => j === k && ab[k])); assert.equal(llega(solo, cuarto(a), cuarto(b)), ab[k], `paso ${k}`); }); assert.equal(llega(L, cuarto(4), RAYO.ave), ab[PASOS.length]); }
    for (const i of Object.keys(P.botones)) assert.ok(llega(sueloRayo([]), cuarto(+i), botonRayo(+i))); for (const g of ['A', 'B']) assert.ok(llega(sueloRayo([]), cuarto(P[g]), generadorRayo(P[g]), 1.2));
  }
  assert.equal(arranca(nuevoRayo(), 'B').B, false, 'el segundo no arranca sin el primero'); assert.deepEqual(arranca(nuevoRayo(), 'A'), { a: true, o: false, A: true, B: false });
});
test('aves: en el cráter siempre hay un camino, los braseros piden su orden y sin camino se sabe', () => {
  assert.equal(FUEGO.planos.length, 3); for (const P of FUEGO.planos) {
    for (const [a, b, n, c] of P.puentes) { assert.ok(a < b && (b - a === 4 || b - a === 1 && a % 4 < 3)); assert.ok(n >= 1 && n <= 3 && c >= 0 && c <= 3); } assert.ok(!P.braseros.includes(P.inicio));
    const m = recorre(nuevoFuego(P), e => [e.en, e.van, ...e.quedan].join(), e => e.van === 3 && e.en === P.nido ? ['gana'] : cortado(P, e) ? ['sale'] : Array.from({ length: 12 }, (_, i) => cruza(P, e, i)).filter(Boolean)); assert.ok(m.meta >= 12 && m.meta <= 20, `${m.meta} puentes`); assert.ok(m.cuantas <= 2); assert.equal(m.atascos, 0, 'o llegas, o te quedas sin camino y vuelve a empezar');
    const e = nuevoFuego(P), L = sueloFuego(P, e); for (const [a, b] of P.puentes) assert.ok(llega(L, isla(a), isla(b))); assert.equal(llega(L, isla(P.nido), FUEGO.ave), false); assert.ok(llega(sueloFuego(P, { ...e, van: 3 }), isla(P.nido), [isla(P.nido)[0], 5.2])); assert.equal(llega(sueloFuego(P, { ...e, quedan: e.quedan.map(() => 0) }), isla(5), isla(6)), false, 'hundido no se pasa');
    // En las islas nunca quema, y todos los chorros se pueden cruzar
    const C = chorrosDe(P), da = (u, v, t) => teQuema(C, u, v, t); for (let i = 0; i < 12; i++) for (const [x, y] of [[0, 0], [.45, 0], [-.45, 0], [0, .45], [0, -.45]]) for (let t = 0; t < 3; t += .05) assert.equal(da(isla(i)[0] + x, isla(i)[1] + y, t), null);
    for (const [a, b, , c] of P.puentes) if (c) for (const vel of [4.7, 3.6]) assert.ok(espera(da, isla(a), isla(b), vel) < 3, `${a}-${b} a ${vel}`); for (const c of C) { assert.equal(chorro(c, (c.n - 1) * FUEGO.tiempo), 'fuego'); assert.equal(chorro(c, (c.n - 1) * FUEGO.tiempo - .1), 'aviso', 'avisa antes de salir'); }
  }
  const P = FUEGO.planos[0], fuera = cruza(P, { ...nuevoFuego(P), en: 1 }, 0); assert.equal(fuera.van, 0, 'el segundo no prende antes que el primero');
});
// Desde cualquier momento, ¿cuánto hay que esperar como mucho para cruzar de P a Q sin que te toque nada, saliendo hasta 0,1 s tarde?
function espera(toca, P, Q, vel) {
  const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), pasa = t => { for (let x = 0; x <= l; x += .05) if (toca(P[0] + (Q[0] - P[0]) * x / l, P[1] + (Q[1] - P[1]) * x / l, t + x / vel)) return false; return true; }; let peor = 0, va = 0;
  for (let t = 0; t < 14; t += .05) { if ([0, .05, .1].every(d => pasa(t + d))) va = 0; else peor = Math.max(peor, va += .05); } return peor;
}
test('aves: las chispas siempre dejan pasar, también andando más despacio, y en medio de cada cuarto no llegan', () => {
  for (const vel of [4.7, 3.6]) for (const c of RAYO.cables) for (const x of [-4.35, 0, 4.35]) if (x >= c.de && x <= c.a) assert.ok(espera(teDa, [x, c.v - .8], [x, c.v + .8], vel) < 2.5, `cable ${c.v} a ${vel}`);
  for (let i = 0; i < 9; i++) for (let t = 0; t < 6; t += .05) { const [u, v] = cuarto(i), y = i > 5 ? v - 1 : v; for (const d of [-.6, 0, .6]) assert.equal(teDa(u + d, y, t), false); if (i !== 7) assert.equal(teDa(...botonRayo(i), t), false); }
});

test('aves: el ave se mide contra tu equipo', () => {
  const Q = K.combate, c = (vida, da, recibe) => ({ vida, vidaMax: vida, da, recibe }), ave = { vida: 200 }, dos = [c(100, 20, 25), c(100, 20, 25)], m = mide(Q, ave, dos);
  // Las rondas que aguantas tú, contra las que tarda en caer
  const R = Q.rondas[0] + Q.rondas[1] * 2; assert.ok(Math.abs(200 / (25 * m.ataque) - R) < 1e-9); assert.ok(m.vida * 200 / 40 > R * .9);
  const fuerte = mide(Q, ave, dos.map(x => ({ ...x, vida: 200, vidaMax: 200, da: 40 }))); assert.ok(Math.abs(fuerte.vida / m.vida - 2) < 1e-9 && Math.abs(fuerte.ataque / m.ataque - 2) < 1e-9, 'si llegas el doble de fuerte, ella también');
  assert.ok(mide(Q, ave, [dos[0]]).vida < m.vida, 'con una sola criatura afloja'); assert.ok(mide(Q, ave, [...dos, ...dos]).vida > m.vida); assert.ok(mide(Q, ave, dos.map(x => ({ ...x, vida: 10 }))).ataque < m.ataque, 'si llegas herido pega menos');
  assert.deepEqual(mide(Q, ave, []), { vida: 1, ataque: 1 }); assert.deepEqual(mide(Q, ave, [c(100, 0, 0)]), { vida: 1, ataque: 1 }); const T = J('roguelike/talentos.json'); assert.equal(avance(T, {}), 0); const todo = Object.fromEntries(T.lista.map(t => [t.id, 99])); assert.equal(avance(T, todo), 1); const uno = T.lista[0]; assert.ok(avance(T, { [uno.id]: 1 }) > 0 && avance(T, { [uno.id]: 1 }) < .1);
  assert.ok(Q.derrota > 0 && Q.derrota < 1); const o = { ...nuevo(), perdidas: ['hielo'] }; assert.deepEqual(tocan(K, o, 7, true), ['rayo', 'fuego'], 'la que te gana no vuelve en esta partida'); assert.ok(tocan(K, { hechas: [], armonia: false }, 7, true).includes('hielo'), 'las partidas de antes no tienen perdidas');
});

test('aves: el ensayo encuentra una fuerza con la que se puede perder y se puede ganar, con cualquier inicial', () => {
  const Q = K.combate, rnd = rng(21), M = crearMotor(D, rnd), INI = D.reparto.iniciales, ave0 = ave('rayo'), veces = 60; assert.ok(Q.ganas[0] >= .3 && Q.ganas[0] + Q.ganas[1] <= .8, 'difícil, pero posible');
  for (const i of INI.slice(0, 6)) {
    const mia = M.crear(i, 8), antes = JSON.stringify(mia), haz = k => { const f = M.crear(ave0, 8, { habilidad: null, multVida: k ** .6, multAtaque: k ** .4 }); f.ataques = f.ataques.filter(a => !estorba(D.ataques[a])).concat(D.basico); return f; };
    const R = ensaya(M, D, [mia], haz, { meta: Q.ganas[0], veces: Q.ensayos, azar: Q.descuido }, rnd); let r; do r = R.next(); while (!r.done); let g = 0; for (let n = 0; n < veces; n++) g += combate(M, D, [mia], haz(r.value), Q.descuido, rnd);
    assert.ok(g / veces > .15 && g / veces < .75, `${i}: ${g} de ${veces}`); assert.equal(JSON.stringify(mia), antes, 'ensayar no gasta nada a tu criatura');
  }
});
test('aves: el ensayo solo usa lo que tú podrías elegir, y el ave no trae golpes que te dejan sin jugar', () => {
  const M = crearMotor(D, () => .5), c = M.crear(D.reparto.iniciales[0], 20); assert.ok(!elegibles(M, D, c).includes(D.basico)); assert.deepEqual(elegibles(M, D, { ...c, ataques: [D.basico] }), [D.basico], 'el básico, solo si no queda otro');
  const pone = chance => ({ efectos: [{ effect: 'apply_status', target: 'target', chance }] }); assert.ok(estorba(pone(1)) && estorba(pone(undefined))); assert.ok(!estorba(pone(.1)) && !estorba({}));
});
test('aves: las pasivas duran lo que la partida, y en orden mejoran', () => {
  assert.deepEqual(ganchosAves(undefined), {}); assert.deepEqual(pasivasAves(nuevo()), []); assert.equal(enArmonia(['rayo', 'hielo', 'fuego']), false); assert.equal(de('hielo', 'rayo', 'fuego').armonia, true);
  const uno = pasivasAves(de('rayo', 'hielo', 'fuego')), todo = pasivasAves(de('hielo', 'rayo', 'fuego')); assert.equal(uno.length, 3); for (const p of todo) { const q = uno.find(x => x.id === p.id); assert.notEqual(p.texto, q.texto); assert.notDeepEqual(p.efectos, q.efectos); for (const f of [...p.efectos, ...q.efectos]) assert.ok(GANCHOS[f.hook] ?? GANCHOS.includes?.(f.hook), f.hook); }
  const o = de('hielo', 'rayo', 'fuego'); assert.deepEqual(JSON.parse(JSON.stringify(o)), o, 'se guarda con la partida');
});
test('aves: lo que dicen las pasivas es lo que pasa en el combate', () => {
  const T = Object.keys(C).filter(i => C[i].rareza === 'comun' && C[i].tipos.join() === 'normal'), M = crearMotor(D, () => .5), P = o => ({ mods: { 'entrenador.pasivas': ganchosAves(o) }, habilidad: null }), cerca = (a, b, m) => assert.ok(Math.abs(a / b - m) < .06, `${a} de ${b}, y no ${m}`);
  for (const [o, m] of [[de('hielo'), .7], [de('hielo', 'rayo', 'fuego'), .6]]) {
    const a = M.entrar(M.crear(T[0], 20, { habilidad: null })), d = M.entrar(M.crear(T[1], 20, P(o))), n = M.entrar(M.crear(T[1], 20, { habilidad: null })), campo = M.campo(), golpe = x => { x.vida = x.vidaMax; return M.nucleo.actuar(a, x, D.basico, campo, { rivales: [x], aliados: [a] }).golpes[0].dano; }, base = golpe(n);
    cerca(golpe(d), base, m); cerca(golpe(d), base, 1); M.recarga(d); cerca(golpe(d), base, m);
  }
  for (const [o, m] of [[de('rayo'), 1.08], [de('hielo', 'rayo', 'fuego'), 1.12]]) assert.ok(Math.abs(M.pasivas.stat(M.crear(T[0], 20, P(o)), 'vel', {}) - m) < 1e-9);
  for (const [o, m] of [[de('fuego'), .08], [de('hielo', 'rayo', 'fuego'), .12]]) { const a = M.entrar(M.crear(T[0], 20, P(o))), d = M.entrar(M.crear(T[1], 20)); a.vida = Math.round(a.vidaMax / 2); d.vida = 1; const antes = a.vida; M.nucleo.actuar(a, d, D.basico, M.campo(), { rivales: [d], aliados: [a] }); assert.equal(d.vida, 0); assert.ok(Math.abs((a.vida - antes) / a.vidaMax - m) < .02, `${a.vida - antes} de ${a.vidaMax}`); }
});

const id = ave('hielo'), prefiere = i => C[i].tipos.some(t => K.salas.hielo.tipos.includes(t)) ? K.preferencia : 1;
test('aves: la máquina prefiere los tipos de la sala y casi nunca da un legendario', () => {
  const W = premios(PISO.origen.premio, C, [], 0, LEG, i => i === id), rnd = rng(8), n = { suyos: 0, igual: 0, leg: 0 }, N = 8000; for (let i = 0; i < N; i++) { const a = sorteaPremio(W, rnd, prefiere), b = sorteaPremio(W, rnd); if (prefiere(a.id) > 1) n.suyos++; if (prefiere(b.id) > 1) n.igual++; if (a.rango.id === 'legendario') { n.leg++; assert.equal(a.id, id); } else assert.ok(!LEG.includes(C[a.id].num)); }
  assert.ok(n.suyos > n.igual * 1.8, `${n.suyos} contra ${n.igual}`); assert.ok(n.leg > 0 && n.leg < N * .03, `${n.leg} legendarios`);
});const DP = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista });
test('aves: la que acabas de vencer no sale en su propia máquina, pero sí en las siguientes', () => {
  for (const k of ORDEN) { const n = K.salas[k].numero, i = ave(k), hay = menos => premios(PISO.origen.premio, C, [], menos, LEG, () => true).some(r => r.ids.includes(i)); assert.equal(hay(n), false); assert.equal(hay(0), true); }
});
test('aves: en la hierba un legendario ocupa como mucho un sitio, y solo si se le pasa', () => {
  assert.ok(PISO.legendarios.salvaje > 0 && PISO.legendarios.salvaje <= .005); const INI = DP.reparto.iniciales, g = partida(DP, { pareja: [INI[0], INI[1]], nivel: 14, planta: 3 }), pesos = Object.fromEntries(Object.entries(g.pesosSalvajes()).filter(([i]) => !LEG.includes(C[i].num))); g.pesosSalvajes = () => pesos;
  for (let k = 0; k < 40; k++) { const L = encuentro(g, { prof: 5 }, { i: 5, legendaria: k % 2 ? id : null }); assert.equal(L.filter(c => LEG.includes(C[c.id].num)).length, k % 2, 'uno justo, y sin él ninguno'); }
});
test('aves: en la hierba solo aparece lo que has desbloqueado, y en las plantas donde cabe', async () => {
  const { Camara } = await import('../roguelike/camara.js'), { censoDe } = await import('../roguelike/zonas.js'), { Progreso } = await import('../criaturas/progreso.js'), meta = { seen: [] }, prog = new Progreso(DP, meta); let guarda = 0;
  const g = Object.defineProperties({ D: { ...DP, piso: PISO }, meta, prog, rnd: () => 0, censo: censoDe(C), tengo: i => meta.seen.includes(prog.base(i)), save: () => { guarda++; } }, Object.getOwnPropertyDescriptors(Camara)), P = DP.plantas;
  for (const planta of P) { Object.defineProperty(g, 'planta', { value: planta, configurable: true }); assert.equal(g.legendariaSalvaje(), null, 'sin desbloquear, nunca'); }
  assert.equal(g.abreLegendario(id), true); assert.equal(guarda, 1); assert.equal(g.abreLegendario(id), false, 'solo se estrena una vez'); assert.deepEqual(meta.legendarios, [prog.base(id)]);
  const donde = P.filter(planta => { Object.defineProperty(g, 'planta', { value: planta, configurable: true }); const q = g.legendariaSalvaje(); assert.ok(q === null || q === id); return q; }); assert.ok(donde.length, 'cabe en alguna planta'); g.rnd = () => PISO.legendarios.salvaje; assert.equal(g.legendariaSalvaje(), null);
});
