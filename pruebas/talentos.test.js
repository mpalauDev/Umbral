// Talentos permanentes de la Fragua, criaturas iniciales por mundo y elección de la segunda criatura
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nivelDe, textoDe, valeTalento, enRama, estado, compra, sumaMods, valorArbol, reinicia, alDia, pasivas, pasivasDe } from '../roguelike/talentos.js';
import { ANCHO, sitios } from '../refugio/arbol.js';
import { GANCHOS, REACCIONA, ACCIONES } from '../motor/habilidades.js';
import { revisaCondicion } from '../motor/condiciones.js';
import { crearMotor } from '../motor/motor.js';
import { abierta, elegidas, mundoDe, pisado, todas } from '../roguelike/iniciales.js';
import { modsEntrenador } from '../roguelike/lecciones.js';
import { Crecer } from '../roguelike/crecer.js';
import { encuentro } from '../roguelike/equilibrio.js';
import { validaJuego } from '../contenido/validador.js';
import { abre, montar, resto, J } from './util.js';
import { partida } from './partida-util.js';
const K = J('roguelike/talentos.json'), E = J('roguelike/entrenador.json'), p = await abre('umbral'), plantas = J('roguelike/plantas.json').lista, D = montar(p, undefined, { ...resto(), plantas }), T = id => K.lista.find(t => t.id === id);

// Compra todo lo que se pueda, sin cambiar una cima por otra
const compraTodo = meta => { for (let hay = true; hay;) { hay = false; for (const t of K.lista) while (!estado(K, meta.talentos, t, meta).cambia && compra(K, meta, t.id)) hay = true; } };
const FIN = { mundo_1: { fin: 'x' }, mundo_2: { fin: 'x' } };

