import { conectarMando } from './mando.js';
// Umbral: exploración, partida y bucle principal
import { apunta, resumen } from '../roguelike/records.js';
import { nombra } from '../roguelike/nombres.js';
import { Heroe } from '../roguelike/heroe.js';
import { Zona } from '../roguelike/zona.js';
import { Vigias } from '../roguelike/vigias.js';
import { Guardian } from '../roguelike/guardian.js';
import { Guarida } from '../roguelike/guarida.js';
import { Camara } from '../roguelike/camara.js';
import { Santuarios } from '../roguelike/santuarios.js';
import { Parajes } from '../roguelike/parajes.js';
import { pasivaDe } from '../roguelike/origen.js';
import { Torre } from '../roguelike/torre.js';
import { Archipielago } from '../roguelike/archipielago.js';
import { Mareas } from '../roguelike/mareas.js';
import { Peligros } from '../roguelike/peligros.js';
import { Lugarenos } from '../roguelike/lugarenos.js';
import { Mitos } from '../roguelike/mitos.js';
import { Diluvio } from '../roguelike/diluvio.js';
import { Trucos } from '../roguelike/trucos.js';
import { Vasijas } from '../roguelike/vasijas.js';
import { Secretas } from '../roguelike/secretas.js';
import { Vecinos } from '../roguelike/vecinos.js';
import { Cambistas } from '../roguelike/cambistas.js';
import { deMisiones } from '../roguelike/misiones.js';
import { preparaTrucos } from '../interfaz/trucos-ui.js';
import { Rarezas, preparaRarezas } from '../interfaz/rarezas.js';
import * as THREE from '../vendor/three.module.min.js';
import { Gfx, U, RIGHT, UP, BACK, BEND } from '../render/gfx.js';
import { Fx, registraRampa } from '../render/fx.js';
import { buildRoom } from '../escenario/world.js';
import { hero } from '../render/models.js';
import { premios, premioCofre, quedanPremios } from '../roguelike/cofres.js';
import { Actor, loadTrainer, necesita, registra } from '../criaturas/actor.js';
import { Battle } from '../combate/battle.js';
import { registraAnimaciones } from '../combate/animaciones.js';
import { icon, PROPIOS, registraTipos } from '../interfaz/icons.js';
import { POR_DEFECTO } from '../contenido/cargador.js';
import { UI, textos, deQuien } from '../interfaz/ui.js';
import { cargarDatos } from './datos.js';
import { ponGlosario } from '../interfaz/glosario.js';
import { migra } from '../contenido/mods.js';
import { arte, dibujoDe, registraArte } from '../interfaz/menu-arte.js';
import { panelActualizaciones } from '../interfaz/historial.js';
import { panelMods, avisoMods } from '../interfaz/mods-ui.js';
import { temasDe } from '../escenario/estilos.js';
import { Oficios } from '../roguelike/oficios.js';
import { registraDuelo, hurto } from '../roguelike/armados.js';
import { ganchosRasgo } from '../roguelike/rasgos.js';
import { crearMotor } from '../motor/motor.js';
import { clamp, lerp, damp, angDiff, hex, rng, easeOut, camino } from './util.js';
import { escenaCaptura, escenaPremio } from '../interfaz/festejos.js';
import { escenaCofre } from '../interfaz/cofre.js';
import { escenaBotin, escenaMuerte } from '../interfaz/caida.js';
import { alEmpezar, deCaramelos, deEntrenador, deFragua, mejora } from '../roguelike/metas.js';
import { panelVolumen, nivelSonido } from '../interfaz/volumen.js';
import { enRefugio } from '../refugio/fuera.js';
import { wear } from '../refugio/skins.js';
import { anuncia, actualizaEntrenadores, pasiva, personajeDe, seleccionaEntrenador } from '../roguelike/personajes.js';
import { Menu } from '../interfaz/menu.js';
import { Mazmorra } from '../roguelike/mazmorra.js';
import { Capturas } from '../roguelike/capturas.js';
import { Crecer } from '../roguelike/crecer.js';
import { Farol } from '../roguelike/farol.js';
import { Caidas, enPie, delante } from '../roguelike/caidas.js';
import { Viaje } from '../roguelike/viaje.js';
import { migra as migraRegiones, regionEn, primera, completada } from '../roguelike/regiones.js';
import { Linaje, deLinaje } from '../roguelike/linaje.js';
import { Entrenador } from '../roguelike/entrenador.js';
import { deSalida } from '../roguelike/bolas.js';
import { Discos } from '../roguelike/discos.js';
import { Premios } from '../roguelike/premios.js';
import { repasaClaves, tengoClave } from '../roguelike/claves.js';
import { hallaPieza, piezasUtiles, sorteaPieza } from '../roguelike/bazar.js';
import { Encuentros } from '../roguelike/encuentros.js';
import { Gimnasios } from '../roguelike/gimnasios.js';
import { Eleccion } from '../roguelike/eleccion.js';
import { Shiny } from '../roguelike/shiny.js';
import { sinTraje, traje } from '../criaturas/trajes.js';
import { Guia } from '../roguelike/guia.js';
import { estado, alDia as arbolAlDia } from '../roguelike/talentos.js';
import { reubica } from '../roguelike/lideres.js';
import { ponMarca } from '../roguelike/lances.js';
import { Progreso } from '../criaturas/progreso.js';
import { abreFichas, venias } from '../editor/en-juego.js';
import { verEnciclopedia } from '../interfaz/enciclopedia.js';
import * as Au from '../audio/audio.js';
const { snd } = Au, V = (x, y, z) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s);

class Game {
  constructor() { this.tasks = []; this.ghosts = []; this.ts = 1; this.hs = 0; this.slowT = 0; this.keys = {}; this.lampMul = 1; this.heroSpd = 0; this.swing = 9; this.heroCast = 0; this.mode = 'load'; this.team = []; this.active = 0; this.actors = new Set(); this.allies = []; this.foes = []; this.puntos = []; this.pv = null; }
  // ---------- tiempo
  wait(s) { return new Promise(r => this.tasks.push({ t: 0, d: s, r })); }
  tween(d, f) { return new Promise(r => { f(0); this.tasks.push({ t: 0, d, f, r }); }); }
  stop(s) { this.hs = Math.max(this.hs, s); } slow(k, s) { this.slowK = k; this.slowT = s; }
  has(id) { return !!this.run?.rel.includes(id); }
  // Qué hay en una sala no se sabe hasta pisarla: en el mapa y en las puertas sale un interrogante. sees: algo elegido en esta partida enseña el contenido de las salas del mapa
  get sees() { return !!this.run && this.run.vista === this.run.planta || this.mecha('oido') >= 2; }
  // ¿Se sabe qué hay en esta sala? s: sala del piso generado
  sabe(s) { const m = this.run?.mapa; return !!m && (m.visitadas.includes(s.id) || (this.run.revelacionRasgo?.planta === this.run.planta && this.run.revelacionRasgo?.id === s.id) || this.sees && m.conocidas.includes(s.id) || this.enMitad(s) || s.tipo === 'secreta' || this.has('brujula_rota') && ['jefe', 'tienda', 'altar'].includes(s.tipo)); }
  // La forma de la planta entera, sin decir qué hay en cada sala: por una habilidad o por alguien del equipo (rasgo "reveals_map"). guia es el nombre de la primera especie que lo hace
  get planoEntero() { return !!this.don('revela') || this.team.some(c => this.D.criaturas[this.prog.base(c.id)].rasgos.includes('reveals_map')); }

