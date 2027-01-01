// Las habilidades de los ocho entrenadores que se pueden elegir
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { RASGOS, ganchosRasgo, nuevoCombate, disponible } from '../roguelike/rasgos.js';
import { Oficios, familiasFuertes, mediaPlanta, foto, revela } from '../roguelike/oficios.js';
import { Farol } from '../roguelike/farol.js';
import { censoDe, medidor } from '../roguelike/zonas.js';
import { rng } from '../nucleo/util.js';
import { abre, montar, J } from './util.js';

const D = montar(await abre('umbral')), LEG = new Set(J('roguelike/partida.json').piso?.legendarios?.numeros), normal = Object.keys(D.criaturas).find(id => D.criaturas[id].tipos.includes('normal') && D.criaturas[id].rareza !== 'jefe');
const partida = (id, mas = {}) => ({ D, team: [], allies: [], rnd: rng(3), legendarias: LEG, run: { entrenador: id, planta: 0, seed: 11, rasgos: {}, bolas: {}, huevos: [] }, ui: { hud() {}, float() {} }, ...mas });
const juego = (id, mas) => { const g = partida(id, mas); for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(Oficios))) if (!Object.hasOwn(g, k)) Object.defineProperty(g, k, { ...d, configurable: true }); return g; };
const duelo = (id, x = {}) => { const g = juego(id), M = crearMotor(D, () => .5, ganchosRasgo(g)), A = M.crear(normal, 40, { ataques: [D.basico] }), B = M.crear(normal, 5, { ataques: [D.basico], ...x }); g.team = [A]; nuevoCombate(g.run); return { g, M, A, B, campo: M.campo() }; };

