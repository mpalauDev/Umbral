// Lo que el personaje gana y gasta durante la partida: mechas, llaves, ceniza, bolas de captura, barreras de los atajos, botín, y guardar la partida entre plantas.
// Son métodos de Game (se añaden a su prototipo en game.js). Los datos están en poderes.json y partida.json; las reglas de las mechas, en mechas.js.
import { alDia, cuantas, quedan, sorteaBola } from './bolas.js';
import { alDia as clasesAlDia } from './lecciones.js';
import { mechaDe, prendidas, nivelReal, valorDe, textoDe, ofrece } from './mechas.js';
import { skinOf, wear } from '../refugio/skins.js';
import { pasiva } from './personajes.js';
import { rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

// Cómo se llama cada barrera y qué se dice cuando no la puedes abrir
export const BARRERA = {
  rocas: { nombre: 'Paso con rocas', icono: 'piedra', abre: 'rómpelo a golpes', falta: 'te falta una habilidad', no: 'Aún no sabes romper rocas', hecho: 'Atajo abierto' },
  reja: { nombre: 'Atajo cerrado', icono: 'cerradura', abre: 'rómpelo a golpes', falta: 'se abre desde el otro lado', no: 'Se abre desde el otro lado', hecho: 'Atajo abierto' },
  zarzas: { nombre: 'Paso con zarzas', icono: 'planta', abre: 'préndelas', falta: 'necesitas una criatura de tipo fuego', no: 'Solo las quema una criatura de tipo fuego', hecho: 'Atajo abierto' },
  sello: { nombre: 'Sello de luz', icono: 'luz', abre: 'ábrelo', falta: 'pide una bola', no: 'El sello pide una bola y no te queda ninguna', hecho: 'Sello abierto' },
  cerradura: { nombre: 'Cámara sellada', icono: 'cerradura', abre: 'ábrela', falta: 'necesitas una llave', no: 'Necesitas una llave', hecho: 'Cerradura abierta' },
  // Solo en las islas (peligros.js)
  corriente: { nombre: 'Puerta eléctrica', icono: 'electrico', abre: '', falta: 'sin corriente', no: 'No le llega la corriente', hecho: '' },
  lamparas: { nombre: 'Portón de la mina', icono: 'fuego', abre: '', falta: 'está todo apagado', no: 'El portón no se mueve', hecho: '' },
  medallas: { nombre: 'Paso cerrado', icono: 'cerradura', abre: '', falta: 'te faltan medallas', no: 'Aún no te dejan pasar', hecho: '' },
  invisible: { nombre: 'Aquí no hay nada', icono: 'duda', abre: 'y aun así no pasas', falta: '', no: '', hecho: 'Había alguien en medio' },
  // No se abren a golpes, depende de cómo esté el mar (archipielago.js)
  marea_baja: { nombre: 'El mar tapa el paso', icono: 'agua', abre: '', falta: 'con marea baja. Se cambia en la rueda', no: 'El camino está bajo el agua', hecho: '' },
  marea_alta: { nombre: 'Pasarela varada', icono: 'agua', abre: '', falta: 'con marea alta. Se cambia en la rueda', no: 'Sin agua debajo, la pasarela no llega', hecho: '' }
};
const VERSION = 2, FUERA = ['mapa', 'puntos', 'hecho', 'car', 'hierba']; // lo que se rehace al volver a generar la planta

export const Farol = {
  // ---------- mechas
  // Cuánto vale un efecto de poderes.json con lo que llevas; 0 si nada
  mecha(efecto) { return this.run ? valorDe(this.D.poderes, this.run.pod, efecto) + this.favor('mecha:' + efecto) : 0; },
  mechas() { const K = this.D.poderes, T = this.run?.pod || {}, P = prendidas(K, T); return K.lista.filter(m => T[m.id]).map(m => { const n = nivelReal(K, T, m); return { ...m, nivel: T[m.id], real: n, prendida: P.includes(m.llama), dice: textoDe(m, n), color: K.llamas[m.llama].color }; }); },
  luzFarol() { const K = this.D.poderes, P = this.run ? prendidas(K, this.run.pod) : [], u = K.lista.find(m => m.id === this.run?.ultima)?.llama, l = P.includes(u) ? u : P[0]; this.lamp.c = (l ? K.llamas[l].luz : skinOf(this.run ? (this.run.skin || this.meta.skinAnterior || 'farolera') : this.meta.skin).luz).slice(); },
  // Elegir una mecha. Barajar cuesta ceniza, cada vez más. Devuelve si se ha llevado alguna
  async eligeMecha(titulo = 'Elige una mecha') {
    const R = this.run, T = this.D.poderes, K = this.enHardcore ? { ...T, lista: T.lista.filter(m => m.efecto !== 'rescate') } : T, n = 3 + (this.has('cuarta_mecha') ? 1 : 0); let L = ofrece(K, R.pod, n, this.rnd), precio = K.barajar.precio;
    if (!L.length) { this.gana(25, this.hero.position); this.ui.float(this.hero.position.clone().setY(2.4), 'No te caben más mechas', '#ffe08a'); return false; }
    snd('reliquia', { gain: .5 }); let id; for (;;) {
      const P = prendidas(K, R.pod), F = L.map(m => { const t = { ...R.pod, [m.id]: (R.pod[m.id] || 0) + 1 }, a = nivelReal(K, R.pod, m), d = nivelReal(K, t, m); return { ...m, tengo: R.pod[m.id] || 0, max: K.max, antes: a ? textoDe(m, a) : '', dice: textoDe(m, d), F: K.llamas[m.llama], prende: !P.includes(m.llama) && prendidas(K, t).includes(m.llama) }; });
      id = await this.ui.mechas(F, titulo, R.ceniza >= precio ? precio : 0); if (id !== 'baraja') break;
      R.ceniza -= precio; precio += K.barajar.sube; L = ofrece(K, R.pod, n, this.rnd, L.map(m => m.id)); snd('cambio'); this.ui.hud();
    }
    const m = mechaDe(K, id), antes = prendidas(K, R.pod); R.pod[id] = (R.pod[id] || 0) + 1; R.ultima = id; for (const c of this.team) this.setLevel(c, c.nivel); this.luzFarol(); const p = this.hero.position, nueva = !antes.includes(m.llama) && prendidas(K, R.pod).includes(m.llama);
    snd('mejora'); this.fx.burst(p.clone().setY(1.4), nueva ? 90 : 45, 'luz', nueva ? 5 : 3.5, { up: 2 }); this.fx.ring(p, nueva ? 3.4 : 2, 'luz'); if (nueva) { this.gfx.shake = .2; this.gfx.flash = .3; this.ui.banner(`Prende la ${K.llamas[m.llama].nombre.toLowerCase()}`, 'Sus mechas valen un nivel más', '', true); } this.ui.hud(); return true;
  },

  // ---------- llaves y ceniza
  gana(n, p) { const R = this.run, t = n * (1 + (this.mecha('ceniza') + this.talento('ceniza') + pasiva(R.entrenador, 'ceniza') + this.riesgo('ceniza') + (this.don('ceniza_mas')?.valor ?? 0) + (this.don('ceniza_palacio')?.valor ?? 0) + (this.don('ceniza_costa')?.valor ?? 0)) / 100) + (R.resto || 0), k = Math.floor(t + 1e-6); R.resto = t - k; R.ceniza += k; this.suceso('ceniza', {}, k); if (p && k) this.ui.float(p.clone().setY(1.6), `+${k} ceniza`, '#d8cfe8'); this.ui.hud(); return k; },
  daLlaves(n, p, callado) { if (!n) return; this.run.llaves += n; snd('recoger'); if (p && !callado) this.ui.float(p.clone().setY(1.9), n === 1 ? '+1 llave' : `+${n} llaves`, '#ffd45a'); this.ui.hud(); if (p) this.ensenaAviso('llave', 'Tienes una llave. Abre un cofre de hierro o la cámara sellada de una planta.'); },

  // ---------- bolas de captura. Las reglas, en bolas.js; cuáles hay, en items.json del catálogo
  bola(id) { return this.D.bolas.find(b => b.id === id); },
  get cuantasBolas() { return this.bolasSinFin ? Infinity : cuantas(this.run.bolas); },
  // Las que te quedan, de peor a mejor
  get misBolas() { return quedan(this.D.bolas, this.run.bolas); },
  // Lo que ayudan a capturar las mejoras. Una mejora nueva de entrenador se suma aquí. salida: bolas de más al empezar; puntos: los que se suman al porcentaje
  punteria() { return { salida: this.talento('bolas_salida'), puntos: this.mecha('captura') + this.entrena('captura') + (this.don('captura')?.valor ?? 0) }; },
  ponBola(id, n = 1) { const T = this.run.bolas; T[id] = (T[id] || 0) + n; this.ui.hud(); },
  // Encuentras n bolas: cada una se sortea según la planta
  daBolas(n, p) { if (!n) return; const T = {}; for (let i = 0; i < n; i++) { const id = sorteaBola(this.D.bolas, 'hallazgo', this.puesto, this.rnd); if (id) T[id] = (T[id] || 0) + 1; } for (const [id, k] of Object.entries(T)) { this.ponBola(id, k); if (p) this.ui.float(p.clone().setY(2.2), `${this.ui.dibBola(id, 1.5)} +${k} ${this.bola(id).nombre}`, '#8af0dc'); } return T; },
  gastaBola(id) { const T = this.run.bolas; if (this.sinFin(id)) return true; if (!(T[id] > 0)) return false; if (!--T[id]) delete T[id]; this.ui.hud(); return true; },
  // Paga n bolas con las peores que lleves
  pagaBolas(n) { for (let i = 0; i < n; i++) { const b = this.misBolas[0]; if (b) this.gastaBola(b.id); } },
  // Gasta n llaves si las hay. Con la mecha adecuada, a veces no se gastan
  usaLlave(n = 1) { const R = this.run; if (R.llaves < n) return false; if (this.rnd() * 100 < this.mecha('ganzua')) this.ui.float(this.hero.position.clone().setY(2.4), 'La llave aguanta', '#9cf07c'); else R.llaves -= n; this.ui.hud(); return true; },
  // Quita parte de la vida actual a todo el equipo, sin debilitar a nadie
  pagaVida(k) { for (const [i, c] of this.team.entries()) { if (c.vida <= 0) continue; const v = c.vida; c.vida = Math.max(1, Math.round(v * (1 - k))); if (this.allies[i] && v > c.vida) { this.ui.dmg(this.allies[i].top, v - c.vida, '#ff8a7a'); this.allies[i].flash = 1; } } snd('golpe'); this.gfx.shake = .15; this.ui.hud(); },

  // ---------- barreras de los atajos
  // Las zarzas solo las quema una criatura de tipo fuego de tu equipo, esté como esté: aquí, la primera que haya
  get quienQuema() { return this.team.find(c => c.tipos.includes('fuego')); },
  // { ok, gasta }: si la puedes abrir ahora y qué te cuesta ('' si nada)
  puedeAbrir(tipo) {
    if (tipo.startsWith('marea_') || ['corriente', 'lamparas', 'medallas'].includes(tipo)) return { ok: false, gasta: '' }; if (tipo === 'invisible') return { ok: true, gasta: '' };
    if (tipo === 'zarzas') return { ok: !!this.quienQuema, gasta: '' };
    const p = this.mecha('paso'), R = this.run, K = this.D.piso.atajos; if (tipo === 'rocas' || tipo === 'reja') return { ok: !!this.don('rompe_rocas') || p >= (tipo === 'rocas' ? 1 : 2), gasta: '' };
    if (tipo === 'sello') return this.don('abre_sellos') || p >= 3 ? { ok: true, gasta: '' } : { ok: this.cuantasBolas >= K.sello, gasta: 'bola' }; return p >= 4 || this.ganzua() ? { ok: true, gasta: '' } : { ok: R.llaves > 0, gasta: 'llave' };
  },
  abreBarrera(tipo) { const q = this.puedeAbrir(tipo); if (!q.ok) return false; if (q.gasta === 'bola') this.pagaBolas(this.D.piso.atajos.sello); if (q.gasta === 'llave') this.usaLlave(); if (tipo === 'cerradura' && this.mecha('paso') < 4) this.ganzua(true); if (tipo === 'zarzas') this.arden(); if (tipo === 'invisible') this.asomaInvisible(); return true; },
  // Tu criatura prende las zarzas. Con el objeto clave, además, el equipo se cura un poco al calor
  arden() { const p = this.hero.position, a = this.allies[this.team.indexOf(this.quienQuema)]; this.ui.float(p.clone().setY(p.y + 2.6), `¡${this.quienQuema.nombre} las quema!`, '#ffb060'); if (a) { a.squash(1.2, .8); this.fx.burst(a.top, 18, 'fuego', 2.4, { up: 1 }); } const k = this.don('quema_zarzas')?.valor; if (k) this.cura(k / 100); },

  // ---------- botín: provisiones para elegir junto a las reliquias
  daBotin(b) { const p = this.hero.position; this.daLlaves(b.llaves, p); this.daBolas(b.bolas, p); if (b.ceniza) this.gana(b.ceniza, p); if (b.cura) this.cura(b.cura); snd('recoger'); },

  // La primera vez que aparece algo, un consejo. Se recuerda entre partidas
  ensenaAviso(clave, texto) { const A = this.meta.avisos ||= []; if (A.includes(clave)) return; A.push(clave); this.save(); this.ui.tip(texto); const t = this.ui._tip; this.wait(7).then(() => { if (this.ui._tip === t) this.ui.tip(''); }); },

  // ---------- guardar entre plantas: se anota al llegar a cada una y se retoma desde su entrada
  guardaPartida() { const R = Object.fromEntries(Object.entries(this.run).filter(([k]) => !FUERA.includes(k))); this.meta.partida = JSON.parse(JSON.stringify({ v: VERSION, id: this.planta.id, run: { ...R, medallaGuardada: 1 }, team: this.team.map(({ mods, ...c }) => c) })); this.save(); },
  // La partida a medias, si sigue valiendo con los mods de ahora
  get aMedias() { const q = this.meta.partida, C = this.D.criaturas; return q?.v === VERSION && (q.team?.length || q.run.elige) && q.team.every(c => C[c.id] && c.ataques.every(a => this.D.ataques[a])) && this.D.plantas[q.run.planta] && q.run.sts.every(i => C[i]) && q.run.rel.every(i => this.R.some(r => r.id === i)) ? q : null; },
  async continuar() {
    const q = JSON.parse(JSON.stringify(this.aMedias)); document.body.classList.remove('title', 'hub'); this.run = { ent: {}, ...alDia(this.D.bolas, q.run), car: {} }; { const n = clasesAlDia(this.D.entrenador, this.run); if (n) this.run.salida = { mejoras: n + (this.run.salida?.mejoras || 0), reliquias: this.run.salida?.reliquias || 0, mechas: this.run.salida?.mechas || 0 }; } this.run.pod = Object.fromEntries(Object.entries(this.run.pod).filter(([id]) => mechaDe(this.D.poderes, id))); wear(this, this.run.skin || this.meta.skinAnterior || 'farolera'); this.team = q.team.map(c => ({ ...c, mods: this.run.mods })); this.active = 0; this.ponMejoras(); this.rnd = rng(this.run.seed + this.run.planta * 31 + 1); this.luzFarol(); this.ponOficio(false); this.rescataMedalla(); await this.bajar(true); if (this.archipielago && this.run?.medallas?.includes(this.planta.id) && !this.planta.fin) await this.ofreceZarpar();
  },
  // Empezar una partida nueva con otra a medias: la ceniza que llevaba no se pierde
  cierraAMedias() { const q = this.meta.partida; if (!q) return; this.meta.ceniza += q.run?.ceniza || 0; delete this.meta.partida; this.save(); }
};
