// Cómo crecen tus bichos durante la partida: experiencia, niveles, ataques nuevos y evolución.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas y los números están en criaturas/progreso.js y .json.
import { nombra } from './nombres.js';
import { TC } from '../interfaz/icons.js';
import { necesita, AURA } from '../criaturas/actor.js';
import { snd } from '../audio/audio.js';
import { traje, vestida } from '../criaturas/trajes.js';

export const Crecer = {
  // Una criatura tuya: nace con lo que hayas desbloqueado de su especie. bola: con cuál se atrapó; vacía, con ninguna
  mio(id, nivel, ex = {}) { const P = this.prog, L = P.dones(id), c = this.mk(id, nivel, { mods: this.run.mods, ...this.crecida(0, L), ...P.genes(id), ataques: P.deSerie(id, nivel), ...ex }), v = ex.variante ?? P.traje(id); if (L) c.linaje = L; if (v) c.variante = v; c.bola ??= ''; return c; },
  // Por cuánto se multiplican su vida y sus ataques: criaturas repetidas (rep), mejoras de cofre, mechas, talentos permanentes y dones de su linaje (L)
  crecida(rep = 0, L = null) { const B = this.run.bonus; return { multVida: (1 + rep + (B?.salud || 0)) * (1 + (this.talento('vida') + (L?.vida || 0)) / 100), multAtaque: (1 + rep + (B?.fuerza || 0)) * (1 + (this.mecha('ataque') + this.talento('ataque') + (L?.ataque || 0)) / 100) }; },
  // Recalcula sus estadísticas a nivel n y conserva la proporción de vida
  setLevel(c, n) {
    const k = c.vida / c.vidaMax, q = this.mk(c.id, n, { mods: this.run.mods, ...this.crecida(c.rep, c.linaje), ivs: c.ivs, naturaleza: c.naturaleza, habilidad: c.habilidad, ataques: c.ataques, marca: c.marca });
    for (const p of ['evoluciona', 'tipos', 'tipoGolpe', 'vidaMax', 'atk', 'def', 'defBase', 'ate', 'dfe', 'vel', 'base', 'multVida', 'multAtaque']) c[p] = q[p]; c.nivel = n; c.vida = Math.round(k * c.vidaMax); nombra(this.D, c);
  },
  // Caramelos de la especie de id: se guardan al momento. run.esp lleva la cuenta de la partida y run.car, la de lo ganado desde el último aviso
  premia(id, n) { const b = this.prog.base(id); if (this.prog.ficha(b).rareza === 'jefe') return; n = Math.round(n * (1 + this.riesgo('caramelos')) * (1 + this.entrena('caramelos') / 100) + (this.entrena('caramelos') ? this.rnd() - .5 : 0)); if (n < 1) n = 1; this.prog.sumar(b, n); for (const L of [this.run.esp, this.run.car]) L[b] = (L[b] || 0) + n; },
  premiaCombate(derrotadas) { for (const c of derrotadas) this.premia(c.id, this.prog.K.caramelos.derrota); },
  avisoCaramelos() { const L = Object.entries(this.run.car); this.run.car = {}; if (L.length) this.save(); return L; },

  // Sube a c un nivel: características y ataques nuevos. Los que no caben van a cola para preguntar cuál olvida
  subeUno(c, cola, nuevos = []) { this.setLevel(c, c.nivel + 1); this.premia(c.id, this.prog.K.caramelos.nivel); this.cuentaLinaje(c, 'niveles'); this.cuentaLinaje(c, 'nivel', c.nivel); this.ensena(c, [...new Set([...this.prog.nuevos(c.id, c.nivel, c), ...this.prog.serieEn(c.id, c.nivel, true)])], cola, nuevos); },
  // Uno de serie entra solo, en lugar de otro que no lo sea; los demás preguntan si no hay hueco
  ensena(c, L, cola, nuevos = []) { const S = this.prog.serie(c.id); for (const a of L) if (!c.ataques.includes(a)) { const max = this.prog.K.partida.ataquesMax, q = S.includes(a) && c.ataques.length - 1 >= max && c.ataques.find(o => o !== this.D.basico && !S.includes(o)); if (q) { this.olvida(c, q, a); nuevos.push(a); } else if (c.ataques.length - 1 < this.prog.K.partida.ataquesMax) { c.ataques.push(a); nuevos.push(a); } else cola.push([c, a]); } },
  // Deja uno por otro. El que deja no se pierde: se puede volver a poner desde el Equipo
  olvida(c, viejo, a) { this.prog.apunta(c, a); if (!this.prog.cambiaAtaque(c, a, viejo)) c.ataques[c.ataques.indexOf(viejo)] = a; },
  // Cambios desde la pantalla de Equipo, fuera del combate. que: 'ataque' (v: el que entra, quita: el que sale), 'naturaleza', 'habilidad' o 'traje' ('shiny' o 'normal')
  ajustaCriatura(c, que, v, quita = null) {
    if (this.battle || !c) return false; const P = this.prog;
    if (que === 'ataque') { if (!P.cambiaAtaque(c, v, quita)) return false; } else if (que === 'naturaleza') { if (!this.natuDe(c).includes(v)) return false; c.naturaleza = v; this.setLevel(c, c.nivel); } else if (que === 'habilidad') { if (!P.habDe(c).includes(v)) return false; c.habilidad = v; this.setLevel(c, c.nivel); } else if (que === 'traje') { if (!this.viste(c, v)) return false; this.followers(); } else return false;
    this.ui.hud(); return true;
  },
  natuDe(c) { return this.prog.natDe(c, this.run.nat?.[this.prog.base(c.id)]); },
  async preguntaYEvoluciona(cola, equipo) {
    for (const [c, a] of cola) { const v = +await this.ui.aprende(c, a); if (v > 0) this.olvida(c, c.ataques[v], a); }
    for (const c of equipo) { const n = c.nivel + (c.linaje?.precoz || 0), e = this.prog.evoluciona(c.id, n, null, c); if (!e) continue; const L = this.prog.ramas(c.id, n); await necesita(L.map(i => vestida(i, c.variante))); await this.evoluciona(c, L.length > 1 && L.includes(e) ? await this.ui.rama(c, L) : e); }
  },
  // Objetos que suben de nivel o hacen evolucionar
  async creceCon(o, c) {
    this.mode = 'choice'; const de = c.nivel, exp0 = (c.exp || 0) / this.prog.K.partida.expNivel, cola = [], nuevos = [], antes = { ...c }; for (let i = 0; i < (o.nivel || 0); i++) this.subeUno(c, cola, nuevos);
    if (o.nivel) { await this.ui.exp([{ c, de, exp0, exp: exp0, sube: o.nivel, nuevos, antes }], this.avisoCaramelos(), f => this.brillaNivel(f)); }
    if (o.evoluciona) { const e = this.prog.evoluciona(c.id, c.nivel, o.id, c); if (e) await this.evoluciona(c, e); }
    if (o.ensena) this.ensena(c, this.prog.porMetodo(c, 'training_item', { item: o.id }), cola); await this.preguntaYEvoluciona(cola, [c]); await this.avisaLinaje(); this.ui.hud(); this.mode = 'explore';
  },

  // Tras un combate: reparte experiencia, sube niveles, aprende y evoluciona
  async crece(equipo, jugaron, nivelRival, mult) {
    const K = this.prog.K.partida, filas = [], cola = []; for (const c of equipo) if (c.linaje?.cura && c.vida > 0) c.vida = Math.min(c.vidaMax, Math.round(c.vida + c.vidaMax * c.linaje.cura / 100));
    for (const c of equipo) {
      const de = c.nivel, exp0 = (c.exp || 0) / K.expNivel, n = this.prog.ganar(c, nivelRival, mult * (1 + (this.run.bonus?.exp || 0) + (c.linaje?.experiencia || 0) / 100) * (jugaron.has(c) ? 1 : K.reserva)), f = { c, de, exp0, exp: c.exp / K.expNivel, sube: n, nuevos: [], antes: { ...c } }; filas.push(f);
      for (let i = 0; i < n; i++) { this.subeUno(c, cola, f.nuevos); }
    }
    await this.ui.exp(filas, this.avisoCaramelos(), f => this.brillaNivel(f));
    await this.preguntaYEvoluciona(cola, equipo); await this.avisaLinaje();
  },
  // En la sala, la criatura que sube de nivel salta dentro de una columna de luz
  brillaNivel(f) {
    const a = this.allies[this.team.indexOf(f.c)]; if (!a || a.off) return; a.flash = 1; a.squash(.7, 1.45); a.celebra = 1.6; this.ui.float(a.top, `¡Nivel ${f.c.nivel}!`, '#ffe08a');
    this.fx.pillar(a.pos, .5, 'luz', 60); this.fx.rise(a.pos, .8, 'electrico', 30); this.fx.burst(a.mid, 34, 'luz', 4, { up: 2, l: .9 }); this.fx.star(a.mid, 2.2, 'luz', .35); this.fx.ring(a.pos, 2.4, 'luz', .5); this.fx.light(a.mid, [1.4, 1.1, .5], 6, 2.4, .8);
  },
  // Apunta una forma como conseguida: sale en el Umbrario y abre lo que trae. Dice si es la primera vez
  alcanza(id) { if (this.meta.seen.includes(id)) return false; this.meta.seen.push(id); return true; },
  async evoluciona(c, e) {
    await necesita([vestida(e, c.variante)]); const antes = c.nombre, i = this.team.indexOf(c), a = this.allies[i], t = this.D.criaturas[e].tipos[0]; snd('potenciar');
    if (a && !a.off) await this.tween(1.1, k => { a.flash = Math.max(a.flash, .35 + .65 * Math.abs(Math.sin(k * k * 22))); a.y = k * .5; a.sy = 1 + Math.sin(k * 40) * .06 * k; const p = a.pos, g = k * 16; for (let j = 0; j < 3; j++) { const q = g + j * 2.1, r = 1.5 * (1 - k) + .3; this.fx.p(p.x + Math.cos(q) * r, .1 + k * 1.8, p.z + Math.sin(q) * r, { vy: 1, l: .5, s: 5, s2: 1, ramp: t }); } });
    const N = this.prog.estrena(c.id, e, c.nivel, c.habilidad), L = this.D.criaturas[e].habilidades; if (L.length && !L.includes(c.habilidad) && this.D.criaturas[c.id].habilidades.includes(c.habilidad)) c.habilidad = L[0]; // su habilidad de serie pasa a ser la de la forma nueva
    if (N.habilidad) c.habilidad = N.habilidad; // y lo que hayas comprado de esa forma
    const de = c.id; c.id = e; const estrena = this.alcanza(e); // alcanzarla una vez la desbloquea para siempre
    this.suceso('evoluciona'); if (!this.D.criaturas[e].evoluciones.length) this.cuentaLinaje(c, 'evolucion'); this.setLevel(c, c.nivel); this.save();
    const cola = []; this.ensena(c, [...this.prog.porMetodo(c, 'evolution'), ...this.prog.alEvolucionar(de, e, c.nivel), ...N.ataques], cola);
    this.followers(); const b = this.allies[i]; if (b && b.id === traje(c)) { b.flash = 1; b.squash(.6, 1.6); this.gfx.flash = .35; this.gfx.flashC = AURA[e] || [1, .95, .8]; this.gfx.shock = { t: 0, p: b.mid, a: 7 }; this.gfx.shake = .2; this.fx.burst(b.mid, 70, t, 5, { up: 2, l: 1 }); this.fx.star(b.mid, 2.6, t, .4); this.fx.ring(b.pos, 3, t, .6); }
    snd('victoria', { gain: .5 }); this.ui.hud(); this.ui.banner(this.D.criaturas[e].nombre, `${antes} evoluciona en`, t, true, estrena ? '¡Evolución desbloqueada en el Umbrario!' : ''); await this.wait(1.9); for (const [q, a] of cola) { const v = +await this.ui.aprende(q, a); if (v > 0) this.olvida(q, q.ataques[v], a); }
  },
  // Fin de la partida: lo ganado por cada especie. Aquí se desbloquean las naturalezas de lo capturado que aún no tuvieras
  cobraEspecies() {
    const R = this.run, L = Object.keys({ ...R.esp, ...R.nat }).map(id => ({ id, n: R.esp[id] || 0, total: this.prog.caramelos(id), nat: [...new Set(R.nat[id] || [])].filter(v => this.prog.consigue(id, v)) }));
    R.esp = {}; R.nat = {}; R.car = {}; return L.filter(f => f.n || f.nat.length).sort((a, b) => b.n - a.n);
  }
};
