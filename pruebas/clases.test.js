// Clases de entrenador: qué se ofrece, cómo se suman los niveles, qué hace cada uno en combate y el reparto de salvajes y entrenadores
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { ofreceMejoras, posibles, efectosDe, textosDe, reglasDe, pasivasDe, revisaClases, alDia, maximo, abierta, proxima } from '../roguelike/lecciones.js';
import { REGLAS } from '../motor/clases.js';
import { TRIBUTOS } from '../interfaz/tributos.js';
import { generarPiso, FLUJOS } from '../roguelike/pisos.js';
import { gruposDe } from '../roguelike/lideres.js';
import { abre, montar, azar, J } from './util.js';
const K = J('roguelike/entrenador.json'), D0 = montar(await abre('umbral')), B0 = Object.values(D0.criaturas)[0], de = id => K.lista.find(m => m.id === id);

// Un catálogo pequeño con criaturas iguales y movimientos a medida: lo que cambie solo puede venir de la clase
const cria = (id, tipos) => ({ ...B0, id, tipos, tipoGolpe: 'normal', evoluciones: [] });
const base = D0.ataques[D0.basico];
const mov = ({ tipo = 'normal', alcance = 'uno', dano = {}, mas = [], precision = 100, categoria = 'fisico' } = {}) => { const d = { ...base.dano, ...dano, power: 60 }, f = { use: [], hit: [], after: [] }; for (const e of mas) f[e.phase].push({ chance: null, target: 'target', ...e }); return { ...base, tipo, alcance, precision, categoria, pp: 20, efectos: [d, ...mas], dano: d, danos: [d], fases: f }; };
const M1 = { golpe: mov(), fuego: mov({ tipo: 'fuego' }), agua: mov({ tipo: 'agua' }), area: mov({ alcance: 'area' }), quema: mov({ mas: [{ effect: 'apply_status', phase: 'hit', status: 'quema', chance: .4 }] }), fijo: mov({ mas: [{ effect: 'apply_status', phase: 'hit', status: 'quema' }] }), hiela: mov({ mas: [{ effect: 'apply_status', phase: 'hit', status: 'congelado' }] }), para: mov({ mas: [{ effect: 'apply_status', phase: 'hit', status: 'paralisis' }] }), sube: mov({ mas: [{ effect: 'modify_stat', phase: 'after', target: 'self', stat: 'attack', stages: 1, chance: .1 }] }), cuesta: mov({ mas: [{ effect: 'modify_stat', phase: 'after', target: 'self', stat: 'attack', stages: -1 }] }), absorbe: mov({ mas: [{ effect: 'drain', phase: 'after', target: 'self', fraction: .5 }] }), malo: mov({ precision: 60 }), lucha: mov({ tipo: 'lucha' }), sol: mov({ dano: { sure_when: { field: 'granizo' } } }) };
const D = { ...D0, combate: { ...D0.combate, varianza: 0, criticoProb: 0 }, ataques: { ...D0.ataques, ...M1 }, criaturas: Object.fromEntries(['normal', 'fuego', 'fantasma', 'volador', 'veneno', 'electrico', 'hielo'].map(t => [t, cria(t, [t])])) };
// Un combate de dos contra dos. ent: { clase: nivel } de tu bando. nada: probabilidad que devuelve el azar
function combate({ ent = {}, tuyas = ['volador', 'volador'], suyas = ['volador', 'volador'], tira = () => .5, vida = 40 } = {}) {
  const M = crearMotor(D, tira), mods = {}, R = reglasDe(K, ent), P = pasivasDe(K, ent); if (Object.keys(P).length) mods['entrenador.pasivas'] = P; if (Object.keys(R).length) mods['entrenador.clases'] = R;
  const pon = (id, m) => M.recarga(M.entrar(M.crear(id, 20, { ataques: Object.keys(M1), mods: m, multVida: vida }))), A = tuyas.map(i => pon(i, mods)), F = suyas.map(i => pon(i, {})), b = M.batalla(A, F);
  return { M, A, F, b, usa: (ataque, x = {}) => M.actuar(b, { lado: 0, hueco: 0, ataque, objetivo: 0, ...x }) };
}
const dano = (ent, ataque, o = {}) => { const c = combate({ ent, ...o }); o.antes?.(c); return c.usa(ataque).golpes[0].dano; };
const veces = (a, b, k, t = '') => assert.ok(Math.abs(a / b - k) < .04, `${t} ${a} / ${b} no es ${k}`);