  async boot() {
    const bar = k => { $('#ld i').style.width = k * 100 + '%'; };
    this.gfx = new Gfx($('#c')); this.fx = new Fx(this.gfx); addEventListener('resize', () => this.gfx.resize());
    const { D, fichas: T, mejoras: R, mods, antiguos, iconos, propios, glosario, catalogo } = await cargarDatos(); ponGlosario(glosario); Object.assign(PROPIOS, propios); this.T = T; this.mods = mods; this.catalogo = catalogo; registraArte(iconos); if (iconos[D.bolas[0]?.id]) PROPIOS.bola = iconos[D.bolas[0].id]; registraTipos(D.tipos); for (const [t, q] of Object.entries(D.tipos)) registraRampa(t, q.color);
    // Cada catálogo tiene su partida guardada; la de siempre sigue donde estaba
    this.clave = catalogo.id === POR_DEFECTO ? 'umbral' : 'umbral:' + catalogo.id; this.leeMeta(); this.cambiaNombres(antiguos); if ([reubica(this.meta, D.plantas), arbolAlDia(D.talentos, this.meta), migraRegiones(D.regiones, this.meta, D.plantas, D.gimnasios?.lideres.lista)].some(Boolean)) this.save(); registra(D, catalogo.recursos, `paquetes/${catalogo.id}/`, this.meta.variantes); registraAnimaciones(catalogo.recursos, D); textos(D); bar(.2);
    this.D = D; this.reliquias = R.reliquias.lista; this.R = [...R.reliquias.lista, ...premios].filter(r => D.combate.timerActivo || !r.requiereTimer); this.P = R.permanentes; this.M = crearMotor(D, Math.random, ganchosRasgo(this)); this.ids = Object.keys(D.criaturas).filter(i => D.criaturas[i].rareza !== 'jefe' && !D.criaturas[i].previa);
    let n = 0; const all = [...Object.keys(D.partidaDemo.starters).map(i => () => necesita([i])), ...Object.keys(T).map(i => () => loadTrainer(i, T[i].dibujo))]; await Promise.all(all.map(async f => { await f(); bar(.2 + .5 * ++n / all.length); }));
    await new Promise(r => setTimeout(r, 20)); this.hero = hero(); this.gfx.scene.add(this.hero); bar(.85); await new Promise(r => setTimeout(r, 20));
    this.lamp = { p: V(0, 0, 0), c: [1.25, .82, .42], r: 6.8, i: 1.5, pri: 9 }; this.gfx.lights.push(this.lamp);
    this.prog = new Progreso(D, this.meta); this.prog.extra = id => this.discosDe(id); if (repasaClaves(D, this.meta).length) this.save();
    if (!this.meta.entrenador) { this.meta.skinAnterior = this.meta.skin; actualizaEntrenadores(this.meta); seleccionaEntrenador(this.meta, this.meta.entrenador); this.save(); } wear(this, this.meta.skin); this.ui = new UI(this); this.menu = new Menu(this); preparaTrucos(this); preparaRarezas(this); this.input(); this.leeMando = conectarMando(this); Au.load(() => { if (this.pendingMusic) Au.music(this.pendingMusic); if (this.touched) Au.unlock(); if (this.meta.mute) Au.mute(true); }); bar(1);
    addEventListener('pagehide', () => this.cierraEnCombate()); this.loop = this.loop.bind(this); this.last = performance.now(); if (!window.__manual) requestAnimationFrame(this.loop); $('#ld').remove(); if (venias() === 'refugio') { this.gfx.wipe = 0; this.toHub(); } else this.title();
  }
  leeMeta() { try { this.meta = JSON.parse(localStorage.getItem(this.clave) || 'null'); } catch { /* */ } this.meta = { ceniza: 0, buy: [], seen: [], ...(this.meta || {}) }; }
  // Un mod puede traer con otro id criaturas que ya tenías ("former_ids"): su progreso se pasa al nombre nuevo. La primera vez se guarda una copia de la partida
  cambiaNombres(antiguos) { const antes = JSON.stringify(this.meta); if (!migra(this.meta, antiguos)) return; try { const k = this.clave + ':copia'; if (!localStorage.getItem(k)) localStorage.setItem(k, antes); } catch { /* sin sitio para la copia */ } this.save(); }
  // Lo que ya es tuyo de una especie: si la has capturado alguna vez y cuántas veces
  tengo(id) { const b = this.prog.base(id); return this.meta.seen.includes(b) || !!this.meta.starters?.includes(b); }
  veces(id) { return this.meta.veces?.[this.prog.base(id)] || 0; }
  // Objetos clave: se consiguen al vencer jefes o con misiones y se conservan entre partidas (roguelike/dones.json)
  nombreDon(efecto) { return this.D.dones?.find(d => d.efecto === efecto)?.nombre ?? 'un objeto clave'; }
  don(efecto) { return this.D.dones?.find(d => d.efecto === efecto && this.meta.dones?.includes(d.id)) ?? null; }
  // Todo lo que hay en el juego, lo tengas o no
  enciclopedia() { return verEnciclopedia(this); }
  save() { try { localStorage.setItem(this.clave, JSON.stringify(this.meta)); } catch { /* */ } }
  music(m) { this.pendingMusic = m; Au.music(m); }

