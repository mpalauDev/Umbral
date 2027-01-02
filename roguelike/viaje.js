// Las regiones durante la partida: en cuál estás, qué se apunta al completarla, seguir viaje con una criatura heredada, el paso del día y el Hardcore.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, sin gráficos, están en regiones.js; los datos, en regiones.json.
import { rng } from '../nucleo/util.js';
import { necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import { ruleta } from '../interfaz/escenas.js';
import { snd } from '../audio/audio.js';
import { nombra } from './nombres.js';
import { pesosDe, idZona } from './zonas.js';
import { regionDe, regionEn, primera, puestoEn, tramoDe, deRegion, abierta, hardcoreAbierto, siguiente, completa, faseDe, cuentaSala, pesosFase, mezcla, heredables, heredada, sorteaHerencia, efectoHardcore, entierra, placa, alSalon, alMemorial } from './regiones.js';

const reloj = s => `${s >= 3600 ? Math.floor(s / 3600) + ' h ' : ''}${Math.floor(s / 60) % 60} min`;

export const Viaje = {
  // ---------- dónde estás
  get region() { return regionEn(this.D.regiones, this.D.plantas, this.run?.planta || 0); },
  get enPrimera() { return this.region === primera(this.D.regiones); },
  // Puesto de la planta dentro de su región, desde 0: con él se miden las bolas, los premios y las marcas
  get puesto() { return this.archipielago ? this.cuantasGanadas : puestoEn(this.D.regiones, this.D.plantas, this.run?.planta || 0); },
  deAqui(x) { return deRegion(this.D.regiones, x, this.region); },
  // Los entrenadores que se pueden cruzar en esta región
  get rivales() { return Object.fromEntries(Object.entries(this.D.entrenadores.lista).filter(([, t]) => this.deAqui(t))); },
  // La mejor marca es de cada región. La de la primera es la de siempre (meta.marca)
  get marcaRegion() { return this.enPrimera ? this.meta.marca : this.meta.regiones?.marcas?.[this.region.id]; },
  set marcaRegion(m) { if (this.enPrimera) this.meta.marca = m; else ((this.meta.regiones ||= {}).marcas ||= {})[this.region.id] = m; },
  // Si ya te ha recibido el guía de esta región
  get guiaVisto() { return this.enPrimera ? !!this.meta.guia : !!this.meta.regiones?.guias?.includes(this.region.id); },
  set guiaVisto(v) { if (this.enPrimera) this.meta.guia = 1; else if (v && !this.guiaVisto) ((this.meta.regiones ||= {}).guias ||= []).push(this.region.id); },

  // ---------- al ganar
  // La partida acaba de completar su región. Apunta todo lo que queda para siempre y devuelve lo que se cuenta en el botín. Con trucos no entra en el Salón
  ganaRegion() {
    const R = this.run, K = this.D.regiones, m = this.meta, r = this.region, t = tramoDe(this.D.plantas, r); if (!t || R.planta !== t.hasta || R.desde !== t.desde) return [];
    const fecha = Date.now(), L = this.D.gimnasios.lideres.lista.filter(l => deRegion(K, l, r) && m.medallas?.[l.id]).map(l => l.id), q = completa(K, m, r.id, { hardcore: !!R.hardcore, seg: Math.round(R.seg || 0), fecha, sello: R.sello, cadena: R.cadena || 1 }); if (!q.nueva) return [];
    m.ceniza += q.ceniza; if (!R.trucos) alSalon(K, m, placa({ region: r.id, run: R, equipo: this.team, entrenador: R.entrenador, skin: R.skin, medallas: L, fecha })); if (r === primera(K) && !m.regiones.puente) m.regiones.estreno = 1;
    const s = siguiente(K, r.id), sigue = s && abierta(K, m, s.id) && tramoDe(this.D.plantas, s); if (sigue) m.continua = JSON.parse(JSON.stringify({ region: s.id, cadena: (R.cadena || 1) + 1, semilla: (R.seed ^ 0x5bd1e995) | 0, dos: !!R.dos, equipo: this.team.filter(c => !c.muerta).map(c => ({ id: c.id, ivs: c.ivs, naturaleza: c.naturaleza, variante: c.variante, mote: c.mote, j: c.j })) }));
    const nombre = id => regionDe(K, id).nombre; return [
      `Has completado ${r.nombre}${R.hardcore ? ' en Hardcore' : ''} en ${reloj(R.seg || 0)}.${R.trucos ? '' : ' Tu equipo ya está en el Salón de la Fama.'}`,
      ...(q.primera && !R.hardcore ? [`Se abre el Hardcore de ${r.nombre}. Lo eliges en el mapa del capitán, en el puerto.`] : []), ...q.abre.filter(id => tramoDe(this.D.plantas, regionDe(K, id))).map(id => `Se abre una región nueva: ${nombre(id)}.`),
      ...q.premios.map(p => `${p.nombre}: ${p.texto.toLowerCase()}.${p.ceniza ? ` Ganas ${p.ceniza} de ceniza.` : ''}${p.titulo ? ` Ya eres «${p.titulo}».` : ''}`)];
  },
  // Con una región recién completada se puede ir directo a la siguiente. Se guarda en meta.continua, así que cerrar el juego no la pierde. Devuelve true si se sigue viaje
  async ofreceContinuar() {
    const q = this.meta.continua, K = this.D.regiones, r = q && regionDe(K, q.region), t = r && tramoDe(this.D.plantas, r); if (!q) return false; if (!t || !abierta(K, this.meta, r.id)) { delete this.meta.continua; return false; }
    const puede = heredables(K, this.D.criaturas, id => this.prog.base(id), q.equipo.filter(c => this.D.criaturas[c.id]), this.D.piso.legendarios?.numeros).length, duro = hardcoreAbierto(K, this.meta, r.id); snd('mejora');
    const v = await this.ui.modal(`<h2>El viaje sigue</h2><p class="lan">Hay un barco esperando para ir a ${r.nombre}. ${r.texto}</p><div class="cards mun"><button class="card" style="--c:${r.color}" data-v="si" data-k="1" data-enter><kbd>1</kbd>${icon('escalera', r.color, 5)}<b>Seguir a ${r.nombre}</b><span>${puede ? `Eliges una inicial nueva y ${q.dos ? 'cada uno hereda' : 'heredas'} una criatura de tu equipo, al azar` : 'Eliges una inicial nueva'}</span></button>${duro ? `<button class="card" style="--c:#ffb84a" data-v="duro" data-k="2"><kbd>2</kbd>${icon('jefe', '#ffb84a', 5)}<b>Seguir en Hardcore</b><span>${K.hardcore.avisos[0]}</span></button>` : ''}<button class="card" style="--c:#8af0dc" data-v="no" data-k="Escape"><kbd>Esc</kbd>${icon('hoguera', '#8af0dc', 5)}<b>Volver al Refugio</b><span>El barco te lleva cuando quieras, pero sin herencia</span></button></div>`);
    delete this.meta.continua; if (v !== 'si' && v !== 'duro') { this.save(); return false; } this.meta.dos = q.dos; await this.newRun(t.desde, { hardcore: v === 'duro', cadena: q.cadena, heredan: q.equipo, semilla: q.semilla }); return true;
  },

  // ---------- herencia
  // Tras elegir la inicial, la ruleta saca una criatura del equipo que ganó: una por jugador. Ocupa el sitio de la compañera que se encuentra en la primera sala
  async heredaCriatura() {
    const R = this.run, q = R.heredan; if (!q) return; const K = this.D.regiones, C = this.D.criaturas, base = id => this.prog.base(id), nivel = K.herencia.nivel + this.talento('nivel_salida'); let hubo = 0;
    for (let j = 0; j < (R.dos ? 2 : 1); j++) {
      const L = heredables(K, C, base, q.filter(c => C[c.id]), this.D.piso.legendarios?.numeros, R.dos ? j : null), de = sorteaHerencia(L, rng(R.seed * 31 + j + 7)); if (!de) continue; const { id, ...ex } = heredada(base, de), c = this.mio(id, nivel, ex); if (R.dos) c.j = j; nombra(this.D, c); await necesita([id, ...L.map(c => base(c.id))]);
      await ruleta(this, [{ c, nueva: false, marca: null }], { titulo: R.dos ? `Hereda ${R.nombres?.[j] || `el jugador ${j + 1}`}` : 'La que viene contigo', color: this.region.color }, L.map(c => base(c.id))); await this.join(c); hubo++;
    }
    delete R.heredan; if (hubo) R.first = false;
  },

  // ---------- el paso del día
  get fase() { return this.run && this.region.ciclo ? faseDe(this.D.regiones, this.run.dia?.n || 0) : null; },
  // Una sala superada por primera vez acerca la fase siguiente
  pasaDia(id) { if (!this.region.ciclo) return; const f = cuentaSala(this.D.regiones, this.run, `${this.planta.id}:${id}`); if (f) { this.ponFase(); this.ui.banner(f.nombre, 'El cielo cambia sobre las islas', '', true); this.suceso('fase', { fase: f.id }); } this.ui.hud(); },
  // La luz de la fase, que piso-vivo.js mezcla poco a poco con la de cada sala
  // Dormir: hasta la noche o, si ya es de noche, hasta que amanezca
  duerme() { if (!this.region.ciclo) return; const D = this.run.dia ||= { n: 0, vistas: [] }, de = this.fase.id === 'noche'; do D.n++; while ((this.fase.id === 'noche') === de); this.ponFase(); this.ui.banner(this.fase.nombre, 'El cielo ha cambiado mientras dormías', '', true); this.suceso('fase', { fase: this.fase.id }); },
  ponFase() { const f = this.fase; this.prog.fase = f?.id ?? ''; if (this.pv) this.pv.tinte = f && { sunC: f.sol, aT: f.arriba, aB: f.abajo, s1: f.abajo, s2: f.arriba }; document.body.dataset.fase = f?.id ?? ''; },
  // Lo que suma la hora, con las mismas claves que riesgos.json
  efectoFase(clave) { return this.fase?.efectos?.[clave] || 0; },
  // Las salvajes de una región con ciclo: casi todas suyas, alguna de fuera, y según la hora
  pesosRegion(P) {
    const r = this.region; if (this.enPrimera) return P; const K = this.D.regiones, de = primera(K).numeros, F = pesosDe(this.censo, { ...this.planta, numeros: de }, idZona(this.planta, this.run.planta), this.D.captura, this.avance), suya = id => { const n = this.D.criaturas[id].num; return n >= r.numeros[0] && n <= r.numeros[1]; };
    const T = mezcla({ ...Object.fromEntries(Object.entries(F).filter(([id]) => !this.legendarias.has(this.D.criaturas[id].num) && !suya(id))), ...P }, suya, K.mezcla.fuera), f = this.fase; return f ? pesosFase(f, T, id => this.D.criaturas[id].tipos) : T;
  },

  // ---------- Hardcore
  get enHardcore() { return !!this.run?.hardcore; },
  efectoDuro(clave) { return efectoHardcore(this.D.regiones, this.run, clave); },
  // Lo que se pierde de la cura tras cada combate, en tanto por uno
  get penaCura() { return Math.min(1, (this.riesgo('cura') + (this.enHardcore ? this.D.regiones.hardcore.curaCombate : 0)) / 100); },
  // Las debilitadas se pierden: su objeto vuelve a la mochila y su sitio queda libre. Devuelve cuántas
  pierdeCaidas() {
    if (!this.enHardcore) return 0; const L = entierra(this.run, this.team); if (!L.length) return 0; for (const c of L) this.suelta(c); this.team = this.team.filter(c => !c.muerta); this.save();
    this.ui.banner(L.map(c => c.nombre).join(', '), L.length === 1 ? 'Se pierde para siempre' : 'Se pierden para siempre', 'fantasma', true); return L.length;
  },
  // En cuanto cae, también se borra de la partida guardada: cerrar el juego a mitad de un combate no la devuelve
  apuntaMuerte(c) {
    if (!this.enHardcore || this.apuntadas?.has(c)) return; (this.apuntadas ||= new WeakSet()).add(c); const q = this.meta.partida; if (!q) return; const b = id => this.prog.base(id), i = q.team.findIndex(o => b(o.id) === b(c.id) && (o.j ?? 0) === (c.j ?? 0));
    if (i >= 0) q.team.splice(i, 1); (q.run.caidas ||= []).push({ id: c.id, nivel: c.nivel, ...(c.mote ? { mote: c.mote } : {}), planta: this.run.planta });
    if (!q.team.length) q.team = JSON.parse(JSON.stringify(this.team.filter(o => o !== c && o.vida > 0).map(({ mods, ...o }) => o))); this.save();
  },
  // Al cerrar la página en pleno golpe, antes de que se vea caer
  cierraEnCombate() { if (this.enHardcore && this.battle) for (const c of this.team) if (c.vida <= 0) this.apuntaMuerte(c); },
  memorial() { if (this.enHardcore) { entierra(this.run, this.team); alMemorial(this.D.regiones, this.meta, this.region.id, this.run, Date.now()); } }
};
