// Reglas de la partida: mechas, barreras, cofres y que cada piso generado se pueda terminar sin llaves ni habilidades
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prendidas, nivelReal, valorDe, textoDe, ofrece } from '../roguelike/mechas.js';
import { ponMarca, sorteaMarca, lazosDe, modsDe, riesgoDe, augura, falta, sale, eligeLance } from '../roguelike/lances.js';
import { monta } from '../contenido/proyeccion.js';
import { validaJuego } from '../contenido/validador.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const K = lee('roguelike/poderes.json'), P = lee('roguelike/plantas.json'), W = lee('roguelike/mundos.json').lista, Q = lee('roguelike/partida.json').piso, M = lee('roguelike/mejoras.json');
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;

test('mechas: cada una tiene llama, icono y un valor por nivel, más el de la llama prendida', () => {
  for (const m of K.lista) { assert.ok(K.llamas[m.llama], m.id); assert.ok(m.icono, m.id); assert.equal(m.valores.length, K.max + 1, m.id); for (let n = 1; n <= K.max + 1; n++) assert.ok(!/undefined|\{v\}/.test(textoDe(m, n)), m.id); }
  assert.equal(new Set(K.lista.map(m => m.efecto)).size, K.lista.length, 'dos mechas con el mismo efecto');
});
test('mechas: dos de la misma llama la prenden y suben un nivel; una sola, no', () => {
  const [a, b] = K.lista.filter(m => m.llama === K.lista[0].llama), una = { [a.id]: 1 }, dos = { [a.id]: 1, [b.id]: 1 };
  assert.deepEqual(prendidas(K, una), []); assert.equal(nivelReal(K, una, a), 1); assert.deepEqual(prendidas(K, dos), [a.llama]); assert.equal(nivelReal(K, dos, a), 2); assert.equal(valorDe(K, dos, a.efecto), a.valores[1]); assert.equal(valorDe(K, {}, a.efecto), 0);
});
test('mechas: se ofrecen distintas, nunca una al máximo, y sin repetir al barajar si hay de sobra', () => {
  const llena = K.lista[0], tengo = { [llena.id]: K.max };
  for (let s = 1; s < 60; s++) { const L = ofrece(K, tengo, 3, azar(s)), O = ofrece(K, tengo, 3, azar(s + 99), L.map(m => m.id)); assert.equal(new Set(L).size, 3); assert.ok(!L.includes(llena)); assert.ok(O.every(m => !L.includes(m))); assert.ok(L.some(m => m.llama === llena.llama)); }
  assert.equal(ofrece(K, Object.fromEntries(K.lista.map(m => [m.id, K.max])), 3, azar(1)).length, 0);
});
test('plantas: mundo, estilo y barreras existen', () => {
  for (const p of P.lista) { assert.ok(W[p.mundo - 1], p.nombre); lee(`escenario/estilos/${p.estilo}.json`); for (const b of p.barreras) assert.ok(['rocas', 'zarzas', 'sello', 'cerradura'].includes(b), b); }
  for (const p of lee('roguelike/talentos.json').lista) if (p.mundo) assert.ok(P.lista.some(q => q.mundo === p.mundo), p.id);
});
test('cofres y secretos: siempre hay algo dentro y algún sorteo posible', () => {
  const C = Object.entries(Q.cofres).filter(([k]) => k !== 'nota'); for (const [k, c] of C) assert.ok(c.reliquia || c.mecha, k); assert.ok(C.some(([, c]) => c.peso > 0)); assert.ok(Q.cofres.madera && Q.cofres.dorado);
});
test('pisos: del principio al jefe, y a la tienda y el altar, sin abrir ninguna barrera ni encontrar un secreto', () => {
  for (const [i, f] of FLUJOS.entries()) for (const semilla of [3, 71]) {
    const p = generarPiso({ semilla, flujo: i, barreras: ['zarzas', 'sello'], criaturas: ['a', 'b', 'c', 'd'], secretos: [.9, .35] }), ve = new Set([p.inicio]);
    // un atajo solo se abre desde su lado, así que para llegar no cuenta
    for (let n = 0; n !== ve.size;) { n = ve.size; for (const e of p.enlaces) { if (e.barrera || e.secreto || e.atajo) continue; if (ve.has(e.a)) ve.add(e.b); if (ve.has(e.b)) ve.add(e.a); } }
    for (const t of ['jefe', 'tienda', 'altar', 'hoguera', 'capitan', 'encuentro']) assert.ok(p.salas.some(s => s.tipo === t && ve.has(s.id)), `${f.nombre}: no se llega a ${t}`);
    const v = p.salas.find(s => s.tipo === 'boveda'), L = p.enlaces.filter(e => e.a === v.id || e.b === v.id); assert.ok(L.length === 1 && L[0].barrera === 'cerradura', `${f.nombre}: la cámara sellada debe tener una sola puerta, con cerradura`);
  }
});