test('clases: los datos de la base valen y cada una tiene cinco niveles', () => {
  assert.deepEqual(revisaClases(K.lista), []); assert.equal(K.lista.length, 7); for (const m of K.lista) assert.equal(maximo(m), 5, m.id); assert.equal(K.maxClases, 3);
  const usadas = new Set(K.lista.flatMap(m => m.niveles.flatMap(q => q.efectos.map(e => e.rule)))); for (const r of Object.keys(REGLAS).filter(r => r !== 'min_crit' /* solo la usan los mods */)) assert.ok(usadas.has(r), `nadie usa ${r}`);
  for (const m of K.lista) for (const e of m.niveles.flatMap(q => q.efectos)) for (const s of [e.status].flat().filter(Boolean)) assert.ok(D0.estadosAlterados[s], `${m.id}: ${s}`);
});
test('tributos: cada uno tiene su leyenda y un dibujo propio y bien formado', () => {
  for (const m of K.lista) { assert.ok(m.lore && !/[«»"]|\.$/.test(m.lore), m.id); const q = TRIBUTOS[m.icono]; assert.ok(q, m.icono); const F = q[1].split('|'); assert.equal(F.length, 22, m.id); for (const f of F) { assert.equal(f.length, 22, m.id); for (const c of f) assert.ok(c === '.' || q[0][c], `${m.id}: ${c}`); } }
  assert.equal(new Set(K.lista.map(m => m.icono)).size, K.lista.length); const L = structuredClone(K.lista); delete L[0].lore; assert.deepEqual(revisaClases(L), []); L[0].lore = 3; assert.match(revisaClases(L).join(), /agilidad.*lore/);
});
test('clases: los errores de un mod se dicen con su clase y su nivel', () => {
  const con = f => { const L = structuredClone(K.lista); f(L); return revisaClases(L).join('\n'); };
  assert.match(con(L => { L[0].niveles[1].efectos[0].rule = 'nada'; }), /agilidad.*nivel 2.*nada/); assert.match(con(L => { delete L[1].niveles; }), /elemental.*niveles/); assert.match(con(L => { delete L[0].niveles[0].efectos[0].multiply; }), /multiply/); assert.match(con(L => { L[3].color = 'rojo'; }), /area.*color/);
  assert.match(con(L => { L[1].niveles[0].efectos[0].when = { 'move.tipo': 'fuego' }; }), /move\.tipo/); assert.match(con(L => { L[0].niveles[0].efectos[0] = null; }), /nivel 1/); assert.ok(revisaClases(null).length && revisaClases([null]).length);
});
test('clases: como mucho tres distintas, y con las tres solo se ofrece subirlas', () => {
  for (let s = 1; s < 60; s++) {
    const t = {}, r = azar(s); let n = 0; for (;;) { const L = ofreceMejoras(K, t, {}, r); if (!L.length) break; assert.equal(new Set(L).size, L.length); if (n) assert.ok(L.some(m => t[m.id]) || !posibles(K, t, {}).some(m => t[m.id])); const m = L[Math.floor(r() * L.length)]; t[m.id] = (t[m.id] || 0) + 1; n++; assert.ok(Object.keys(t).length <= 3); }
    assert.equal(n, 15); assert.ok(Object.values(t).every(v => v === 5));
  }
});
test('clases: una puede empezar cerrada si un mod lo pide', () => {
  const Q = { ...K, lista: [{ ...K.lista[0], pide: { que: 'combates', n: 5 } }, ...K.lista.slice(1)] }; assert.ok(!abierta(Q.lista[0], {})); assert.equal(proxima(Q, {}).id, Q.lista[0].id); assert.ok(!posibles(Q, {}, {}).includes(Q.lista[0])); assert.ok(posibles(Q, {}, { combates: 5 }).includes(Q.lista[0]));
});
test('clases: un nivel conserva los anteriores y solo sustituye el efecto con el mismo id', () => {
  const m = de('agilidad'), L = efectosDe(m, 5); assert.equal(L.length, 3); assert.equal(L.find(e => e.id === 'primero').multiply, 1.2); assert.equal(L.find(e => e.id === 'viento').rounds, 5); assert.equal(textosDe(m, 5).length, 3); assert.equal(textosDe(m, 2).length, 2);
});
test('clases: una partida guardada con las mejoras de antes devuelve sus elecciones', () => {
  const r = { ent: { aliento: 2, ojo_critico: 1, bufos: 3, clima: 9 } }; assert.equal(alDia(K, r), 7); assert.deepEqual(r.ent, { bufos: 3, clima: 5 }); assert.equal(alDia(K, {}), 0);
  const q = { ent: { agilidad: 1, bufos: 1, clima: 1, area: 2 } }; assert.equal(alDia(K, q), 1); assert.equal(Object.keys(q.ent).length, 3)
});

test('agilidad: pega más solo quien ataca primero en la ronda', () => {
  const n = dano({}, 'golpe'); for (const [nivel, k] of [[1, 1.1], [3, 1.2]]) {
    const c = combate({ ent: { agilidad: nivel } }); c.M.orden(c.b, []); veces(c.usa('golpe').golpes[0].dano, n, k); veces(c.usa('golpe', { hueco: 1 }).golpes[0].dano, n, 1); c.M.orden(c.b, []); veces(c.usa('golpe').golpes[0].dano, n, k, 'ronda nueva');
    c.M.orden(c.b, []); c.usa('golpe', { lado: 1 }); veces(c.usa('golpe').golpes[0].dano, n, 1, 'el rival se adelanta');
  }
});
test('agilidad: viento a favor las primeras rondas, también para quien entra, y un rival paralizado', () => {
  for (const [nivel, rondas] of [[2, 2], [5, 5]]) {
    const c = combate({ ent: { agilidad: nivel } }), con = q => c.M.estados.tiene(q, 'viento_favor'); for (const q of [...c.A, ...c.F]) c.M.llegada(c.b, q); assert.ok(c.A.every(con) && !c.F.some(con)); assert.equal(c.F.filter(q => c.M.estados.tiene(q, 'paralisis')).length, nivel > 3 ? 1 : 0);
    c.M.finRonda(c.b); c.M.entrar(c.A[0]); assert.ok(!con(c.A[0])); c.M.llegada(c.b, c.A[0]); assert.ok(con(c.A[0])); for (let i = 1; i < rondas; i++) { assert.ok(c.A.every(con), `ronda ${i + 1}`); c.M.finRonda(c.b); } assert.ok(!c.A.some(con)); c.M.entrar(c.A[1]); c.M.llegada(c.b, c.A[1]); assert.ok(!con(c.A[1]));
  }
  const e = combate({ ent: { agilidad: 4 }, suyas: ['electrico', 'electrico'] }); e.M.llegada(e.b, e.A[0]); assert.ok(!e.F.some(q => e.M.estados.tiene(q, 'paralisis')), 'los eléctricos no se paralizan');
});
test('elemental: daño por tipo, más suerte con los estados y estados más fuertes', () => {
  const n = dano({}, 'fuego'); veces(dano({ elemental: 1 }, 'fuego'), n, 1.1); veces(dano({ elemental: 4 }, 'fuego'), n, 1.2); assert.equal(dano({ elemental: 4 }, 'golpe'), dano({}, 'golpe'));
  const pone = nivel => { const c = combate({ ent: { elemental: nivel }, tira: () => .5 }); c.usa('quema'); return c.M.estados.tiene(c.F[0], 'quema'); }; assert.ok(!pone(1)); assert.ok(pone(2)); // .4 pasa a .6
  const quita = nivel => { const c = combate({ ent: { elemental: nivel } }); c.usa('fijo'); return c.M.finRonda(c.b).find(e => e.tipo === 'estado').dano; }; veces(quita(3), quita(2), 1.5);
  const pierde = (nivel, ataque, r) => { const c = combate({ ent: { elemental: nivel } }), t = { v: .5 }; c.usa(ataque); const M = crearMotor(D, () => r), b = M.batalla(c.A, c.F); return M.actuar(b, { lado: 1, hueco: 0, ataque: 'golpe', objetivo: 0 }).pierde; };
  assert.equal(pierde(2, 'para', .6), undefined); assert.equal(pierde(3, 'para', .6), 'paralisis'); assert.equal(pierde(3, 'para', .75), undefined); assert.equal(pierde(2, 'hiela', .2), undefined); assert.equal(pierde(3, 'hiela', .2), 'congelado');
  for (const [t, s] of [['fuego', 'quema'], ['veneno', 'veneno'], ['electrico', 'paralisis'], ['hielo', 'congelado']]) { const c = combate({ ent: { elemental: 5 }, tuyas: [t, t], tira: () => .05 }); c.usa('golpe', { lado: 1 }); assert.ok(c.M.estados.tiene(c.F[0], s), t); }
});
test('bufos: subidas seguras y mayores, sin bajadas, y se conservan al retirarse', () => {
  const tras = (nivel, ataque) => { const c = combate({ ent: { bufos: nivel } }); c.usa(ataque); return c.A[0].etapas.atk || 0; };
  assert.equal(tras(0, 'sube'), 0); assert.equal(tras(1, 'sube'), 1); assert.equal(tras(2, 'sube'), 2); assert.equal(tras(5, 'sube'), 3); assert.equal(tras(3, 'cuesta'), -1); assert.equal(tras(4, 'cuesta'), 0);
  for (const [nivel, queda] of [[2, 0], [3, 2]]) { const c = combate({ ent: { bufos: nivel } }); c.usa('sube'); c.M.entrar(c.A[0]); assert.equal(c.A[0].etapas.atk || 0, queda); c.M.entrar(c.M.recarga(c.A[0])); assert.equal(c.A[0].etapas.atk || 0, 0, 'otro combate empieza de cero'); }
});
test('daño en área: da también al otro, los de área pegan más y los estados se pasan', () => {
  const uno = nivel => { const c = combate({ ent: { area: nivel } }), g = c.usa('golpe').golpes; return [g[0].dano, g[1]?.dano ?? 0, c.F[1].vidaMax - c.F[1].vida]; }; const [n, z] = uno(0); assert.equal(z, 0); for (const [nivel, k] of [[1, .05], [3, .1]]) { const [a, b, v] = uno(nivel); assert.equal(a, n); veces(b, n, k); assert.equal(b, v); }
  const a = dano({}, 'area'); veces(dano({ area: 2 }, 'area'), a, 1.25); veces(dano({ area: 5 }, 'area'), a, 1.5); const c = combate({ ent: { area: 5 } }); assert.equal(c.usa('area').golpes.length, 2);
  const pasa = (nivel, r) => { const c = combate({ ent: { area: nivel }, tira: () => r }); c.usa('fijo'); return c.F.map(q => c.M.estados.tiene(q, 'quema')); }; assert.deepEqual(pasa(3, .1), [true, false]); assert.deepEqual(pasa(4, .1), [true, true]); assert.deepEqual(pasa(4, .6), [true, false]);
  const solo = combate({ ent: { area: 5 } }); solo.F[1].vida = 0; assert.equal(solo.usa('golpe').golpes.length, 1);
});
test('chupavidas: roba vida, absorbe más y reparte las curas', () => {
  const cura = nivel => { const c = combate({ ent: { chupavidas: nivel }, vida: 2 }); c.A[0].vida = c.A[1].vida = 10; const g = c.usa('golpe').golpes[0].dano; return [g, c.A[0].vida - 10, c.A[1].vida - 10]; };
  for (const [nivel, k] of [[1, .05], [2, .1]]) { const [g, v, o] = cura(nivel); assert.equal(v, Math.round(g * k)); assert.equal(o, 0); } { const [, v, o] = cura(5); assert.equal(o, Math.round(v / 2)); assert.ok(o > 0); }
  veces(dano({ chupavidas: 3 }, 'absorbe'), dano({}, 'absorbe'), 1.5); assert.deepEqual(reglasDe(K, { chupavidas: 4 }).win_heal.map(e => e.fraction), [.1]);
  const c = combate({ ent: { chupavidas: 5 } }); c.A[1].vida = 10; assert.deepEqual(c.M.comparteCura(c.b, c.A[0], 20), { lado: 0, hueco: 1, valor: 10 }); assert.equal(c.A[1].vida, 20);
});
test('precisión: críticos, puntería y fantasmas', () => {
  const critico = (nivel, r) => !!combate({ ent: { precision: nivel }, tira: () => r }).usa('golpe').golpes[0].critico; assert.ok(!critico(0, .05)); assert.ok(critico(1, .05)); assert.ok(!critico(1, .1)); assert.ok(critico(4, .15)); assert.ok(!critico(4, .2));
  const falla = (nivel, r) => combate({ ent: { precision: nivel }, tira: () => r }).usa('malo').golpes[0].fallo; assert.ok(falla(1, .8)); assert.ok(!falla(2, .8)); assert.ok(falla(2, .95)); assert.ok(!falla(5, .999));
  const f = (nivel, a) => dano({ precision: nivel }, a, { suyas: ['fantasma', 'fantasma'] }); assert.equal(f(2, 'golpe'), 0); assert.ok(f(3, 'golpe') > 0); assert.ok(f(3, 'lucha') > 0);
});
test('clima: sin daño del clima, dura más y potencia lo que se beneficia', () => {
  for (const [nivel, d] of [[0, true], [1, false]]) { const c = combate({ ent: { clima: nivel } }); c.b.campo.granizo = 3; assert.equal(c.M.finRonda(c.b).some(e => e.tipo === 'estado' && e.lado === 0), d); }
  assert.equal(combate({ ent: { clima: 2 } }).M.pasivas.suma(combate({ ent: { clima: 2 } }).A[0], 'field_rounds', 'add', { field: 'aguacero' }), 2);
  const con = campo => ({ antes: c => { c.b.campo[campo] = 3; } }), n = dano({}, 'agua', con('aguacero')); for (const [nivel, k] of [[2, 1], [3, 1.5], [4, 1.75], [5, 2]]) veces(dano({ clima: nivel }, 'agua', con('aguacero')), n, k, `nivel ${nivel}`);
  assert.equal(dano({ clima: 5 }, 'agua'), dano({}, 'agua')); assert.equal(dano({ clima: 5 }, 'golpe', con('aguacero')), dano({}, 'golpe')); const s = dano({}, 'sol', con('granizo')); assert.equal(dano({ clima: 3 }, 'sol', con('granizo')), s); veces(dano({ clima: 4 }, 'sol', con('granizo')), s, 1.75);
});
test('clases: los rivales no se llevan nada', () => {
  const n = combate({}).usa('golpe', { lado: 1 }).golpes[0].dano, c = combate({ ent: Object.fromEntries(K.lista.map(m => [m.id, 5])) }), g = c.usa('golpe', { lado: 1 }).golpes; assert.equal(g.length, 1); assert.equal(g[0].dano, n);
});

test('ritmo: bastantes más entrenadores que salvajes en todas las plantas', () => {
  const R = J('roguelike/partida.json').piso.ritmo, G = J('roguelike/gimnasios.json');
  for (const [flujo] of FLUJOS.entries()) for (const semilla of [11, 402]) {
    const p = generarPiso({ semilla, flujo, criaturas: ['a', 'b', 'c'], barreras: ['rocas', 'sello'], secretos: [.95, .35], guarida: '', peleas: R.entrenadores, hierbas: R.zonasConHierba }), S = p.salas.filter(s => s.tipo === 'entrenador'), Z = p.salas.filter(s => s.tipo === 'zona');
    const salvajes = 1 + Z.filter(s => !s.sinSalvajes && /[hy]/.test(s.mapa.join(''))).length, grupos = gruposDe(G, S.map(s => s.id), 1, azar(semilla)), rivales = 2 + Object.values(grupos).reduce((a, b) => a + b, 0) + Z.reduce((n, s) => n + s.mapa.join('').replace(/[^dg]/g, '').length, 0);
    assert.equal(S.length, R.entrenadores); assert.ok(salvajes <= 2, `${salvajes} salvajes`); assert.ok(rivales >= salvajes * 3, `${rivales} contra ${salvajes}`);
    // las salas de entrenador no se pueden rodear por el camino normal
    for (const s of S) { const ve = new Set(['i']); for (let n = 0; n !== ve.size;) { n = ve.size; for (const e of p.enlaces) if (!e.barrera && !e.secreto && !e.atajo && e.a !== s.id && e.b !== s.id) { if (ve.has(e.a)) ve.add(e.b); if (ve.has(e.b)) ve.add(e.a); } } assert.ok(!ve.has('j'), `${p.flujo}: ${s.id}`); }
  }
});
