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
import { SALAS, ORDEN, PASIVAS, HIELO, RUMBOS, RAYO, FUEGO, nuevo, pasivasAves, ganchosAves, tocan, enArmonia, saleHielo, patina, nuevoRayo, abiertosRayo, teDa, teQuema, chorro, bordeDe, MARGEN } from '../roguelike/aves.js';

const PISO = J('roguelike/partida.json').piso, K = PISO.aves, RUINAS = J('escenario/estilos/ruinas.json'), D = montar(await abre('umbral')), C = D.criaturas, de = (...hechas) => ({ hechas, armonia: enArmonia(hechas) });
const ave = id => Object.keys(C).find(i => C[i].num === K.salas[id].numero && !C[i].formaDe), LEG = PISO.legendarios.numeros;

test('aves: cada sala tiene su criatura, su ambiente y su sitio entre las ocho medallas', () => {
  assert.deepEqual(Object.keys(K.salas), ORDEN); for (const id of ORDEN) { assert.ok(ave(id), id); assert.notEqual(C[ave(id)].rareza, 'jefe'); assert.ok(LEG.includes(K.salas[id].numero)); assert.ok(JSON.stringify(RUINAS).includes(`"${SALAS[id].tema.split('.')[1]}"`)); for (const t of K.salas[id].tipos) assert.ok(D.tipos[t], t); assert.ok(PASIVAS[SALAS[id].pasiva]); }
  const o = nuevo(), L = []; for (let i = 0; i < 9; i++) { const T = tocan(K, o, i, true); L.push(T.join()); if (T.length) o.hechas.push(T[0]); } assert.deepEqual(L, ['', 'hielo', '', 'rayo', '', 'fuego', '', '', ''], 'una cada dos gimnasios');
  assert.ok(enArmonia(o.hechas), 'quien no se salta ninguna las hace en orden'); assert.deepEqual(tocan(K, nuevo(), 7, true), ORDEN, 'las que se te pasan esperan'); assert.deepEqual(tocan(K, nuevo(), 7, false), []); assert.deepEqual(tocan(undefined, nuevo(), 3, true), []); assert.deepEqual(tocan(K, nuevo(), 8, true), []);
});

test('aves: los tres laberintos de hielo tienen una sola solución corta, piden empujar el bloque y nunca dejan atascado', () => {
  const clave = e => [e.x, e.y, e.bx, e.by].join();
  for (const M of HIELO) {
    const ini = saleHielo(M), E = new Map([[clave(ini), { e: ini, d: 0, n: 1 }]]), Q = [ini], atras = new Map(); let gana = 0, meta = Infinity, sinBloque = false; const buenas = [];
    while (Q.length) {
      const e = Q.shift(), k = clave(e), A = E.get(k);
      for (const r of Object.values(RUMBOS)) {
        const q = patina(M, e, r); if (!q) continue; if (q.llega) { buenas.push(k); if (A.d + 1 < meta) { meta = A.d + 1; gana = A.n; } else if (A.d + 1 === meta) gana += A.n; if (q.bx === ini.bx && q.by === ini.by) sinBloque = true; continue; } if (q.sale) { buenas.push(k); continue; }
        const c = clave(q); (atras.get(c) ?? atras.set(c, []).get(c)).push(k); const B = E.get(c); if (!B) { E.set(c, { e: { x: q.x, y: q.y, bx: q.bx, by: q.by }, d: A.d + 1, n: A.n }); Q.push(E.get(c).e); } else if (B.d === A.d + 1) B.n += A.n;
      }
    }
    assert.ok(meta >= 6 && meta <= 12, `${meta} movimientos`); assert.equal(gana, 1, 'una sola solución más corta'); assert.equal(sinBloque, false, 'sin mover el bloque no se llega');
    const vale = new Set(buenas), P = [...vale]; while (P.length) for (const a of atras.get(P.pop()) ?? []) if (!vale.has(a)) { vale.add(a); P.push(a); } for (const k of E.keys()) assert.ok(vale.has(k), `atascado en ${k}`);
  }
});

