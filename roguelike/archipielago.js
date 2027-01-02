// Las regiones de islas durante la partida: ir y volver en barco, viajar entre hogueras, mover la marea, cavar cofres y encontrarlo todo como lo dejaste.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, sin gráficos, están en islas.js; los datos, en islas.json; el paisaje, en escenario/isla.js.
// En la partida: run.marea, cómo está el mar en todas; run.islas, { id de planta: resumen } de las que has dejado; run.medallas, las plantas cuyo líder has vencido en esta partida.
import * as THREE from '../vendor/three.module.min.js';
import { chest } from '../escenario/world.js';
import { icon } from '../interfaz/icons.js';
import { construirIsla } from '../escenario/isla.js';
import { monton } from '../escenario/lugares.js';
import { pisoIsla, cambiaMarea, otraMarea, pasaMarea, movil, resumen, repone, falta } from './islas.js';
import { tramoDe } from './regiones.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), CON_TRATO = ['encuentro', 'secreta', 'guarida'];

export const Archipielago = {
  get archipielago() { return !!this.region?.archipielago; },
  // La ficha de esta isla en islas.json, o null si la planta no lo es
  get isla() { return this.D.islas?.lista[this.planta?.id] ?? null; },
  get marea() { return this.run.marea ?? this.isla?.inicioMarea ?? 'baja'; },
  get cuantasGanadas() { return this.run?.medallas?.filter(id => !this.D.plantas.find(p => p.id === id)?.fin).length || 0; },
  // Cuántas medallas hay en la región, sin contar a quien guarda el final
  get cuantosLideres() { const t = tramoDe(this.D.plantas, this.region); return t ? this.D.plantas.slice(t.desde, t.hasta + 1).filter(p => !p.fin && this.D.gimnasios.lideres.lista.some(l => l.planta === p.id)).length : 0; },
  // Las islas de la región, en el orden de plantas.json: { p, i: su puesto, aqui, pisada, hoguera: si ya se ha encontrado, ganada, cerrada: lo que falta para ir, sinLider }
  islas() {
    const t = tramoDe(this.D.plantas, this.region), R = this.run; if (!t) return []; return this.D.plantas.slice(t.desde, t.hasta + 1).map((p, k) => {
      const i = t.desde + k, aqui = i === R.planta, v = (aqui ? R.mapa : R.islas?.[p.id])?.visitadas ?? [], h = this.D.islas.lista[p.id]?.salas.find(s => s.tipo === 'hoguera')?.id; return { p, i, aqui, pisada: aqui || !!R.islas?.[p.id], sinLider: !!this.D.islas.lista[p.id]?.sinLider, cerrada: falta(this.D.islas.lista[p.id], { medallas: this.cuantasGanadas, carrera: !!R.carrera?.hecha, pisada: aqui || !!R.islas?.[p.id] }), hoguera: v.includes(h) ? h : null, ganada: !!R.medallas?.includes(p.id) };
    });
  },
  pisoDeIsla(criaturas, pesos) { return pisoIsla({ semilla: this.run.seed + this.run.planta * 7919, def: this.isla, marea: this.marea, criaturas, pesos }); },

  // ---------- irse y volver
  get puedeZarpar() { return this.archipielago && !!this.pv && !this.battle && !this.enCamara && ['explore', 'menu', 'choice'].includes(this.mode) && this.pv.limpia(this.pv.actual) && !this.foe?.alert; },
  apuntaIsla() { const R = this.run; if (R.mapa) (R.islas ||= {})[this.planta.id] = resumen(R.mapa, this.pv.paso.filter(p => p.abierto && !movil(p.e)).map(p => p.e.id), R.hecho, R.puntos); },
  // Rumbo a otra isla: se desembarca en su muelle, o en la sala que se diga si ya la conoces
  // paso: se llega por otro camino (buceando, corriendo), así que da igual que el barco no pueda
  async zarpa(id, sala = '', paso = false) {
    const q = this.islas().find(q => q.p.id === id); if (!q || q.aqui || !this.puedeZarpar || sala && !q.hoguera || q.cerrada && !paso) return false; if (!paso && this.tocaDiluvio()) { this.empiezaDiluvio(); return true; } this.run.viajes = (this.run.viajes || 0) + 1; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; this.apuntaIsla(); this.run.planta = q.i; this.run.llega = sala; snd('escaleras'); await this.bajar(); return true;
  },
  // De una hoguera a otra, de esta isla o de otra
  puedeIrHoguera(id) { const q = this.islas().find(q => q.p.id === id); return !!q?.hoguera && (q.aqui ? this.puedeViajar(q.hoguera) : this.puedeZarpar); },
  async vaHoguera(id) { const q = this.islas().find(q => q.p.id === id); if (!q || !this.puedeIrHoguera(id)) return false; return q.aqui ? this.viajar(q.hoguera) : this.zarpa(id, q.hoguera); },
  // Con el piso ya montado: deja abierto lo que lo estaba y pone la marea
  reponeIsla(piso, r) {
    const R = this.run, pv = this.pv; if (r) { const m = repone(piso, r); R.hecho = m.hecho; Object.assign(pv.mapa, { visitadas: m.visitadas, conocidas: m.conocidas, limpias: m.limpias }); for (const p of pv.paso) if (m.abiertos.has(p.e.id)) p.abierto = true; }
    for (const p of pv.paso) if (movil(p.e)) p.abierto = pasaMarea(piso, p.e);
  },

  ponPaisaje(piso) { const pv = this.pv, q = construirIsla(piso, this.isla, { visible: id => !!pv.sala[id]?.room?.group.visible, techado: () => !!pv.sala[pv.actual]?.room?.th.techo }); q.marea(+(piso.marea === 'alta')); pv.ponPaisaje(q); },

  // ---------- cada sala
  // Lo que se pone al entrar en una sala de isla que no estaba montada. vuelve: ya la conocías de antes
  montaIsla(s, r, vuelve) {
    if (vuelve) { if (s.usada && !s.mapa) { if (r.cofre) r.cofre.lid.rotation.x = -1.9; this.quita(s); } r.llena = true; for (const j of r.jars) { j.on = false; j.m.visible = false; } }
    const P = this.run.puntos[s.id] ||= []; if (s.id === this.isla.faro) this.ponRueda(P, s, r); if (s.tipo === 'inicio') { this.ponBarco(P, s, r); if (this.isla.faro) this.ensenaAviso('marea_faro', 'Aquí el mar sube y baja, pero lo decides tú: en cada isla hay una rueda. En el mapa es la sala con una gota.'); } if (s.tipo === 'hoguera') this.ponHogueras(P); if (s.enterrado && !s.gastos?.includes('tierra')) this.ponEnterrado(P, s, r); this.ponRestos(s, r);
  },
  // ¿Hace falta montar lo de esta sala? Lo que se gasta entero no vuelve a salir
  montaDeVuelta(s) { return !(CON_TRATO.includes(s.tipo) && (s.usada || this.run.hecho[s.id])); },
  ponBarco(P, s, r) { const p = r.muelle ?? V(3, 0, 0); P.push({ p, y: 2.6, cerca: 2.2, lejos: 8, fijo: true, html: c => `${icon('agua', '#8ad0ff', 2)}<b>El barco</b>${c ? '<span>ir a otra isla</span>' : ''}`, go: () => this.eligeIsla() }); },
  // Desde la segunda isla, cualquier hoguera lleva a las que ya conoces
  ponHogueras(P) { P.push({ p: V(-1.9, 0, 1.9), y: 1.7, cerca: 1.5, lejos: 4, fijo: true, vale: () => this.islas().some(q => q.pisada && !q.aqui), html: c => `${icon('cambio', '#ffd45a', 2)}<b>Otras islas</b>${c ? '<span>viajar</span>' : ''}`, go: () => this.eligeIsla(true) }); },

  // ---------- la marea
  // ¿Es esta sala la del faro? Se anuncia por su nombre, aunque dentro haya un cofre
  esFaro(s) { return !!this.isla?.faro && s.id === this.isla.faro; },
  ponRueda(P, s, r) {
    const p = r.rueda ?? V(2, 0, -1), K = this.D.islas.mareas; P.push({ p, y: 2.5, cerca: 2, lejos: 9, fijo: true, vale: () => this.pv.limpia(s.id), html: c => { const o = K[otraMarea(this.marea)]; return `${icon(o.icono, o.color, 2)}<b>La rueda de la marea</b>${c ? `<span>${otraMarea(this.marea) === 'alta' ? 'sube' : 'baja'} la marea</span>` : ''}`; }, go: () => { if (this.mode === 'explore') return this.giraMarea(); } });
    this.ensenaAviso('marea', 'La rueda mueve el mar. Con marea baja asoman caminos; con marea alta flota lo que estaba varado. También cambia el tiempo en los combates.');
  },
  async giraMarea() {
    const R = this.run, antes = this.marea, m = otraMarea(antes), K = this.D.islas.mareas[m], pv = this.pv, piso = R.mapa.piso; this.mode = 'trans'; this.heroSpd = 0; this.sinEtiquetas(); snd('puerta'); this.gfx.shake = .25; const ruta = pv.paisaje, a = ruta?.nivel ?? 0, b = m === 'alta' ? 1 : 0;
    for (const p of pv.paso) if (p.e.marea && p.e.marea !== m) p.abierto = false; // los pasos que se van a tapar se quitan antes de que suba el agua
    await this.tween(1.5, t => { const k = t * t * (3 - 2 * t); ruta?.marea(a + (b - a) * k); if (Math.random() < .2) this.gfx.shake = .06; }); if (this.run !== R) return;
    R.marea = m; for (const id of cambiaMarea(piso, m)) { pv.rehace(id); delete R.puntos[id]; pv.sala[id].s.montada = false; } for (const p of pv.paso) if (p.e.marea) p.abierto = pasaMarea(piso, p.e); pv.ver(); this.ponFase(); this.trasMarea(antes, m);
    snd('reliquia', { gain: .6 }); this.ui.banner(K.nombre, K.texto, m === 'alta' ? 'agua' : 'fuego', true); this.ui.hud(); this.mode = 'explore';
  },
  // El tiempo que hace aquí, que también se nota al combatir; '' si ninguno
  get clima() { return this.isla && !this.enCamara ? this.D.islas.climas[this.marea] ?? '' : ''; },

  // ---------- cofres bajo tierra
  ponEnterrado(P, s, r) {
    const { x, z } = s.enterrado, p = V(x, 0, z), u = { p, y: 1.4, cerca: 1.5, lejos: 1.9, vale: () => this.pv.limpia(s.id), html: c => `${icon('tierra', '#dcb468', 2)}<b>Tierra removida</b>${c ? '<span>cavar</span>' : ''}`, go: () => this.cava(s, r, u) }; u.m = monton(r, x, z); P.push(u);
  },
  async cava(s, r, u) {
    const K = this.D.piso.cofres.madera, c = chest(r.group, 'madera'); this.puntos.splice(this.puntos.indexOf(u), 1); this.run.puntos[s.id] = this.puntos; (s.gastos ||= []).push('tierra'); this.sinEtiquetas(); this.mode = 'trans'; this.heroSpd = 0; c.g.position.copy(u.p).setY(-1.2);
    for (let i = 0; i < 3; i++) { this.heroCast = 1; snd('golpe', { gain: .5, rate: .8 }); this.fx.dust(u.p, 16, 1.6); this.fx.burst(u.p.clone().setY(.2), 16, 'piedra', 2.4, { up: 2, x: { add: 0 } }); this.gfx.shake = .08; await this.wait(.28); this.heroCast = 0; u.m.scale.y = Math.max(.01, 1 - (i + 1) / 3); await this.wait(.1); } u.m.visible = false;
    const l = this.luz(r, u.p.clone().setY(1.2), [1.3, 1, .4], 5, 1.2, 1); snd('derrumbe', { gain: .5 }); await this.tween(.5, t => { c.g.position.y = -1.2 * (1 - t) ** 2; }); r.colliders.push({ x: u.p.x, z: u.p.z, r: .8 }); this.mode = 'explore'; this.suceso('paso', { tipo: '' });
    return this.openChest(c, l, { ...K, nombre: 'Cofre enterrado', ceniza: K.ceniza * 3 * (this.don('entierro')?.valor ?? 1) }, 'madera');
  },

  // ---------- el líder
  // La medalla se apunta y se guarda en cuanto la ganas: si cierras el juego aquí mismo, no se pierde
  apuntaMedalla() { if (!this.archipielago || this.planta.fin) return; const L = this.run.medallas ||= []; if (!L.includes(this.planta.id)) L.push(this.planta.id); this.guardaIsla(); },
  // Guarda la partida a mitad de isla. Al continuar se sale del muelle, con todo lo demás como está ahora
  guardaIsla() { this.apuntaIsla(); this.guardaPartida(); },
  // Las partidas de antes guardaban la medalla en el Refugio, pero no en la partida a medias: a quien la había ganado se le da, una sola vez
  rescataMedalla() { const R = this.run; if (R.medallaGuardada || !this.archipielago || this.planta.fin) return; const l = this.D.gimnasios.lideres.lista.find(l => l.planta === this.planta.id); if (l && this.meta.medallas?.[l.id] && !R.medallas?.includes(this.planta.id)) (R.medallas ||= []).push(this.planta.id); },
  // Aquí vencer a un líder no cierra la isla: se vuelve al muelle y allí se elige entre seguir en ella o zarpar
  async venceIsla() {
    const R = this.run; this.apuntaMedalla(); this.avisaMejoras(); await this.eligeMejora('Una isla más: elige un tributo o sube uno tuyo'); if (this.run !== R) return; this.daCorazones(this.D.piso.heroe.porPlanta); this.open(); this.music('exploracion'); this.ui.hud(); await this.viajar(R.mapa.piso.inicio, true); if (this.run !== R) return; this.guardaIsla(); return this.ofreceZarpar();
  },
  async ofreceZarpar() {
    const R = this.run; this.mode = 'choice'; const v = await this.ui.modal(`<h2>${this.planta.nombre}, superada</h2><p>Llevas ${this.cuantasGanadas} de ${this.cuantosLideres} medallas. El barco te espera aquí, en el muelle.</p><div class="bts isl dos"><button class="go" data-v="ir" data-k="1" data-enter>Ir a otra isla</button><button class="go ot" data-v="no" data-k="2">Seguir explorando la isla</button></div>`); if (this.run !== R) return; this.mode = 'explore'; if (v === 'ir') return this.eligeIsla();
  },
  // La lista de islas a las que ir. hoguera: desde una hoguera solo se va a las que ya has pisado, y se llega a la suya si la encontraste
  async eligeIsla(hoguera = false) {
    const R = this.run, L = this.islas().filter(q => !q.aqui && (!hoguera || q.pisada)).sort((a, b) => !!a.cerrada - !!b.cerrada || (hoguera ? 0 : a.pisada - b.pisada)); if (!L.length || !this.puedeZarpar) return snd('ui_error');
    const texto = q => q.cerrada || [q.ganada ? 'Medalla ganada.' : q.pisada ? 'Visitada.' : 'Sin visitar.', hoguera ? q.hoguera ? 'Llegas a su hoguera.' : 'Llegas a su muelle.' : ''].join(' '); this.mode = 'choice';
    const v = await this.ui.modal(`<h2>${hoguera ? 'Viajar a otra isla' : '¿A qué isla vas?'}</h2><p>Cada isla sigue como la dejaste.</p><div class="bts isl">${L.map((q, k) => `<button class="go ot" data-v="${q.p.id}" data-k="${k + 1}" ${q.cerrada ? 'disabled' : ''}>${icon(q.ganada ? 'bola' : 'agua', q.ganada ? '#8ad07a' : '#8ad0ff', 2)}<span>${q.p.nombre}<small>${texto(q)}</small></span></button>`).join('')}</div><button class="lnk" data-v="" data-k="Escape">Ahora no</button>`); if (this.run !== R) return; this.mode = 'explore'; const q = L.find(q => q.p.id === v); if (q) return this.zarpa(q.p.id, hoguera && q.hoguera || '');
  },

  // ---------- el truco que lleva directo (trucos.js). Funciona como el de la torre
  get plantaIslas() { return this.D.plantas.findIndex(p => this.D.islas?.lista[p.id]); },
  puedeIrIslas() { return this.plantaIslas >= 0 && this.puedeIrTorre(); },
  irIslas() { const R = this.run; if (R) { delete R.islas; delete R.medallas; delete R.marea; delete R.llega; for (const k of ['carrera', 'leyendas', 'giros', 'viajes', 'aire', 'lugares']) delete R[k]; } return this.irA(this.plantaIslas, 'las islas', 12); }
};
