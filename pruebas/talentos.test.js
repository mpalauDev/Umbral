// Talentos permanentes de la Fragua, criaturas iniciales por mundo y elección de la segunda criatura
import test from 'node:test';
import assert from 'node:assert/strict';
import { nivelDe, textoDe, valeTalento, enRama, estado, compra, sumaMods } from '../roguelike/talentos.js';
import { abierta, elegidas, mundoDe, pisado, todas } from '../roguelike/iniciales.js';
import { modsEntrenador } from '../roguelike/lecciones.js';
import { Crecer } from '../roguelike/crecer.js';
import { encuentro } from '../roguelike/equilibrio.js';
import { validaJuego } from '../contenido/validador.js';
import { abre, montar, resto, J } from './util.js';
import { partida } from './partida-util.js';
const K = J('roguelike/talentos.json'), E = J('roguelike/entrenador.json'), p = await abre('umbral'), plantas = J('roguelike/plantas.json').lista, D = montar(p, undefined, { ...resto(), plantas }), T = id => K.lista.find(t => t.id === id);

test('talentos: datos completos y cada rama se puede comprar entera', () => {
  assert.equal(new Set(K.lista.map(t => t.id)).size, K.lista.length); assert.equal(new Set(K.lista.map(t => t.efecto)).size, K.lista.length);
  for (const t of K.lista) { assert.equal(t.valores.length, t.costes.length, t.id); assert.ok(K.ramas.some(r => r.id === t.rama), t.id); assert.ok(t.icono, t.id); for (let n = 1; n <= t.valores.length; n++) { assert.ok(!/undefined|\{v\}/.test(textoDe(t, n)), t.id); if (n > 1) assert.ok(t.costes[n - 1] > t.costes[n - 2] && t.valores[n - 1] > t.valores[n - 2], t.id); } }
  // Los efectos que no lee nadie más que esta lista son estos seis; el resto tiene que existir en entrenador.json
  for (const t of K.lista) assert.ok(['ataque', 'vida', 'ceniza', 'llama', 'corazones', 'sigilo'].includes(t.efecto) || E.lista.some(m => m.efecto === t.efecto), t.efecto);
  const meta = { ceniza: 1e6 }; let n = 0; while (K.lista.some(t => compra(K, meta, t.id))) n++; assert.ok(n > 0); for (const t of K.lista) assert.equal(estado(K, meta.talentos, t).coste, null, t.id);
  assert.equal(1e6 - meta.ceniza, K.lista.flatMap(t => t.costes).reduce((a, b) => a + b, 0));
});
test('talentos: comprar cobra lo justo y respeta la ceniza y lo que pide la rama', () => {
  const t = T('colmillo'), meta = { ceniza: t.costes[0] + t.costes[1] - 1 }; assert.equal(valeTalento(K, meta.talentos, 'ataque'), 0); assert.ok(!compra(K, meta, 'instinto'), 'pide un nivel en su rama'); assert.ok(!compra(K, meta, 'no_existe'));
  assert.ok(compra(K, meta, 'colmillo')); assert.equal(meta.ceniza, t.costes[1] - 1); assert.equal(valeTalento(K, meta.talentos, 'ataque'), t.valores[0]); assert.ok(!compra(K, meta, 'colmillo'), 'falta una de ceniza'); assert.equal(nivelDe(meta.talentos, t), 1);
  assert.equal(enRama(K, meta.talentos, 'brasa'), 1); assert.equal(estado(K, meta.talentos, T('instinto')).faltan, 0); assert.equal(estado(K, meta.talentos, T('segundo_aire')).faltan, 1, 'cada rama cuenta lo suyo');
});
test('talentos: una partida guardada rara no rompe nada', () => { for (const v of [undefined, null, {}, { colmillo: 'x' }, { colmillo: -3 }]) assert.equal(valeTalento(K, v, 'ataque'), 0); assert.equal(valeTalento(K, { colmillo: 99 }, 'ataque'), T('colmillo').valores.at(-1)); });
test('talentos: el motor recibe lo de la partida y lo permanente sumado', () => {
  assert.deepEqual(sumaMods({}, K, {}, E.combate), {}); const m = sumaMods(modsEntrenador(E, { ojo_critico: 2 }), K, { instinto: 1, pellejo: 3, colmillo: 5 }, E.combate);
  assert.ok(Math.abs(m['entrenador.critico'] - (.2 + T('instinto').valores[0] / 100)) < 1e-9); assert.equal(m['entrenador.aguante'], T('pellejo').valores[2] / 100); assert.ok(!('entrenador.ataque' in m));
});

