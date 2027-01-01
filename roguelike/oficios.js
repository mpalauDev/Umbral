// Lo que hacen los entrenadores que se pueden elegir (los "oficios" de personajes.js) y no cabe en un gancho del motor: el botiquín, el huevo, el mapa a medias, las bolas sin fin, cambiar a los salvajes y repetir un combate.
// Son métodos de Game (se añaden a su prototipo en game.js). Textos y números, en rasgos.js. Los del Tricker y el Cazador en combate están en ganchosRasgo (rasgos.js), y robar, en armados.js.
import { RIGHT } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { traje } from '../criaturas/trajes.js';
import { icon } from '../interfaz/icons.js';
import { rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';
import { rasgoDe, disponible, activa } from './rasgos.js';
import { medidor } from './zonas.js';

// ---------- reglas, sin pantalla
// Qué familias pueden venir en el huevo del Criador: las que acaban en una forma evolucionada que llega a esa fuerza. fuerza: total de estadísticas contra la media del catálogo, que vale 100 (medidor, en zonas.js). 131,5 son los 600 puntos de siempre.
// criaturas: las del catálogo; legendaria(num): ¿lo es? Devuelve los id de las primeras formas. Si ninguna llega, la familia más fuerte
export function familiasFuertes(criaturas, legendaria, fuerza) {
  const total = medidor(Object.values(criaturas).map(c => ({ cifras: [c.vida, c.ataque, c.defensa, c.ataqueEsp, c.defensaEsp, c.velocidad] }))), L = [];
  for (const c of Object.values(criaturas)) if (c.previa && c.raiz && !c.formaDe && !c.varianteDe && !legendaria(c.num)) L.push([c.raiz, total({ cifras: [c.vida, c.ataque, c.defensa, c.ataqueEsp, c.defensaEsp, c.velocidad] })]);
  const si = L.filter(q => q[1] >= fuerza); return [...new Set((si.length ? si : L.sort((a, b) => b[1] - a[1]).slice(0, 1)).map(q => q[0]))];
}
// Las salas que el Explorador conoce al llegar. Salen siempre las mismas con la misma semilla, para que recargar no enseñe otras
export function mediaPlanta(salas, inicio, parte, semilla) {
  const L = salas.filter(s => s.id !== inicio && s.tipo !== 'secreta' && !s.oculta).map(s => s.id); return rng(semilla).shuffle(L).slice(0, Math.ceil(L.length * parte));
}
// Cómo estaban las criaturas antes de un combate, y cómo se dejan igual. Se cambian por dentro: el resto del juego las tiene cogidas. Lo que apunta a otra criatura (quién le puso un estado) sigue apuntando a ella. "mods" es de la partida y no se toca
export function foto(criaturas) {
  const vistas = new Map(criaturas.map(c => [c, c])), igual = v => {
    if (!v || typeof v !== 'object' || ![Object.prototype, Array.prototype].includes(Object.getPrototypeOf(v))) return v; if (vistas.has(v)) return vistas.get(v);
    const q = Array.isArray(v) ? [] : {}; vistas.set(v, q); for (const k of Object.keys(v)) q[k] = igual(v[k]); return q;
  };
  return { criaturas: [...criaturas], copia: criaturas.map(({ mods, ...c }) => igual(c)) };
}
export function revela({ criaturas, copia }) { criaturas.forEach((c, i) => { const mods = c.mods; for (const k of Object.keys(c)) delete c[k]; Object.assign(c, copia[i]); if (mods) c.mods = mods; }); }

export const Oficios = {
  get oficio() { return rasgoDe(this.run?.entrenador)?.efecto ?? ''; },
  // Al empezar una partida o retomarla
  ponOficio(nueva) {
    const R = this.run, q = rasgoDe(R.entrenador); if (this.oficio === 'cazador' && this.D.bolas[0]) R.bolas[this.D.bolas[0].id] ||= 1;
    if (!nueva || this.oficio !== 'cria') return; const L = familiasFuertes(this.D.criaturas, n => this.legendarias.has(n), q.fuerza); if (L.length) (R.huevos ||= []).push({ faltan: q.combates, id: L[Math.floor(this.rnd() * L.length)] });
  },
  // ---------- Cazador
  get bolasSinFin() { return this.oficio === 'cazador' && !!this.D.bolas[0]; },
  sinFin(id) { return this.bolasSinFin && id === this.D.bolas[0]?.id; },
  // ---------- Explorador
  mitad(piso) { const q = rasgoDe(this.run.entrenador); this.run.mitad = { planta: this.run.planta, salas: this.oficio === 'explora' ? mediaPlanta(piso.salas, piso.inicio, q.valor, this.run.seed + this.run.planta * 131 + 7) : [] }; return this.run.mitad.salas; },
  enMitad(s) { const m = this.run?.mitad; return !!m && m.planta === this.run.planta && m.salas.includes(s.id); },
  // ---------- Curandero
  get botiquin() { return disponible(this.run, 'botiquin'); },
  usaBotiquin() {
    if (this.mode !== 'explore' || this.battle || this.oficio !== 'botiquin') return; const p = this.hero.position, no = t => { snd('ui_error'); this.ui.float(p.clone().setY(2.4), t, '#ffb0a0'); };
    if (!this.botiquin) return no('Se recarga en la próxima planta'); if (!this.team.some(c => c.vida > 0 && c.vida < c.vidaMax)) return no('Tu equipo está sano');
    const q = activa(this, 'botiquin', undefined, false); this.cura(q.valor); this.heroCast = 1; setTimeout(() => { this.heroCast = 0; }, 400); this.fx.ring(p, 3, 'planta', .6); for (const a of [this.hero.position, ...this.allies.map(a => a.pos)]) this.fx.rise(a, .6, 'planta', 24); this.ui.float(p.clone().setY(2.6), `${q.nombre}: +${Math.round(q.valor * 100)}% a todo el equipo`, '#9cf07c'); this.ui.hud();
  },
  pintaOficio() {
    let b = this.bOficio; if (!b) { b = this.bOficio = document.createElement('button'); b.id = 'hab'; b.type = 'button'; b.onclick = () => { b.blur(); this.usaBotiquin(); }; document.querySelector('#ui').append(b); }
    b.hidden = !this.run || this.oficio !== 'botiquin'; if (b.hidden) return; const q = rasgoDe(this.run.entrenador), si = !!this.botiquin, k = `${si}`; b.classList.toggle('gastada', !si); if (b._k === k) return; b._k = k;
    b.innerHTML = `${icon('botiquin', si ? '#9cf07c' : '#8a7a98', 3)}<span><b>${q.nombre}</b><small>${si ? `Cura un ${Math.round(q.valor * 100)}%` : 'Próxima planta'}</small></span>${matchMedia('(pointer:coarse)').matches ? '' : '<kbd>R</kbd>'}`;
  },
  // ---------- en combate
  // Lo que las mechas y la puntería hacen a los rivales antes de empezar
  afinaRivales(T, duro, segunda) { const menos = (1 - this.mecha('vida_rival') / 100) * (duro && this.has('vela_de_vigilia') ? .88 : 1), facil = segunda ? 100 : this.punteria().puntos; for (const c of T) { if (menos < 1) c.vida = Math.max(1, Math.round(c.vida * menos)); if (facil) c.facil = facil; } },
  // La habilidad que se puede usar ahora en el combate b: { k, nombre, texto, icono, color } o null
  habilidadCombate(b) {
    const q = disponible(this.run, 'rebobina') ?? disponible(this.run, 'baraja_salvajes'); if (!q) return null;
    if (q.efecto === 'rebobina') return b.round > 1 ? { k: 'rebobina', nombre: 'Reiniciar', icono: 'reloj', color: '#67dcff' } : null; // en la primera ronda no hay nada que deshacer
    return !b.tr && !b.boss && !this.enCamara && !b.res.length && !b.caught.length && !b.beaten.length && !this.segunda && this.foeT.every(c => !c.errante && !c.jefe && !c.entrenador) ? { k: 'baraja_salvajes', nombre: 'Otros salvajes', icono: 'dado', color: '#ffd66a' } : null;
  },
  // ---------- Suertudo: otros salvajes del mismo sitio, tantos como había y de otras familias si las hay
  async otrosSalvajes() {
    const T = this.foeT, s = this.sala, antes = T.map(c => c.id), F = new Set(antes.map(i => this.prog.base(i))); let N = null;
    for (let i = 0; i < 8; i++) { N = this.grupoSitio(s, this.claseSalvaje ?? { forma: 'hierba' }, { anteriores: antes }).slice(0, T.length); if (N.every(c => !F.has(this.prog.base(c.id)))) break; }
    N = N.map(c => structuredClone(c)); await necesita(N.flatMap(c => [c.id, traje(c)])); for (const c of N) this.M.entrar(this.M.recarga(c)); this.preparaEquipo(N); this.afinaRivales(N, false, false); T.splice(0, T.length, ...N); this.visto(); this.nuevas = null; return N;
  },
  // ---------- Viajero del tiempo
  fotoCombate() {
    if (!disponible(this.run, 'rebobina')) return null; const R = this.run, sitio = a => ({ pos: a.pos.clone(), crece: a.crece });
    return { ...foto([...this.team, ...this.foeT]), equipo: [...this.team], foe: this.foe, tr: this.tr, trPos: this.tr?.pos.clone(), sitios: this.tr ? [] : this.foes.map(sitio), heroe: this.hero.position.clone(), giro: this.hero.rotation.y, bolas: { ...R.bolas }, bolsa: { ...this.menu.bolsa }, partida: this.meta.partida && structuredClone(this.meta.partida) };
  },
  // Se ha perdido: ¿se gasta la habilidad para repetirlo?
  async ofreceRebobinar() {
    const q = disponible(this.run, 'rebobina'); if (!q) return false;
    return await this.ui.modal(`<h2>${q.nombre}</h2><p>Has perdido, pero puedes volver al principio del combate. Una vez por planta.</p><button class="go" data-v="si" data-k="1" data-enter>Reiniciar el combate</button><button class="lnk" data-v="no" data-k="Escape">Aceptar la derrota</button>`) === 'si';
  },
  // Todo vuelve a como estaba al empezar y se pelea otra vez. f: lo que devolvió fotoCombate
  async rebobina(f, b) {
    const R = this.run, h = this.hero.position, g = this.gfx; activa(this, 'rebobina', undefined, false); this.mode = 'trans'; snd('potenciar', { rate: .6 }); this.ui.banner(rasgoDe(R.entrenador).nombre, 'El combate empieza otra vez', 'hielo', true); g.sat = .2; g.wipeAt = h.clone().setY(1); await this.tween(.4, t => { g.wipe = 1 - t; });
    revela(f); this.team = [...f.equipo]; R.bolas = { ...f.bolas }; R.bolsa = { ...f.bolsa }; if (f.partida) { this.meta.partida = f.partida; (this.meta.partida.run.rasgos ||= {}).rebobina = R.rasgos.rebobina; this.apuntadas = null; this.save(); }
    for (const u of b.all) u.act.dispose(); for (const a of [...this.allies, ...this.foes]) a?.dispose(); this.allies = []; h.copy(f.heroe); this.hero.rotation.y = f.giro; this.tr = f.tr;
    if (f.tr) { f.tr.pos.copy(f.trPos); this.foes = []; this.foe = f.foe; } else { this.foes = f.sitios.map((q, i) => { const a = this.spawnAct(traje(this.foeT[i])); if (q.crece) a.agranda(q.crece); a.pos.copy(q.pos); a.home = q.pos.clone(); return a; }); this.foe = this.foes[0]; }
    this.followers(); this.ui.hud(); g.sat = 1.08; g.target.copy(h).addScaledVector(RIGHT, .5); g.wipeAt = h.clone().setY(1); await this.tween(.3, t => { g.wipe = t; }); g.wipeAt = null; this.mode = 'explore';
  }
};