  // ---------- título y mejoras permanentes
  async title() {
    const K = this.catalogo; this.mode = 'title'; this.run = null; wear(this, this.meta.skin); this.team = []; document.body.classList.add('title'); const P = this.D.plantas[0]; this.setRoom({ seed: 7, theme: temasDe(P, this.D.estilos[P.estilo]).temas[0], exits: [], tree: true, kind: 'title' }); this.hero.position.set(1.1, 0, 2.3); this.hero.rotation.y = .5;
    this.spawnAlly(this.D.reparto.portada); this.ally.pos.set(2.6, 0, 1.0); this.ally.face(-1); this.gfx.zoom = this.gfx.zB; this.music('exploracion'); this.gfx.wipe = 1;
    this.gfx.sacude = this.meta.quieto ? 0 : 1; const letras = [...'UMBRAL'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join(''); let primera = true;
    for (;;) {
      const q = this.aMedias, mu = q && this.D.mundos?.[this.D.plantas[q.run.planta].mundo - 1], marca = this.meta.marca;
      const v = await this.ui.modal(`<h1 aria-label="Umbral" data-literal>${letras}</h1><small class="edi">RIVALES · 16 · CAPTURA ADAPTATIVA</small><p>Sales de tu pueblo con unas bolas y una criatura. Ahí fuera hay ocho medallas. Empieza por la primera.</p><div class="bts">${q ? `<button class="go" data-v="cont" data-k="1" data-enter>Continuar<small>${this.D.plantas[q.run.planta].nombre}${mu ? `, ${mu.nombre}` : ''}</small></button><button class="go ot" data-v="go" data-k="2">Partida nueva</button>` : '<button class="go" data-v="go" data-k="1" data-enter>Jugar</button>'}</div><div class="r2"><button class="lnk" data-v="aj">Ajustes</button><button class="lnk" data-v="mut">Sonido: ${nivelSonido(this)}</button>${K.id !== POR_DEFECTO ? `<button class="lnk" data-v="cat">Catálogo: ${K.nombre}</button>` : ''}<button class="lnk" data-v="mods">Mods${this.mods.some(m => m.vale) ? `: ${this.mods.filter(m => m.vale).length}` : ''}</button><button class="lnk" data-v="enc">Enciclopedia</button><button class="lnk" data-v="fichas">Editar fichas</button><button class="lnk" data-v="act">Buscar actualizaciones</button></div>${marca ? `<p class="mar">Tu mejor partida: ${this.D.plantas[marca.planta - 1]?.nombre ?? `planta ${marca.planta}`}, ${marca.wins} combates</p>` : ''}${avisoMods(this.mods)}${K.nota ? `<p>${K.nota}.</p>` : ''}${K.aviso ? `<p>${K.aviso}. Se juega con el de siempre.</p>` : ''}`, 0, primera ? 'tt entra' : 'tt'); primera = false;
      if (v === 'cont') { await this.adentro(); return this.continuar(); } if (v === 'go') break; if (v === 'aj' && await this.ui.ajustes() === 'intro') await this.historia(); if (v === 'mut') await panelVolumen(this); if (v === 'cat') location.href = 'catalogos.html'; if (v === 'mods') await panelMods(this); if (v === 'enc') await this.enciclopedia(); if (v === 'fichas') await abreFichas(this).catch(() => { }); if (v === 'act') await panelActualizaciones(this);
    }
    if ((this.meta.prologo || 0) < 2) { this.meta.prologo = 2; this.save(); await this.historia(); } await this.adentro(); this.toHub();
  }
  historia() { return this.ui.prologo(['Pueblo Candil tiene doce casas, una panadería y un laboratorio. Nunca pasa nada.', 'Pero al cumplir la edad, eliges una criatura, coges tus bolas y sales a por las ocho medallas del valle.', 'Tu abuela volvió con las ocho. Tu vecino volvió a la hora de comer.', 'Hoy te toca a ti. El profesor te espera en su laboratorio con tres cápsulas encima de la mesa.']); }
  // Empezar a jugar: la farolera alza el farol, la cámara se acerca y la luz lo llena todo
  async adentro() {
    const g = this.gfx, h = this.hero.position, t0 = g.target.clone(), z0 = g.zoom, a = h.clone().setY(1.1); this.mode = 'trans'; snd('potenciar', { gain: .7 }); this.heroCast = 1; if (this.ally) { this.ally.squash(.7, 1.4); this.ally.face(-1); }
    this.fx.ring(h, 2.4, 'luz'); await this.tween(.85, t => { const k = t * t * (3 - 2 * t); g.target.lerpVectors(t0, a, k); g.zoom = lerp(z0, g.zB * 1.7, k); this.lampMul = 1 + 1.6 * k; if (Math.random() < .7) { const w = Math.random() * 6.3, r = 1.6 * (1 - t) + .4; this.fx.p(h.x + Math.cos(w) * r, .2, h.z + Math.sin(w) * r, { to: this.lampPos(), vy: 1, l: .4, s: 4, s2: 1, ramp: 'luz' }); } });
    snd('escaleras'); g.flash = .7; g.flashC = [1, .9, .6]; g.wipeAt = this.lampPos(); await this.tween(.4, t => { g.wipe = 1 - t; }); g.wipeAt = null; this.heroCast = 0; this.lampMul = 1; g.zoom = g.zB; document.body.classList.remove('title');
  }
  // Ajustes en el Refugio y durante la partida. En el Refugio no hay partida que perder: se sale al título sin preguntar. En la partida, salir al título conserva la partida desde la entrada de esta planta; abandonar la cierra y cobra
  async ajustes() {
    if (this.battle || this.mode !== 'explore') return; this.mode = 'choice'; this.keys = {}; this.ptr = this.destino = null; this.heroSpd = 0;
    if (!this.run) { if (await this.ui.ajustes('refugio') !== 'titulo') { this.mode = 'explore'; return; } this.mode = 'trans'; await this.tween(.3, t => { this.gfx.wipe = 1 - t; }); return this.room.alTitulo(); }
    const v = await this.ui.ajustes(true); if (v !== 'titulo' && v !== 'deja') { this.mode = 'explore'; return; }
    const ok = await this.ui.modal(v === 'titulo' ? '<h2>Salir al título</h2><p>La partida se guarda al llegar a cada planta. Al continuar volverás a la entrada de esta, como estabas al llegar.</p><button class="go" data-v="si" data-k="1" data-enter>Salir</button><button class="lnk" data-v="no" data-k="Escape">Seguir jugando</button>' : '<h2>Abandonar la partida</h2><p>Vuelves al Refugio con la ceniza y los caramelos que llevas. Las criaturas de esta partida se quedan abajo.</p><button class="go" data-v="si" data-k="1">Abandonar</button><button class="lnk" data-v="no" data-k="Escape" data-enter>Seguir jugando</button>');
    if (ok !== 'si') { this.mode = 'explore'; return; } if (v === 'deja') return this.over(false); await this.tween(.3, t => { this.gfx.wipe = 1 - t; }); this.vacia(); this.salir(); this.title();
  }
  vacia() { const e = $('#cora'); e.innerHTML = ''; e._k = ''; this.pintaCorazones(); $('#path').innerHTML = $('#team').innerHTML = $('#bag').innerHTML = $('#rel').innerHTML = ''; this.ui?.globo(null); this.ui?.build.pinta(); }
  async toHub() { this.run = null; if (await this.ofreceContinuar()) return; if (!await enRefugio(this)) { this.vacia(); return this.title(); } this.newRun(this.salida || 0, this.encargo || {}); }
  pintaSonido() { $('#mu').textContent = nivelSonido(this) === 'no' ? 'Sin sonido' : 'Sonido'; }
  toggleMute() { this.meta.mute = !this.meta.mute; Au.mute(this.meta.mute); this.save(); this.pintaSonido(); }

  // ---------- partida
  mk(id, nivel, { marca, ...ex } = {}) { const c = this.M.crear(id, nivel, { ataques: this.prog.ataques(id, nivel), habilidad: this.prog.habilidadDeSerie(id), ...ex }); if (c.entrenador && this.enHardcore) c.estratega = true; nombra(this.D, c); return ponMarca(this.D.marcas, c, marca); }
  // Se baja sin criatura: la inicial la da el profesor al llegar (roguelike/eleccion.js). planta: en cuál empieza. Más abajo de la primera, el equipo baja con el nivel, las reliquias y las mechas de quien ha llegado andando (piso.bajada en partida.json)
  // planta: por cuál se empieza. cadena: cuántas regiones seguidas van; heredan: el equipo del que sale la criatura heredada; semilla: la de antes, para que recargar no cambie el sorteo
  async newRun(planta = 0, { hardcore = false, cadena = 1, heredan = null, semilla = (Math.random() * 1e9) | 0, conEquipo = null } = {}) {
    this.cierraAMedias(); const nombres = (this.meta.nombres || []).slice(0, this.meta.dos ? 2 : 1), B = this.D.piso.bajada, region = regionEn(this.D.regiones, this.D.plantas, planta), baja = region === primera(this.D.regiones) ? planta : 0, salto = Math.min(baja, B.tope), ventaja = salto * B.nivelPorPlanta;
    const K = this.D.captura, T = e => this.talento(e); this.run = null; const ayuda = this.punteria(); actualizaEntrenadores(this.meta); const entrenador = this.meta.entrenador; wear(this, this.meta.skin || entrenador); this.run = { entrenador, skin: this.meta.skin || entrenador, i: 0, wins: 0, vencidos: 0, bolas: deSalida(this.D.bolas, K, ayuda.salida + (baja ? B.bolas : 0)), llaves: this.D.piso.llaves.salida + T('llaves_salida') + pasiva(entrenador, 'llaves'), pod: {}, ventaja, desde: planta, atajos: 0, secretos: 0, seg: 0, rel: [], mods: {}, ceniza: T('ceniza_salida'), ent: {}, first: true, dos: !!this.meta.dos, sts: [], elige: true, salida: { mejoras: 1 + T('mejora_salida') + Math.ceil(salto * B.mejoras), reliquias: T('reliquia_salida') + Math.ceil(salto * B.reliquias), mechas: T('mecha_salida') + Math.ceil(salto * B.mechas) }, seed: semilla, sello: Date.now().toString(36) + '.' + semilla, region: region.id, hardcore, cadena, ...(heredan ? { heredan } : {}), caught: 0, planta, jefes: [], esp: {}, car: {}, nat: {}, tw: 0, sombra: hardcore || region !== primera(this.D.regiones) ? 0 : Math.min(this.meta.sombra || 0, this.meta.sombras || 0), augurio: '', lances: [], huevos: [], nombres, cuenta: this.cuenta(), reroll: !!T('reroll') }; this.rnd = rng(this.run.seed);
    this.ponMejoras(); this.menu.empezar(); this.favoresSalida(); this.ponOficio(true);
    this.team = []; this.active = 0; this.luzFarol(); this.abreMejoras();
    if (conEquipo) { Object.assign(this.run, { elige: false, first: false, trucos: 1 }); delete this.run.salida; this.team = conEquipo(); } // de los trucos: se empieza ya con criaturas
    await this.bajar();
  }
  dropRoom() { const g = this.gfx, r = this.room; if (r) { g.scene.remove(r.group); g.lights = g.lights.filter(l => !r.lights.includes(l)); r.dispose(); } for (const q of this.ghosts) g.scene.remove(q.s); this.ghosts = []; this.room = null; }
  setRoom(spec) {
    this.clearActors();
    const g = this.gfx; this.dropRoom();
    const r = this.room = spec.build ? spec.build(spec) : buildRoom({ tree: spec.kind !== 'jefe' && spec.seed % 3 !== 0, boss: spec.kind === 'jefe', ...spec }); g.scene.add(r.group); g.lights.push(...r.lights); const t = r.th; Object.assign(g.th, { sunC: t.sunC, aT: t.aT, aB: t.aB, s1: t.s1, s2: t.s2, ray: t.ray }); this.clear = false; this.use = null; Au.setDark(!!spec.dark);
  }
  // id: el de una criatura, o traje(c) para verla con su color
  spawnAct(id) { const a = new Actor(this, id, this.D.criaturas[sinTraje(id)]); this.actors.add(a); return a; }
  // Te siguen las dos primeras del equipo; game.ally es la que va delante
  get ally() { return this.allies[0] || null; } set ally(a) { this.allies[0] = a; }
  spawnAlly(id, i = 0) { this.allies[i]?.dispose(); return this.allies[i] = this.spawnAct(id); }
  clearActors() { for (const a of [...this.actors]) a.dispose(); this.allies = []; this.foes = []; this.foe = this.tr = null; }
  followers() { for (const i of [0, 1]) { const c = this.team[i], a = this.allies[i]; if (!c || i && !enPie(c)) { a?.dispose(); this.allies.length = Math.min(this.allies.length, i); continue; } if (a && !a.off && a.id === traje(c)) continue; const p = a && !a.off ? a.pos.clone() : this.hero.position.clone().addScaledVector(RIGHT, i ? 1.2 : -1.2), n = this.spawnAlly(traje(c), i); n.pos.copy(p); this.room.move(n.pos, .4); n.face(1); n.flash = 1; n.squash(.6, 1.5); } }
  // Dos jugadores: cada criatura lleva en "j" de quién es (0 o 1; sin "j", partida de uno). El puesto 0 del equipo es del jugador 1 y el 1, del jugador 2
  suyas(j) { return this.run?.dos ? this.team.filter(c => c.j === j) : this.team; }
  get cupo() { const K = this.D.captura; return this.run?.dos ? K.equipoPorJugador : K.equipoMax; }
  // Las debilitadas van detrás: a pelear salen las que están en pie
  ordena() { if (!this.run?.dos) { this.team = delante(this.team); return; } const [a, b] = [this.suyas(0), this.suyas(1)].map(delante); this.team = [a[0], b[0], ...a.slice(1), ...b.slice(1)].filter(Boolean); }
  formacion(i, j) { const T = this.team; if (!T[i] || !T[j] || T[i].j !== T[j].j) return; [T[i], T[j]] = [T[j], T[i]]; this.ordena(); this.followers(); this.ui.hud(); }
  // [salas pisadas, salas que hay] en esta planta, sin contar la secreta hasta que la encuentras
  salasVistas() { const m = this.run?.mapa; if (!m?.piso) return [0, 0]; const S = m.piso.salas.filter(s => !s.oculta && (s.tipo !== 'secreta' || m.visitadas.includes(s.id))); return [m.visitadas.filter(id => S.some(s => s.id === id)).length, S.length]; }
  // Cómo va la partida: [[nombre, valor]]. Las cuatro primeras son las que enseña el cartel de cada planta
  estadisticas() {
    const R = this.run, [van, hay] = this.salasVistas(), n = this.team.length, q = this.meta.marca;
    return [['Combates ganados', R.wins], ['Rivales vencidos', R.vencidos], ['Capturas', R.caught], ['Reliquias', R.rel.length], ['Mechas', Object.values(R.pod).reduce((a, b) => a + b, 0)], ['Atajos abiertos', R.atajos], ['Secretos encontrados', R.secretos], ['Salas de esta planta', `${van} de ${hay}`], ['Planta', `${this.recorrido.en + 1} de ${this.recorrido.n}`], ['Nivel de tu equipo', n ? Math.round(this.team.reduce((s, c) => s + c.nivel, 0) / n * 10) / 10 : 0].map((v, i) => i ? String(v).replace('.', ',') : v), ['Nivel de los rivales', this.nivelSala()], ...(R.sombra ? [['Sombra', R.sombra]] : []), ...(this.augurio() ? [['Augurio', this.augurio().nombre]] : []), ['Bolas', this.cuantasBolas === Infinity ? '∞' : this.cuantasBolas], ['Llaves', R.llaves], ['Ceniza', R.ceniza], ...(q ? [['Tu mejor partida', `${this.D.plantas[q.planta - 1]?.nombre ?? `Planta ${q.planta}`}, ${q.wins} combates`]] : [])];
  }
  // Planta en la que estás (roguelike/plantas.json)
  get planta() { return this.D.plantas[this.run?.planta || 0]; }
  level() { return 1 + (this.run.ventaja || 0) + this.run.wins * this.D.partidaDemo.nivelPorCombate; }
  // Antes de bajar se pone nombre al personaje, o a los dos. Sale escrito el de la última vez, por si se quiere repetir. Devuelve false si se echa atrás
  async pideNombres(n, volver = 'Aún no, volver al Refugio', boton = 'Bajar') {
    const L = []; for (let j = 0; j < n; j++) { const t = await this.ui.nombra({ titulo: n > 1 ? `Jugador ${j + 1}, ¿cómo te llamas?` : '¿Cómo te llamas?', texto: 'Ponle nombre a tu personaje. Quedará en los récords del Refugio.', valor: this.meta.nombres?.[j], propuesto: j ? `Jugador ${j + 1}` : personajeDe(this.meta.entrenador)?.nombre, boton, volver }); if (!t) return false; L.push(t); }
    this.meta.nombres = [...L, ...(this.meta.nombres || []).slice(n)]; this.save(); return true;
  }
  // Toda criatura capturada que se queda en el equipo recibe un nombre
  async bautiza(c) { const q = this.D.criaturas[c.id]; c.mote = await this.ui.nombra({ titulo: `${deQuien(c, 1)}Ponle nombre`, texto: `Es ${q.nombre} y ya va contigo. ¿Cómo se llamará?`, dibujo: this.ui.dibujo(traje(c)), boton: 'Ponerle este nombre', propuesto: q.nombre }); nombra(this.D, c); }
  async fight(ambush) {
    if (this.mode !== 'explore' || !this.foe) return; const inicio = this.fotoCombate(); this.sinEtiquetas(); this.mode = 'battle'; this.ordena(); this.followers(); this.apuntaVivas(); this.hero.visible = true; this.dash = null; this.tabla(false); if (this.room.zona) { this.antes = this.hero.position.clone(); for (const a of this.allies) a.alza = 0; this.hero.position.y = 0; } this.ui.tip(''); const segunda = this.segunda && !this.enTorre && !this.enCamara /* a quien guarda una sala secreta no se la lleva nadie */, T = this.foeT, tr = this.tr, info = tr && this.T[this.room.spec.tr], lider = tr && this.lider?.id === this.room.spec.tr ? this.lider : null, origen = this.enCamara, boss = !origen && (T[0].jefe || !!lider); for (const t of [...this.team, ...T]) this.M.entrar(this.M.recarga(t)); this.heridas(T); const duro = boss || origen || this.enTorre || this.room.spec.kind === 'capitan';
    // Lo que las mechas hacen antes de empezar
    { const mas = duro ? this.mecha('pp_dura') : 0; this.afinaRivales(T, duro, segunda); if (mas) for (const c of this.team) this.M.daPP(c, mas); }
    this.preparaEquipo(T); if (tr) this.aparta(tr, true); else this.velaShiny(T);
    if (!tr && !boss && this.nuevas?.length) { await necesita(this.nuevas); await this.ui.primera(this.nuevas.map(id => ({ id }))); } this.nuevas = null;
    if (!tr) await this.asomaShiny(T);
    this.acompana?.dispose(); this.acompana = null;
    if (tr) { tr.pose('manda'); this.foes = T.slice(0, 2).map((c, i) => { const a = this.spawnAct(traje(c)); a.pos.copy(tr.pos).addScaledVector(RIGHT, i ? .5 : -.5); a.squash(.5, 1.6); a.flash = 1; return a; }); snd('cambio'); }
    for (const i of [0, 1]) if (this.team[i] && !enPie(this.team[i])) this.allies[i]?.dispose(); // con dos jugadores, uno puede haberse quedado sin nadie en pie
    const b = this.battle = new Battle(this, { aliadas: this.team.slice(0, 2).map((c, i) => enPie(c) ? { c, act: this.allies[i] } : null), rivales: T.slice(0, 2).map((c, i) => ({ c, act: this.foes[i] })), reserva: T.slice(2), entrenador: tr && { act: tr, nombre: info.nombre, entrada: info.entrada, derrota: info.derrota, lider: !!lider || this.enTorre }, ambush }), r = await b.start(); this.battle = null; if (r.why === 'vuelve') { await this.rebobina(inicio, b); return this.fight(ambush); } if (segunda && r.why !== 'lose' && !r.caught.length) { r.caught.push(T[0]); this.ui.banner(T[0].nombre, 'Se rinde y quiere ir contigo', T[0].tipos[0], true); await this.wait(1.2); } // la primera sala siempre te da compañía
    this.ordena(); for (const c of this.team) if (c.formaBase) { this.M.cambiarForma(c, c.formaBase); nombra(this.D, c); } this.lastRes = r; this.apuntaErrantes(T, r); const R = this.run, enteras = duro && !this.huboCaidas; for (const c of this.team) if (c.marca) this.setLevel(c, c.nivel); if (!origen) R.first = segunda && r.why === 'lose'; Au.setDark(false);
    this.foes = []; this.foe = null; Au.endCombat(r.why === 'lose' ? 'derrota' : r.caught.length ? 'captura' : r.why === 'flee' ? 'huida' : 'victoria'); const cap = tr && ['capitan', 'maestro'].includes(this.room.spec.kind), nivelRival = T.reduce((s, c) => s + c.nivel, 0) / T.length; this.premiaCombate(r.derrotadas); if (r.why !== 'lose') this.premiaMarcadas([...r.derrotadas, ...r.caught]); this.run.vencidos += r.derrotadas.length; this.sucesoCombate(r, { tr, cap, boss, lider });
    registraDuelo(this, r, b, { tr, cap });
    if (boss && this.final && this.recorrido.desde === 0 && r.why === 'win') this.anota('historia');
    if (r.why === 'lose') return origen && !this.enHardcore ? this.caeOrigen() : await this.rescate() || this.over(false, { por: info?.nombre ?? (T.find(c => c.vida > 0) || T[0]).nombre });
    this.allies = r.allies.map(u => u.act); const P = this.D.partidaDemo; this.mode = 'choice'; if (r.fled) { R.dark = true; this.ui.float(this.hero.position.clone().setY(2.4), 'La próxima sala nueva estará a oscuras', '#b896f0'); }
    { const n = r.why === 'win' ? this.R.reduce((s, q) => s + (q.pp_victoria && this.has(q.id) ? q.pp_victoria : 0), pasivaDe(R.origen?.pasiva)?.pp ?? 0) : 0; if (n) for (const c of this.team) this.M.daPP(c, n); }
    this.combateLinaje(b, r, boss); R.wins++; this.anota('combates'); const w = this.D.entrenadores.recompensa; await this.cobra([['Combate', this.P.ganancia.porSalaSuperada], enteras && r.why === 'win' && ['Sin caídas', this.D.partidaDemo.sinCaidas], boss ? [lider ? 'Líder' : 'Jefe', this.P.ganancia.porJefe] : tr && [cap ? 'Rival de élite' : 'Entrenador', cap ? w.cenizaCapitan : w.ceniza]], { gana: r.why === 'win' && !r.caught.length, tr, nombre: info?.nombre ?? (boss ? T[0].nombre : ''), gala: !!tr || boss }); if (boss) { if (!lider) this.meta.jefe = 1; if (lider) await this.premiaMedalla(lider); else await this.premiaDon(); await this.cuentaFinal(lider ? info.nombre : T[0].nombre); if (this.final) return this.over(true); }
    this.pierdeCaidas(); const antes = [...this.team], victoria = this.curaVictoria(!!tr && r.why === 'win'); for (const c of r.caught) await this.join(c); if (r.why === 'win') await this.huevos();
    const heal = ((this.has('vendas_de_musgo') ? .28 : P.curaTrasCombate) + (this.mecha('cura_combate') + (this.don('cura_combate')?.valor ?? 0)) / 100 + pasiva(R.entrenador, 'cura') / 100 + (R.bonus?.cura || 0)) * (1 - this.penaCura), manta = (this.has('manta_de_viaje') ? .15 : 0) + this.talento('manta') / 100, mitad = this.enHardcore ? 1 - this.D.regiones.hardcore.curaCombate / 100 : 1; this.ordena(); if (!this.enTorre /* en la torre nadie se cura solo */) this.team.forEach((t, i) => { if (enPie(t)) t.vida = Math.min(t.vidaMax, Math.round(t.vida + t.vidaMax * (heal + (this.entrena('regenera') / 100 + victoria + (i > 1 ? manta : 0)) * mitad))); }); this.avisaCaidas(); this.followers(); this.ui.hud(); snd('curar', { gain: .6 }); const K = this.prog.K.partida; await this.crece(antes.filter(t => this.team.includes(t)), r.jugaron, nivelRival, (cap ? K.capitan : r.why === 'flee' ? K.huida : 1) * (1 + this.entrena('experiencia') / 100)); this.avisaMejoras(); this.ui.hud();
    if (tr && !boss && !origen && !this.enTorre && r.why === 'win') {
      await hurto(this, r.derrotadas.filter(c => !this.legendarias.has(this.D.criaturas[c.id].num) || this.legendarioAbierto(c.id))); // una legendaria sin desbloquear tampoco se puede hurtar
      this.followers();
    }
    if (this.sala.tipo === 'maestro') return this.venceMaestro();
    if (tr && !lider) { const quedan = this.vence(tr); R.tw++; if (cap) this.daLlaves(this.D.piso.llaves.capitan, this.hero.position); this.item('entrenador', this.hero.position); if (this.room.zona ? this.sala.vencidos.length > 1 : quedan) return this.room.zona ? this.open() : this.sigueGrupo(); if (this.sala.tipo === 'guarida') return this.abreJaula(); await this.premioEntrenador(tr, info.nombre, cap); } if (boss) { for (let i = 0; i <= this.riesgo('reliquia_jefe'); i++) await this.relic(lider ? `Regalo de ${info.nombre}` : `${T[0].nombre} ha caído`); await this.eligeMecha('Su luz pasa a ser tuya'); await this.eligeAugurio(); if (this.archipielago) return this.venceIsla(); R.planta++; this.avisaMejoras(); await this.eligeMejora('Nueva planta: elige un tributo o sube uno tuyo'); this.save(); return this.bajar(); } if (origen) return this.premiaOrigen(); { const e = r.why === 'win' && r.derrotadas.find(c => c.errante); if (e) { await this.premiaErrante(e); if (this.run !== R) return; } } this.open(); if (tr && r.why === 'win') return this.asaltoErrante();
  }
  // Cobrar un combate: L, [de qué, cuánta ceniza]. Con gala (entrenador o jefe) se espera a que caiga la última moneda
  async cobra(L, { gana, tr, nombre, gala }) { if (!gana && !gala) { for (const [, n] of L.filter(Boolean)) this.gana(n, this.hero.position); return; } const antes = this.run.ceniza; this.ui.cenVista = antes; const F = L.filter(Boolean).map(([t, n]) => [t, this.gana(n)]), p = escenaPremio(this, { filas: F.filter(f => f[1]), antes, gana, nombre, gala, punto: tr ? tr.mid : this.hero.position.clone().addScaledVector(RIGHT, gala ? 0 : 1.6).setY(1) }); if (gala) await p; }
  // Vencer al jefe de una planta enseña a tu personaje algo que ya no se pierde
  async premiaDon() { for (const d of this.D.dones ?? []) if (d.planta === this.planta.id && !this.meta.dones?.includes(d.id)) { (this.meta.dones ||= []).push(d.id); this.save(); snd('mejora'); this.fx.burst(this.hero.position.clone().setY(1.2), 60, 'luz', 4, { up: 2 }); this.fx.ring(this.hero.position, 3, 'luz'); await this.ui.don(d); } }
  async join(c, hurto) {
    if (c.pescada) this.anota('pescadas');
    const R = this.run, K = this.D.captura, raiz = this.prog.base(c.id), estrena = !this.tengo(raiz); (this.meta.veces ||= {})[raiz] = this.veces(raiz) + 1; const mias = this.suyas(c.j), old = mias.find(t => this.prog.base(t.id) === this.prog.base(c.id)); if (c.bola || estrena) await escenaCaptura(this, c, { estrena, old, mias }); else Au.vuelveMusica(); R.caught++; this.premia(c.id, this.prog.K.caramelos.captura + this.favor('caramelos')); this.suceso('captura', { tipo: c.tipos, marcada: !!c.marca, entera: c.vida > c.vidaMax / 2 }); (R.nat[this.prog.base(c.id)] ||= []).push(c.naturaleza); if (!this.meta.seen.includes(this.prog.base(c.id))) { this.meta.seen.push(this.prog.base(c.id)); this.gana(this.P.ganancia.porCriaturaNueva); } if (old) { if (!this.marcaDe(old.marca)) old.marca = c.marca; old.rep = (old.rep || 0) + K.bonusRepetida; this.setLevel(old, old.nivel); await this.ui.conTrajes(`<h2>${deQuien(old, 1)}${c.nombre} se funde con el tuyo</h2><p>+${K.bonusRepetida * 100}% de vida y ataque para ${old.nombre}.</p>${this.ui.genes(old)}${this.ui.trajes(old)}<button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, old); this.followers(); return; } const n = hurto?.n ?? this.mio(c.id, c.nivel, { naturaleza: c.naturaleza, marca: c.marca, variante: c.variante }); if (R.dos) n.j = c.j; if (c.bola) n.bola = c.bola; if (c.extra) { n.rep = c.extra; n.ivs = Object.fromEntries(Object.entries(c.ivs).map(([k, v]) => [k, Math.max(v, n.ivs?.[k] ?? 0)])); /* las de la máquina de cápsulas conservan los genes con los que salen */ this.setLevel(n, n.nivel); } n.vida = Math.round(n.vidaMax * Math.min(1, K.vidaAlUnirse + this.talento('vida_union') / 100)); await this.ui.joined(n, this.D); if (mias.length < this.cupo) this.team.push(n); else { const i = hurto?.sitio ?? +await this.ui.replace(n, mias); if (i >= 0) { this.suelta(mias[i]); this.team[this.team.indexOf(mias[i])] = n; } } if (this.team.includes(n)) await this.bautiza(n); this.ordena(); this.ui.hud(); }
  // Lo que llevaba puesto vuelve a la mochila
  suelta(c) { if (!c.objeto) return; this.menu.dar(c.objeto); c.objeto = null; }
  // Elegir una reliquia entre tres. Si no quedan tantas, se completa con provisiones (piso.botin en partida.json)
  async relic(title) {
    const R = this.run, lock = this.talento('vitrina') ? [] : this.P.vitrina, at = new Set(this.team.flatMap(c => c.ataques)), B = this.D.piso.botin.lista;
    const pool = () => { const L = this.rnd.shuffle(this.R.filter(r => !r.ef && !R.rel.includes(r.id) && !lock.includes(r.id) && !(this.enHardcore && r.efecto === 'campana') && (!r.dura || completada(this.meta, r.dura, true)) && (!r.soloSi || at.has(r.soloSi)))).slice(0, 3); return [...L, ...this.rnd.shuffle(B)].slice(0, 3); }; let L = pool(); snd('reliquia', { gain: .5 }); let v = await this.ui.relics(L, title, R.reroll); if (v === 'reroll') { R.reroll = false; L = pool(); v = await this.ui.relics(L, title); }
    const bo = B.find(q => q.id === v); if (bo) return this.daBotin(bo); const r = this.R.find(q => q.id === v); R.rel.push(v); if (r.ruta) R.mods[r.ruta] = r.valor; else R.mods[r.efecto] = true; if (r.bonus) { for (const k in r.bonus) (R.bonus ||= {})[k] = (R.bonus[k] || 0) + r.bonus[k]; for (const c of this.team) this.setLevel(c, c.nivel); } if (v === 'farol_de_repuesto') this.daBolas(3, this.hero.position); if (v === 'campana_de_rescate' && this.objetoRevivir) this.menu.dar(this.objetoRevivir.id); if (v === 'llavero_viejo') this.daLlaves(1, this.hero.position); snd('reliquia'); this.fx.burst(this.hero.position.clone().setY(1.2), 40, 'luz', 3.5, { up: 1 }); this.fx.ring(this.hero.position, 2, 'luz'); this.ui.hud();
  }
  // K: qué lleva dentro (piso.cofres en partida.json). La escena, en interfaz/cofre.js
  async openChest(c, l, K, clase) {
    this.anota('cofres'); this.suceso('cofre', { clase }); this.mode = 'choice'; const p = c.g.position, ui = this.ui; ui.hasModal = true; snd('cofre'); await this.tween(.3, t => { c.lid.rotation.x = -.35 * Math.abs(Math.sin(t * 9.4)); l.base = 1.2 + 2.5 * t; });
    // Se reparte antes de la escena, que solo lo enseña: aunque se salte, ya es tuyo
    const qp = this.rnd() < (K.pieza || 0) ? sorteaPieza(piezasUtiles(this.D, this.meta, this.team, id => this.prog.base(id)), this.rnd) : null, pz = qp && hallaPieza(this.D, this.meta, this.run, qp); if (pz) this.save();
    const bolas = this.daBolas(K.bolas) || {}, ceniza = K.ceniza ? this.gana(K.ceniza) : 0, ob = K.objeto && this.item('tesoro'), dib = o => arte(dibujoDe(o), 4), B = this.D.bolas.map(b => ui.dibBola(b.id, 4)), T = this.D.objetos.filter(o => o.pesos.tesoro > 0).map(dib);
    const L = [...Object.entries(bolas).map(([id, n]) => ({ nombre: `${n} × ${this.bola(id).nombre}`, dib: ui.dibBola(id, 4), color: '#8af0dc' })), ceniza && { nombre: `+${ceniza} de ceniza`, dib: icon('ceniza', '#ffc94a', 5), color: '#ffc94a' }, ob && { nombre: this.menu.def(ob).nombre, dib: dib(this.menu.def(ob)), color: this.menu.rareza(this.menu.def(ob))?.color ?? '#c9ec74', pie: this.menu.rareza(this.menu.def(ob))?.nombre }, pz && { nombre: pz.nombre, dib: icon(pz.icono, pz.color, 5), color: pz.color, pie: 'Tuya para siempre' }, K.reliquia && { nombre: 'Reliquia', dib: icon('reliquia', '#ffd45a', 5), color: '#ffd45a', elige: true }, K.mecha && { nombre: 'Mecha', dib: icon('mecha', '#ff9a5a', 5), color: '#ff9a5a', elige: true }, quedanPremios(this).length && { nombre: 'Mejora', dib: icon('luz', '#ff9ad8', 5), color: '#ff9ad8', elige: true }].filter(Boolean);
    Au.callaMusica(); const luz = await escenaCofre(this, { clase, nombre: K.nombre, premios: L, adornos: [...B, ...T, icon('ceniza', '#ffc94a', 5), icon('llave', '#ffd45a', 5), icon('reliquia', '#ffd45a', 5), icon('mecha', '#ff9a5a', 5), icon('luz', '#ff9ad8', 5)] }); c.lid.rotation.x = -1.9; ui.hasModal = false;
    if (pz) await ui.pieza(pz, this.D.claves.lista.find(k => k.id === pz.para), tengoClave(this.D, this.meta, pz.para) ? null : this.D.dones.find(d => d.efecto === pz.para));
    if (K.reliquia) await this.relic('Reliquia del cofre: elige una'); if (K.mecha) await this.eligeMecha('Y dentro, una mecha encendida'); await premioCofre(this); luz.cierra(); Au.vuelveMusica(); this.fx.burst(p.clone().setY(.8), 70, 'luz', 4, { up: 3, l: 1 }); this.open();
  }
  async rest(p) { this.mode = 'choice'; for (let i = 0; i < 3; i++) { this.fx.ring(p, 2 + i, 'fuego', .5); this.fx.flame(p.clone().setY(.4), .8, 30, 'fuego', 1.6); await this.wait(.16); } this.cura(this.curaFuego()); this.daCorazones(this.D.piso.heroe.hoguera, this.hero.position); for (const c of this.team) this.M.descansa(c); this.gana(this.P.ganancia.porSalaSuperada); await this.wait(.4); this.open(); }
  // Rescoldo (mecha, una vez por planta) y Llama terca (talento, unas veces por partida; run.llamas cuenta las gastadas): las que empezaron el combate se levantan en la puerta de la sala y los rivales vuelven a estar enteros. Devuelve si ha pasado
  async rescate() {
    if (this.enHardcore) return false; const R = this.run, s = this.sala, r = this.room, h = this.hero.position, quedan = this.talento('llama') + this.favor('socorro') - (R.llamas || 0) - 1; let k = R.rescate === R.planta ? 0 : this.mecha('rescate') / 100; const terca = !k; if (k) R.rescate = R.planta; else if (quedan >= 0) { k = this.talento('llama_vida') / 100 || .5; R.llamas = (R.llamas || 0) + 1; } else return false; this.mode = 'trans'; this.gfx.sat = .25; await this.wait(.7); snd('potenciar'); this.ui.banner(terca ? quedan < this.favor('socorro') ? 'Bajan a por ti' : 'Llama terca' : 'Rescoldo', !terca ? 'Aún queda una brasa' : quedan ? `Puede volver a prender ${quedan === 1 ? 'una vez' : `${quedan} veces`} más` : 'Era la última de esta partida', 'fuego', true); this.gfx.wipeAt = h.clone().setY(1); await this.tween(.3, t => { this.gfx.wipe = 1 - t; });
    this.reponVivas(k); this.clearActors(); this.foeT = this.nuevas = null; const L = r.doors.filter(d => !d.tapa).map(d => r.entrada(d.puerta.enlace)); h.copy(L.find(q => r.free(q.x, q.z, .4)) || L[0] || (s.torre ? this.entradaTorre() : V(0, 0, 3))); if (r.mata) { r.mata.baja(); r.mata = null; } this.reponSitios(r); this.posa(h.clone()); this.followers(); if (r.zona) this.entraZona(s, r, false); else if (!this.clear) this[`rivales_${s.tipo}`]?.(s, r); this.ponVecino(s, r); this.ponErrante(s, r); this.antes = null; this.gfx.sat = 1.08; this.gfx.target.copy(h).addScaledVector(BACK, 1.3); this.lampMul = 1; this.gfx.dim = this.base = 1; this.ui.hud(); if (s.tipo !== 'jefe') this.music('exploracion'); await this.abreTelon(); this.fx.burst(h.clone().setY(1), 60, 'fuego', 4, { up: 2 }); this.mode = 'explore'; return true;
  }
  // Lo que está a la venta en la Fragua, para enseñar a qué te acercas: [{ nombre, coste, icono }]
  enVenta() {
    const m = this.meta, T = this.D.talentos; return T.lista.map(t => ({ t, e: estado(T, m.talentos, t, m) })).filter(({ e }) => e.coste !== null && !e.faltan && !e.cambia).map(({ t, e }) => ({ nombre: e.max > 1 ? `${t.nombre}, nivel ${e.nivel + 1}` : t.nombre, coste: e.coste, icono: t.icono }));
  }
  // Se acaba la partida. caido: { por: quién te ha vencido }; sin él y sin ganar, la has abandonado. Todo queda guardado antes de enseñar nada
  async over(win, caido) { this.hero.visible = true; this.alPulsar = null; this.tabla(false);
    const R = this.run, m = this.meta, q = this.marcaRegion, r = this.recorrido, antes = m.ceniza; this.mode = 'choice'; const marca = { planta: R.planta + 1, wins: R.wins }, record = mejora(marca, q); if (record) this.marcaRegion = marca; this.memorial(); const logro = win ? this.ganaRegion() : []; m.ceniza += R.ceniza; this.anota('partidas'); const nuevosEntrenadores = actualizaEntrenadores(m); const puesto = R.trucos ? 0 : apunta(m, resumen(R, this.team, win, undefined, this.enPrimera ? null : { region: this.region.id, puesto: this.puesto + 1 })); this.abreMejoras(); const S = this.D.riesgos.sombras.lista, mas = win && !R.hardcore && this.enPrimera && R.sombra >= (m.sombras || 0) && (m.sombras || 0) < S.length; if (mas) m.sombras = R.sombra + 1; delete m.partida; if (win) for (const c of this.team) this.cuentaLinaje(c, 'final'); const esp = this.cobraEspecies(); this.save();
    const donde = `planta ${r.i + 1} de ${r.n}`, C = this.cuenta(), tope = q ? q.planta - r.desde : 0, fragua = deFragua(this.enVenta(), antes, m.ceniza);
    const viaje = { icono: 'escalera', nombre: win ? 'Recorrido completo' : `Has llegado a la ${donde}`, dice: win || !q ? 'Cada planta cuenta' : r.i + 1 > tope ? 'Más lejos que nunca' : tope > r.i + 1 ? `Tu récord está en la planta ${tope}` : 'Igualas tu mejor planta', de: 0, a: r.i + 1, max: r.n, hecha: !!win, marca: tope > r.i + 1 && tope <= r.n ? tope : 0 };
    if (caido) await escenaMuerte(this, { ...caido, donde }); else if (!win) { this.gfx.sat = .25; await this.wait(.6); }
    if (!caido) await this.cuentaMisiones(); await escenaBotin(this, {
      titulo: win ? this.enPrimera ? 'Has devuelto la luz al Umbral' : `Has cruzado ${this.region.nombre}` : 'Lo que te llevas', frase: win ? `${this.planta.cierre ? this.planta.cierre + ' ' : ''}${this.lider ? this.T[this.lider.id].nombre : this.foeT[0].nombre} ha caído.` : '', record: record ? '¡Es tu mejor partida!' : puesto ? `Puesto ${puesto} entre tus mejores partidas` : '',
      ceniza: { gana: R.ceniza, antes, ahora: m.ceniza }, cifras: [[R.wins, 'combates'], [R.caught, 'capturas'], [R.rel.length, 'reliquias'], [Object.values(R.pod).reduce((a, b) => a + b, 0), 'mechas'], [R.atajos, 'atajos'], [R.secretos, 'secretos'], [R.mapa.visitadas.length, 'salas'], [`${Math.floor(R.seg / 60)}:${String(Math.floor(R.seg % 60)).padStart(2, '0')}`, 'tiempo']],
      metas: [viaje, ...deEntrenador(this.D.entrenador, alEmpezar(R, C), C).map(t => ({ ...t, sello: '¡Mejora abierta!' })), ...deLinaje(this.prog, R.linaje).map(t => ({ ...t, sello: '¡Desafío superado!' })), ...deMisiones(this.D.misiones, R.misAntes, this.activas, this.misiones.hechas).map(t => ({ ...t, sello: '¡Misión cumplida!' })), ...(fragua ? [{ ...fragua, sello: '¡Te llega!' }] : [])], especies: esp.map(f => ({ ...f, meta: deCaramelos(this.prog, f.id, f.n) })), notas: [...logro, ...(mas ? [`Se abre la sombra ${m.sombras}: ${S[m.sombras - 1].texto.toLowerCase()}. La eliges al salir del Refugio.`] : []), ...anuncia(nuevosEntrenadores).map(([titulo, quienes]) => `${titulo}: ${quienes}. Búscalo en el Refugio, en el espejo.`), ...this.sinAcabar()]
    });
    const w = this.gfx.wipe; if (w > 0) await this.tween(.4, t => { this.gfx.wipe = w * (1 - t); }); this.cae = 0; this.gfx.sat = 1.08; this.vacia(); this.salir(); this.toHub();
  }

  // ---------- control
  input() {
    $('#team').addEventListener('click', e => { const b = e.target.closest('.mb'); if (b && this.run) this.menu.open('equipo', [...b.parentNode.children].indexOf(b)); });
    const first = () => { this.touched = true; Au.unlock(); }; addEventListener('pointerdown', first); addEventListener('keydown', first);
    addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = 1; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault(); if (this.ui.key) { this.ui.key(k); return; } if (k === 'Tab') e.preventDefault(); if ((this.menu.on || !(this.battle && k === 'Tab')) && this.menu.key(k)) return; if (this.battle) { if (k === 'z') return this.ui.mejoras.siguiente(); if (k === 'Escape' && this.ui.mejoras.fuente) return this.ui.mejoras.abre(null); const i = '12345678'.indexOf(k); if (i >= 0) this.ui.choose(i); if (['Tab', 'ArrowLeft', 'ArrowRight', 'q', 'e'].includes(k)) { e.preventDefault(); this.ui.nextAim(); } if (k === 'x' && this.battle.cur) return this.ui.otraClave(); if (k === 'v' && this.battle.cur) return this.ui.verFicha(this.battle.cur); if ((k === 'Enter' || k === ' ') && this.ui.apunta) this.ui.apunta(); if (k === 'Escape' || k === 'Backspace') this.ui.undo?.(); return; } if (k === 'z' && this.mode === 'explore') this.ui.build.siguiente(); if (k === 'r' && this.run) this.usaBotiquin(); if (k === 'e' || k === 'j') this.swipe(); if (k === ' ' || k === 'l') this.esquiva(); });
    addEventListener('keyup', e => { this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 0; }); addEventListener('blur', () => { this.keys = {}; this.ptr = this.destino = null; });
    const c = $('#c'), mv = e => { if (this.ptr) this.ptr = [e.clientX, e.clientY]; }; c.addEventListener('pointerdown', e => { if (this.battle) for (const u of this.battle.all) { const q = this.gfx.project(u.act.mid), k = this.gfx.zB * 34; if (Math.hypot(q[0] - e.clientX, q[1] - e.clientY) < Math.min(150, k)) { this.ui.toca(u.l, u.i); break; } } this.destino = null; this.toque = e.pointerType !== 'mouse' && this.mode === 'explore' ? [e.clientX, e.clientY, performance.now()] : null; this.ptr = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch { /* */ } }); c.addEventListener('pointermove', mv);
    // Un toque corto en el suelo camina hasta ese punto; mantener el dedo sigue llevando hacia él
    c.addEventListener('pointerup', e => { const t = this.toque; this.toque = null; if (t && this.mode === 'explore' && performance.now() - t[2] < 260 && Math.hypot(e.clientX - t[0], e.clientY - t[1]) < 14) { const q = this.tocado(e.clientX, e.clientY); this.destino = q ? { p: q.p.clone(), punto: q } : { p: this.gfx.unproject(e.clientX, e.clientY, this.hero.position.y).setY(0) }; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { this.ptr = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
    $('#act').addEventListener('pointerdown', e => { e.preventDefault(); this.swipe(); }); $('#esq').addEventListener('pointerdown', e => { e.preventDefault(); this.esquiva(); }); $('#mu').onclick = () => panelVolumen(this); $('#fs').onclick = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen?.().catch(() => {}); }; this.pintaSonido();
  }
  item(src, p) { const id = this.menu.sortear(src); if (!id || !this.menu.dar(id)) return; if (p) { this.ui.float(p.clone().setY(1.6), `+1 ${this.menu.def(id).nombre}`, '#c9ec74'); snd('recoger'); } return id; }
  swipe() { if (this.alPulsar) return this.alPulsar(); if (this.mode !== 'explore' || this.swing < .8) return; this.swing = 0; const cosa = this.punto(); if (cosa && !cosa.solo && !this.pv.golpear(this.hero.position)) return cosa.go(); snd('fallo', { gain: .5, rate: 1.3 }); const h = this.hero, d = V(Math.sin(h.rotation.y), 0, Math.cos(h.rotation.y)), p = h.position.clone().addScaledVector(d, .9); if (this.room.zona) this.ruido = Math.max(this.ruido || 0, 1.8); setTimeout(() => { if (this.mode !== 'explore') return; const s = d.dot(RIGHT); this.fx.slash(p.clone().setY(h.position.y + .9), 1.1, 'luz', s > 0 ? .3 : Math.PI - .3, .25, s > 0 ? 1 : -1); let hit = false; for (const j of this.room.jars) if (j.on && Math.hypot(j.x - p.x, j.z - p.z) < 1.15) { this.smash(j); hit = true; } if (this.room.zona && this.golpeaZona(p) || this.golpeaGuardian(p) || (this.golpeaLeyenda(p) || this.golpeaGrieta(p))) return; if (hit) { this.stop(.04); this.gfx.shake = .1; } if (!hit && (this.pv?.bloqueo(h.position) ? this.pv.golpear(h.position, 3.2) : this.pv?.golpear(p))) this.stop(.06); if (this.mata && (!this.clear || this.room.zona) && !this.battle && Math.hypot(this.mata.p.x - p.x, this.mata.p.z - p.z) < this.mata.r + .5) return this.asalta(true); if (this.foe && !this.clear && this.foe.pos.distanceTo(p) < (this.foe.big ? 3 : 1.6)) { if (this.tr) { const q = this.vigiasSala().find(q => q.act === this.foe), si = !!q && this.deEspaldas(q); if (si) { q.act.hit(1); this.fx.star(q.act.mid, 1.4, 'luz'); snd('critico'); } return this.fight(si); } this.foe.hit(1); this.fx.star(this.foe.mid, 1.4, 'luz'); this.fight(true); } }, 90); }
  lampPos() { const v = new THREE.Vector3(); this.hero.B.lamp.getWorldPosition(v); return v.setY(v.y - .25); }
// La bola que se lanza, con los tres colores de su ficha: arriba, franja inclinada y abajo
  bolaMesh(id) {
    const K = this.bola(id).colores.map(c => hex(parseInt(c.slice(1), 16))), g = new THREE.IcosahedronGeometry(.31, 3), q = g.attributes.position, a = new Float32Array(q.count * 4);
    for (let i = 0; i < q.count; i += 3) { const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, h = y + x * .45, f = Math.abs(h) < .065 ? 1 : h > 0 ? 0 : 2; for (let j = i; j < i + 3; j++) a.set([...K[f], f === 1 ? .8 : .45], j * 4); }
    g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); const m = new THREE.Mesh(g, this.hero.material.clone()), G = new THREE.Group(); G.add(m); return G;
  }

  // Lo que se puede usar y queda bajo el dedo, de la base a su etiqueta. Sin esto, tocar algo alto manda al suelo que hay detrás
  tocado(x, y) {
    const h = this.hero.position; if (!this.pv || this.room.recto) return null; let c = null, m = 26;
    for (const q of this.puntos) { if (!q.html || q.mudo || q.solo || Math.abs(q.p.y - h.y) > 1.1 || q.vale && !q.vale(h) || Math.hypot(q.p.x - h.x, q.p.z - h.z) > Math.max(q.cerca, 12)) continue; const [ax, ay] = this.gfx.project(q.p), by = this.gfx.project(q.p.clone().setY(q.p.y + q.y))[1], d = Math.hypot(x - ax, y > ay ? y - ay : y < by ? by - y : 0); if (d < m) { m = d; c = q; } }
    return c;
  }

  // Camina solo hasta this.destino: { p } es un punto del suelo (con punto, algo que usar: se para a su lado y de cara); { sala, enlace }, la sala que hay tras esa puerta. Devuelve la dirección, o null si ya ha llegado
  haciaDestino(dt) {
    const D = this.destino, h = this.hero.position, pv = this.pv, fin = () => { this.destino = null; return null; }; let p = D.p;
    if (D.sala) { if (!pv) return fin(); p = pv.meta(D.sala, D.enlace); if (!p) return fin(); }
    if (D.punto && Math.hypot(p.x - h.x, p.z - h.z) < D.punto.cerca * .94) { this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); return fin(); }
    if (Math.hypot(p.x - h.x, p.z - h.z) < .35) return fin();
    if ((D.t = (D.t || 0) - dt) <= 0) { D.t = .4; D.L = camino(h, p, (x, z) => this.pisable(x, z)); }
    if (D.x0 === undefined || Math.hypot(h.x - D.x0, h.z - D.z0) > .3) { D.x0 = h.x; D.z0 = h.z; D.q = 0; } else if ((D.q += dt) > 1.5) return fin();
    while (D.L.length && Math.hypot(D.L[0].x - h.x, D.L[0].z - h.z) < .22) D.L.shift();
    const o = D.L[0]; if (!o) return D.sala ? null : fin(); return V(o.x - h.x, 0, o.z - h.z).normalize();
  }
  pisable(x, z) { const r = this.room, y = this.hero.position.y; if (this.estorbaSitio(x, z)) return false; if (r.zona && this.pv.limpia(this.pv.actual) && r.terreno.de(x, z) === '.') return this.pv.campo(x, z) < -.42; if (r.zona) { const q = r.zona.pisa(x, z, r.nada); if (q === null || q > y + .5 && !r.terreno.busca('/').length || this.estorba(x, z, q)) return false; } return this.pv ? this.pv.campo(x, z) < -.42 && ![...r.colliders, ...r.jars.filter(j => j.on)].some(c => Math.hypot(c.x - x, c.z - z) < c.r + .34) : r.free(x, z, .33); }

  explore(dt) {
    const K = this.keys, h = this.hero, r = this.room, pas = !!this.pv?.dentroDe; let x = (K.d || K.ArrowRight ? 1 : 0) - (K.a || K.ArrowLeft ? 1 : 0), y = (K.w || K.ArrowUp ? 1 : 0) - (K.s || K.ArrowDown ? 1 : 0), d = null, sp = 1;
    const pad = this.palanca;
    if (!x && !y && pad?.velocidad) { x = pad.x; y = -pad.y; sp = pad.velocidad; }
    if (x || y) d = RIGHT.clone().multiplyScalar(x).addScaledVector(BACK, y).normalize(); else if (this.ptr) { const p = this.gfx.unproject(...this.ptr, h.position.y).sub(h.position).setY(0), l = p.length(); if (l > .35) { d = p.normalize(); sp = clamp(l / 1.2, .4, 1); } }
    if (d) this.destino = null; else if (this.destino) d = (r.pasea || r.recto) && this.destino.p ? this.destino.p.clone().sub(h.position).setY(0).normalize() : this.haciaDestino(dt);
    if (K.Shift || pad?.lento || this.destino && r.sala?.despacio) sp *= .45; if (r.zona) { if (this.vigila(dt, d, sp) || this.mode !== 'explore') return; this.empuja(this.sala, r, d, dt); }
    const prisa = this.aprieta(dt), corre = prisa > 1.2;
    { let s = (pas ? 5.6 : 4.7) * prisa * (this.don('velocidad')?.valor ?? 1) * (1 + (this.mecha('velocidad') + this.talento('paso') + pasiva(this.run?.entrenador, 'velocidad')) / 100) * sp * (this.swing < .5 ? .45 : 1); { const o = this.destino?.L?.[0]; if (d && o && dt) s = Math.min(s, Math.hypot(o.x - h.position.x, o.z - h.position.z) / dt); } /* sin pasarse del siguiente punto del camino */ this.mueve(d, s, dt); if (this.mode !== 'explore' || this.room !== r) return; if (d && !this.dash) { h.rotation.y += angDiff(h.rotation.y, Math.atan2(d.x, d.z)) * (1 - Math.exp(-16 * dt)); this.stepT = (this.stepT || 0) + dt; if (this.stepT > .27 / Math.sqrt(prisa)) { this.stepT = 0; snd('paso', this.suenaPaso()); if (h.position.y < .1) this.fx.dust(h.position, corre ? 4 : 2, corre ? 1.1 : .7); } } } this.heroSpd = d && !r.pasea ? sp : 0;
    if (this.isla && !this.enCamara) { this.tickPeligro(dt); if (this.mode !== 'explore' || this.room !== r) return; }
    // tus dos criaturas te siguen a saltitos, una a cada lado
    const back = V(-Math.sin(h.rotation.y), 0, -Math.cos(h.rotation.y)), sx = d ? d.dot(RIGHT) : 0; this.fside = sx > .25 ? -1 : sx < -.25 ? 1 : this.fside || 1; if (r.zona) this.sigueRastro(dt); else this.allies.forEach((a, i) => { const T = pas ? h.position.clone().addScaledVector(back, i ? 1.9 : 1) : h.position.clone().addScaledVector(back, i ? 1.35 : .35).addScaledVector(RIGHT, this.fside * (i ? .35 : 1.25)), v = T.sub(a.pos).setY(0); let l = v.length(); if (l > 7) { a.pos.add(v); v.set(0, 0, 0); l = 0; } a.run = damp(a.run || 0, l > .5 || d ? clamp(l * 2, 0, 1) : 0, 10, dt); if (l > .12) { const m = Math.min(l, dt * (l > 2 ? 8.5 : 5.4) * prisa * Math.min(1, l * 2)); a.pos.addScaledVector(v.normalize(), m); r.move(a.pos, .3); const q = v.dot(RIGHT); if (Math.abs(q) > .25 && l > .3) a.face(q); } a.hp = (a.hp || 0) + dt * 11 * a.run; const hop = Math.abs(Math.sin(a.hp)); if (hop < (a.lh || 0) && hop < .2 && !a.ld) { a.squash(1.1, .9); a.ld = 1; } else if (hop > .4) a.ld = 0; a.lh = hop; a.y = hop * .3 * a.run * (a.fly ? .4 : 1); });
    if (!pas) this.eligeSitio(); if (this.mata && (!this.clear || r.zona) && !pas && Math.hypot(this.mata.p.x - h.position.x, this.mata.p.z - h.position.z) < this.mata.r) return this.asalta(false);
    // el rival de la sala te ve y va a por ti; si hay varios, el más cercano
    if (!pas) this.eligeRival();
    if (!pas && this.vigilaSala(dt)) return;
    const f = r.zona ? null : this.foe, jefe = !!this.foeT?.[0]?.jefe; if (f && !this.clear && !pas) { const to = h.position.clone().sub(f.pos).setY(0), D = to.length();
      if (jefe) { if (D < 6) this.fight(false); f.face(to.dot(RIGHT)); } else if (!this.vigiasSala().some(q => q.act === f)) { f.face(to.dot(RIGHT)); if (f.alert) { f.alert -= dt; if (f.alert <= 0) { f.alert = 0; this.fight(false); } } else if (D < (f.calma ? 1.9 : 4.6)) { f.alert = .4; f.squash(.85, 1.2); this.fx.star(f.top.addScaledVector(UP, .2), .7, 'luz', .3); this.ui.float(f.top, '!', '#ffe08a'); snd('encuentro', { gain: .7 }); } } }
    if (this.pv && this.mode === 'explore') { const q = this.punto(); if (q?.solo) q.go(); else this.etiquetas(); } if (this.pv && this.mode !== 'explore') this.sinEtiquetas();
    // cámara con anticipación
    const look = h.position.clone().addScaledVector(BACK, 1.3); if (d) look.addScaledVector(d, .9 * prisa); if (f && !this.clear && !jefe && !pas) { const m = f.pos.clone().sub(h.position), k = clamp(1 - m.length() / 9); look.addScaledVector(m, k * .35); } if (this.room.sube) look.addScaledVector(BACK, this.room.sube); if (this.room.encuadre) this.encuadra(look); this.gfx.target.lerp(look, 1 - Math.exp(-4.5 * prisa * dt)); this.gfx.zoom = lerp(this.gfx.zoom, this.gfx.zE, 1 - Math.exp(-6 * dt)); if (Math.abs(this.gfx.zoom - this.gfx.zE) < .012) this.gfx.zoom = this.gfx.zE; this.gfx.dim = damp(this.gfx.dim, this.base, 3, dt); this.lampMul = damp(this.lampMul, 1, 4, dt);
  }

  // Salas de acertijo (r.encuadre: medio ancho y medio alto): la cámara enseña todo lo que quepa y solo sigue al personaje por el lado que no cabe
  encuadra(p) { const g = this.gfx, [A, B] = this.room.encuadre, u = clamp(p.dot(RIGHT), ...(m => [-m, m])(Math.max(0, A - g.w * U / 2))), v = clamp(p.dot(BACK), ...(m => [-m, m])(Math.max(0, B - g.h * U / 2 / UP.dot(BACK)))); return p.set(0, 0, 0).addScaledVector(RIGHT, u).addScaledVector(BACK, v); }

  // ---------- bucle
  step(raw) {
    const g = this.gfx; let dt = Math.min(raw, .05); if (this.hs > 0) { this.hs -= dt; dt = 0; } if (this.slowT > 0) { this.slowT -= raw; dt *= this.slowK; } this.time = (this.time || 0) + dt; if (this.run) this.run.seg += raw;
    const due = []; for (const t of this.tasks) { t.t += dt; t.f?.(Math.min(1, t.t / t.d)); if (t.t >= t.d) due.push(t); } if (due.length) { this.tasks = this.tasks.filter(t => !due.includes(t)); due.forEach(t => t.r()); }
    if (this.mode === 'explore') this.explore(dt); else if (this.battle && dt) this.battle.update(dt); else if (this.mode === 'title') { const p = innerWidth < innerHeight; g.target.copy(V(1.4, 0, 1.4)).addScaledVector(RIGHT, (p ? .3 : -1.6) + Math.sin(this.time * .15) * .25).addScaledVector(UP, p ? -1.4 : 1.1); g.zoom = g.zB; g.dim = 1; } else if (this.mode === 'choice' || this.mode === 'menu') { this.heroSpd = 0; g.zoom = lerp(g.zoom, g.zE, 1 - Math.exp(-5 * dt)); g.dim = damp(g.dim, this.base || 1, 3, dt); this.lampMul = damp(this.lampMul, 1, 4, dt); for (const a of this.allies) a.y = damp(a.y, 0, 10, dt); }
    const h = this.hero; this.swing += dt * 2.6; h.pose(dt, { spd: this.heroSpd, prisa: this.mode === 'explore' ? Math.sqrt(this.prisa || 1) : 1, swing: this.swing, cast: this.heroCast, cae: this.cae }); h.updateMatrixWorld(true); this.lamp.p.copy(this.lampPos()); this.lamp.i = 1.5 * (this.fase?.farol ?? 1) * (.94 + .06 * Math.sin(this.time * 9) * Math.sin(this.time * 5.3)) * (this.battle ? .75 : 1) * (this.battle?.dark ? .25 : 1);
    for (const a of [...this.actors]) a.update(dt); for (const q of this.ghosts) if (q.on) { q.t += dt; q.s.material.uniforms.uDis.value = .38 + clamp(q.t / .22) * .5; if (q.t > .22) { q.on = false; q.s.visible = false; } }
    const B = BEND.value, b = [h.position, this.ally?.pos, this.foe?.pos]; b.forEach((p, i) => p ? B[i].set(p.x, 0, p.z, 0) : B[i].set(99, 0, 99, 0));
    const r = this.room, pv = this.pv; if (pv) { pv.lampara = this.lampMul; pv.update(dt, this.battle ? this.battle.center || h.position : h.position); for (const t of pv.llamas()) if (Math.random() < dt * 34 * t.s * clamp(this.lampMul * 1.5, .1, 1)) this.fx.flame(t, .26 * t.s, 1, t.ramp || 'fuego', .65); this.fauna?.update(dt, pv, h.position); this.ambient(dt, this.room); { const ve = !this.battle && this.mode !== 'title' && !this.enCamara; this.mini.mostrar(ve); this.mism.mostrar(ve); } if (!this.battle) this.mism.pintar(); if (!this.battle) this.mini.pintar(pv.mapa, h.position, s => this.sabe(s), dt); }
    else if (r) { for (const l of r.lights) if (l.base) l.i = l.base * this.lampMul * (l.slow ? .85 + .15 * Math.sin(this.time * 1.5 + l.fl) : .86 + .14 * Math.sin(this.time * 8.3 + l.fl) * Math.sin(this.time * 5.1 + l.fl * 2)); if (r.glow) r.glow.material.uniforms.uDis.value = 0; for (const t of r.torches) if (Math.random() < dt * 34 * t.s * clamp(this.lampMul * 1.5, .1, 1)) this.fx.flame(t.p, .26 * t.s, 1, r.th.ramp || 'fuego', .65); this.ambient(dt, r); }
    this.room?.tick?.(dt); this.mueveSitios(dt); this.brillaMarca(dt); if (this.room?.mata) { const m = this.room.mata, q = m.focos[Math.random() * 2 | 0]; m.tick(dt, this.time); if (!m.quieta && q.k > .5 && Math.random() < dt * 5) this.fx.burst(V(q.x, .8, q.z), 2, 'planta', 1.2, { up: 1, l: .6, x: { add: 0 } }); } this.fx.update(dt); if (this.ptr && this.mode !== 'explore') { /* se conserva el dedo para retomar la marcha */ } g.ab = Math.max(0, g.ab - raw * 9); g.flash = Math.max(0, g.flash - raw * 2.6); this.pasaRarezas(raw); this.pasaVecinos(dt); this.pasaOrigen(dt);
  }
  ambient(dt, r) { const T = this.gfx.target, rx = () => (Math.random() - .5); if (Math.random() < dt * 7) this.fx.p(T.x + rx() * 14, .4 + Math.random() * 3, T.z + rx() * 14, { vy: .12, l: 3.5, s: 1, s2: 1, ramp: r.th.motas || 'luz', sw: 1.4, fade: 1, r0: .2, r1: .5 }); if (r.petals && Math.random() < dt * 5) { const p = r.petals.p, c = r.th.leaf[Math.random() * 3 | 0]; const q = this.fx.p(p.x + rx() * 3.2, p.y + rx(), p.z + rx() * 3.2, { vy: -.5, vx: .35, vz: .15, l: 6, s: 3, s2: 2, sw: 2.4, add: 0, dr: .4, g: -.12, floor: 0 }); q.R = [c, c, c, c, c, c]; } }
  loop(n) { requestAnimationFrame(this.loop); const dt = (n - this.last) / 1000; this.last = n; if (document.hidden) return; this.leeMando(n); this.step(dt); if (!this.gfx.tapado) this.gfx.render(Math.min(dt, .05)); }
}
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Mazmorra));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Crecer));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Farol));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Linaje));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Entrenador));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Encuentros));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Discos));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Premios));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Gimnasios));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Guia));
Object.assign(Game.prototype, Eleccion, Shiny);
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Oficios));
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Trucos));
for (const M of [Capturas, Vasijas, Secretas, Vecinos, Cambistas, Heroe, Zona, Vigias, Guardian, Guarida, Camara, Santuarios, Parajes, Rarezas, Caidas, Viaje, Torre, Archipielago, Mareas, Peligros, Lugarenos, Mitos, Diluvio]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(M));
const G = window.G = new Game(); G.boot().catch(e => { console.error(e); $('#ld').innerHTML = `<b>No se ha podido arrancar el juego</b><span></span>`; $('#ld span').textContent = e.avisos ? `${e.message}. ${e.avisos.filter(a => a.nivel === 'error').slice(0, 3).map(a => `${a.tabla} ${a.id ?? ''}: ${a.texto}`).join('. ')}` : `Tu navegador necesita WebGL 2. ${String(e.message || '')}`; });