test('Cazador: a un salvaje lo deja a 1 PS, y solo cae si ya estaba así', () => {
  const { M, A, B, campo } = duelo('nexo'), pega = () => M.nucleo.actuar(A, B, D.basico, campo).golpes[0];
  B.vida = 2; assert.ok(pega().aguanta); assert.equal(B.vida, 1); pega(); assert.equal(B.vida, 0);
});
test('Cazador: los de entrenador y los jefes caen como siempre, y a él también lo derrotan', () => {
  for (const x of [{ entrenador: true }, { jefe: true }]) { const { M, A, B, campo } = duelo('nexo', x); B.vida = 2; M.nucleo.actuar(A, B, D.basico, campo); assert.equal(B.vida, 0); }
  const { M, A, B, campo } = duelo('nexo'); A.vida = 1; M.nucleo.actuar(B, A, D.basico, campo); assert.equal(A.vida, 0);
});
test('Cazador: ni el veneno ni una quemadura rematan a un salvaje', () => {
  const { M, A, B, campo } = duelo('nexo'); M.estados.pon(B, 'quema', A); B.vida = 2; for (let i = 0; i < 3; i++) M.nucleo.finRonda([A], [B], campo); assert.equal(B.vida, 1);
  M.estados.pon(A, 'quema', B); A.vida = 1; M.nucleo.finRonda([A], [B], campo); assert.equal(A.vida, 0);
});
test('Cazador: la bola más sencilla no se gasta nunca; las demás, sí', () => {
  const [a, b] = D.bolas, g = juego('nexo'); g.ponOficio(true); assert.equal(g.run.bolas[a.id], 1); g.run.bolas[b.id] = 1;
  for (let i = 0; i < 5; i++) assert.ok(Farol.gastaBola.call(g, a.id)); assert.equal(g.run.bolas[a.id], 1); assert.ok(Farol.gastaBola.call(g, b.id)); assert.equal(Farol.gastaBola.call(g, b.id), false);
  const o = juego('iris'); o.ponOficio(true); assert.deepEqual(o.run.bolas, {}); assert.equal(o.sinFin(a.id), false);
});
test('Tricker: va antes quien es más lento, pero la prioridad del movimiento sigue mandando', () => {
  for (const [id, primero] of [['iris', 'lenta'], ['nexo', 'rapida']]) {
    const { M, A, B } = duelo(id), rapido = Object.keys(D.ataques).find(k => D.ataques[k].prioridad > 0); A.vel = 10; B.vel = 90; const quien = a => a.hueco === 0 && a.lado === 0 ? 'lenta' : 'rapida', b = M.batalla([A, null], [B, null]);
    assert.equal(quien(M.orden(b, [{ lado: 1, hueco: 0, ataque: D.basico, objetivo: 0 }, { lado: 0, hueco: 0, ataque: D.basico, objetivo: 0 }])[0]), primero);
    assert.equal(quien(M.orden(b, [{ lado: 1, hueco: 0, ataque: rapido, objetivo: 0 }, { lado: 0, hueco: 0, ataque: D.basico, objetivo: 0 }])[0]), 'rapida');
  }
});
test('Criador: empieza con un huevo de una familia de las fuertes, que no es legendaria', () => {
  const q = RASGOS.sylva, L = familiasFuertes(D.criaturas, n => LEG.has(n), q.fuerza), total = medidor(Object.values(censoDe(D.criaturas))); assert.ok(L.length >= 2);
  for (const id of L) { assert.ok(!LEG.has(D.criaturas[id].num) && !D.criaturas[id].previa); assert.ok(Object.values(D.criaturas).some(c => c.raiz === id && total({ cifras: [c.vida, c.ataque, c.defensa, c.ataqueEsp, c.defensaEsp, c.velocidad] }) >= q.fuerza)); }
  const g = juego('sylva'); g.ponOficio(true); assert.equal(g.run.huevos.length, 1); assert.equal(g.run.huevos[0].faltan, q.combates); assert.ok(L.includes(g.run.huevos[0].id)); g.ponOficio(false); assert.equal(g.run.huevos.length, 1, 'al continuar no se da otro');
  assert.equal(familiasFuertes(D.criaturas, n => LEG.has(n), 999).length, 1, 'si ninguna llega, la más fuerte'); assert.ok(q.texto.includes(`${q.combates} combates`));
});
test('Explorador: la mitad de las salas, siempre las mismas, sin secretos ni la entrada', () => {
  const S = [{ id: 0, tipo: 'inicio' }, ...Array.from({ length: 9 }, (_, i) => ({ id: i + 1, tipo: 'captura' })), { id: 10, tipo: 'secreta' }, { id: 11, tipo: 'lugar', oculta: true }], a = mediaPlanta(S, 0, .5, 7);
  assert.equal(a.length, 5); assert.ok(a.every(i => i > 0 && i < 10)); assert.deepEqual(mediaPlanta(S, 0, .5, 7), a);
  const g = juego('astra'); g.mitad({ salas: S, inicio: 0 }); assert.equal(S.filter(s => g.enMitad(s)).length, 5); g.run.planta = 1; assert.equal(S.filter(s => g.enMitad(s)).length, 0); const o = juego('rix'); assert.deepEqual(o.mitad({ salas: S, inicio: 0 }), []);
});
test('una habilidad de planta se gasta, aguanta al guardar y vuelve en la siguiente', () => {
  for (const [id, e] of [['kairos', 'rebobina'], ['sira', 'baraja_salvajes'], ['rix', 'hurto'], ['morvan', 'botiquin']]) { const r = { entrenador: id, planta: 3, rasgos: {} }; assert.ok(disponible(r, e)); r.rasgos[e] = 3; assert.equal(disponible(JSON.parse(JSON.stringify(r)), e), null); r.planta = 4; assert.ok(disponible(r, e)); }
});
test('Viajero: tras repetir, las criaturas están como al empezar y siguen siendo las mismas', () => {
  const { M, A, B, campo } = duelo('kairos'); A.mods = { x: 1 }; const mods = A.mods; M.estados.pon(A, 'quema', B); A.estados.quema.de = B; const antes = JSON.stringify(Object.entries({ ...A, estados: null, mods: null }).sort()), vida = B.vida, f = foto([A, B]);
  M.nucleo.actuar(A, B, D.basico, campo); M.nucleo.finRonda([A], [B], campo); A.vida = 0; A.nuevo = 1; M.estados.quita(A); revela(f);
  assert.equal(JSON.stringify(Object.entries({ ...A, estados: null, mods: null }).sort()), antes); assert.equal(B.vida, vida); assert.equal(A.mods, mods); assert.equal(A.estados.quema.de, B, 'quien le puso el estado es la de verdad, no la copia'); assert.ok(!('nuevo' in A));
});
test('Viajero y Suertuda: cuándo sale el botón en combate', () => {
  const b = (x = {}) => ({ round: 2, res: [], caught: [], beaten: [], tr: null, boss: false, ...x }), k = (id, x, g = {}) => juego(id, { segunda: false, enCamara: null, foeT: [{}, {}], ...g }).habilidadCombate(b(x))?.k;
  assert.equal(k('kairos'), 'rebobina'); assert.equal(k('kairos', { round: 1 }), undefined); assert.equal(k('kairos', { tr: {} }), 'rebobina'); assert.equal(k('sira'), 'baraja_salvajes'); assert.equal(k('sira', { tr: {} }), undefined); assert.equal(k('sira', { boss: true }), undefined); assert.equal(k('sira', {}, { foeT: [{ errante: 1 }] }), undefined); assert.equal(k('nexo'), undefined);
});
test('Curandero: cura la mitad a las que siguen en pie, una vez por planta, y no se gasta si nadie lo necesita', () => {
  const g = juego('morvan', { mode: 'explore', hero: { position: { clone() { return { setY() { return this; } }; } } }, fx: { ring() {}, rise() {} }, cura(k) { for (const c of this.team) if (c.vida > 0) c.vida = Math.min(c.vidaMax, c.vida + c.vidaMax * k); }, team: [{ vida: 100, vidaMax: 100 }] });
  g.usaBotiquin(); assert.ok(g.botiquin); g.team = [{ vida: 10, vidaMax: 100 }, { vida: 80, vidaMax: 100 }, { vida: 0, vidaMax: 100 }]; g.usaBotiquin(); assert.deepEqual(g.team.map(c => c.vida), [60, 100, 0]); assert.equal(g.botiquin, null); g.team[0].vida = 1; g.usaBotiquin(); assert.equal(g.team[0].vida, 1);
});
