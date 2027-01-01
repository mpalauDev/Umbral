// La torre: una planta entera con una explanada y cinco combates seguidos sin salir. Son métodos de Game (se añaden a su prototipo en game.js).
// Las reglas, en torre-reglas.js; los datos, en torre.json; el dibujo, en escenario/torre.js. Lo que se guarda va en run.torre: { nivel: el de tu equipo al entrar, piso: cuántos llevas ganados, fuego: si ya se ha encendido el brasero }
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { bonfire } from '../escenario/world.js';
import { icon } from '../interfaz/icons.js';
import * as escena from '../escenario/torre.js';
import { portal } from '../escenario/parajes.js';
import { nivelEquipo, nivelRival, movimientos } from './torre-reglas.js';
import { maximo } from './lecciones.js';
import { esperaSombra } from './lugares.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ORDINAL = ['', 'Primer piso', 'Segundo piso', 'Tercer piso', 'Cuarto piso', 'Quinto piso'];

export const Torre = {
  get enTorre() { return !!this.sala?.torre; },
  // Los datos del piso de una sala; null en la explanada
  pisoDe(s) { return this.D.torre.pisos[s.torre.n - 1] ?? null; },
  quienGuarda(s) { return s.tipo === 'jefe' && this.lider ? this.lider.id : this.pisoDe(s).entrenador; },
  // La planta, en vez de la que saldría al azar (mazmorra.js)
  pisoTorre() { const P = escena.pisoTorre(this.run.seed + this.run.planta * 7919, this.planta.temas[0], this.D.torre.pisos); for (const s of P.salas) if (s.torre.n) s.tr = this.quienGuarda(s); return P; },
  // Todas las que pueden salir, para tenerlas cargadas
  criaturasTorre() { return [...new Set(this.D.torre.pisos.flatMap(p => p.equipo.map(q => q.criatura)))].filter(id => this.D.criaturas[id]); },
  // Al llegar. Si ya se había ganado algún piso, se sigue desde su rellano
  empiezaTorre() {
    const R = this.run, pv = this.pv, n = R.torre?.piso ?? 0, S = pv.piso.salas; if (!n) return pv.empezar();
    for (const s of S.slice(0, n + 1)) { R.hecho[s.id] = 1; pv.mapa.limpias.push(s.id); } pv.mapa.visitadas.push(...S.slice(0, n).map(s => s.id)); pv.empezar(S[n].id);
  },
  equipoTorre(s) {
    const K = this.D.torre, p = this.pisoDe(s), C = this.D.criaturas, equipo = this.run.torre?.nivel ?? nivelEquipo(K, this.team.map(c => c.nivel)), v = this.dureza('lider') * (1 + this.riesgo('vida_jefe') / 100) * p.fuerza[0], a = this.brio('lider') * p.fuerza[1], hay = p.equipo.filter(q => C[q.criatura]), L = hay.length ? hay : Object.keys(this.pesosPlanta()).slice(0, 3).map(criatura => ({ criatura, nivel: K.nivel.base }));
    return L.map((q, i) => { const as = i === L.length - 1, m = as ? K.as : K.normal, n = nivelRival(K, q.nivel, equipo) + this.riesgo('nivel_rival'), c = this.mk(q.criatura, n, { multVida: m.multVida * v, multAtaque: m.multAtaque * a, entrenador: true, elite: as, ataques: movimientos(q, this.prog.ataques(q.criatura, n), this.D.basico, id => !!this.D.ataques[id]), ...this.M.tirarGenes(m.ivsPerfectos, false) }); c.estratega = true; return c; });
  },

  entradaTorre() { return this.sala.torre.n ? escena.ENTRA() : escena.LLEGA(); },

  // ---------- lo que hay en cada sala
  monta_torre(s, r) { if (s.torre.n) this.montaPiso(s, r); else this.montaExplanada(s, r); },
  montaExplanada(s, r) {
    const K = this.D.torre, S = r.S = escena.torre(r, K.pisos.map(p => p.dibujo)), L = []; this.base = 1; r.encuadre = [9.5, 12]; r.sube = 1.6; r.pedestales = S.pedestales; this.monta_tienda(s, r); const pasa = r.tick, venta = this.run.puntos[s.id];
    for (const q of venta) q.fijo = true; // usar la hoguera no se lleva la tienda
    const b = bonfire(r.group); b.position.copy(S.fuego).setY(0); const t = { p: S.fuego.clone().setY(.25), s: 2.2 }; r.torches.push(t); r.fuego = { t, l: this.luz(r, S.fuego.clone().setY(1.1), [1.5, .8, .3], 7, 1.9, 2) };
    L.push({ p: S.fuego.clone().setY(0), y: 2.1, cerca: 2.1, lejos: 6, html: () => `${icon('hoguera', '#ffb35c', 2)}<b>Hoguera</b><span>descansar, entrenar o aprender</span>`, go: () => this.hoguera(S.fuego.clone().setY(0)) });
    L.push({ p: S.puerta, y: 3, cerca: 1.9, lejos: 9, fijo: true, html: c => `${icon('escalera', '#ffd45a', 2)}<b>${esc(K.nombre)}</b>${c ? '<span>entrar</span>' : ''}`, go: () => this.entraTorre() });
    if (esperaSombra(this.D.piso.lugares, this.run.lugares, this.region, this.planta.id, this.enHardcore)) { const q = portal(r, S.grieta, 'torre'); L.push({ p: S.grieta, y: 3, cerca: 1.7, lejos: 5, fijo: true, vale: () => { const si = !this.run.lugares.sombra; if (!si) q.quita(); return si; }, html: () => `${icon('ojo', '#b896f0', 2)}<b>Un hueco sin luz</b><span>asomarse</span>`, go: () => this.entraSombra() }); }
    this.run.puntos[s.id] = [...venta, ...L]; r.tick = dt => { pasa?.(dt); if (Math.random() < dt * 5) this.fx.p((Math.random() - .5) * 18, 5, (Math.random() - .5) * 18, { vy: -.8, l: 4, s: 3, s2: 2, ramp: 'hada', sw: 2, x: { add: 0 } }); };
  },
  montaPiso(s, r) {
    const p = this.pisoDe(s), fin = s.tipo === 'jefe', S = r.S = escena.piso(r, p.dibujo, s.torre.n - 1, fin); r.encuadre = [7.6, 7.4]; this.base = p.dibujo === 'azotea' ? .9 : 1.1; this.run.puntos[s.id] = []; if (!fin && this.clear) this.abrePiso(s, r, true);
    r.tick = dt => { if (Math.random() < dt * 9) this.fx.p((Math.random() - .5) * 12, .2, (Math.random() - .5) * 12, { vy: 1, l: 2.4, s: 3, s2: 1, ramp: p.dibujo === 'azotea' ? 'fuego' : p.tipo, sw: 2 }); };
  },
  // Ya se puede subir. El brasero solo cuenta si no se ha encendido otro antes
  abrePiso(s, r, golpe) {
    const S = r.S, R = this.run, L = [{ p: S.sube, y: 2.4, cerca: 1.5, lejos: 9, fijo: true, html: () => `${icon('escalera', '#ffd45a', 2)}<b>Escalera</b><span>${s.torre.n === this.D.torre.pisos.length - 1 ? 'a la azotea' : `al ${ORDINAL[s.torre.n + 1].toLowerCase()}`}</span>`, go: () => this.subeTorre(s.torre.n + 1) }];
    if (!R.torre.fuego) L.push({ p: S.brasero.clone().setY(0), y: 2.2, cerca: 1.9, lejos: 9, html: c => `${icon('hoguera', '#ffb35c', 2)}<b>Brasero</b><span>${c ? 'solo puedes encender uno en toda la torre' : 'apagado'}</span>`, go: async () => { await this.hoguera(S.brasero.clone().setY(0)); if (R.torre.fuego) { const t = { p: S.brasero.clone(), s: 1.3 }; r.torches.push(t); this.luz(r, S.brasero.clone().setY(1.5), [1.5, .8, .3], 6, 1.6, 2); this.guardaPartida(); } } });
    R.puntos[s.id] = L; if (r === this.room) this.puntos = L; S.abre(golpe); if (!golpe) { snd('puerta'); this.gfx.shake = .15; this.fx.dust(S.sube, 20, 2); this.tween(.9, t => { S.reja.position.y = -2.1 * t; }).then(() => { S.reja.visible = false; }); }
  },
  rivales_maestro(s, r) {
    this.foeT = this.equipoTorre(s); necesita(this.foeT.map(c => c.id)); const f = this.foe = this.tr = new Trainer(this, s.tr); this.actors.add(f); f.pos.copy(r.S.jefe); this.aparece(f); f.face(this.hero.position.clone().sub(f.pos).dot(RIGHT)); this.visto(); snd('puerta', { gain: .6 }); this.music(null); this.ponCompanera(f, this.foeT.at(-1).id);
  },

  // ---------- entrar y subir
  async entraTorre() {
    const K = this.D.torre, R = this.run, vivas = this.team.filter(c => c.vida > 0).length; this.mode = 'choice'; this.heroSpd = 0; snd('reliquia', { gain: .5 });
    const n = nivelEquipo(K, this.team.map(c => c.nivel)), v = await this.ui.modal(`<h2>${esc(K.nombre)}</h2><p class="lan">${esc(K.aviso)}</p><p>Te medirán por tus mejores criaturas: nivel ${n}.${vivas < this.team.length ? ` <b>Llevas ${this.team.length - vivas} sin fuerzas para pelear.</b>` : ''}</p><button class="go" data-v="si" data-k="1">Entrar</button><button class="lnk" data-v="no" data-k="Escape" data-enter>Me preparo antes</button>`, 0, 'enc');
    if (v !== 'si' || this.run !== R) { if (this.run === R) this.mode = 'explore'; return; } R.torre = { nivel: n, piso: 0 }; this.guardaPartida(); return this.subeTorre(1);
  },
  async subeTorre(n) { const s = this.pv.piso.salas[n]; necesita(this.pisoDe(s).equipo.map(q => q.criatura).filter(id => this.D.criaturas[id])); await this.pasaA(s.id, escena.ENTRA()); },
  // Se ha vencido a quien guarda un piso que no es el último
  async venceMaestro() {
    const s = this.sala, R = this.run; R.tw++; this.item('entrenador', this.hero.position); this.open(); this.ui.tip(''); R.torre.piso = s.torre.n; this.abrePiso(s, this.room); this.guardaPartida(); this.music('exploracion');
    this.ui.banner(`${ORDINAL[s.torre.n]} superado`, R.torre.fuego ? 'La escalera está abierta' : 'La escalera está abierta y el brasero, listo', this.pisoDe(s).tipo, true);
  },
  // La primera vez que se ve, la cámara sube por la torre
  async ensenaTorre() {
    if (this.sala?.torre?.n !== 0) return; const g = this.gfx, de = g.target.clone(), z = g.zoom, a = escena.VISTA(), R = this.run; this.mode = 'trans'; this.heroSpd = 0; const va = (x, y, d, q0, q1) => this.tween(d, t => { const k = t * t * (3 - 2 * t); g.target.lerpVectors(x, y, k); g.zoom = q0 + (q1 - q0) * k; });
    await va(de, a[0], .9, z, z); await va(a[0], a[1], 1.8, z, z); if (this.run !== R) return; this.ui.banner(this.D.torre.nombre, 'Cinco maestros, sin salir', 'fuego', true); await this.wait(1.3); await va(a[1], this.hero.position.clone().addScaledVector(BACK, 1.3), .9, z, z); if (this.mode === 'trans') this.mode = 'explore';
  },

  // ---------- el truco que lleva directo (trucos.js): con tu equipo si vas andando por una partida; desde el título o el Refugio, con seis criaturas de prueba
  get plantaTorre() { return this.D.plantas.findIndex(p => p.torre); },
  get enTitulo() { const M = document.querySelectorAll('.modal:not(.out)'); return this.mode === 'title' && M.length === 1 && !!M[0].querySelector('h1[data-literal]'); },
  puedeIrTorre() {
    if (this.plantaTorre < 0) return false; if (this.enTitulo) return true; if (this.battle || this.menu.on || this.ui.hasModal || this.ui.key || this.mode !== 'explore') return false;
    return this.run ? !!this.run.mapa && !this.enCamara && !this.room.zona && this.team.length > 0 : document.body.classList.contains('hub');
  },
  irTorre() { return this.irA(this.plantaTorre, 'la torre', 60); },
  // Directo a la planta n. nivel: el del equipo de prueba, si se va sin partida
  async irA(n, donde, nivel) {
    const R = this.run; if (R) { Object.assign(R, { trucos: 1, planta: n, first: false }); delete R.torre; delete R.salida; R.region = this.region.id; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; return this.bajar(); }
    const titulo = this.enTitulo; if (titulo) { document.querySelector('.modal').remove(); this.ui.key = null; this.ui.hasModal = false; } this.mode = 'choice';
    if (this.meta.partida) { const v = await this.ui.modal(`<h2>Ir a ${donde}</h2><p class="lan">Tienes una partida a medias. Si vas ahora, se cierra y solo te quedas con su ceniza.</p><button class="go" data-v="si" data-k="1">Ir a ${donde}</button><button class="lnk" data-v="no" data-k="Escape" data-enter>Mejor no</button>`, 0, 'enc'); if (v !== 'si') { if (titulo) return this.title(); this.mode = 'explore'; return; } }
    this.mode = 'trans'; await this.tween(.3, t => { this.gfx.wipe = 1 - t; }); this.room?.off?.(); document.body.classList.remove('title', 'hub'); return this.newRun(n, { conEquipo: () => this.equipoPrueba(nivel) });
  },
  // Seis ya crecidas, cada una de un tipo distinto: las más fuertes que puede tener cualquiera. Con ellas va lo que llevaría quien llega andando: tributos, mechas, cofres, curas y ceniza
  equipoPrueba(nivel) {
    const R = this.run, K = this.D.entrenador; Object.assign(R, { ceniza: R.ceniza + 120, bonus: { salud: .18, fuerza: .16 }, pod: Object.fromEntries(this.D.poderes.lista.map(m => [m.id, 2])), ent: Object.fromEntries(K.lista.filter(m => !m.pide).slice(0, K.maxClases).map(m => [m.id, maximo(m) - 1])) }); this.ponMejoras(); for (const o of this.D.objetos) if (o.vida || o.vidaPct || o.revive) this.menu.dar(o.id, 2);
    const Q = this.censo, t = this.tramo, ya = new Set(), L = []; for (const id of Object.keys(Q).filter(id => { const c = this.D.criaturas[id]; return !c.formaDe && !c.varianteDe && c.rareza !== 'jefe' && c.sale !== 'nunca' && !this.legendarias.has(c.num) && !this.prog.evoluciona(id, 999); }).sort((a, b) => t.total(Q[b]) - t.total(Q[a]))) { if (L.length === 6) break; if (Q[id].tipos.some(x => ya.has(x))) continue; Q[id].tipos.forEach(x => ya.add(x)); L.push(this.mio(id, nivel)); } return L;
  }
};
