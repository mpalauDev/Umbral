import { traje } from '../criaturas/trajes.js';
import { hayGuardian } from './guardianes.js';
import { pasiva } from './personajes.js';
import { disponible as rasgoDisponible, activa, salaRevelada } from './rasgos.js';
// La mazmorra durante la partida: qué hay en cada sala del piso generado, cómo se entra, se sale y se viaja.
// Son métodos de Game (se añaden a su prototipo en game.js); PisoVivo se ocupa de la geometría y las puertas.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { chest, bonfire, altar } from '../escenario/world.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { icon, TC, TN } from '../interfaz/icons.js';
import { arte, dibujoDe } from '../interfaz/menu-arte.js';
import { generarPiso, refuerzoEn } from './pisos.js';
import { pesosDe, idZona, sortea, dentro, tramoDe, avanceDe, censoDe, aTono, modera } from './zonas.js';
import { temasDe } from '../escenario/estilos.js';
import { plantaMata } from '../escenario/mata.js';
import { PisoVivo } from '../escenario/piso-vivo.js';
import { Fauna } from '../escenario/fauna.js';
import { Minimapa } from '../interfaz/minimapa.js';
import { BotonMisiones } from '../interfaz/misiones-ui.js';
import { hex, easeOut, rng } from '../nucleo/util.js';
import { BARRERA } from './farol.js';
import { encuentro, durezaEn } from './equilibrio.js';
import { avance } from './talentos.js';
import { sorteaBola } from './bolas.js';
import { ofrece as ofreceDiscos } from './discos.js';
import { quedanMechas } from './mechas.js';
import { snd, setDark } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOMBRE = { inicio: 'Entrada', captura: 'Sala de captura', entrenador: 'Entrenador', capitan: 'Rival de élite', tesoro: 'Cámara del tesoro', tienda: 'Tienda', hoguera: 'Hoguera', jefe: 'Sala del jefe', secreta: 'Sala secreta', altar: 'Altar de las mechas', boveda: 'Cámara sellada', encuentro: 'Encuentro', zona: 'Zona', guardian: 'Guardián dormido', guarida: 'Guarida de bandidos', maestro: 'Maestro de la torre', origen: 'Esto no sale en el mapa', ave: 'Esto no sale en el mapa', lugar: 'Esto no sale en el mapa', sombra: 'Esto no sale en el mapa', leyenda: 'Esto no sale en el mapa' };
const PUERTA = { inicio: 'Entrada', captura: 'Captura', entrenador: 'Entrenador', capitan: 'Élite', tesoro: 'Tesoro', tienda: 'Tienda', hoguera: 'Hoguera', secreta: 'Secreta', altar: 'Altar', boveda: 'Cámara sellada', encuentro: 'Encuentro', zona: 'Zona', guardian: 'Guardián', guarida: 'Guarida', maestro: 'Maestro' };
const ICONO = { inicio: 'bola', captura: 'planta', entrenador: 'combate', capitan: 'elite', tesoro: 'cofre', tienda: 'ceniza', secreta: 'ojo', altar: 'mecha', boveda: 'cerradura', encuentro: 'ojo', zona: 'escalera', guardian: 'jefe', guarida: 'jaula', maestro: 'elite' };
const MAPA = { tienda: 1, hoguera: 2, altar: 2, tesoro: 3, jefe: 3 }; // desde qué nivel del talento «Buen mapa» se sabe dónde está cada sala
const PUNTO0 = 10;   // las etiquetas 0 a 9 son de puertas; desde aquí, de cosas con las que se interactúa
const PUNTOS = 8;    // cuántas de esas pueden verse a la vez
const BLOQUEO = 19;  // la del paso bloqueado que tengas cerca
const RIVAL = 20;    // la del rival de la sala, solo con el dedo
const tactil = () => matchMedia('(pointer:coarse)').matches;
const pieza = (geo, c, e, y = 0) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([...hex(c), e], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); g.translate(0, y, 0); return g; };

