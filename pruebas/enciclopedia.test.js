// La enciclopedia lo enseña todo: cada fila de cada JSON del juego sale en alguna sección, sin textos a medias
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, resto, J } from './util.js';
import { enciclopedia, busca } from '../contenido/enciclopedia.js';
import { SISTEMAS } from '../contenido/sistemas.js';
import { premios } from '../roguelike/cofres.js';
import { PERSONAJES } from '../roguelike/personajes.js';
const Q = Object.fromEntries(Object.entries(SISTEMAS).map(([k, f]) => [k, J(f + '.json')])), fichas = J('entrenadores/fichas.json'), { partida, equipos, mejoras, objetos, plantas, mundos, dones, ...otros } = Q;
const D = montar(await abre('umbral'), undefined, { ...resto(), ...otros, plantas: plantas.lista, mundos: mundos.lista, dones: dones.lista, reglasObjetos: objetos, progreso: J('criaturas/progreso.json') });
const con = x => enciclopedia(D, { reliquias: mejoras.reliquias.lista, premios, personajes: PERSONAJES, fichas, ...x }), S = con(), F = id => S.find(s => s.id === id).filas, ids = (...L) => new Set(L.flatMap(F).map(f => f.id));
// Cada sistema que puede cambiar un mod: las filas que tienen que verse y dónde. null: solo reglas y números, sin nada que se consiga
const DE = {
  partida: [[...partida.piso.botin.lista, ...partida.piso.premios.lista], 'botin'], plantas: [plantas.lista, 'plantas'], mundos: null, gimnasios: [Q.gimnasios.lideres.lista, 'medallas'], regiones: [Q.regiones.lista, 'regiones'], dones: [dones.lista, 'claves'], entrenador: [Q.entrenador.lista, 'clases'], talentos: [Q.talentos.lista, 'talentos'], mejoras: [mejoras.reliquias.lista, 'reliquias'], poderes: [Q.poderes.lista, 'mechas'],
  objetos: null, discos: null, claves: [Q.claves.lista, 'mecanicas'], bazar: [Q.bazar.lista, ...Q.bazar.secciones.map(s => 'bazar_' + s.id)], misiones: [Q.misiones.lista, 'misiones'], encuentros: [Q.encuentros.lista, 'encuentros'], trueques: [Q.trueques.lista, 'trueques'], marcas: [Q.marcas.lista, 'marcas'], lazos: null, riesgos: [Q.riesgos.augurios.lista, 'augurios'], linaje: [Q.linaje.desafios, 'linaje'], equipos: [Object.keys(equipos.lista).map(id => ({ id })), 'rivales'], torre: [Q.torre.pisos, 'torre']
};
// Lo de una región que aún no se ha abierto no se cuenta: ni sus plantas, ni sus líderes, ni lo que dan, ni sus rivales
const CERRADAS = J('roguelike/regiones.json').lista.filter(r => r.misterio), SUYAS = new Set(J('roguelike/plantas.json').lista.filter((p, i, L) => CERRADAS.some(r => r.desde && i >= L.findIndex(q => q.id === r.desde) && i <= L.findIndex(q => q.id === r.hasta))).map(p => p.id).concat(Object.entries(J('entrenadores/equipos.json').lista).filter(([, q]) => CERRADAS.some(r => r.id === q.region)).map(([id]) => id)));
const cerrado = f => SUYAS.has(f.planta ?? f.id) || CERRADAS.some(r => r.id === f.region);
test('enciclopedia: no falta ninguna fila de ningún sistema', () => {
  assert.deepEqual(Object.keys(SISTEMAS).filter(k => !(k in DE)), [], 'un sistema nuevo necesita su sección en contenido/enciclopedia.js y su línea aquí');
  for (const [k, d] of Object.entries(DE)) if (d) { const V = ids(...d.slice(1)); assert.deepEqual(d[0].map(f => f.id).filter(id => !V.has(id)), d[0].filter(cerrado).map(f => f.id), k); }
  assert.equal(F('cofres').length, premios.length); assert.equal(F('personajes').length, PERSONAJES.length); assert.equal(F('sombras').length, Q.riesgos.sombras.lista.length); assert.ok(F('bazar_discos').length > 0);
});
test('enciclopedia: ni falta nada del catálogo', () => {
  const V = ids('mochila', 'equipables', 'bolas'); assert.deepEqual(J('paquetes/umbral/items.json').items.map(o => o.id).filter(id => !V.has(id)), ['piedra_evolucion'], 'la única que falta es la que ya no pide ninguna criatura');
  for (const [s, k] of [['movimientos', 'ataques'], ['habilidades', 'habilidades'], ['estados', 'estadosAlterados'], ['naturalezas', 'naturalezas'], ['tipos', 'tipos']]) assert.equal(F(s).length, Object.keys(D[k]).length, s); assert.equal(F('criaturas').length, Object.keys(D.criaturas).length + D.formas.length);
});
test('enciclopedia: cada fila tiene nombre, sin repetir id ni dejar huecos en los textos', () => {
  assert.equal(new Set(S.map(s => s.id)).size, S.length);
  for (const s of S) { assert.equal(new Set(s.filas.map(f => f.id)).size, s.filas.length, s.id); for (const f of s.filas) { assert.ok(f.nombre && f.icono, `${s.id}.${f.id}`); const t = [f.nombre, f.texto, f.marca, f.clase, ...f.datos.flat(), ...(f.pasos ?? [])].join(' | '); assert.ok(!/undefined|null|NaN|\[object|\{\w+\}/.test(t), `${s.id}.${f.id}: ${t}`); } }
});
test('enciclopedia: sabe qué tienes, y el buscador no mira tildes ni mayúsculas', () => {
  const d = dones.lista[0], t = Q.talentos.lista[0], N = con({ meta: { dones: [d.id], talentos: { [t.id]: 1 } } }), de = id => N.find(s => s.id === id);
  assert.deepEqual(busca(de('claves'), '', 'tuyo').map(f => f.id), [d.id]); assert.equal(busca(de('claves'), '', 'falta').length, dones.lista.filter(d => !cerrado(d)).length - 1); assert.deepEqual(busca(de('talentos'), '', 'tuyo').map(f => f.id), [t.id]);
  const s = de('movimientos'), f = s.filas.find(x => /[áéíóú]/.test(x.nombre)); assert.ok(busca(s, f.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()).includes(f)); assert.equal(busca(s, 'zzzzqq').length, 0); assert.equal(busca(s, '', 'falta').length, s.filas.length);
});
test('enciclopedia: en mitad de una partida dice qué llevas en ella', () => {
  const r = mejoras.reliquias.lista[0], c = Q.entrenador.lista[0], m = Q.poderes.lista[0], o = D.objetos[0], N = con({ run: { rel: [r.id], ent: { [c.id]: 2 }, pod: { [m.id]: 1 }, bolsa: { [o.id]: 3 } } }), f = (s, id) => N.find(x => x.id === s).filas.find(x => x.id === id).marca;
  assert.equal(f('reliquias', r.id), 'La llevas'); assert.match(f('clases', c.id), /^Nivel 2/); assert.equal(f('mechas', m.id), 'Nivel 1'); assert.equal(f(o.equipa ? 'equipables' : 'mochila', o.id), 'Llevas 3');
});
