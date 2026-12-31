// La hoguera de antes del líder: da para una cosa y se apaga, también con los objetos clave que la mejoran.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Encuentros } from '../roguelike/encuentros.js';

const dones = JSON.parse(readFileSync(new URL('../roguelike/dones.json', import.meta.url))).lista;
const punto = { clone: () => punto, setY: () => punto };
// Una partida de mentira con lo justo: una sala con su fuego y quien elige siempre lo mismo
function partida(elige, mios = []) {
  const s = { id: 'h' }, t = { p: punto }, l = { base: 2.2, i: 2 }, pared = { p: punto }, c = { ataques: ['a'] }, g = Object.create(Encuentros), nada = () => {};
  return Object.assign(g, {
    sala: s, room: { torches: [pared, t], fuego: { t, l } }, team: [c, { ataques: ['b'] }], D: { dones, partidaDemo: { curaHoguera: .4 } }, meta: { dones: mios }, mode: 'explore', cartas: 0, usos: 0,
    ui: { cartas: async () => { g.cartas++; return elige; }, elige: async L => c, movimiento: async () => 'b', float: nada, hud: nada }, fx: { dust: nada, flame: nada },
    suceso: q => { if (q === 'hoguera') g.usos++; }, quita: () => { g.quitada = true; }, riesgo: () => 0, talento: () => 0, has: () => false, rest: nada, open: nada, creceCon: async () => {}, ensena: nada, preguntaYEvoluciona: async () => {}
  });
}

for (const elige of ['cura', 'nivel']) test(`hoguera: «${elige}» la gasta y no se puede repetir, ni con todos los objetos clave`, async () => {
  const g = partida(elige, dones.map(d => d.id)); await g.hoguera(punto); await g.hoguera(punto); await g.hoguera(punto);
  assert.equal(g.usos, 1); assert.equal(g.cartas, 1); assert.ok(g.quitada); assert.equal(g.room.torches.length, 1, 'solo se apaga la hoguera, no las antorchas'); assert.equal(g.room.fuego.l.base, 0);
});
test('hoguera: irse sin elegir no la gasta', async () => { const g = partida('-1'); await g.hoguera(punto); assert.equal(g.usos, 0); assert.ok(!g.sala.fuego); assert.equal(g.mode, 'explore'); });
test('hoguera: los objetos clave que curan más se suman, sin pasar del total', () => {
  const cura = m => +partida('cura', m).curaFuego().toFixed(2); assert.equal(cura([]), .4); assert.equal(cura(['buen_fuego']), .7); assert.equal(cura(['buen_fuego', 'brasero']), .85);
});
