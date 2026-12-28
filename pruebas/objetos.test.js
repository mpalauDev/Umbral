// Objetos para equipar: el sorteo por rareza y lo que hace en combate cada gancho
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, azar, J } from './util.js';
import { crearMotor } from '../motor/motor.js';
import { sorteaObjeto, probRareza } from '../roguelike/objetos.js';
import { valida } from '../contenido/validador.js';
import { RAREZAS } from '../contenido/esquema.js';

const P = await abre('umbral'), D = montar(P), K = J('roguelike/objetos.json'), ids = Object.keys(D.criaturas), E = D.objetos.filter(o => o.equipa);
const golpe = (cat, o = {}) => ({ ...structuredClone(D.ataques[D.basico]), tipo: 'normal', categoria: cat, potencia: 10, precision: null, prioridad: 0, pp: 30, ...o });
// Un catálogo con unos movimientos de prueba y, si hace falta, objetos con los efectos que se piden
const arma = (extra = {}, semilla = 3) => { const N = { ...D, ataques: { ...D.ataques, ...extra } }; return { N, M: crearMotor(N, azar(semilla)) }; };
const dosContraDos = (M, objeto, ataques = [D.basico], n = 20) => { const c = i => M.crear(ids[i], n, { ataques }), A = [c(0), c(3)], B = [c(6), c(9)]; B[0].objeto = objeto; for (const x of [...A, ...B]) { x.entrenador = B.includes(x); M.entrar(x); } return { A, B, b: M.batalla(A, B) }; };
const estado = (id, target = 'target') => ({ effect: 'apply_status', status: id, target });
const mueve = (efs, fase = 'hit') => ({ efectos: efs, fases: { use: [], hit: [], after: [], [fase]: efs }, danos: [], dano: undefined, categoria: 'estado', alcance: 'uno' });

