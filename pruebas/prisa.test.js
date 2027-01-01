// Correr en las salas superadas: cuándo se aprieta el paso y cuánto
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Heroe } from '../roguelike/heroe.js';

const PISO = JSON.parse(readFileSync(new URL('../roguelike/partida.json', import.meta.url), 'utf8')).piso;
const juego = (o = {}) => { const g = { D: { piso: PISO }, pv: { actual: 'a', limpia: () => o.limpia ?? true }, room: o.room ?? {}, sala: o.sala ?? {}, foe: o.foe ?? null, enCamara: !!o.oculta, enemigosZona: () => o.enemigos ?? [] }; return Object.defineProperties(g, Object.getOwnPropertyDescriptors({ get despejada() { return Object.getOwnPropertyDescriptor(Heroe, 'despejada').get.call(this); }, aprieta: Heroe.aprieta })); };

test('prisa: se corre en una sala superada y no mientras quede algo que vencer', () => {
  assert.equal(juego().despejada, true);
  for (const [que, o] of Object.entries({ cerrada: { limpia: false }, rival: { foe: {} }, dormido: { enemigos: [{}] }, guardian: { sala: { guardian: {} } }, oculta: { oculta: true }, pasea: { room: { pasea() {} } }, recto: { room: { recto: true } } })) assert.equal(juego(o).despejada, false, que);
});
test('prisa: arranca poco a poco, llega a lo que dice partida.json y frena al entrar donde hay pelea', () => {
  const g = juego(), P = PISO.heroe.prisa; assert.ok(P > 1.4 && P < 2.5); assert.ok(g.aprieta(1 / 60) < 1 + (P - 1) / 4); for (let i = 0; i < 90; i++) g.aprieta(1 / 60); assert.ok(Math.abs(g.prisa - P) < .01);
  g.foe = {}; for (let i = 0; i < 24; i++) g.aprieta(1 / 60); assert.ok(g.prisa < 1.01);
});