test('talentos: la vida y el ataque de más llegan a tus criaturas', () => {
  const g = partida(D, { pareja: [D.reparto.iniciales[0]] }); Object.assign(g, { mecha: () => 0, meta: { talentos: { corazon: 5, colmillo: 5 } }, talento(e) { return valeTalento(K, this.meta.talentos, e); }, crecida: Crecer.crecida });
  assert.deepEqual(g.crecida(), { multVida: 1.2, multAtaque: 1.15 }); g.run.bonus = { salud: .5 }; assert.ok(Math.abs(g.crecida().multVida - 1.8) < 1e-9);
});

test('iniciales: al empezar solo las tres de siempre, y otras tres al pisar el segundo mundo', () => {
  const R = D.reparto, meta = {}; assert.equal(R.iniciales.length, 3); assert.deepEqual(Object.keys(R.luego), ['mundo_2']); assert.equal(R.luego.mundo_2.length, 3); assert.equal(new Set(todas(D)).size, 6);
  assert.deepEqual(todas(D).filter(i => abierta(D, meta, i)), R.iniciales); assert.equal(mundoDe(D, R.iniciales[0]), null); assert.equal(mundoDe(D, R.luego.mundo_2[0]), 'mundo_2');
  const M = { mundos: { mundo_1: { fin: 'x' } } }; assert.ok(!abierta(D, M, R.luego.mundo_2[0]), 'terminar el primero no basta'); M.mundos.mundo_2 = {}; assert.ok(todas(D).every(i => abierta(D, M, i)));
  for (const i of todas(D)) assert.ok(D.partidaDemo.starters[i].primera.length, i);
});
test('iniciales: cuenta quien ya había llegado al segundo mundo antes de este cambio', () => { const n = plantas.findIndex(q => q.mundo === 2); assert.ok(!pisado(D, { marca: { planta: n } }, 'mundo_2')); assert.ok(pisado(D, { marca: { planta: n + 1 } }, 'mundo_2')); });
test('iniciales: se baja con una por jugador, y no vale una cerrada', () => {
  const [a, b, c] = D.reparto.iniciales, z = D.reparto.luego.mundo_2[0]; assert.deepEqual(elegidas(D, { starters: [c, b] }, 1), [c], 'se queda la primera de las dos de antes'); assert.deepEqual(elegidas(D, { starters: [c] }, 2), [c, a]);
  assert.deepEqual(elegidas(D, { starters: [z, 'nadie', b] }, 1), [b]); assert.deepEqual(elegidas(D, { starters: [z], mundos: { mundo_2: {} } }, 1), [z]); assert.equal(elegidas(D, {}, 1).length, 1);
});
test('iniciales: game.json mal escrito se avisa y las repetidas no salen dos veces', () => {
  const mal = v => validaJuego({ later_starters: v }, p.tablas).filter(a => a.nivel === 'error').length; assert.equal(mal({ mundo_2: [D.reparto.iniciales[0]] }), 0); for (const v of [[], 'x', { otro: [] }, { mundo_2: 'x' }, { mundo_2: ['nadie'] }]) assert.ok(mal(v), JSON.stringify(v));
  const q = structuredClone(p); q.juego.later_starters.mundo_2[0] = q.juego.starters[0]; const X = montar(q, undefined, { ...resto(), plantas }); assert.equal(X.reparto.luego.mundo_2.length, 2);
  delete q.juego.later_starters; assert.deepEqual(montar(q, undefined, { ...resto(), plantas }).reparto.luego, {});
});
test('primera sala con una sola criatura: tres distintas para elegir, ninguna de su familia', () => {
  for (const id of todas(D)) for (let s = 1; s < 15; s++) { const g = partida(D, { pareja: [id], semilla: s }), L = encuentro(g, { prof: 1, criaturas: [1, 2] }, { cuantos: 3 }), F = L.map(c => g.prog.base(c.id)); assert.equal(new Set(F).size, 3); assert.ok(!F.includes(g.prog.base(id))); assert.ok(L.every(c => c.nivel === 1 && c.vida > 0)); }
});