test('cada objeto para equipar tiene una rareza que existe, y hay de todas', () => {
  for (const o of E) assert.ok(K.rarezas[o.rareza], o.id); assert.deepEqual(Object.keys(K.rarezas), RAREZAS); for (const r of RAREZAS) assert.ok(E.some(o => o.rareza === r), r);
  assert.ok(Math.abs(RAREZAS.reduce((s, r) => s + probRareza(K, r), 0) - 100) < 1e-9); const p = RAREZAS.map(r => probRareza(K, r)); for (let i = 1; i < p.length; i++) assert.ok(p[i] < p[i - 1]);
});
test('en cofres y tiendas salen con la probabilidad de su rareza', () => {
  for (const sitio of ['tesoro', 'tienda']) {
    const r = azar(7), n = 40000, C = {}; let eq = 0; for (let i = 0; i < n; i++) { const id = sorteaObjeto(D.objetos, K, sitio, r), o = D.objetos.find(q => q.id === id); if (o.equipa) { eq++; C[o.rareza] = (C[o.rareza] || 0) + 1; } }
    assert.ok(Math.abs(eq / n - K.equipables[sitio]) < .02, sitio); for (const q of RAREZAS) assert.ok(Math.abs(100 * C[q] / eq - probRareza(K, q)) < 1.5, `${sitio} ${q}`);
  }
});
test('el sorteo respeta el filtro y las rarezas vacías ceden su parte', () => {
  const r = azar(2); for (let i = 0; i < 300; i++) { const a = sorteaObjeto(D.objetos, K, 'entrenador', r, q => q.equipa && !q.pide), b = sorteaObjeto(D.objetos, K, 'tesoro', r, q => q.rareza === 'epico'); assert.ok(E.some(q => q.id === a && !q.pide)); assert.equal(E.find(q => q.id === b).rareza, 'epico'); }
  assert.equal(sorteaObjeto([], K, 'tesoro', r), null);
});
test('las trampas de entrada no le hacen nada a quien lleva las suelas', () => {
  const { M } = arma(), { B, b } = dosContraDos(M, null); b.trampas = [{}, { Piedras: { fraction: .125 } }]; const v = B[0].vida; M.llegada(b, B[0]); assert.ok(B[0].vida < v);
  B[0].objeto = 'suela_gruesa'; const w = B[0].vida; M.llegada(b, B[0]); assert.equal(B[0].vida, w);
});
test('la mejor característica sube, y la velocidad más que las demás', () => {
  const { M } = arma(); for (const id of ids.slice(0, 60)) { const c = M.crear(id, 10, { objeto: 'savia_despierta' }), r = M.crear(ids[0], 10), L = ['atk', 'def', 'ate', 'dfe', 'vel'].map(k => M.pasivas.stat(c, k, { target: r })), s = L.filter(x => x > 1); assert.equal(s.length, 1, id); assert.equal(s[0], L[4] > 1 ? 1.5 : 1.3); }
});
test('las antiparras paran los polvos y el daño del campo', () => {
  const { M } = arma(), { A, B, b } = dosContraDos(M, 'antiparras', ['polvo_de_almohada']); b.campo.polvareda = 3; for (let i = 0; i < 12; i++) { const ev = M.actuar(b, { lado: 0, hueco: 0, ataque: 'polvo_de_almohada', objetivo: 0 }); if (ev?.golpes[0]) assert.ok(ev.golpes[0].inmune); M.entrar(A[0]); M.descansa(A[0]); }
  assert.ok(!M.estados.tiene(B[0], 'sueno')); const v = B[0].vida; M.finRonda(b); assert.equal(B[0].vida, v);
});
test('la hoja lúcida devuelve una vez el movimiento bloqueado', () => {
  const { M } = arma({ t_bloquea: { ...golpe('estado'), ...mueve([{ effect: 'disable_move', target: 'target' }]) }, t_pega: golpe('fisico') }), { B, b } = dosContraDos(M, 'hoja_lucida', ['t_bloquea', 't_pega']); B[0].ultimo = 't_pega';
  const q = { lado: 0, hueco: 0, ataque: 't_bloquea', objetivo: 0 }; M.actuar(b, q); assert.ok(M.puede(B[0], 't_pega')); M.actuar(b, q); assert.ok(!M.puede(B[0], 't_pega'));
});
test('los objetos de relevo piden el cambio una vez, y no se gastan si no hay nadie', () => {
  for (const [id, lado, azarSale] of [['cuerda_de_huida', 1, false], ['banderin_rojo', 0, true]]) {
    const { M } = arma({ t_pega: golpe('fisico') }), { b, B } = dosContraDos(M, id, ['t_pega']), q = { lado: 0, hueco: 0, ataque: 't_pega', objetivo: 0 };
    assert.equal(M.actuar(b, q).relevos, undefined, 'sin reserva no pasa nada'); assert.deepEqual(B[0].gastado, { tocado: 1 }); b.banca = () => true;
    const ev = M.actuar(b, q); assert.deepEqual(ev.relevos, [{ lado, hueco: 0, azar: azarSale }], id); assert.ok(ev.efectos.some(e => e.tipo === 'objeto' && e.objeto === id)); assert.equal(M.actuar(b, q).relevos, undefined, 'solo una vez');
  }
  const { M } = arma({ t_baja: { ...golpe('estado'), ...mueve([{ effect: 'modify_stat', stat: 'attack', stages: -1, target: 'target' }]) } }), { b } = dosContraDos(M, 'petate_ligero', ['t_baja']); b.banca = () => true; assert.deepEqual(M.actuar(b, { lado: 0, hueco: 0, ataque: 't_baja', objetivo: 0 }).relevos, [{ lado: 1, hueco: 0, azar: false }]);
});
test('las frutas curan solo su estado, y la chica 10 de vida', () => {
  for (const [id, suyo, otro] of [['fruta_suelta', 'paralisis', 'quema'], ['fruta_fresca', 'quema', 'paralisis'], ['fruta_madrugadora', 'sueno', 'paralisis']]) {
    const { M } = arma({ t_suyo: { ...golpe('estado'), ...mueve([estado(suyo)]) }, t_otro: { ...golpe('estado'), ...mueve([estado(otro)]) } }), { b, B } = dosContraDos(M, id, ['t_suyo', 't_otro']); B[0].tipos = ['normal'];
    M.actuar(b, { lado: 0, hueco: 0, ataque: 't_suyo', objetivo: 0 }); assert.ok(!M.estados.tiene(B[0], suyo), id); M.actuar(b, { lado: 0, hueco: 0, ataque: 't_otro', objetivo: 0 }); assert.ok(M.estados.tiene(B[0], otro), id);
  }
  const { M } = arma(), { b, B } = dosContraDos(M, 'fruta_chica'); B[0].vida = Math.floor(B[0].vidaMax * .4); const v = B[0].vida; M.finRonda(b); assert.equal(B[0].vida, Math.min(B[0].vidaMax, v + 10));
});
test('dado, lente, arcilla, canica y muda', () => {
  const { M } = arma({ t_varios: { ...golpe('fisico'), danos: [{ effect: 'damage', power: 1, hits: [2, 5] }], dano: { effect: 'damage', power: 1, hits: [2, 5] } }, t_pega: golpe('fisico'), t_biombo: { ...golpe('estado'), ...mueve([estado('biombo_luz', 'self')], 'use'), alcance: 'propio' } });
  const T = new Set(); for (let i = 0; i < 60; i++) { const { A, b, B } = dosContraDos(M, null, ['t_varios'], 5); A[0].objeto = 'dado_trucado'; B[0].vida = B[0].vidaMax = 1e5; T.add(M.actuar(b, { lado: 0, hueco: 0, ataque: 't_varios', objetivo: 0 }).golpes[0].toques); } assert.deepEqual([...T].sort(), [4, 5]);
  const crit = o => { let n = 0; for (let i = 0; i < 3000; i++) { const { A, b } = dosContraDos(M, null, ['t_pega'], 5); A[0].objeto = o; if (M.actuar(b, { lado: 0, hueco: 0, ataque: 't_pega', objetivo: 0 }).golpes[0].critico) n++; } return n / 3000; }; assert.ok(crit('lente_fina') > crit(null) * 2);
  const dura = o => { const { A, b } = dosContraDos(M, null, ['t_biombo']); A[0].objeto = o; M.actuar(b, { lado: 0, hueco: 0, ataque: 't_biombo', objetivo: 0 }); return A[0].estados.biombo_luz.rondas; }; assert.equal(dura('arcilla_clara'), dura(null) + 3);
  const o = E.find(q => q.id === 'canica_de_chispas'), suya = o.pide['self.creature']; assert.equal(M.pasivas.stat(M.crear(suya, 5, { objeto: o.id }), 'atk', {}), 2); assert.equal(M.pasivas.stat(M.crear(ids[0], 5, { objeto: o.id }), 'atk', {}), 1);
  const N = { ...D, estadosAlterados: { ...D.estadosAlterados, t_ata: { id: 't_ata', name: 'x', duration: 3, no_switch: true } } }, Q = crearMotor(N, azar(1)), c = Q.crear(ids[0], 5); Q.estados.pon(c, 't_ata'); assert.ok(Q.sujeta(c)); c.objeto = 'muda_resbaladiza'; assert.ok(!Q.sujeta(c));
});
test('el validador avisa de un objeto mal escrito', () => {
  const con = o => valida({ manifest: P.manifest, tablas: { ...P.tablas, items: [...P.tablas.items, { id: 'x', name: 'X', ...o }] } }).filter(a => a.nivel === 'error' && a.id === 'x').length;
  assert.equal(con({ held: [{ hook: 'on_hit', switch: 'foe' }], rarity: 'epico' }), 0); assert.ok(con({ held: [{ hook: 'on_hit', switch: 'nadie' }] })); assert.ok(con({ rarity: 'mitica' })); assert.ok(con({ held: [{ hook: 'move_immunity', move: ['no_existe'] }] })); assert.ok(con({ held: [{ hook: 'field_immunity', field: 'sueno' }] })); assert.ok(con({ needs: { nada: 1 } }));
});