test('árbol: datos completos y sin huecos', () => {
  assert.equal(new Set(K.lista.map(t => t.id)).size, K.lista.length); assert.equal(new Set(K.lista.map(t => t.nombre)).size, K.lista.length); assert.equal(new Set(K.lista.map(t => [t.rama, t.x, t.y].join())).size, K.lista.length, 'dos en el mismo sitio');
  for (const r of K.ramas) { const L = K.lista.filter(t => t.rama === r.id); assert.ok(L.length >= 20); assert.equal(L.filter(t => !t.tras).length, 1, 'una sola raíz'); assert.equal(L.filter(t => t.cima).length, 3); assert.ok(L.filter(t => t.tras?.length > 1).length >= 5, 'los caminos se cruzan'); }
  // Todo efecto que se consulta por su nombre lo tiene que leer alguien
  const codigo = ['nucleo/game.js', 'combate/battle.js', ...['mazmorra', 'encuentros', 'gimnasios', 'farol', 'crecer', 'eleccion', 'entrenador', 'heroe', 'zona'].map(f => `roguelike/${f}.js`)].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n'), leido = e => E.lista.some(m => m.efecto === e) || codigo.includes(`talento('${e}')`) || codigo.includes(`T('${e}')`);
  for (const t of K.lista) {
    const max = t.costes.length; assert.ok(t.icono && t.x >= 0 && t.x < 7 && t.y >= 0, t.id); assert.ok(t.efecto || t.da || t.pasivas || t.mundo, t.id); for (const e of [t.efecto, ...Object.keys(t.da ?? {})].filter(Boolean)) assert.ok(leido(e), `${t.id}: nadie lee ${e}`);
    if (t.valores) assert.equal(t.valores.length, max, t.id); if (t.textos) assert.equal(t.textos.length, max, t.id); for (const id of t.tras ?? []) { const p = T(id); assert.ok(p && p.rama === t.rama && p.y < t.y, `${t.id} tras ${id}`); }
    for (let n = 1; n <= max; n++) { assert.ok(!/undefined|NaN|\{v\}/.test(textoDe(t, n)), t.id); if (n > 1) assert.ok(t.costes[n - 1] > t.costes[n - 2] && t.valores[n - 1] > t.valores[n - 2], t.id); for (const p of pasivasDe(t, n, ['quema'])) { assert.deepEqual(revisaCondicion(p.when), [], t.id); assert.ok(p.hook in GANCHOS, t.id); for (const k of GANCHOS[p.hook]) assert.ok(p[k] !== undefined, `${t.id}: falta ${k}`); if (REACCIONA.includes(p.hook)) assert.ok(ACCIONES.some(k => p[k] !== undefined), t.id); for (const k of ['multiply', 'chance', 'fraction', 'heal_fraction']) if (k in p) assert.ok(p[k] > 0 && p[k] < 2, `${t.id}: ${k}`); if (p.status) assert.ok(D.estadosAlterados[p.status], t.id); } }
  }
});
test('árbol: se llega a todo por algún camino, y solo cabe una cima por rama', () => {
  const meta = { ceniza: 1e6, mundos: FIN }; compraTodo(meta); for (const t of K.lista.filter(t => !t.cima)) assert.equal(estado(K, meta.talentos, t, meta).coste, null, t.id); for (const r of K.ramas) assert.equal(K.lista.filter(t => t.cima && t.rama === r.id && nivelDe(meta.talentos, t)).length, 1);
  assert.equal(1e6 - meta.ceniza, valorArbol(K, meta.talentos)); const antes = meta.ceniza, otra = K.lista.find(t => t.cima && t.rama === 'brasa' && !nivelDe(meta.talentos, t)), q = estado(K, meta.talentos, otra, meta); assert.ok(q.cambia); assert.equal(q.coste, 0); assert.ok(compra(K, meta, otra.id)); assert.equal(meta.ceniza, antes); assert.equal(nivelDe(meta.talentos, q.cambia), 0);
  assert.ok(reinicia(K, meta) > 0); assert.equal(meta.ceniza, 1e6); assert.deepEqual(meta.talentos, {});
});
test('árbol: comprar cobra lo justo y respeta la ceniza y los caminos', () => {
  const t = T('colmillo'), meta = { ceniza: t.costes[0] + t.costes[1] - 1 }; assert.equal(valeTalento(K, meta.talentos, 'ataque'), 0); assert.ok(!compra(K, meta, 'instinto'), 'antes hace falta la raíz'); assert.ok(!compra(K, meta, 'no_existe'));
  assert.ok(compra(K, meta, 'colmillo')); assert.equal(meta.ceniza, t.costes[1] - 1); assert.equal(valeTalento(K, meta.talentos, 'ataque'), t.valores[0]); assert.ok(!compra(K, meta, 'colmillo'), 'falta una de ceniza'); assert.equal(nivelDe(meta.talentos, t), 1);
  assert.equal(enRama(K, meta.talentos, 'brasa'), 1); assert.equal(estado(K, meta.talentos, T('instinto')).faltan, 0); assert.equal(estado(K, meta.talentos, T('segundo_aire')).faltan, 1, 'cada rama tiene su raíz');
  const dos = T('sangre_fria'); for (const id of dos.tras) assert.equal(estado(K, { [id]: 1 }, dos).faltan, 0, 'basta con uno de los dos caminos'); assert.ok(!compra(K, { ceniza: 1e4, talentos: { mapa: 1 } }, 'bajada_2'), 'pide terminar el primer mundo'); assert.ok(compra(K, { ceniza: 1e4, talentos: { mapa: 1 }, mundos: FIN }, 'bajada_2'));
});
test('árbol: las mejoras de un nivel de antes se conservan', () => {
  const meta = { ceniza: 5, buy: ['farol_extra', 'bajada_2', 'otra_cosa'], talentos: { colmillo: 2 } }; assert.ok(alDia(K, meta)); assert.deepEqual(meta.talentos, { colmillo: 2, farol_extra: 1, bajada_2: 1 }); assert.deepEqual(meta.buy, ['otra_cosa']); assert.ok(!alDia(K, meta)); assert.equal(valeTalento(K, meta.talentos, 'bolas_salida'), 2); assert.ok(!alDia(K, {}));
});
test('árbol: una partida guardada rara no rompe nada', () => { for (const v of [undefined, null, {}, { colmillo: 'x' }, { colmillo: -3 }]) assert.equal(valeTalento(K, v, 'ataque'), 0); assert.equal(valeTalento(K, { colmillo: 99 }, 'ataque'), T('colmillo').valores.at(-1)); assert.equal(pasivas(K, { nada: 1 }), null); });
test('árbol: el motor recibe lo de la partida y lo permanente sumado', () => {
  assert.deepEqual(sumaMods({}, K, {}, E.combate), {}); const m = sumaMods(modsEntrenador(E, { ojo_critico: 2 }), K, { instinto: 1, letal: 1, pellejo: 3, colmillo: 5 }, E.combate);
  assert.ok(Math.abs(m['entrenador.critico'] - (.2 + (T('instinto').valores[0] + T('letal').da.critico) / 100)) < 1e-9); assert.equal(m['entrenador.aguante'], T('pellejo').valores[2] / 100); assert.ok(!('entrenador.ataque' in m));
});
test('árbol: las pasivas funcionan en combate, y solo en tu equipo', () => {
  const M = crearMotor(D, () => .5), [a, b] = D.reparto.iniciales, campo = M.batalla([], []).campo, con = (ids, x = {}) => M.crear(a, 60, { mods: { 'entrenador.pasivas': pasivas(K, Object.fromEntries(ids.map(i => [i, 3])), D.estadosAlterados) }, ...x }), rival = (x = {}) => M.crear(b, 60, x), id = D.criaturas[a].ataques.find(i => D.ataques[i].dano), da = (x, y) => M.dano(x, y, id, campo, { azar: false }), base = da(con([]), rival()), sube = (n, t) => assert.ok(Math.abs(n / base - t) < .06, `${n} frente a ${base}, y se esperaba x${t}`);
  sube(da(con(['primer_golpe']), rival()), 1.12); const herido = rival(); herido.vida = Math.round(herido.vidaMax * .2); herido.gastado = { tocado: 1 }; sube(da(con(['primer_golpe']), herido), 1); sube(da(con(['sangre_fria']), herido), 1.15);
  const quema = rival(); quema.estados = { quema: { rondas: 2, paso: 0 } }; sube(da(con(['ensanamiento']), quema), 1.12); sube(da(con(['ensanamiento']), rival()), 1); sube(da(con(['duelista']), rival({ entrenador: true })), 1.075); sube(da(con(['duelista']), rival()), 1); sube(da(con(['cristal']), rival()), 1.15);
  const yo = M.crear(b, 60, { mods: con(['muralla']).mods }); sube(da(con([]), yo), .89); const v = con(['savia']); v.vida = 1; M.nucleo.finRonda([v], [rival()], campo); assert.ok(v.vida > 1);
  const k = con(['imparable']), z = rival(); z.vida = 1; k.vida = Math.round(k.vidaMax / 2); const p0 = k.vida; M.nucleo.actuar(k, z, id, campo); assert.equal(z.vida, 0); assert.ok(k.vida > p0 && k.etapas.atk === 1 && k.etapas.vel === 1);
});

test('talentos: la vida y el ataque de más llegan a tus criaturas', () => {
  const g = partida(D, { pareja: [D.reparto.iniciales[0]] }); Object.assign(g, { mecha: () => 0, meta: { talentos: { corazon: 5, colmillo: 5 } }, talento(e) { return valeTalento(K, this.meta.talentos, e); }, crecida: Crecer.crecida });
  assert.deepEqual(g.crecida(), { multVida: 1.1, multAtaque: 1.075 }); g.run.bonus = { salud: .5 }; assert.ok(Math.abs(g.crecida().multVida - 1.65) < 1e-9);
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

test('árbol dibujado: todas caben, ninguna se monta sobre otra y cada una queda por encima de las que la abren', () => {
  for (const suelta of [false, true]) { const P = sitios(K, suelta); for (const t of K.lista) { const [x, y] = P[t.id]; assert.ok(x > 40 && x < ANCHO - 40 && y > 70 && y < 520, t.id); for (const id of t.tras ?? []) assert.ok(P[id][1] > y + 8, `${t.id} tras ${id}`); for (const q of K.lista) if (q.id < t.id) assert.ok(Math.hypot(P[q.id][0] - x, P[q.id][1] - y) > 44, `${t.id} y ${q.id}`); } }
});