const lee2 = n => lee(`roguelike/${n}.json`), MA = lee2('marcas'), LZ = lee2('lazos'), RG = lee2('riesgos'), EN = lee2('encuentros');
test('mundos: cada planta tiene nombre, y las inscripciones están en una planta que existe', () => {
  for (const [i, m] of W.entries()) { const n = P.lista.filter(p => p.mundo === i + 1).length; assert.equal(m.plantas.length, n, m.id); assert.equal(m.id, `mundo_${i + 1}`); assert.ok(m.historia.length && m.desenlace.length); for (const v of m.voces) assert.ok(v.planta >= 1 && v.planta <= n && v.titulo && v.texto, v.titulo); }
});
test('marcas: suben lo que dicen y la vida empieza llena; sin marca no cambia nada', () => {
  for (const m of MA.lista) { const c = ponMarca(MA, { vidaMax: 100, vida: 100, atk: 10, def: 10, defBase: 10, ate: 10, dfe: 10, vel: 10, base: { atk: 10, def: 10, ate: 10, dfe: 10, vel: 10 } }, m.id); assert.equal(c.marca, m.id); assert.equal(c.vida, c.vidaMax); for (const [k, v] of Object.entries(m.mult)) { assert.ok(Math.abs(c[k] - (k === 'vidaMax' ? 100 : 10) * v) < 1e-9, m.id + k); if (k !== 'vidaMax') assert.equal(c.base[k], c[k]); } assert.equal(c.defBase, c.def); }
  assert.equal(ponMarca(MA, { a: 1 }, 'no_existe').marca, undefined); for (let s = 1; s < 30; s++) assert.notEqual(sorteaMarca(MA, azar(s), 'feroz'), 'feroz');
});
test('lazos: por tipo repetido, o por llevar cuatro sin repetir ninguno', () => {
  const T = (...L) => L.map(t => ({ tipos: t.split('+') })); assert.deepEqual(lazosDe(LZ, T('agua', 'fuego')), []); assert.deepEqual(lazosDe(LZ, T('agua', 'agua+hielo')), [{ tipo: 'agua', n: 2, valor: LZ.porTipo[2] }]);
  const v = lazosDe(LZ, T('agua', 'fuego', 'planta', 'roca')); assert.ok(v.length === 1 && v[0].variado); assert.deepEqual(modsDe(v), { 'lazo.*': LZ.variado.valor / 100 }); assert.equal(lazosDe(LZ, T(...Array(9).fill('agua')))[0].valor, LZ.porTipo.at(-1));
});
test('riesgos: las sombras se acumulan, el augurio se suma y nunca se ofrece uno repetido', () => {
  const S = RG.sombras.lista; assert.equal(riesgoDe(RG, {}, 'ceniza'), 0); assert.equal(riesgoDe(RG, { sombra: S.length }, 'ceniza'), S.reduce((s, q) => s + (q.efectos.ceniza || 0), 0)); assert.equal(riesgoDe(RG, { augurio: 'marea_de_ceniza', sombra: 1 }, 'ceniza'), 75);
  for (let s = 1; s < 30; s++) { const L = augura(RG, azar(s), ['estampida']); assert.equal(new Set(L.map(a => a.id)).size, RG.augurios.cuantos); assert.ok(L.every(a => a.id !== 'estampida')); }
});
test('encuentros: todo lo que piden y dan se conoce, siempre se puede hacer algo gratis y no se repiten hasta agotarlos', () => {
  const PIDE = ['ceniza', 'llaves', 'bolas', 'mecha', 'equipo'], DA = ['ceniza', 'llaves', 'bolas', 'objeto', 'reliquia', 'mecha', 'cura', 'dano', 'mapa', 'oscura', 'huevo', 'nivel', 'marca', 'trueque', 'despide', 'curaElegida', 'danoElegida'], ELIGE = ['nivel', 'marca', 'trueque', 'despide', 'curaElegida', 'danoElegida'];
  for (const e of EN.lista) { assert.ok(e.opciones.some(o => !o.pide), e.id); for (const o of e.opciones) { assert.ok(o.texto && o.dice && (o.da || o.azar), e.id); for (const k in o.pide) assert.ok(PIDE.includes(k), k); for (const d of o.azar ? o.azar.map(a => a.da) : [o.da]) for (const k in d) { assert.ok(DA.includes(k), k); if (ELIGE.includes(k)) assert.ok(o.elige, `${e.id}: "${k}" necesita elegir criatura`); } } }
  assert.equal(falta({ ceniza: 5 }, { ceniza: 5 }), ''); assert.ok(falta({ ceniza: 6 }, { ceniza: 5 })); const v = []; const libres = EN.lista.filter(e => !e.region); for (let i = 0; i < libres.length; i++) v.push(eligeLance(EN, azar(i + 3), v)); assert.equal(new Set(v).size, libres.length); assert.ok(v.every(id => libres.some(e => e.id === id))); assert.equal(sale([{ peso: 0 }, { peso: 1, a: 1 }], () => .5).a, 1);
});
test('mods: cambian el jefe fijo de una planta y los textos de un mundo, y se escapan', () => {
  const D = monta({ criaturas: { x: { num: 7, rareza: 'comun', previa: '' } } }, { zone_bosses: { planta_2: 'x' }, worlds: { mundo_1: { name: 'A<b>', rooms: { shop: 'T' } } } }, { ajustes: {}, partida: { partidaDemo: { jefes: {} } }, equipos: { lista: {} }, plantas: P.lista, mundos: W });
  assert.deepEqual(D.plantas.find(p => p.id === 'planta_2').jefes, [7]); assert.equal(D.mundos[0].nombre, 'A&#60;b&#62;'); assert.equal(D.mundos[0].salas.tienda, 'T'); assert.equal(D.mundos[0].salas.hoguera, W[0].salas.hoguera); assert.deepEqual(D.mundos[1], W[1]);
  assert.ok(validaJuego({ worlds: { mundo_1: { story: 'suelto' } } }, { creatures: [] }).length); assert.ok(validaJuego({ zone_bosses: { planta_2: 'nadie' } }, { creatures: [] }).length); assert.equal(validaJuego({ worlds: { mundo_1: { story: ['bien'] } }, zone_bosses: { planta_2: null } }, { creatures: [] }).length, 0);
});
