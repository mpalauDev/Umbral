// Shiny: el sorteo, lo que se desbloquea y se elige, y cómo llegan los dibujos de un mod
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conShiny, sorteaShiny, traje, vestida, sinTraje, tieneShiny } from '../criaturas/trajes.js';
import { Progreso } from '../criaturas/progreso.js';
import { leeMod, aplicaMods } from '../contenido/mods.js';
import { deMemoria } from '../contenido/mods-origen.js';
import { abre, ajustes } from './util.js';
import { pegaTruco } from '../roguelike/trucos.js';
import { crearRecursos } from '../motor/recursos.js';

const partida = JSON.parse(readFileSync(new URL('../roguelike/partida.json', import.meta.url)));

test('solo salen shiny las que tienen dibujo, y según la suerte', () => {
  conShiny(['a']); const L = () => [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(sorteaShiny(L(), 1).map(c => c.variante), ['shiny', undefined]); assert.ok(sorteaShiny(L(), .01, () => .5).every(c => !c.variante)); assert.ok(sorteaShiny(L(), undefined, () => 0).every(c => !c.variante));
  assert.ok(partida.piso.shiny.suerte > 0 && partida.piso.shiny.suerte <= .05, 'es algo raro');
});
test('sin dibujo shiny se ve la normal, aunque la partida guardada diga que lo es', () => {
  conShiny(['a']); assert.equal(traje({ id: 'a', variante: 'shiny' }), 'a*'); assert.equal(traje({ id: 'a' }), 'a'); assert.equal(traje({ id: 'b', variante: 'shiny' }), 'b'); assert.equal(vestida('a', null), 'a'); assert.equal(sinTraje('a*'), 'a'); assert.equal(sinTraje('a'), 'a');
  conShiny([]); assert.equal(traje({ id: 'a', variante: 'shiny' }), 'a'); assert.equal(tieneShiny('a'), false);
});
test('se desbloquea una vez, para toda la familia, y se elige cuantas veces se quiera', () => {
  const f = (raiz, previa) => ({ raiz, previa, evoluciones: raiz === 'a' && !previa ? [{ a: 'a2' }] : [], aprende: [], habilidades: [], desbloquea: { ataques: [], habilidades: [] } });
  const meta = {}, P = new Progreso({ criaturas: { a: f('a'), a2: f('a', 'a'), b: f('b') }, progreso: { iv: { max: 31 } }, naturalezas: {} }, meta);
  assert.equal(P.ponTraje('a', 'shiny'), false); assert.equal(P.traje('a'), null); assert.equal(P.abreShiny('a2'), true); assert.equal(P.abreShiny('a'), false); assert.ok(P.shiny('a') && P.shiny('a2') && !P.shiny('b'));
  assert.equal(P.traje('a'), null, 'desbloquearlo no cambia las tuyas'); assert.ok(P.ponTraje('a', 'shiny')); assert.equal(P.traje('a2'), 'shiny'); assert.ok(P.ponTraje('a2', null)); assert.equal(P.traje('a'), null); assert.ok(P.shiny('a'));
});
test('un mod trae los shiny en sprites/shiny o en shiny, y el resto de archivos no se confunde', async () => {
  const t = s => new TextEncoder().encode(s), M = t(JSON.stringify({ id: 'm', name: 'M', version: '1', schema_version: 1, game: false }));
  const m = await leeMod(deMemoria({ nombre: 'm', archivos: { 'manifest.json': M, 'sprites/1.gif': t('GIF'), 'sprites/shiny/1.gif': t('GIF'), 'sprites/shiny/002.gif': t('GIF'), 'shiny/3.gif': t('GIF'), 'sprites/shiny/3_accion.gif': t('GIF'), 'sprites/shiny/x.gif': t('GIF') } }));
  assert.deepEqual(m.errores, []); assert.equal(m.sprites[1].gif, 'sprites/1.gif'); assert.equal(m.sprites[1].shiny, 'sprites/shiny/1.gif'); assert.equal(m.sprites[2].shiny, 'sprites/shiny/002.gif'); assert.equal(m.sprites[2].gif, undefined); assert.equal(m.sprites[3].shiny, 'shiny/3.gif'); assert.equal(m.sprites[3].shinyAccion, 'sprites/shiny/3_accion.gif'); assert.match(m.avisos.join(), /x\.gif/);
});
test('el dibujo shiny no se cuela en la normal', () => {
  const R = crearRecursos([{ id: '1', role: 'idle', creature_id: 'a', path: 'n' }, { id: '2', role: 'idle', variant: 'shiny', creature_id: 'a', path: 's' }]);
  assert.deepEqual(R.candidatos('a', 'idle').map(q => q.path), ['n']); assert.deepEqual(R.candidatos('a', 'idle', { variante: 'shiny' }).map(q => q.path), ['s', 'n']);
});
test('el truco avisa cuando ningún mod trae dibujos shiny', () => {
  conShiny([]); assert.match(pegaTruco('shiny'), /mods/); assert.equal(pegaTruco('dano'), ''); conShiny(['a']); assert.equal(pegaTruco('shiny'), '');
});
test('un mod que solo trae shiny se suma a otro que solo trae los normales', async () => {
  const p = await abre('umbral'), n = p.tablas.creatures[0].number, id = p.tablas.creatures[0].id, t = s => new TextEncoder().encode(s), M = q => t(JSON.stringify({ id: q, name: q, version: '1', schema_version: 1, game: false }));
  const base = await leeMod(deMemoria({ nombre: 'base', archivos: { 'manifest.json': M('base'), [`sprites/${n}.gif`]: t('GIF') } })), color = await leeMod(deMemoria({ nombre: 'color', archivos: { 'manifest.json': M('color'), [`sprites/shiny/${n}.gif`]: t('GIF') } }));
  const L = aplicaMods(p, [base, color], { ...ajustes, progreso: JSON.parse(readFileSync(new URL('../criaturas/progreso.json', import.meta.url))) }); assert.deepEqual(L.mods.map(m => m.errores), [[], []]); const A = L.p.tablas.assets.filter(a => a.creature_id === id && a.role === 'idle'); assert.equal(A.filter(a => !a.variant).length, 1); assert.equal(A.filter(a => a.variant === 'shiny').length, 1);
});