const dentro = (L, u, v) => bordeDe(L)(u, v) <= -MARGEN + .01;
test('aves: los interruptores solo se resuelven en su orden y nunca te encierran', () => {
  const e = nuevoRayo(); assert.deepEqual(abiertosRayo(e), { A: false, B: false, C: false }); e.polo = 1; assert.deepEqual(abiertosRayo(e), { A: true, B: false, C: false }); e.A = true; assert.equal(abiertosRayo(e).B, false, 'con el arco encendido no se pasa'); e.polo = 0; assert.deepEqual(abiertosRayo(e), { A: false, B: true, C: false }); e.B = true; assert.equal(abiertosRayo(e).C, true);
  // Lo que se pisa, con los tramos abiertos: buscando a pasos cortos desde la entrada
  const llega = (s, [mu, mv]) => { const ab = abiertosRayo(s), f = bordeDe([...Object.values(RAYO.suelo), ...Object.keys(RAYO.arcos).filter(k => ab[k]).map(k => RAYO.arcos[k])]), p = .2, V = new Set(), Q = [RAYO.inicio.map(x => Math.round(x / p))]; while (Q.length) { const [a, b] = Q.pop(), k = a + ',' + b; if (V.has(k) || f(a * p, b * p) > -MARGEN) continue; V.add(k); if (Math.hypot(a * p - mu, b * p - mv) < 1.1) return true; Q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return false; }, G = RAYO.generadores;
  assert.equal(llega(nuevoRayo(), G.A), false); for (const b of RAYO.botones) assert.ok(llega(nuevoRayo(), b)); assert.ok(llega({ polo: 1, A: false, B: false }, G.A)); assert.equal(llega({ polo: 0, A: false, B: false }, G.B), false); assert.ok(llega({ polo: 0, A: true, B: false }, G.B)); assert.equal(llega({ polo: 0, A: true, B: false }, RAYO.ave), false); assert.ok(llega({ polo: 0, A: true, B: true }, RAYO.ave));
});
// Desde cualquier momento, ¿cuánto hay que esperar como mucho para cruzar de P a Q sin que te toque nada, saliendo hasta 0,1 s tarde?
const espera = (toca, P, Q, vel) => {
  const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), pasa = t => { for (let x = 0; x <= l; x += .05) if (toca(P[0] + (Q[0] - P[0]) * x / l, P[1] + (Q[1] - P[1]) * x / l, t + x / vel)) return false; return true; }; let peor = 0, va = 0;
  for (let t = 0; t < 14; t += .05) { if ([0, .05, .1].every(d => pasa(t + d))) va = 0; else peor = Math.max(peor, va += .05); } return peor;
};
test('aves: las chispas y el fuego siempre dejan pasar, también andando más despacio', () => {
  for (const vel of [4.7, 3.6]) {
    for (const c of RAYO.cables) { const u = (c.de + c.a) / 2; assert.ok(espera(teDa, [u, c.v - .8], [u, c.v + .8], vel) < 2.5, `cable ${c.v} a ${vel}`); }
    // De un sitio seguro al siguiente: por delante de cada chorro hay dónde esperar
    const L = [[0, -6.15], [-3.85, -6.15], [-5.15, -4.15], [-5.15, -.7], [-5.15, 2.9], [-5.15, 5.3], [-4.1, 5.55], [0, 5.55], [4.2, 5.55], [5.15, 2.9], [5.15, -.7]];
    for (let i = 1; i < L.length; i++) { const P = L[i - 1], Q = L[i], codo = P[0] !== Q[0] && P[1] !== Q[1]; for (let t = 0; t < 3; t += .05) assert.equal(teQuema(...Q, t), null, `en ${Q} se puede esperar`); assert.ok(espera(teQuema, P, Q, vel) < 3 || codo, `de ${P} a ${Q} a ${vel}`); }
  }
  for (const c of FUEGO.chorros) { assert.ok(dentro(Object.values(FUEGO.suelo), c.u, c.v)); assert.equal(chorro(c, (c.n - 1) * FUEGO.tiempo), 'fuego'); assert.equal(chorro(c, (c.n - 1) * FUEGO.tiempo - .1), 'aviso', 'avisa antes de salir'); }
  for (const p of [FUEGO.inicio, ...FUEGO.islas]) for (let t = 0; t < 3; t += .05) assert.equal(teQuema(...p, t), null, 'donde te devuelve no quema'); for (let t = 0; t < 5; t += .05) assert.equal(teDa(...RAYO.inicio, t), false);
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
