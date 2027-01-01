// OJO, DESTRIPA: la carrera del diluvio. Con las ocho medallas, al soltar amarras: tres tramos con algo avanzando detrás, La Brecha y a quién plantas cara. Reglas, en leyendas.js; las salas, en escenario/leyendas.js; el combate, en mitos.js.
// Son métodos de Game (se añaden a su prototipo en game.js). En la partida: run.carrera, { hecha, ayudas, fin: a quién te enfrentaste, gano }.
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import * as sala from '../escenario/leyendas.js';
import { aUV, deUV } from '../escenario/santuarios.js';
import { easeOut } from '../nucleo/util.js';
import { TRAMOS, FRENTE, LEYENDAS, MURALES, avanza } from './leyendas.js';
import { snd, callaMusica } from '../audio/audio.js';

const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), boton = (v, t, k) => `<button class="go" data-v="${v}" data-k="${k}"${k === 1 ? ' data-enter' : ''}>${t}</button>`;
const GENTE = [['bajamar_vecina', 'bajamar_marinera'], ['bajamar_viejo', 'vecino_pajarera'], ['bajamar_madre', 'vecino_bolero']], GRACIAS = ['¡Corre! ¡Yo aviso a los demás!', '¡Gracias! ¡Te abro camino!', '¡Nos vemos en el faro!'];