export const Mazmorra = {
  get sala() { return this.pv?.sala[this.pv.actual].s || null; },
  // Datos del jefe de este piso, tanto si la lista trae varios como si solo hay uno
  datosJefe(id) {
    const J = this.D.partidaDemo.jefes, q = J.lista[id] ?? { multVida: 2.8, escolta: [] }, E = aTono(q.escolta.filter(i => this.cabe(i)), this.censo, this.tramo, 0), W = Object.entries(this.pesosPlanta()).sort((a, b) => b[1] - a[1]).map(([i]) => i).filter(i => i !== id && !E.includes(i)); while (E.length < 2 && W.length) E.push(W.shift());
    return { id, nombre: this.D.criaturas[id].nombre, nivelExtra: J.nivelExtra || 0, multVida: q.multVida, multAtaque: q.multAtaque || J.multAtaque, escolta: { criaturas: E, ...J.escoltaMult } };
  },
  // Límite de números de la planta (planta.numeros). cabe: ¿puede salir aquí?; caben: los de una lista que pueden, o los comunes de la planta si no puede ninguno
  cabe(id) { return dentro(this.D.criaturas[id], this.planta); },
  caben(L) { const n = L.filter(i => this.cabe(i)); return n.length ? n : Object.keys(this.pesosPlanta()); },
  // Un rival de entrenador ya evolucionado, si la evolución también cabe en la planta
  formaAqui(id, nivel) { const f = this.prog.forma(id, nivel); return this.cabe(f) ? f : id; },
  // Números que otra planta guarda para su jefe: no salen antes de tiempo
  get reservadas() { return new Set(this.D.plantas.filter(p => p !== this.planta).flatMap(p => p.jefes || [])); },
  // Jefes posibles aquí: los fijos de la planta (jefes); si no los tiene, los de la lista que caben; si no cabe ninguno, las tres más fuertes de las que sí, sin contar la vida
  jefesAqui() {
    const J = this.D.partidaDemo.jefes.lista, C = this.D.criaturas, P = this.planta, F = P.jefes ? Object.keys(C).filter(i => P.jefes.includes(C[i].num)) : []; if (F.length) return F; const de = Object.keys(J).filter(i => this.cabe(i)), solo = de.filter(i => !this.reservadas.has(C[i].num)), L = solo.length ? solo : de; if (L.length) return L;
    const fuerza = i => ['ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].reduce((s, k) => s + C[i][k], 0), T = Object.keys(C).filter(i => this.cabe(i) && !this.reservadas.has(C[i].num)).sort((a, b) => fuerza(b) - fuerza(a)).slice(0, 3); return T.length ? T : Object.keys(J);
  },
  // Peso de cada salvaje en la planta actual: { id: peso }. Las reglas, en zonas.js
  pesosPlanta() { return pesosDe(this.censo, this.planta, idZona(this.planta, this.run.planta), this.D.captura, this.avance); },
  // Los que puedes encontrar tú: sin legendarias, que se desbloquean aparte (legendariaSalvaje, en camara.js). Las de los rivales van con pesosPlanta
  pesosSalvajes() { const P = this.pesosPlanta(), L = Object.entries(P).filter(([id]) => !this.legendarias.has(this.D.criaturas[id].num)); return this.pesosMarea(this.pesosRegion(L.length ? Object.fromEntries(L) : P)); },
  get legendarias() { return this._legendarias ??= new Set(this.D.piso.legendarios?.numeros); },
  get avance() { return this.archipielago ? Math.min(1, this.cuantasGanadas / (this.cuantosLideres || 1)) : avanceDe(this.D.plantas, this.run.planta); },
  // Lo que zonas.js necesita saber de cada criatura
  get censo() { return this._censo ??= censoDe(this.D.criaturas); },
  // Tramo de estadísticas de la planta actual
  get tramo() { return tramoDe(this.censo, this.planta, this.D.captura, this.avance); },

  // continua: se retoma una partida guardada en la entrada de esta planta
  async bajar(continua = false) {
    const R = this.run, D = this.D, P = this.planta, pesos = this.pesosSalvajes(), W = Object.keys(pesos), h = this.hero.position; this.mode = 'trans';
    if (this.gfx.wipe > 0) { this.gfx.wipeAt = h.clone().setY(1); await this.tween(.32, t => { this.gfx.wipe = 1 - t; }); }
    const vuelta = this.isla && R.islas?.[P.id], ya = continua || !!vuelta; /* ya: no se llega por primera vez, así que no se vuelve a dar nada */ if (!ya && R.planta > R.desde) { this.suceso('planta', { rapida: R.seg - (R.entro || 0) < 480 }); const k = this.favor('fiambrera') / 100; if (k) this.cura(k); } if (!ya) R.entro = R.seg; R.puesto = this.puesto;
    if (!ya) await this.cuentaMundo(); const cartel = this.ui.bajada(); await new Promise(r => setTimeout(r, 30)); // que el cartel se pinte antes de trabajar
    if (!ya) for (const c of this.team) this.M.descansa(c); if (!ya) this.daLlaves((this.don('llave_por_planta')?.valor || 0) + (this.has('llavero_viejo') && this.puesto ? 1 : 0)); if (!ya && R.planta !== R.desde && !this.isla) this.daCorazones(D.piso.heroe.porPlanta); if (!ya) this.daBolas(this.don('bolas_planta')?.valor || 0); this.guardaPartida();
    const Kp = D.piso, piso = P.torre ? this.pisoTorre() : this.isla ? this.pisoDeIsla(W, pesos) : generarPiso({ semilla: R.seed + R.planta * 7919, ...temasDe(P, D.estilos[P.estilo]), criaturas: W, guardian: hayGuardian(this.recorrido), guarida: this.barreraGuarida(), peleas: Kp.ritmo.entrenadores, puestos: Kp.ritmo.puestos, hierbas: Kp.ritmo.zonasConHierba, pesos, barreras: Array.from({ length: Kp.atajos.cuantos }, (_, i) => (P.barreras || ['rocas'])[i % (P.barreras?.length || 1)]), secretos: [.95, .35], jefes: this.lider ? [] : (L => { const n = L.filter(i => !R.jefes.includes(i)); return n.length ? n : L; })(this.jefesAqui()) }); // sin repetir jefe mientras queden
    // En Hardcore, algún entrenador más pasa a ser de élite: los más cercanos al final
    if (this.enHardcore) for (const s of piso.salas.filter(s => s.tipo === 'entrenador' && !s.mapa && s.prof > 2).sort((a, b) => b.prof - a.prof).slice(0, D.regiones.hardcore.capitanes)) s.tipo = 'capitan';
    // El equipo se espera; el resto de criaturas del piso llegan de una en una mientras exploras
    const suyas = this.ponLider(piso); R.jefe = piso.salas.find(s => s.tipo === 'jefe')?.criatura ?? null; if (R.jefe) R.jefes.push(R.jefe); await necesita(this.team.map(traje));
    (async () => { const L = [...piso.salas.filter(s => s.criaturas).sort((a, b) => a.prof - b.prof).flatMap(s => s.criaturas), ...suyas, ...(R.jefe ? [R.jefe, ...this.datosJefe(R.jefe).escolta.criaturas] : []), ...Object.values(this.rivales).flatMap(t => t.criaturas.length > 12 ? [] : this.caben(t.criaturas).slice(0, 12))]; for (const id of L) { if (this.run !== R) return; await necesita([id]); await new Promise(r => setTimeout(r, 60)); } })();
    R.hierba = null; if (!vuelta) { this.ponEntrenadores(piso); this.ponVoces(piso); this.ponCambista(piso); if (!this.isla) this.ponVecinos(piso); } this.ponOrigen(piso); this.salir(); this.dropRoom(); this.clearActors(); R.hecho = {}; R.puntos = {}; this.lampMul = 1; this.gfx.dim = this.base = 1; this.gfx.sat = 1.08; this.destino = null; h.set(0, 0, 0); this.hero.rotation.y = -Math.PI * .75; this.heroSpd = 0; this.posa(h.clone());
    this.pv = new PisoVivo({ piso, gfx: this.gfx, fx: this.fx, sabe: s => this.sabe(s), opcional: D.piso.captura.opcional, alMover: (dx, dz) => this.desplaza(dx, dz), alEntrar: (s, r, enlace, nueva) => this.alEntrar(s, r, enlace, nueva), alDescubrir: (s, tipo) => { this.suceso('paso', { tipo }); snd(tipo === 'cerradura' ? 'cofre' : tipo === 'sello' ? 'curar' : tipo === 'zarzas' ? 'llamarada' : 'golpe'); snd('reliquia', { gain: .6 }); this.gfx.shake = .3; if (tipo && tipo !== 'cerradura') R.atajos++; this.ui.room('', tipo ? BARRERA[tipo].hecho : 'Has encontrado un pasadizo'); }, rompe: tipo => this.abreBarrera(tipo), alChocar: (d, tipo) => { snd('muro'); this.ui.float(d.pos.clone().setY(2), this.faltaPaso(d) || BARRERA[tipo].no, '#ffb0a0'); } });
    this.fauna = this.isla ? null : new Fauna(this.gfx, piso, D.criaturas, W.filter(i => !D.criaturas[i].formaDe)); R.mapa = this.pv.mapa; R.mapa.conocidas = this.salasSabidas(piso); if (this.isla) { this.reponeIsla(piso, vuelta); this.ponPaisaje(piso); } if (P.torre) this.empiezaTorre(); else this.pv.empezar(vuelta && R.llega || piso.inicio); delete R.llega; this.ponFase(); const t = this.pv.room.th, g = this.gfx.th; for (const c of ['sunC', 'aT', 'aB', 's1', 's2']) g[c] = t[c].slice(); g.ray = t.ray;
    this.mism ||= new BotonMisiones(document.querySelector('#ui'), this); this.mini ||= new Minimapa(document.querySelector('#ui'), () => { if (this.menu.puede()) this.abrirMapa(); }); this.mini.cam = null; for (const e of Object.values(this.mini.ico)) e.remove(); this.mini.ico = {};
    if (P.torre) this.posa(this.entradaTorre()); else if (this.isla) this.posa((this.room.llegada ?? V(2, 0, 2)).clone()); this.followers(); this.gfx.target.copy(h).addScaledVector(BACK, 1.3); this.gfx.zoom = this.gfx.zE; this.ui.hud(); this.music('exploracion');
    this.ui.tip(tactil() ? 'Toca una puerta para ir hasta ella, o mantén el dedo para caminar' : '<kbd>WASD</kbd> o clic para moverte, <kbd>E</kbd> para dar un golpe'); await cartel; await this.aterriza(); await this.eligeInicial(); await this.heredaCriatura(); await this.eligeSalida(); this.mode = 'explore'; if (P.torre) await this.ensenaTorre(); else await this.llegaLugares(); if (vuelta) this.ui.tip('');
  },
  // Las salas que salen en el mapa nada más llegar
  salasSabidas(piso) { const M = this.mitad(piso); return piso.salas.filter(s => s.tipo !== 'secreta' && s.id !== piso.inicio && (this.planoEntero || M.includes(s.id) || this.mecha('oido') >= 3 || this.has('brujula_rota') && ['jefe', 'tienda', 'altar'].includes(s.tipo) || (MAPA[s.tipo] ?? 9) <= this.talento('mapa'))).map(s => s.id); },
  // Al empezar, ya dentro de la primera sala: la mejora de entrenador y lo que se haya comprado o ganado para la salida (run.salida). Se guarda al acabar, así que quien salga a medias vuelve a elegir
  async eligeSalida() {
    const R = this.run, S = R.salida; if (!S) return; this.mode = 'choice';
    for (let i = 0; i < S.mejoras; i++) await this.eligeMejora(); for (let i = 0; i < S.reliquias; i++) await this.relic('Reliquia de salida'); for (let i = 0; i < S.mechas; i++) await this.eligeMecha('Mecha de salida');
    delete R.salida; const m = R.mapa; m.conocidas = [...new Set([...m.conocidas, ...this.salasSabidas(m.piso)])];
    // El jefe de esta planta ya está sorteado: si se quedara apuntado, al continuar tocaría otro
    const J = R.jefes; if (R.jefe) R.jefes = J.slice(0, -1); this.guardaPartida(); R.jefes = J; this.ui.hud();
  },
  // ¿Es el primer combate y solo llevas la inicial? Entonces la sala es para elegir y conseguir a la segunda
  get segunda() { return !!this.run?.first && !this.run.dos && this.team.length === 1; },
  // Llegada a una planta: se abre el telón, la farolera cae con el farol por delante y sus criaturas aparecen a los lados
  async aterriza() {
    const h = this.hero.position, A = this.allies.filter(Boolean); for (const a of A) a.vis = false; h.y = 7; snd('fallo', { rate: .6, gain: .6 }); this.heroCast = 1; const cae = this.tween(.62, t => { h.y = 7 * (1 - t * t); }); await Promise.all([this.abreTelon(), cae]); h.y = 0; this.heroCast = 0;
    snd('golpe', { gain: .7 }); this.gfx.shake = .22; this.fx.ring(h, 3, 'luz'); this.fx.dust(h, 18, 2.4); this.fx.burst(h.clone().setY(.4), 40, 'luz', 4, { up: 1.5 });
    for (const a of A) { await this.wait(.12); a.vis = true; a.flash = 1; a.squash(.5, 1.6); snd('invocar', { gain: .5 }); this.fx.star(a.mid, 1.2, 'luz'); } await this.wait(.2);
  },
  // Nivel de los rivales en esta planta
  nivelSala() { return this.level() + (this.planta.nivelExtra || 0) + this.riesgo('nivel_rival'); },
  async abreTelon() { this.gfx.wipeAt = this.hero.position.clone().setY(1); await this.tween(.42, t => { this.gfx.wipe = t; }); this.gfx.wipeAt = null; },
  // Fin de la partida: fuera el piso entero. La sala siguiente la pone setRoom, con su tema
  salir() { if (!this.pv) return; this.sinEtiquetas(); this.clearActors(); this.pv.destruir(); this.pv = null; this.fauna?.destruir(); this.fauna = null; this.room = null; this.puntos = []; this.ui.tip(''); this.mini?.mostrar(false); this.mism?.mostrar(false); },
  sinEtiquetas() { (this.ui.dt || []).forEach((_, i) => this.ui.doorTag(i)); },

  // La sala actual siempre está en (0, 0): al cruzar se desplaza todo lo que está suelto en el mundo
  desplaza(dx, dz) {
    const f = p => { p.x -= dx; p.z -= dz; }, fx = this.fx, D = this.destino; for (const p of this.rastro || []) f(p); if (this.seguro) f(this.seguro); f(this.hero.position); this.fauna?.desplaza(dx, dz); if (D) { if (D.p) f(D.p); D.t = 0; } f(this.gfx.target); if (this.gfx.wipeAt) f(this.gfx.wipeAt); for (const a of this.actors) { f(a.pos); a.m.position.x -= dx; a.m.position.z -= dz; } for (const q of this.ghosts) f(q.s.position);
    for (const p of fx.P) { f(p); if (p.x0 !== undefined) { p.x0 -= dx; p.z0 -= dz; } } for (const l of fx.lights) f(l.p); for (const q of fx.quads) if (q.on && q.o.d < 1e8) f(q.m.position);
  },
  // Los rivales de la sala que dejas se deshacen
  despide() { for (const a of [...this.actors]) if (!this.allies.includes(a)) { const d = a.dis; this.tween(.35, t => { a.dis = d + (1 - d) * t; }).then(() => a.dispose()); } this.foes = []; this.foe = this.tr = this.mata = null; this.foeT = null; },
  aparece(a) { this.tween(.4, t => { a.dis = 1 - t; }); a.home = a.pos.clone(); return a; },

  alEntrar(s, r, enlace, nueva) {
    const isla = !!this.isla && !s.oculta, monta = nueva || isla && !s.montada; if (isla) s.montada = true; // en una isla a la que vuelves, lo de dentro se pone otra vez aunque ya la conocieras
    this.renueva(s);
    const R = this.run, h = this.hero.position, hostil = this.pv.hostil(s.id); this.room = r; r.spec.tr = s.tr; this.sinEtiquetas(); if (enlace !== null) this.ui.tip(''); this.despide(); this.clear = !!R.hecho[s.id]; R.i = R.mapa.visitadas.length - 1;
    const dark = nueva && (R.dark || !!this.riesgo('oscuras')) && s.tipo !== 'inicio' && !s.oculta; if (dark) R.dark = false; this.base = dark ? .35 : 1; setDark(dark);
    this.allies.forEach((a, i) => { if (hostil && !this.clear || Math.hypot(a.pos.x - h.x, a.pos.z - h.z) > 5) { a.pos.copy(h).addScaledVector(RIGHT, i ? 1.1 : -1.1); this.pv.mover(a.pos, .35); } });
    if (nueva && s.tipo !== 'inicio') { this.pasoAPaso(); const cl = s.tipo === 'maestro' || s.tipo === 'jefe' && this.lider ? this.T[s.tr].oficio : s.tipo !== 'guarida' && s.trs?.length > 1 ? 'Varios entrenadores' : NOMBRE[s.tipo]; this.ui.room(dark ? `${cl}, a oscuras` : cl, s.tipo === 'jefe' ? this.lider ? this.guardian(s) : this.mundo?.salas?.jefe || this.guardian(s) : s.trs?.length > 1 ? s.trs.map(t => this.T[t].nombre).join(' y ').replace(/ y (?=.* y )/g, ', ') : s.tr ? this.T[s.tr].nombre : this.mundo?.salas?.[s.tipo] || (s.tipo === 'guardian' ? 'No lo despiertes' : s.nombre)); snd('escaleras', { gain: .5 }); } if (monta && s.tipo !== 'inicio' && !this.esPropia(s) && (nueva || this.montaDeVuelta(s))) this[`monta_${s.tipo}`]?.(s, r);
    if (nueva && s.torre) this.monta_torre(s, r); if (isla && monta) this.montaIsla(s, r, !nueva);
    if (monta && s.voz !== undefined) this.monta_voz(s, r);
    if (nueva) { this.escucha(r); salaRevelada(this); } if (s.tipo === 'inicio') this.ponGuia(s, r, monta); if (monta && s.tipo === 'inicio') this.ponTunel(s, r); if (!nueva && s.enfermera) this.ponEnfermera(s);
    this.puntos = R.puntos[s.id] || []; if (r.zona) this.entraZona(s, r, nueva); else for (const a of this.allies) a.alza = 0; if (!this.clear && !r.zona) this[`rivales_${s.tipo}`]?.(s, r); this.ponVecino(s, r); if (isla) this.entraPeligro(s, r, monta); this.ponCambistaEn(s, r); this.ponGrieta(s, r); if (nueva) this.llenaVasijas(s, r); if (nueva && s.tipo !== 'inicio') this.suceso('sala', { tipo: s.tipo }); this.ui.hud(); if (hostil && !this.clear && enlace !== null) this.cierraPaso(s, r, enlace, r.zona ? 'Las rejas se cierran' : undefined); if (nueva && (s.tipo === 'jefe' || s.tipo === 'maestro' && !this.clear)) this.presentaJefe(s, r); this.ponErrante(s, r);
  },

  // La puerta por la que has entrado cae detrás de ti. No se vuelve a abrir hasta acabar con quien hay dentro
  cierraPaso(s, r, enlace, texto = 'La puerta se cierra') {
    const d = r.doors.find(q => q.puerta.enlace === enlace); snd('puerta'); snd('golpe', { gain: .5, delay: .18 }); this.gfx.shake = Math.max(this.gfx.shake, .16); if (d) { this.fx.dust(d.pos, 18, 2.2); if (s.tipo !== 'jefe') this.ui.float(d.pos.clone().setY(2.2), texto, '#ffb0a0'); }
  },

  // ---------- lo que hay en cada sala
  luz(r, p, c, radio, base, fl) { const l = { p: p.clone(), p0: p.clone(), c, r: radio, i: 0, base, fl }; r.lights.push(l); if (r === this.room && this.pv.sala[this.pv.actual].room.enc) this.gfx.lights.push(l); return l; },
  // Mechas que actúan al pisar una sala nueva
  pasoAPaso() { const k = this.mecha('cura_sala') / 100; if (!k || this.enTorre) return; let n = 0; for (const c of this.team) if (c.vida > 0 && c.vida < c.vidaMax) { const v = c.vida; c.vida = Math.min(c.vidaMax, Math.ceil(v + c.vidaMax * k)); n += c.vida - v; } if (n) { this.ui.float(this.hero.position.clone().setY(2.3), `+${n} de vida`, '#c9ec74'); snd('curar', { gain: .35 }); } },
  escucha(r) { const L = r.doors.filter(d => d.tapa && !this.pv.paso[d.puerta.enlace].abierto); if (!L.length || !(this.mecha('oido') || this.fase?.secretos)) return; const m = this.run.mapa; for (const d of L) if (!m.conocidas.includes(d.puerta.destino)) m.conocidas.push(d.puerta.destino); this.ui.float(this.hero.position.clone().setY(2.6), this.mecha('oido') ? 'Aquí hay un muro hueco' : 'La luz se cuela por una grieta del muro', '#b896f0'); },
  quita(s) { this.run.puntos[s.id] = this.puntos = (this.run.puntos[s.id] || []).filter(q => q.fijo); this.sinEtiquetas(); },
  // Un cofre de la clase dada (piso.cofres en partida.json). El de madera se abre al acercarse; los que piden algo, al usarlos
  cofre(s, r, clase) {
    const K = this.D.piso.cofres[clase], p = V(-.6, 0, -.6), c = r.cofre = chest(r.group, clase), pide = K.llaves || K.vida; c.g.position.copy(p); r.colliders.push({ x: p.x, z: p.z, r: .8 }); const l = this.luz(r, V(-.2, 1.2, -.2), { maldito: [1.4, .3, .55], hierro: [.6, .9, 1.4] }[clase] || [1.3, 1, .4], 5, 1.2, 1);
    const cuesta = () => K.llaves ? rasgoDisponible(this.run, 'cerrajera') || this.mecha('paso') >= 4 || this.ganzua() ? 'se abre sin llave' : `${icon('llave', this.run.llaves < K.llaves ? '#ff8a7a' : '#ffd45a', 2)}${K.llaves}` : `cuesta un ${Math.round(K.vida * 100)}% de vida`, q = { p, y: 1.9, cerca: pide ? 1.95 : 1.75, solo: !pide, lejos: 6, go: () => {
      if (K.llaves && !activa(this,'cerrajera') && !this.abreBarrera('cerradura')) { snd('ui_error'); this.ui.float(p.clone().setY(1.8), 'Necesitas una llave', '#ffb0a0'); return; } if (K.vida && !this.has('diente_de_cofre')) this.pagaVida(K.vida); this.quita(s); return this.openChest(c, l, K, clase);
    } }; if (pide) q.html = () => `${icon(K.llaves ? 'cofre' : 'jefe', K.llaves ? '#9ae0ff' : '#ff5a8a', 2)}<b>${K.nombre}</b><span>${K.vida && this.has('diente_de_cofre') ? 'ya no te hace daño' : cuesta()}</span>`; this.run.puntos[s.id] = [q];
    if (pide) this.ensenaAviso('cofre_' + clase, K.llaves ? 'Un cofre de hierro pide una llave. Las sueltan los rivales de élite, algunas vasijas y la tienda.' : 'Un cofre maldito te quita vida al abrirlo, pero siempre guarda una mecha.');
  },
  monta_tesoro(s, r) {
    const K = this.D.piso.cofres, uno = [...this.run.mapa.piso.salas].filter(q => q.tipo === 'tesoro').sort((a, b) => a.orden - b.orden)[0], L = Object.keys(K).filter(k => K[k].peso); this.cofre(s, r, this.riesgo('hierro') ? 'hierro' : s === uno ? 'madera' : sortea(L, Object.fromEntries(L.map(k => [k, K[k].peso])), rng(s.semilla)));
  },
  monta_boveda(s, r) { this.cofre(s, r, 'dorado'); },
  // Altar: una llama de cada color dando vueltas. usar() devuelve true si se ha gastado
  ara(s, r, colores, html, usar) {
    const a = altar(r.group, colores.map(c => parseInt(c.slice(1), 16))), p = V(0, 0, 0), l = this.luz(r, V(0, 2, 0), hex(parseInt(colores[0].slice(1), 16)).map(v => v * 1.2), 7, .8, 3); r.colliders.push({ x: 0, z: 0, r: 1.25 }); l.slow = 1; let viva = 1;
    r.tick = dt => { const t = this.time; viva += ((this.run?.hecho?.[s.id + '_ara'] ? 0 : 1) - viva) * Math.min(1, dt * 4); a.llamas.forEach((m, i) => { const g = t * 1.1 + i / a.llamas.length * 6.283, k = a.llamas.length > 1 ? .62 : 0; m.position.set(Math.cos(g) * k, 1.95 + Math.sin(t * 2.2 + i) * .12, Math.sin(g) * k); m.rotation.y = t * 2; m.scale.setScalar(Math.max(.001, viva)); }); l.base = .8 * viva; };
    this.run.puntos[s.id] = [{ p, y: 2.9, cerca: 2.3, lejos: 7, html, go: async () => { this.mode = 'choice'; const ok = await usar(p); if (ok) { this.run.hecho[s.id + '_ara'] = 1; this.quita(s); } this.ui.hud(); this.mode = 'explore'; } }];
  },
  monta_altar(s, r) { const K = this.D.poderes.llamas; this.ara(s, r, Object.values(K).map(q => q.color), () => `${icon('mecha', '#ffe08a', 2)}<b>Altar</b><span>elige una mecha</span>`, async () => { await this.eligeMecha(); return true; }); this.ensenaAviso('altar', 'Las mechas son poderes para esta partida. Dos de la misma llama la prenden, y valen un nivel más.'); },
  monta_hoguera(s, r) {
    const p = V(0, 0, 0), b = bonfire(r.group); b.position.copy(p); r.colliders.push({ x: 0, z: 0, r: .9 }); if (s.fuego) return; const t = { p: V(0, .25, 0), s: 2.4 }; r.torches.push(t); r.fuego = { t, l: this.luz(r, V(0, 1.1, 0), [1.5, .8, .3], 9, 2.2, 2) };
    this.run.puntos[s.id] = [{ p, y: 2.1, cerca: 2.1, html: () => `${icon('hoguera', '#ffb35c', 2)}<b>Hoguera</b><span>descansar, entrenar o aprender</span>`, go: () => this.hoguera(p) }];
  },
  // Pedestales: se compran una vez cada uno, con la ceniza de la partida. Cada tienda rebaja algo al azar. Los discos van al final y no se rebajan
  monta_tienda(s, r) {
    const T = this.D.piso.tienda, rnd = this.isla ? rng(s.semilla + 77) : this.rnd, m = this.hero.material, malla = L => { const g = new THREE.Group(); for (const q of L) g.add(new THREE.Mesh(q, m.clone())); return g; }, B = (w, h, y, c, e) => pieza(new THREE.BoxGeometry(w, h, w), c, e, y), giro = (g, f) => { f(g); return g; };
    const objeto = ob => ({ n: ob.nombre, dib: arte(dibujoDe(ob), 1.5), rz: this.menu.rareza(ob), precio: ob.precio, revive: !!ob.revive, ic: ['cofre', '#c9ec74'], d: ob.texto.toLowerCase(), g: malla([pieza(new THREE.CylinderGeometry(.2, .27, .4, 8), 0x7ab85a, .5, 0), pieza(new THREE.CylinderGeometry(.1, .1, .16, 8), 0x8a4a2c, 0, .27)]), da: p => { if (this.menu.dar(ob.id)) { snd('recoger'); return true; } this.ui.float(p.clone().setY(1.8), 'No te caben más', '#ffb0a0'); snd('ui_error'); return false; } });
    // Si alguien de tu equipo evoluciona con un objeto, la tienda lo tiene
    const rev = this.objetoRevivir, piedras = rnd.shuffle([...new Set(this.team.flatMap(c => this.prog.conObjeto(c.id).map(q => q.objeto)))].filter(o => this.menu.def(o) && !this.menu.bolsa[o]));
    const obs = piedras.slice(0, 1); for (let k = 0; k < 12 && obs.length < 1; k++) { const id = this.menu.sortear('tienda', this.isla ? rnd : undefined, o => o.id !== rev?.id); if (id && !obs.includes(id)) obs.push(id); }
    // Un lote de la bola más sencilla y otra mejor, según la planta
    const A = this.D.bolas[0], mejor = A && sorteaBola(this.D.bolas, 'tienda', this.puesto, rnd, [A.id]), enVenta = [...(A?.pesos.tienda > 0 ? [[A.id, T.lote]] : []), ...(mejor ? [[mejor, 1]] : [])];
    const L = [
      ...enVenta.map(([id, n]) => { const b = this.bola(id), g = this.bolaMesh(id); g.scale.setScalar(1.25); return { n: n > 1 ? `${n} × ${b.nombre}` : b.nombre, precio: b.precio * n, dib: this.ui.dibBola(id, 1.5), d: b.segura ? 'captura sin fallar' : b.potencia > 1 ? `captura ×${String(b.potencia).replace('.', ',')}` : 'para capturar', g, da: () => { this.ponBola(id, n); snd('recoger'); return true; } }; }),
      { n: 'Llave', precio: T.llave, ic: ['llave', '#ffd45a'], d: 'abre cofres de hierro y cámaras', g: malla([giro(pieza(new THREE.TorusGeometry(.17, .06, 6, 12), 0xffc84a, .4, .22), () => { }), B(.09, .5, -.12, 0xf0b840, .3), giro(pieza(new THREE.BoxGeometry(.2, .08, .08), 0xf0b840, .3, -.32), g => g.translate(.1, 0, 0))]), da: () => { this.run.llaves++; snd('recoger'); return true; } },
      ...(rev ? [objeto(rev)] : []), // siempre hay con qué levantar a una debilitada
      ...(quedanMechas(this.D.poderes, this.run.pod) ? [{ n: 'Mecha', precio: T.mecha, ic: ['mecha', '#ff9a5a'], d: 'un poder para esta partida', g: malla([pieza(new THREE.ConeGeometry(.2, .5, 7), 0xff8a3c, 1, .12), pieza(new THREE.SphereGeometry(.2, 8, 6), 0xffc84a, 1, -.14), pieza(new THREE.SphereGeometry(.1, 6, 5), 0xffffff, 1, -.1)]), da: () => this.eligeMecha('Elige tu compra') }] : []),
      { n: 'Reliquia', precio: T.reliquia.precio, ic: ['reliquia', '#ffd45a'], d: `eliges 1 de ${T.reliquia.opciones}`, g: malla([pieza(new THREE.OctahedronGeometry(.34), 0xffd45a, .7, 0), pieza(new THREE.OctahedronGeometry(.17), 0xffffff, 1, 0)]), da: async () => { await this.relic('Elige tu compra'); return true; } },
      { n: 'Corazón', precio: T.corazon, ic: ['corazon', '#ff5a6a'], d: 'recupera uno de los tuyos', g: malla([pieza(new THREE.SphereGeometry(.17, 8, 6), 0xff5a6a, .7, .08).translate(-.12, 0, 0), pieza(new THREE.SphereGeometry(.17, 8, 6), 0xff5a6a, .7, .08).translate(.12, 0, 0), pieza(new THREE.ConeGeometry(.27, .38, 8).rotateX(Math.PI), 0xe83a50, .6, -.12)]), da: p => { if (this.daCorazones(1, this.hero.position)) return true; this.ui.float(p.clone().setY(1.8), 'Los tienes todos', '#ff8a9a'); snd('ui_error'); return false; } },
      // El último pedestal, a suertes: un objeto o caldo para el equipo
      ...obs.map(id => objeto(this.menu.def(id))), { n: 'Caldo', precio: T.curarEquipo.precio, ic: ['hoguera', '#c9ec74'], d: `cura al equipo un ${Math.round(T.curarEquipo.cura * 100)}%`, g: malla([pieza(new THREE.CylinderGeometry(.34, .22, .34, 10), 0x8a4a2c, 0, 0), pieza(new THREE.CylinderGeometry(.29, .29, .06, 10), 0xb8e85a, .8, .17)]), da: p => this.cura(T.curarEquipo.cura, p) }
    ]; if (obs.length && L.length > r.pedestales.length - this.D.discos.enTienda) L.splice(s.semilla % 2 || piedras.length ? -1 : -2, 1);
    const rb = rng(s.semilla).shuffle(L.map((_, i) => i).filter(i => !L[i].revive)).slice(0, 1 + this.talento('rebajas')); for (const i of rb) L[i].rebaja = true;
    L.push(...ofreceDiscos(this.D, this.D.discos, this.misDiscos, this.team, rnd).map(d => { const a = this.D.ataques[d.id], c = parseInt(TC[d.tipo].slice(1), 16); return { n: `Disco: ${a.nombre}`, precio: d.clase.precio, ic: ['disco', TC[d.tipo]], d: `${TN[d.tipo].toLowerCase()}, tuyo para siempre`, g: malla([giro(pieza(new THREE.CylinderGeometry(.36, .36, .07, 20), c, .12), g => g.rotateX(Math.PI / 2)), giro(pieza(new THREE.CylinderGeometry(.13, .13, .1, 12), 0x2a1a34, 0), g => g.rotateX(Math.PI / 2))]), da: (p, v) => this.compraDisco(d, v) }; }));
    if (s.vendidos) for (const n of s.vendidos) { const i = L.findIndex(o => o.n === n); if (i >= 0) L.splice(i, 1); } // en una isla a la que vuelves, lo comprado no se repone
    const precio = o => Math.max(1, Math.round(o.precio * (o.revive ? 1 + T.revivirSube * (this.run.revividas || 0) : 1) * (1 - pasiva(this.run.entrenador,'descuento')) * (o.rebaja ? 1 - T.rebaja : 1) * (1 - this.talento('regateo') / 100) * (1 - (this.don('precio_menos')?.valor ?? 0) / 100) * (1 - (this.has('moneda_de_canto') ? this.R.find(q => q.id === 'moneda_de_canto').valor : 0)) * (1 + this.riesgo('precio') / 100) * (1 - this.favor('regateo') / 100)));
    this.run.puntos[s.id] = r.pedestales.slice(0, L.length).map((q, i) => { const o = L[i], p = q.clone().setY(0); o.g.position.copy(q).setY(q.y + .55); r.group.add(o.g); const u = { p, y: 2.1, cerca: 1.9, lejos: 5, g: o.g, html: c => `${o.dib ?? icon(...o.ic, 2)}${c ? `<b${o.rz ? ` style="color:${o.rz.color}"` : ''}>${o.n}</b>${o.rz ? `<span style="color:${o.rz.color}">${o.rz.nombre}</span>` : ''}<span>${o.d}</span>` : ''}<b class="${this.run.ceniza < precio(o) ? 'no' : ''}">${icon('ceniza', '#ffc94a', 2)}${precio(o)}</b>${o.rebaja ? '<em class="reb">rebaja</em>' : ''}`,
      go: async () => { const v = precio(o); if (this.run.ceniza < v) { snd('ui_error'); this.ui.float(p.clone().setY(1.8), `Te faltan ${v - this.run.ceniza} de ceniza`, '#ffb0a0'); return; } this.mode = 'choice'; this.run.ceniza -= v; const ok = await o.da(p, v); if (ok) { (s.vendidos ||= []).push(o.n); this.anota('compras'); if (o.revive) this.run.revividas = (this.run.revividas || 0) + 1; this.run.puntos[s.id] = this.puntos = this.puntos.filter(z => z !== u); this.fx.burst(o.g.position.clone(), 40, 'luz', 3, { up: 1 }); r.group.remove(o.g); this.sinEtiquetas(); } else this.run.ceniza += v; this.ui.hud(); this.mode = 'explore'; } }; return u; });
    r.tick = dt => { for (const u of this.run?.puntos?.[s.id] || []) { if (!u.g) continue; u.g.rotation.y += dt * 1.2; u.g.position.y = u.p.y + 1.24 + Math.sin(this.time * 2 + u.p.x) * .07; } };
  },
  // Cura a las que siguen en pie; devuelve false si no hacía falta. A una debilitada solo la levanta un objeto (caidas.js)
  cura(k, p) { k *= 1 - this.riesgo('cura') / 100; let n = 0; for (const [i, t] of this.team.entries()) { const v = t.vida; if (v <= 0) continue; t.vida = Math.min(t.vidaMax, Math.round(v + t.vidaMax * k)); n += t.vida - v; const a = this.allies[i]; if (a && t.vida > v) this.ui.dmg(a.top, `+${t.vida - v}`, '#c9ec74'); } if (!n && p) { this.ui.float(p.clone().setY(1.8), 'Tu equipo está sano', '#c9ec74'); snd('ui_error'); return false; } snd('curar'); return true; },

  rivales_captura(s, r) {
    if (!this.segunda && this.ponSitios(s, r)) return; // en la primera sala, una sola mata y tres para elegir
    const R = this.run, ids = this.salvajes(s), marca = s.grupoSalvaje[0].marca; this.foeT = s.grupoSalvaje.map(c => structuredClone(c)); // copias: si hay que repetir el combate, vuelven enteros
    // lejos de las puertas, para que te dé tiempo a prepararte
    let p = V(0, 0, 0), m = -1; for (let k = 0; k < 90; k++) { const x = this.rnd.r(-s.w, s.w), z = this.rnd.r(-s.h, s.h), d = Math.min(7, ...r.doors.filter(q => !q.tapa).map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) - Math.hypot(x, z) * .12; if (d > m && r.free(x, z, 1.1)) { m = d; p = V(x, 0, z); } }
    necesita(ids); r.mata ||= plantaMata(r, p, (x, z) => r.free(x, z, .12), () => this.rnd()); this.mata = r.mata; if (marca && !r.luzMarca) r.luzMarca = this.luz(r, r.mata.p.clone().setY(1), hex(parseInt(this.marcaDe(marca).color.slice(1), 16)), 4.5, 1.3, 2); const su = this.suerte(s); if (su.color && !r.luzMarca) r.luzMarca = this.luz(r, r.mata.p.clone().setY(1), hex(parseInt(su.color.slice(1), 16)), 4.5, 1.5, 2); if (marca) this.ensenaAviso('marca', 'La hierba echa chispas: hay una criatura marcada. Es más dura, pero si la capturas conserva su ventaja.'); if (this.segunda) this.ui.tip('Zona de captura. Pisa la hierba alta y elige quién será tu segunda criatura'); else if (R.first) this.ui.tip('Algo se mueve entre la hierba alta. Písala para descubrir qué es: las puertas no se abren hasta que acabe el combate.');
  },
  // Pisar la hierba (o darle con el farol, que cuenta como emboscada) hace girar la ruleta de lo que se esconde ahí; salen los dos primeros y empieza el combate
  async asalta(golpe) {
    const m = this.mata, R = this.run; if (!m || this.mode !== 'explore' || this.hero.position.y > .6) return; if (this.room.zona) { const s = this.sala; this.aparta(null, true); this.tr = null; if (m.sitio) { this.llenaSitios(s, this.firmaSalvaje()); this.foeT = m.sitio.grupo.map(c => structuredClone(c)); } } const segunda = this.segunda; this.claseSalvaje = m.sitio?.clase ?? m.clase ?? null; this.mata = null; m.baja(); this.vaciaSitios(m); this.destino = null; if (!segunda) this.visto(); this.mode = 'trans'; this.heroSpd = 0; this.sinEtiquetas(); this.ui.tip('');
    for (const q of m.focos) this.fx.burst(V(q.x, .5, q.z), 34, m.clase && m.clase.forma !== 'hierba' ? 'agua' : 'planta', 4, { up: 2.5, l: .8, x: { add: 0 } }); snd('encuentro', { gain: .7 }); if (segunda) { await necesita(this.foeT.map(traje)); await this.wait(.35); this.foeT = [this.foeT[await this.ui.segunda(this.foeT)]]; this.visto(); } else await this.descubre(this.sala, m.suerte); if (this.run !== R) return;
    this.foes = this.foeT.slice(0, 2).map((c, i) => { const f = this.spawnAct(traje(c)), q = m.focos[i]; f.pos.set(q.x, 0, q.z); f.flash = 1; f.squash(.5, 1.6); f.home = f.pos.clone(); return f; }); this.foe = this.foes[0]; this.mode = 'explore'; return this.fight(golpe);
  },
  // Los salvajes de la sala, elegidos a la medida de tu pareja (equilibrio.js). Se rehacen si ha cambiado tu equipo, para que lo que se enseña sea lo que sale
  firmaSalvaje() { return JSON.stringify([this.run.wins, !!this.run.first, ...this.team.map(c => [c.id, c.vida > 0, c.nivel, c.vidaMax, c.atk, c.ate, c.def, c.dfe, c.vel, c.habilidad, c.objeto])]); },
  salvajes(s) {
    const R = this.run, firma = this.firmaSalvaje(); if (s.grupoSalvaje && s.firma === firma) return s.criaturas;
    const P = this.D.partidaDemo.starters, entre = R.first ? R.sts.flatMap(id => P[id]?.primera ?? []) : [];
    s.grupoSalvaje = encuentro(this, s, { i: this.recorrido.i, nivelExtra: this.riesgo('nivel_rival'), dureza: this.dureza(), brio: this.brio(), marca: this.marcaSala(s), rara: !!this.suerte(s).raras, entre, cuantos: this.segunda ? 3 : 2, legendaria: this.segunda ? null : this.enPrimera ? this.legendariaSalvaje() : null }); this.sorteaShiny(s.grupoSalvaje); s.criaturas = s.grupoSalvaje.map(c => c.id); s.firma = firma; return s.criaturas;
  },
  // Al salir de una sala de hierba sin combatir, las criaturas cambian. Solo pasa si esas salas se dejan abiertas (piso.captura.opcional en partida.json)
  renueva(s) { const R = this.run, a = R.hierba; if (a && a !== s && !R.hecho[a.id]) { a.anteriores = a.criaturas; a.firma = null; if (a.sitios) for (const q of a.sitios) q.anteriores = q.grupo?.map(c => c.id); else this.salvajes(a); } R.hierba = s.tipo === 'captura' ? s : null; },
  // Por cuánto se multiplican la vida (dureza) y el ataque (brio) de todos los rivales: suben en cada planta de la partida (partidaDemo.enemigos.crece) y con los riesgos
  // quien: 'lider' no lleva el alivio de la primera planta; 'origen' no cuenta los talentos
  dureza(quien) { return this.multRival('vida', quien); },
  brio(quien) { return this.multRival('ataque', quien); },
  multRival(que, quien) { return durezaEn(this.D.partidaDemo.enemigos, que, this.recorrido.i, this.riesgo(que + '_rival'), quien === 'origen' ? 0 : avance(this.D.talentos, this.meta.talentos), quien === 'lider'); },
  // Cuántas criaturas de más llevan los rivales de la sala s: más cuanto más cerca del jefe (partidaDemo.enemigos en partida.json)
  refuerzo(quien, s) { const K = this.D.partidaDemo.enemigos, piso = this.run.mapa.piso; return K ? (s.tipo === 'capitan' && this.recorrido.i + 1 < (K.eliteDesde ?? 1) ? 0 : refuerzoEn(K[quien], s.prof / piso.salas.find(q => q.tipo === 'jefe').prof)) + this.riesgo('rivales') : 0; },
  // Punto despejado al otro lado de la sala respecto a donde estás
  enfrente(r, d) { const h = this.hero.position, v = V(-h.x, 0, -h.z); if (v.length() < 1) v.copy(BACK); v.normalize(); for (const k of [d, d * .6, d * 1.3, 0]) for (const a of [0, .5, -.5, 1, -1]) { const q = v.clone().applyAxisAngle(V(0, 1, 0), a).multiplyScalar(k); if (r.free(q.x, q.z, .7)) return q; } return V(0, 0, 0); },
  // Lo que lleva un entrenador que está solo en su sala, o el de élite
  equipoSolo(s, tr) {
    const L = this.D.entrenadores, cap = s.tipo === 'capitan', o = cap ? L.capitan : L.porVictorias[Math.min(this.run.tw, L.porVictorias.length - 1)], cuantos = Math.min(6, o.equipo + this.refuerzo('entrenador', s)), masa = (this.D.partidaDemo.enemigos?.vidaPorExtra ?? 1) ** (cuantos - o.equipo) * this.dureza(), ids = this.rnd.shuffle(aTono(this.caben(L.lista[tr].criaturas), this.censo, this.tramo, cuantos)).slice(0, cuantos), lv = this.nivelSala(), forma = i => this.formaAqui(i, lv + (o.nivelExtra || 0));
    const T = ids.map(i => this.mk(forma(i), lv + (o.nivelExtra || 0), { multVida: o.multVida * masa, multAtaque: o.multAtaque * this.brio(), entrenador: true, elite: cap, objeto: cap ? this.menu.sortear('entrenador', this.rnd, q => q.equipa && !q.pide) : null, ...this.M.tirarGenes(o.ivsPerfectos || 0, false) })); necesita(T.map(c => c.id)); return T;
  },
  monta_entrenador(s, r) { if (r.zona) this.monta_zona(s, r); },
  rivales_entrenador(s, r) {
    if (s.trs?.length > 1) return this.rivales_grupo(s, r);
    this.foeT = this.equipoSolo(s, s.tr); const f = this.foe = this.tr = new Trainer(this, s.tr); this.actors.add(f); f.pos.copy(this.enfrente(r, 2.4)); this.aparece(f); f.face(this.hero.position.clone().sub(f.pos).dot(RIGHT)); this.visto(); snd('puerta', { gain: .6 }); if (s.tipo === 'entrenador') this.ponVigiasSala(s, r, [{ tr: s.tr, act: f, T: this.foeT }]);
  },
  rivales_capitan(s, r) { this.rivales_entrenador(s, r); },
  rivales_jefe(s, r) {
    if (this.lider) return this.rivales_lider(s, r);
    const o = this.datosJefe(s.criatura), q = o.escolta, justo = modera(this.censo[o.id], this.censo, this.tramo, this.D.partidaDemo.jefes.tope), lv = this.nivelSala(), c = this.mk(o.id, lv + (o.nivelExtra || 0), { multVida: o.multVida * justo.vida * this.dureza() * (1 + this.riesgo('vida_jefe') / 100), multAtaque: o.multAtaque * justo.ataque * this.brio(), jefe: true }); c.nombre = o.nombre; const E = q.criaturas.map(i => this.mk(i, lv, { multVida: q.multVida * this.dureza(), multAtaque: q.multAtaque * this.brio(), entrenador: true })); this.foeT = [c, ...E];
    const f = this.foe = this.spawnAct(o.id), g = this.spawnAct(E[0].id), p = this.enfrente(r, 3.2); f.pos.copy(p); g.pos.copy(p).addScaledVector(RIGHT, p.dot(RIGHT) > 0 ? -2.4 : 2.4); r.move(g.pos, .5); this.foes = [f, g]; for (const a of this.foes) { this.aparece(a); a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); } this.visto(); snd('puerta', { gain: .6 }); this.music(null);
  },
  visto() { this.nuevas = [...new Set(this.foeT.slice(0, 2).map(c => c.id))].filter(i => !this.meta.seen.includes('m_' + i) && !this.tengo(i)); for (const c of this.foeT) for (const m of ['m_' + c.id, 'm_' + this.prog.base(c.id)]) if (!this.meta.seen.includes(m)) this.meta.seen.push(m); },
  hecha(id = this.pv.actual) { if (!this.run.hecho[id]) this.pasaDia(id); this.run.hecho[id] = 1; if (id === this.pv.actual) this.clear = true; },
  // Sala resuelta: se abren las puertas que estuvieran cerradas
  open() { if (this.room.zona) { this.sigueZona(); if (!this.sala.resuelta) return; } const cerrada = !this.pv.limpia(this.pv.actual); this.hecha(); this.pv.abrir(); this.mode = 'explore'; if (cerrada) { snd('puerta'); this.gfx.shake = .1; this.ui.tip('Las rejas se han abierto'); } if (cerrada && this.isla && !this.enCamara) this.gente(this.sala, this.room); },

  // ---------- etiquetas y cosas que se usan con el farol
  etiquetas() {
    const h = this.hero.position, ui = this.ui, fuera = !!this.pv.dentroDe, dedo = tactil(), ido = q => this.run.mapa.visitadas.includes(q.puerta.destino), libres = this.room.doors.filter(q => this.pv.abierta(q)), nada = libres.every(ido);
    // con el dedo se ven siempre todas las puertas por las que se puede seguir (o volver, si ya no queda ninguna) y se tocan para ir
    this.room.doors.forEach((q, i) => {
      const id = q.puerta.destino, s = this.pv.sala[id].s, d = Math.hypot(h.x - q.pos.x, h.z - q.pos.z); if (fuera || !this.pv.abierta(q) || (dedo ? ido(q) && !nada : d > 5 || ido(q))) return ui.doorTag(i);
      const sabe = this.sabe(s), nm = !sabe ? 'Sin explorar' : s.tipo === 'jefe' ? this.guardian(s) : s.trs?.length > 1 ? `${s.trs.length} entrenadores` : s.tr ? this.T[s.tr].nombre : this.esFaro(s) ? s.nombre : PUERTA[s.tipo], pista = sabe && s.tipo === 'captura' && this.suerte(s).titulo; // qué hay en la hierba no se dice nunca; si es algo raro, sí
      ui.doorTag(i, q.pos.clone().setY(2.7), `${icon(sabe ? this.esFaro(s) ? 'agua' : ICONO[s.tipo] || s.tipo : 'duda', '#ffe9c8', 2)}<b>${nm}</b>${pista ? `<em class="reb">${pista}</em>` : ''}`, dedo && (() => { if (this.mode === 'explore') this.destino = { sala: id, enlace: q.puerta.enlace }; }));
    });
    // Barreras: dicen qué son, si ya puedes abrirlas y qué te cuesta
    const paso = this.pv.bloqueo(h), tb = paso && this.pv.barrera(paso), B = tb && BARRERA[tb], q = tb && this.puedeAbrir(tb); ui.doorTag(BLOQUEO, paso?.pos.clone().setY(2.4), paso && !fuera ? `${icon(B.icono, '#e8d8c0', 2)}<b>${B.nombre}</b><span>${q.ok ? `${dedo ? '' : '<kbd>E</kbd> '}${B.abre}` : this.faltaPaso(paso) || B.falta}</span>${q.ok && q.gasta ? `${icon(q.gasta, q.gasta === 'llave' ? '#ffd45a' : '#8af0dc', 2)}` : ''}` : '', dedo && paso && (() => { if (this.mode === 'explore') this.pv.golpear(this.hero.position, 3.2); }));
    const c = this.punto(), lejos = q => Math.hypot(h.x - q.p.x, h.z - q.p.z) + Math.abs(h.y - q.p.y) * 2, L = (this.puntos.length > PUNTOS || this.room.zona ? [...this.puntos].sort((a, b) => lejos(a) - lejos(b)) : this.puntos).filter(q => q === c || q.tiro || !q.vale || q.vale(h)); for (let i = 0; i < PUNTOS; i++) { const q = L[i], d = q ? lejos(q) : 99; if (!q?.html || fuera || (q !== c && d > (q.lejos || 0))) { ui.doorTag(PUNTO0 + i); continue; } ui.doorTag(PUNTO0 + i, q.p.clone().setY(q.p.y + q.y), `${q === c && !tactil() ? '<kbd>E</kbd>' : ''}${q.html(q === c)}`, dedo && !q.mudo && (() => { if (this.mode !== 'explore') return; if (this.punto() === q) q.go(); else this.destino = { p: q.p.clone(), punto: q.solo ? null : q }; })); ui.dt[PUNTO0 + i].classList.toggle('cerca', q === c); }
    if (!dedo) return; const f = this.foe, act = document.querySelector('#act'), t = c && !c.solo ? 'Usar' : 'Golpear'; if (act.dataset.t !== t) act.dataset.t = act.textContent = t;
    if (this.mata && !this.room.sitios && (!this.clear || this.room.zona) && !fuera) ui.doorTag(RIVAL, this.mata.p.clone().setY(2.3), `${icon('planta', '#a8dc5c', 2)}<b>Hierba alta</b>`, () => { if (this.mode === 'explore' && this.mata) this.destino = { p: this.mata.p.clone() }; });
    else if (f && !this.clear && !fuera && this.foeT) ui.doorTag(RIVAL, f.top, `${icon('combate', '#ffb35c', 2)}<b>${this.tr ? this.T[this.sala.tr].nombre : this.foeT[0].nombre}</b>`, () => { if (this.mode === 'explore' && this.foe) this.destino = { p: this.foe.pos.clone() }; }); else ui.doorTag(RIVAL);
  },
  // Lo que tienes delante y a mano. Hay que mirarlo: así el farol también sirve para golpear un muro que quede al lado
  punto() { const h = this.hero.position, r = this.hero.rotation.y, ux = Math.sin(r), uz = Math.cos(r); let c = null, m = 1e9; for (const q of this.puntos) { const x = q.p.x - h.x, z = q.p.z - h.z, d = Math.hypot(x, z); if (d < q.cerca && d < m && Math.abs(q.p.y - h.y) < (q.tiro ? 2 : 1.1) && (!q.vale || q.vale(h)) && (q.solo || x * ux + z * uz > d * .2)) { m = d; c = q; } } return c; },

  // ---------- viaje rápido desde el mapa del menú
  puedeViajar(id) { return !!this.pv && !this.enCamara && !this.enTorre && !this.battle && ['explore', 'menu'].includes(this.mode) && !this.foe?.alert && (!this.isla || this.pv.llega(id)) && (this.pv.puedeViajar(id) || this.vuela(id)); },
  // libre: por un túnel, que llega aunque no hayas pisado la sala
  async viajar(id, libre = false) {
    if (!libre && !this.puedeViajar(id)) return false; if (!libre && !this.pv.puedeViajar(id)) this.run.vuelo = this.run.planta; const h = this.hero.position, g = this.gfx; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; snd('escaleras'); g.wipeAt = h.clone().setY(1); await this.tween(.26, t => { g.wipe = 1 - t; });
    h.set(0, 0, 0); this.mata = null; this.pv.viajar(id, true); const r = this.room, L = [...(r.llegada ? [r.llegada] : []), ...r.doors.filter(d => !d.tapa).map(d => r.entrada(d.puerta.enlace)), V(2, 0, 2), V(2, 0, -1), V(-1, 0, 2), V(3, 0, 3)], F = this.mata?.p || this.foe?.pos, p = L.find(q => r.free(q.x, q.z, .5) && (!F || q.distanceTo(F) > 5)) || L.find(q => r.free(q.x, q.z, .5)) || V(1.5, 0, 1.5);
    this.posa(p.clone()); this.allies.forEach(a => this.pv.mover(a.pos, .35)); g.target.copy(h).addScaledVector(BACK, 1.3); if (this.mini) this.mini.cam = null; this.fx.burst(p.clone().setY(1), 50, 'vinculo', 3, { up: 1 }); await this.abreTelon(); this.mode = 'explore'; return true;
  }
};