export const Diluvio = {
  // Lo llama zarpa() (archipielago.js). Devuelve si toca correr
  tocaDiluvio() { return this.puedeDiluvio && !this.run.carrera?.hecha && this.cuantasGanadas >= this.cuantosLideres && this.hayLeyenda('tierra') && this.hayLeyenda('mar'); },
  get puedeDiluvio() { return this.archipielago && !this.enCamara; },
  async empiezaDiluvio(a = 'origen_ley_carrera_0') {
    this.mode = 'choice'; snd('derrumbe_fuerte', { gain: .5 }); this.gfx.shake = .3; const v = await this.ui.modal(`<h2>El cielo se ha partido en dos</h2><p>En un lado del mar cae un sol que quema; en el otro, todo el agua del mundo. En medio, dos gritos que no son de este siglo.</p><p>El barco no va a llegar a ninguna parte. Hay que ir corriendo a La Brecha, por lo que queda en pie.</p>${boton('si', 'Echar a correr', 1)}${boton('no', 'Todavía no', 2)}`, 0, 'enc'); this.mode = 'explore'; if (v !== 'si') return; const s = this.run.seed;
    this.run.carrera ||= { ayudas: 0 }; this.meteSalas([...TRAMOS.map((_, n) => sala.salaLeyenda(null, 'carrera', s, n)), sala.salaLeyenda(null, 'brecha', s), ...['tierra', 'mar', 'cielo'].map(id => sala.salaLeyenda(id, 'arena', s)), ...[0, 1, 2].map(n => sala.salaLeyenda('cielo', 'losas', s, n))]); callaMusica(); await this.pasaA(a, null, [.6, .8, 1]);
  },
  monta_carrera(s, r) {
    const S = r.S = sala.carrera(r, s), T = TRAMOS[s.n], h = this.hero.position, C = this.run.carrera, P = this.run.puntos[s.id] = [], tablas = new Map(); this.base = .85; r.inicio = S.inicio; r.encuentro = false; let frente = S.v0 - 8, espera = FRENTE.espera + C.ayudas * .6, listo = false, trueno = 1; const limpia = S.F.map(f => [...f]); r.e = () => ({ S, frente, tablas }); S.ponFrente(frente);
    const repone = () => { frente = S.v0 - 8; espera = FRENTE.espera; for (const [k] of tablas) { const [x, y] = k.split(',').map(Number); S.F[y][x] = '='; const t = S.tablas.get(k); t.m.visible = true; t.m.position.y = 0; } tablas.clear(); S.rehaz(); S.ponFrente(frente); this.gfx.target.copy(S.inicio); };
    const pilla = async causa => { if (r.pilla) return; r.pilla = true; const R = this.run; snd(T.frente === 'agua' ? 'huida' : 'llamarada', { rate: .7 }); await this.dana(causa, { vuelve: false }); if (this.run !== R || this.mode !== 'explore') return; await this.otraVez(S.inicio, 'Otra vez, más deprisa', repone); r.pilla = false; };
    P.push(this.cruce(S.meta, () => !r.pilla, () => this.pasaA(s.n < 2 ? `origen_ley_carrera_${s.n + 1}` : 'origen_ley_brecha_0', null, [.9, .95, 1])));
    for (const [k, q] of S.muros) { const p = deUV(q.u, q.v); P.push({ p, y: 1.9, cerca: 0, lejos: 6, vale: () => S.muros.has(k), html: () => `${icon('piedra', '#e8c8a0', 2)}<b>Una grieta</b>` }); }
    r.golpea = p => { for (const [k, q] of S.muros) { if (lejos(deUV(q.u, q.v), p) > 1.5) continue; S.muros.delete(k); limpia[q.y][q.x] = S.F[q.y][q.x] = '.'; S.rehaz(); q.m.visible = false; snd('derrumbe'); this.gfx.shake = .2; this.fx.burst(deUV(q.u, q.v, .8), 50, 'piedra', 4, { up: 1, x: { add: 0 } }); this.fx.dust(deUV(q.u, q.v), 24, 2.4); return true; } return false; };
    necesita([]); S.gente.forEach((q, i) => { const quien = GENTE[s.n][i % 2], p = deUV(q.u, q.v); if (!this.T[quien]) return; const a = new Trainer(this, quien); this.actors.add(a); a.pos.copy(p); a.face(-1); this.aparece(a); r.colliders.push({ x: p.x, z: p.z, r: .4 }); const u = { p, y: 2.3, cerca: 1.7, lejos: 9, vale: () => !q.ya, html: c => `${icon('corazon', '#ffb0a0', 2)}<b>¡Aquí!</b>${c ? '<span>echar una mano</span>' : ''}`, go: () => { if (this.mode !== 'explore') return; q.ya = true; C.ayudas++; snd('curar'); frente -= FRENTE.ayuda * .4; this.fx.burst(p.clone().setY(1), 30, 'luz', 3, { up: 2 }); a.pose?.('manda'); this.ui.float(p.clone().setY(2.6), GRACIAS[(s.n + i) % 3], '#ffe8b0'); this.tween(1.2, t => { a.pos.copy(p).addScaledVector(BACK, t * t * 9); a.dis = Math.max(0, t * 2 - 1); }).then(() => a.dispose()); } }; P.push(u); });
    r.tick = dt => {
      if ((trueno -= dt) < 0) { trueno = 2.5 + Math.random() * 4; if (T.frente === 'agua') { this.gfx.flash = .35; this.gfx.flashC = [.8, .9, 1]; } snd('derrumbe', { gain: .3, rate: .5 }); } const c = this.gfx.target; for (let k = 0; k < 2; k++) T.frente === 'agua' ? this.fx.p(c.x + (Math.random() - .5) * 20, 7, c.z + (Math.random() - .5) * 20, { vy: -11, vx: 2, l: .7, s: 3, s2: 2, ramp: 'agua' }) : this.fx.p(c.x + (Math.random() - .5) * 18, 5 * Math.random(), c.z + (Math.random() - .5) * 18, { vy: .8, l: 1.5, s: 3, s2: 1, ramp: 'fuego', sw: 2 });
      if (this.mode !== 'explore' || r.pilla) return; if (!listo) { listo = true; this.ui.banner(T.nombre, T.texto, T.frente, true); } const [u, v] = aUV(h), [x, y] = S.en(u, v);
      if ((espera -= dt) < 0) frente = avanza(frente, v, dt); S.ponFrente(frente); const w = deUV((Math.random() - .5) * 10, frente); this.fx.p(w.x, .3 + Math.random(), w.z, { vy: 2, l: .6, s: 6, s2: 2, ramp: T.frente }); if (v - frente < 7) this.gfx.shake = Math.max(this.gfx.shake, .05 + .1 * (1 - (v - frente) / 7));
      for (const [k, q] of tablas) { if (q.cae) continue; q.t += dt; const t = S.tablas.get(k); t.m.position.y = -.03 * Math.abs(Math.sin(q.t * 30)); if (q.t < .85) continue; q.cae = true; const [a, b] = k.split(',').map(Number); S.F[b][a] = '#'; S.rehaz(); snd('derrumbe', { gain: .35, rate: 1.4 }); this.tween(.4, z => { t.m.position.y = -3 * z * z; }).then(() => { if (q.cae) t.m.visible = !tablas.has(k); }); if (a === x && b === y) return pilla('Se ha partido la tabla'); }
      const k = `${x},${y}`; if (S.F[y]?.[x] === '=' && !tablas.has(k)) { tablas.set(k, { t: 0 }); snd('muro', { gain: .3, rate: 1.5 }); } if (v - frente < .5) return pilla(T.pilla);
    };
  },

  // ---------- La Brecha
  monta_brecha(s, r) {
    const S = r.S = sala.brecha(r, s), L = ['tierra', 'mar'], ids = L.map(i => this.aveDe(i)), P = this.run.puntos[s.id] = [], C = this.run.carrera, murales = MURALES.every(i => this.enCuaderno(i)) && this.hayLeyenda('cielo'); this.base = .9; r.encuadre = [7.2, 7.4]; r.inicio = S.inicio; let A = [], golpe = 1, entra = false;
    necesita(ids).then(() => { if (this.room !== r) return; A = ids.map((id, i) => { const a = this.spawnAct(id); a.pos.copy(i ? S.b : S.a); if (a.big) a.agranda(.8); a.face(i ? -1 : 1); this.aparece(a); return a; }); });
    P.push({ p: deUV(0, .4), y: 2.2, cerca: 2.4, lejos: 9, fijo: true, html: c => `${icon('ojo', '#ffe0a0', 2)}<b>Las dos</b>${c ? '<span>meterse en medio</span>' : ''}`, go: () => this.mode === 'explore' && this.eligeBando(r, S, murales) });
    r.tick = dt => {
      if (Math.random() < .5) this.fx.p(Math.random() * 9 * RIGHT.x + (Math.random() - .5) * 8, 6, Math.random() * 9 * RIGHT.z + (Math.random() - .5) * 8, { vy: -10, l: .6, s: 3, s2: 2, ramp: 'agua' }); if (Math.random() < dt * 12) { const p = deUV(-Math.random() * 6, 2 + Math.random() * 3); this.fx.p(p.x, .2, p.z, { vy: 1.5, l: 1, s: 4, s2: 1, ramp: 'fuego' }); }
      if (!entra && this.mode === 'explore') { entra = true; this.ui.banner('La Brecha', 'Aquí se acaban las dos tormentas', 'dragon', true); if (C.ayudas) { this.cura(.1 * C.ayudas); this.daCorazones(C.ayudas, this.hero.position); this.diceHeroe(C.ayudas > 1 ? 'La gente a la que he ayudado me grita desde el faro' : 'Alguien mueve la luz del faro para mí', 3.5); } }
      if (A.length && (golpe -= dt) < 0) { golpe = 1.6 + Math.random(); const i = Math.random() < .5 ? 1 : 0, a = A[i], b = A[1 - i], p = a.pos.clone(), d = b.pos.clone().sub(p).setY(0).normalize(); this.tween(.35, t => { a.pos.copy(p).addScaledVector(d, Math.sin(t * Math.PI) * 1.3); }); this.wait(.18).then(() => { if (this.room !== r) return; b.flash = 1; b.squash(1.2, .8); this.fx.burst(b.mid, 36, LEYENDAS[L[i]].rampa, 4, { up: 1 }); this.gfx.shake = .2; snd('golpe', { gain: .4, rate: .6 }); }); }
    };
  },
  async eligeBando(r, S, murales) {
    this.mode = 'choice'; const n = this.nombreLeyenda, v = await this.ui.modal(`<h2>Si no para una de las dos, no va a quedar costa</h2><p>Solo te dará tiempo a plantarle cara a una. La otra no va a quedarse quieta.</p>${boton('tierra', `Frenar a ${n('tierra')}`, 1)}${boton('mar', `Frenar a ${n('mar')}`, 2)}${murales ? boton('cielo', 'Mirar hacia arriba, como en las pinturas', 3) : ''}`, 0, 'enc'); if (v === 'mar' || v === 'tierra') { return this.pasaA(`origen_ley_arena_${v}0`, deUV(0, -3.8), v === 'mar' ? [.5, .8, 1.2] : [1.2, .7, .4]); }
    this.mode = 'trans'; snd('derrumbe_fuerte'); this.ui.banner('Una torre sale del mar', 'Es la de la pintura', 'planta', true); await this.tween(2.6, t => { S.torre.position.y = -12 * (1 - easeOut(t)); this.gfx.shake = .2; if (Math.random() < .6) this.fx.burst(deUV((Math.random() - .5) * 5, 7.5, .3), 6, 'agua', 4, { up: 3 }); }); this.gfx.shake = 0; await this.wait(.8); return this.pasaA('origen_ley_losas_cielo0', null, [.7, 1, .8]);
  },
  // Con la tormenta parada. El mar se queda como lo deja quien ha ganado
  async acabaDiluvio(id, gano) {
    const C = this.run.carrera ||= { ayudas: 0 }; Object.assign(C, { hecha: true, fin: id, gano }); const m = { tierra: 'alta', mar: 'baja' }[id]; this.mode = 'choice';
    await this.ui.modal(`<h2>${gano ? { tierra: 'El mar se queda', mar: 'El mar se retira', cielo: 'Las dos se han callado' }[id] : 'La tormenta se ha cansado'}</h2><p>${gano ? { tierra: 'El calor se apaga de golpe. El agua que había huido vuelve hasta la puerta de las casas, mansa, y nadie se queja.', mar: 'Deja de llover. Por primera vez en años se ve el camino de arena entera, con sus barcas dormidas.', cielo: 'Abajo, las dos bestias agachan la cabeza y se vuelven cada una a su sitio. Como en la tercera pintura.' }[id] : 'El mar y la tierra se sueltan, sin que nadie haya ganado. Pero la costa sigue en pie, y tú también.'}</p><p>A lo lejos, entre las nubes, hay una torre con luz en la punta. Ahora el barco ya puede llegar.</p>${boton('ok', 'Seguir', 1)}`, 0, 'enc'); this.mode = 'explore'; if (gano && m && this.marea !== m) await this.giraMarea();
  }
};
