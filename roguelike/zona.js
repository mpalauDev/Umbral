// Las zonas durante la partida: trampas que hacen daño, mecanismos que abren las rejas, sitios que piden una habilidad, y rivales dormidos o de guardia a los que se puede evitar.
// Son métodos de Game (se añaden a su prototipo en game.js). Los mapas, en zonas-mapas.js; las piezas y cómo se mueven, en escenario/zona.js; los números, en 'zona' de partida.json.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK, UP } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { conoVista, LARGO, COLOR_FUEGO } from '../escenario/zona.js';
import { PISO, AGUA, MACIZO, GANCHO } from './terreno.js';
import { icon } from '../interfaz/icons.js';
import { rng, clamp, angDiff, easeOut } from '../nucleo/util.js';
import { aTono } from './zonas.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ROMANO = ['I', 'II', 'III', 'IV'], llano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Qué habilidad pide cada sitio y qué se lee si aún no la tienes
const PIDE = { trepa: 'necesitas saber trepar', cascada: 'necesitas saber remontar cascadas', gancho: 'necesitas un gancho', buceo: 'necesitas saber bucear', cana: 'necesitas una caña' };

export const Zona = {
  // ---------- al entrar
  monta_zona(s, r) {
    const T = r.terreno, Q = r.zona, L = this.run.puntos[s.id] = [], c = (i, j, h = T.n(i, j)) => { const [x, z] = T.centro(i, j); return V(x, h * PISO, z); }, sube = (letra, icono, nombre, dice, don, dura) => {
      for (const [i, j] of T.busca(letra)) { const d = T.sube(i, j); if (!d) continue; const a = c(i, j), b = c(i + d[0], j + d[1], T.n(i, j) + 1), agua = letra === 'C'; L.push({ p: a.clone().add(V(d[0] * .5, 0, d[1] * .5)), y: 1.9, cerca: 1.45, lejos: 3.2, html: this.cartel(icono, nombre, dice, don), go: () => this.cruza(don, async () => { const h = this.hero.position, a0 = h.clone(); this.hero.rotation.y = Math.atan2(d[0], d[1]); const pie = a.clone().add(V(d[0] * .45, agua ? -.2 : 0, d[1] * .45)); await this.tween(.14, t => h.lerpVectors(a0, pie, t)); snd(agua ? 'curar' : 'paso'); await this.tween(dura, t => { const k = clamp(t / .8); h.set(pie.x, pie.y + (PISO + .1) * k, pie.z); if (t > .8) h.lerpVectors(V(pie.x, b.y + .1, pie.z), b, (t - .8) / .2); if (agua) this.fx.p(h.x + Math.random() - .5, h.y, h.z + Math.random() - .5, { vy: 1, l: .4, s: 4, s2: 1, ramp: 'vinculo', g: -3 }); }); }) }); }
    };
    sube('H', 'escalera', 'Escalera', 'sube', '', .5); sube('T', 'roca', 'Pared con agarres', 'trepa', 'trepa', .8); sube('C', 'agua', 'Cascada', 'remóntala', 'cascada', .8);
    if (Q.cable) { const { a, b } = Q.cable; L.push({ p: a.clone(), y: 1.7, cerca: 1.5, lejos: 4, html: this.cartel('cambio', 'Tirolina', 'lánzate'), go: () => this.cruza('', async () => { const h = this.hero.position, a0 = h.clone(); this.hero.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); this.heroCast = 1; await this.tween(.12, t => h.lerpVectors(a0, a, t)); snd('fallo', { rate: .8 }); await this.tween(a.distanceTo(b) / 13, t => { const k = t * t * .4 + t * .6; h.lerpVectors(a, b, k); h.y += .75 * (1 - k) + .25; this.fx.p(h.x, h.y + 1.6, h.z, { l: .3, s: 3, s2: 1, ramp: 'luz' }); }); this.heroCast = 0; }) }); }
    for (const q of Q.postes) L.push({ p: V(q.x, q.y, q.z), y: 2.5, cerca: GANCHO + 1, lejos: 5, tiro: true, html: this.cartel('diana', 'Poste', 'engancha', 'gancho'), vale: h => { const e = V(q.x - h.x, 0, q.z - h.z), d = e.length(), g = this.hero.rotation.y; return Math.abs(h.y - q.y) < PISO + .3 && d > 2 && (d < 3.4 || !!this.don('gancho')) && Math.abs(angDiff(g, Math.atan2(e.x, e.z))) < .5; }, go: () => this.cruza('gancho', async () => {
      const h = this.hero.position, a = h.clone(), [i, j] = T.loseta(h.x, h.z), u = T.junto(q.i, q.j, i, j); if (!u) return; const b = c(...u), pico = V(q.x, q.y + 1.8, q.z); this.hero.rotation.y = Math.atan2(q.x - h.x, q.z - h.z); snd('fallo', { rate: 1.6 }); this.heroCast = 1;
      const hilo = k => { const o = this.lampPos(); for (let n = 0; n < 7; n++) { const p = o.clone().lerp(pico, n / 6 * k); this.fx.p(p.x, p.y, p.z, { l: .09, s: 2, s2: 2, ramp: 'luz' }); } }; await this.tween(.2, hilo); snd('golpe', { gain: .5 }); this.fx.star(pico, .8, 'luz'); await this.tween(Math.max(.25, a.distanceTo(b) / 18), t => { h.lerpVectors(a, b, t * t); h.y += Math.sin(t * Math.PI) * .9; hilo(1); }); this.heroCast = 0;
    }) });
    { const B = T.busca('b'); if (B.length > 1) B.forEach((q, k) => { const o = B[1 - k]; L.push({ p: c(...q), y: 1.8, cerca: 1.3, lejos: 4, html: this.cartel('agua', 'Aquí es hondo', 'bucea', 'buceo'), go: () => this.cruza('buceo', async () => { const h = this.hero.position, a = h.clone(), b = c(...o); snd('curar', { rate: .7 }); this.fx.burst(a, 30, 'vinculo', 2.5, { up: 2 }); await this.tween(.3, t => { h.y = a.y - 2 * t; }); await this.wait(.35); h.copy(b).setY(b.y - 2); await this.tween(.3, t => { h.y = b.y - 2 + 1.8 * t; }); this.fx.burst(b, 30, 'vinculo', 2.5, { up: 2 }); }) }); }); }
    for (const [i, j] of T.busca('y')) { const u = { p: c(i, j), y: 1.9, cerca: 1.4, lejos: 5, html: this.cartel('agua', 'Algo se mueve en el agua', 'pesca', 'cana'), go: () => this.pesca(s, r, u, i, j) }; L.push(u); }
    if (Q.palanca) { const q = Q.palanca, u = { p: V(q.x, q.y, q.z), y: 2.3, cerca: 1.9, lejos: 6, html: this.cartel('cerradura', 'Palanca', 'tira de ella'), go: async () => { this.puntos.splice(this.puntos.indexOf(u), 1); this.mode = 'trans'; this.heroSpd = 0; snd('puerta'); await this.tween(.35, t => Q.tira(t)); this.mode = 'explore'; this.resuelve(s, r); } }; L.push(u); }
    if (Q.antorchas.length) { s.marcas = rng(s.semilla + 3).shuffle(Q.antorchas.map(a => a.n)); s.prende = []; for (const a of Q.antorchas) L.push({ p: V(a.x, a.y, a.z), y: 2.4, cerca: 1.8, lejos: 2.6, vale: () => !a.on, html: () => `${icon('fuego', '#' + COLOR_FUEGO[a.n].toString(16).padStart(6, '0'), 2)}<b>Pebetero</b><span>marca ${ROMANO[s.marcas.indexOf(a.n)]}</span>`, go: () => this.prende(s, r, a) }); }
    for (const q of Q.estorbos) { const u = { p: V(q.x, q.y, q.z), y: 1.9, cerca: 2, lejos: 3.6, html: () => { const p = this.puedeAbrir(q.tipo); return `${icon(q.tipo === 'rocas' ? 'piedra' : 'planta', '#e8d8c0', 2)}<b>${q.tipo === 'rocas' ? 'Rocas' : 'Zarzas'}</b><span>${p.ok ? q.tipo === 'rocas' ? 'rómpelas' : 'préndelas' : q.tipo === 'rocas' ? 'te falta una habilidad' : 'necesitas fuego que las queme'}</span>`; }, go: () => { if (!this.abreBarrera(q.tipo)) return this.no(q.tipo === 'rocas' ? 'Aún no sabes romper rocas' : 'Aún no sabes quemar zarzas'); q.on = q.m.visible = false; this.puntos.splice(this.puntos.indexOf(u), 1); this.sinEtiquetas(); this.fx.burst(u.p.clone().setY(u.p.y + .6), 50, q.tipo === 'rocas' ? 'piedra' : 'fuego', 3.5, { up: 2 }); snd(q.tipo === 'rocas' ? 'golpe' : 'llamarada'); this.gfx.shake = .15; } }; L.push(u); }
    for (const q of Q.cofres) { const K = this.D.piso.cofres.hierro, u = { p: V(q.x, q.y, q.z), y: 1.9, cerca: 1.95, lejos: 6, html: this.cartel('cofre', 'Cofre escondido', 'ábrelo'), go: () => { this.puntos.splice(this.puntos.indexOf(u), 1); this.sinEtiquetas(); return this.openChest(q.c, q.l, { ...K, nombre: 'Cofre escondido' }, 'hierro'); } }; L.push(u); }
    this.puntos = L;
  },
  // Lo que se lee sobre algo que se usa. don: el efecto que hace falta, si pide alguno
  cartel(ic, nombre, texto, don = '') { return cerca => { const si = !don || !!this.don(don); return `${icon(ic, si ? '#ffe0a0' : '#a898b8', 2)}<b>${nombre}</b>${cerca || !si ? `<span>${si ? texto : PIDE[don]}</span>` : ''}`; }; },
  no(t) { snd('ui_error'); this.ui.float(this.hero.position.clone().setY(this.hero.position.y + 2.3), t, '#ffb0a0'); },
  // Un movimiento especial: mientras dura no se controla al personaje
  async cruza(don, f) { if (don && !this.don(don)) return this.no(`Aún ${PIDE[don]}`.replace('necesitas', 'no puedes: necesitas')); if (this.mode !== 'explore') return; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.dash = null; this.sinEtiquetas(); const R = this.run; await f(); if (this.run !== R) return; this.caida = 0; this.intocable = Math.max(this.intocable || 0, .5); this.mode = 'explore'; },

  // Entrar por primera vez, o volver. Los enemigos que queden sin vencer están donde estaban
  entraZona(s, r, nueva) {
    const h = this.hero.position; this.rastro = [h.clone()]; this.seguro = V(h.x, 0, h.z); this.calma = 1; this.sosp = 0; this.dash = null; this.empuje = 0; r.tick = dt => this.tickZona(s, r, dt); this.rivales_zona(s, r); if (!nueva || s.resuelta) return;
    const Q = r.zona, clase = Q.palanca ? 'palanca' : Q.losas.length ? 'losas' : 'antorchas', dedo = matchMedia('(pointer:coarse)').matches; this.panea(s, r, clase).then(() => {
      this.ui.tip({ palanca: 'Llega hasta la palanca para abrir las rejas. No hace falta pelear con nadie', losas: 'Empuja los bloques hasta las losas que brillan. Golpea un bloque para devolverlo a su sitio', antorchas: 'Prende los pebeteros en el orden en que chispean' }[clase]); const t = this.ui._tip; this.wait(9).then(() => { if (this.ui._tip !== t) return; const ya = this.run?.sabeTeclas; if (this.run) this.run.sabeTeclas = 1; this.ui.tip(dedo || ya ? '' : '<kbd>E</kbd> esquiva y salta huecos, <kbd>Mayús</kbd> va despacio y sin ruido'); this.wait(7).then(() => { if (this.ui._tip?.includes('Mayús')) this.ui.tip(''); }); });
    });
  },
  // La cámara enseña lo que hay que resolver y vuelve
  async panea(s, r, clase) {
    const Q = r.zona, L = clase === 'palanca' ? [Q.palanca] : clase === 'losas' ? Q.losas.map(l => ({ x: l.x, y: 0, z: l.z })) : Q.antorchas, m = L.reduce((a, q) => a.add(V(q.x, q.y, q.z).divideScalar(L.length)), V(0, 0, 0)), g = this.gfx, R = this.run; await this.wait(.25); if (this.run !== R || this.sala !== s || this.mode !== 'explore') return; this.mode = 'trans'; this.heroSpd = 0; const a = g.target.clone(), z = g.zoom, suave = t => t * t * (3 - 2 * t);
    await this.tween(.75, t => { g.target.lerpVectors(a, m, suave(t)); }); for (const q of L) this.fx.ring(V(q.x, 0, q.z), 1.6, 'luz', .7); if (clase === 'antorchas') await this.pista(s, r); else await this.wait(.65); await this.tween(.55, t => { g.target.lerpVectors(m, a, suave(t)); }); g.zoom = z; if (this.run === R && this.mode === 'trans') this.mode = 'explore';
  },

  // ---------- mecanismos
  resuelve(s, r) { if (s.resuelta) return; s.resuelta = true; snd('mejora'); this.fx.burst(this.hero.position.clone().setY(this.hero.position.y + 1.2), 50, 'luz', 4, { up: 2 }); this.gfx.shake = .2; this.open(); },
  // Los pebeteros chispean uno tras otro, en el orden bueno
  async pista(s, r) { if (s.pistando) return; s.pistando = true; for (const n of s.marcas) { const a = r.zona.antorchas.find(q => q.n === n); if (s.resuelta || s.prende.length) break; const p = V(a.x, a.y + 1.6, a.z); this.fx.burst(p, 22, 'luz', 2.2, { up: 2, l: .7 }); this.fx.star(p, 1.3, 'luz', .3); a.l.base = 2.2; snd('ui_mover', { rate: .8 + s.marcas.indexOf(n) * .2 }); await this.wait(.45); if (!a.on) a.l.base = 0; } s.pistando = false; },
  prende(s, r, a) {
    const Q = r.zona; snd('llamarada', { gain: .6 }); this.fx.burst(V(a.x, a.y + 1.6, a.z), 30, 'fuego', 2.6, { up: 2 }); if (s.marcas[s.prende.length] !== a.n) { for (const q of Q.antorchas) { if (q.on || q === a) this.fx.dust(V(q.x, 0, q.z), 12, 1.4); q.on = false; q.l.base = 0; } s.prende = []; s.espera = 1.5; this.no('Se apagan todos: ese no era el orden'); return; }
    a.on = true; a.l.base = 2; s.prende.push(a.n); if (s.prende.length === Q.antorchas.length) this.resuelve(s, r);
  },
  // Empujar un bloque: hay que insistir un momento contra él
  empuja(s, r, d, dt) {
    const Q = r.zona, T = r.terreno, h = this.hero.position; if (!Q.bloques.length || !d || this.dash) { this.empuje = 0; return; } const e = Math.abs(d.x) > Math.abs(d.z) ? [Math.sign(d.x), 0] : [0, Math.sign(d.z)], [i, j] = T.loseta(h.x + e[0] * .75, h.z + e[1] * .75), b = Q.bloques.find(q => q.i === i && q.j === j); if (!b || Math.max(Math.abs(d.x), Math.abs(d.z)) < .6) { this.empuje = 0; return; }
    if ((this.empuje += dt) < .3) return; this.empuje = -.12; if (!this.cabeBloque(r, i + e[0], j + e[1], T.n(i, j))) { snd('muro', { gain: .4 }); return; } b.i += e[0]; b.j += e[1]; snd('derrumbe', { gain: .5 }); this.fx.dust(b.m.position, 10, 1.4); this.miraLosas(s, r);
  },
  cabeBloque(r, i, j, n) { const T = r.terreno, t = T.t(i, j), Q = r.zona, [x, z] = T.centro(i, j); return T.suelo(i, j) && T.n(i, j) === n && !'/HTy^'.includes(t) && (!MACIZO.includes(t) || t === 'Q') && !Q.tapa(i, j) && Math.abs(x) < 99 && r.fuera(x, z) < -.7 && !this.enemigosZona().some(q => Math.hypot(q.act.pos.x - x, q.act.pos.z - z) < 1.3); },
  miraLosas(s, r) { const Q = r.zona; let n = 0; for (const l of Q.losas) { const on = Q.bloques.some(b => b.i === l.i && b.j === l.j); if (on && !l.on) { snd('reliquia', { gain: .6 }); this.fx.ring(V(l.x, 0, l.z), 2, 'luz'); } l.on = on; n += on; } if (n === Q.losas.length) this.resuelve(s, r); },
  // Un golpe de farol en una zona. Devuelve si ha dado a algo
  golpeaZona(p) {
    const s = this.sala, r = this.room, Q = r.zona, T = r.terreno, h = this.hero.position, E = this.enemigosZona().find(q => llano(q.act.pos, p) < 1.5 && h.y < .8); if (E) { this.ataca(E); return true; }
    const [i, j] = T.loseta(p.x, p.z), b = !s.resuelta && Q.bloques.find(q => q.i === i && q.j === j && (q.i !== q.i0 || q.j !== q.j0)); if (b) { const [a, c] = T.loseta(h.x, h.z); if (a === b.i0 && c === b.j0) { this.no('Apártate un poco: el bloque vuelve ahí'); return true; } if (Q.bloques.some(q => q !== b && q.i === b.i0 && q.j === b.j0)) return false; this.fx.burst(b.m.position.clone().setY(.6), 24, 'luz', 3, { up: 1 }); b.i = b.i0; b.j = b.j0; const [x, z] = T.centro(b.i, b.j); b.m.position.set(x, 0, z); this.fx.burst(V(x, .6, z), 24, 'luz', 3, { up: 1 }); snd('cambio'); this.miraLosas(s, r); return true; } return false;
  },

  // ---------- trampas y tiempo
  tickZona(s, r, dt) {
    const Q = r.zona, luchando = !!this.battle, h = this.hero.position; if (luchando || this.mode === 'explore' || this.mode === 'trans') Q.tick(dt, this.time, luchando); for (const c of s.enemigos || []) this.pintaEnemigo(c, dt, luchando); if (luchando) return;
    for (const a of Q.antorchas) if (a.on && Math.random() < dt * 40) this.fx.flame(V(a.x, a.y + 1.5, a.z), .4, 1, 'fuego', .8);
    if (this.mode !== 'explore' || this.pv.dentroDe) return; if (s.marcas && !s.resuelta && !s.prende.length) { s.espera = (s.espera ?? 5) - dt; if (s.espera <= 0) { s.espera = 7; this.pista(s, r); } }
    // Fuera de peligro mientras esquivas, y un momento después de un golpe
    if (!this.dash) { const f = Q.enFloja(h.x, h.z); if (f && !f.fuera && !f.t && h.y < .3 && !this.encima) { f.t = .75; snd('muro', { gain: .5 }); this.fx.dust(f.m.position, 10, 1.5); } }
    if (this.dash || this.intocable > 0) return; for (const f of Q.fuegos) { if (Math.abs(h.y - f.y) > 1) continue; const x = h.x - f.x, z = h.z - f.z, u = x * Math.cos(f.a) + z * Math.sin(f.a), v = -x * Math.sin(f.a) + z * Math.cos(f.a); if (u > .55 && u < LARGO + .25 && Math.abs(v) < .42) return this.dana('Te ha alcanzado el fuego'); }
    for (const q of Q.pinchos) if (q.k === 1 && Math.abs(h.y - q.y) < .6 && Math.abs(h.x - q.x) < .95 && Math.abs(h.z - q.z) < .95) return this.dana('Has caído en los pinchos');
  },

  // ---------- rivales a los que se puede evitar
  enemigosZona() { return this.room?.zona && this.sala?.enemigos || []; },
  rivales_zona(s, r) {
    const T = r.terreno, K = this.D.gimnasios.grupos, L = this.D.entrenadores.lista, lv = this.nivelSala(); for (const q of s.enemigos || []) { q.cono?.parent?.remove(q.cono); q.cono?.geometry.dispose(); if (!q.act.off) q.act.dispose(); } s.vencidos ||= []; s.enemigos = []; s.grupo = s.enemigos; this.foe = this.tr = null;
    const E = T.busca('dg').map(([i, j], k) => ({ i, j, tr: s.rivales?.[k], duerme: T.t(i, j) === 'd' })).filter(q => q.tr && !s.vencidos.includes(q.tr)); for (const q of E) {
      const n = K.equipo + this.riesgo('rivales'), ids = this.rnd.shuffle(aTono(this.caben(L[q.tr].criaturas), this.censo, this.tramo, n)).slice(0, n); q.T = ids.map(i => this.mk(this.formaAqui(i, lv), lv, { multVida: K.multVida * this.dureza(), multAtaque: K.multAtaque * this.brio(), entrenador: true, ...this.M.tirarGenes(0, false) })); necesita(q.T.map(c => c.id));
      const [x, z] = T.centro(q.i, q.j); q.act = new Trainer(this, q.tr); this.actors.add(q.act); q.act.pos.set(x, 0, z); this.aparece(q.act); q.sosp = 0; if (q.duerme) { q.dir = V(-1, 0, 1).normalize(); } else { const [a, b] = T.tramo(q.i, q.j, ';').map(u => T.centro(...u)); q.ruta = [V(a[0], 0, a[1]), V(b[0], 0, b[1])]; q.va = 1; q.dir = q.ruta[1].clone().sub(q.ruta[0]).normalize(); if (!q.dir.lengthSq()) q.dir = V(0, 0, 1); q.ang = Math.atan2(q.dir.x, q.dir.z); q.para = 0; const k = this.D.piso.zona.vista; q.cono = conoVista(r, k.largo, k.angulo * Math.PI / 180); } s.enemigos.push(q);
    }
    const H = s.sinHierba || s.sinSalvajes ? [] : T.busca('h'); if (H.length) this.ponSitios(s, r, H.map(q => T.centro(...q))); // varias hierbas donde elegir; en cuanto se pelea en una, las demás se vacían (capturas.js)
    s.grupo = s.enemigos; if (E.length && !this.run.zonaRival) { this.run.zonaRival = 1; this.ensenaAviso('sigilo', E.some(q => q.duerme) ? 'Alguien duerme ahí. Si te acercas despacio no se despierta, y un golpe por sorpresa te da ventaja. También puedes pasar de largo.' : 'Un guardia hace la ronda. Si no te ve, puedes pasar de largo o atacarle por la espalda.'); }
  },
  // ¿Hay algo macizo entre dos puntos?
  tapado(r, a, b) { const n = Math.ceil(llano(a, b) / .5), T = r.terreno; for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, [i, j] = T.loseta(x, z); if (T.n(i, j) > 0 || r.zona.tapa(i, j) || 'XGOoafV1234'.includes(T.t(i, j)) && Math.hypot(...T.centro(i, j).map((c, q) => c - (q ? z : x))) < .7) return true; } return false; },
  // Ronda, sospecha y despertar. d: dirección en que anda el personaje; sp: a qué ritmo (menos de .6 es ir despacio)
  vigila(dt, d, sp) {
    const s = this.sala, r = this.room, K = this.D.piso.zona, h = this.hero.position, k = 1 - this.talento('sigilo') / 100; this.calma = Math.max(0, (this.calma || 0) - dt); const despacio = !d || sp < .6, ruido = Math.max(d ? despacio ? K.ruido.despacio : K.ruido.andando : 0, this.ruido || 0) * k; this.ruido = Math.max(0, (this.ruido || 0) - dt * 12);
    for (const q of this.enemigosZona()) {
      const a = q.act; if (q.alerta) { a.face(h.clone().sub(a.pos).dot(RIGHT)); if ((q.alerta -= dt) <= 0) { q.alerta = 0; return this.reta(q, false); } continue; }
      if (q.ruta && this.mode === 'explore') { if (q.para > 0) q.para -= dt; else if (!q.sosp || q.sosp < .15) { const m = q.ruta[q.va].clone().sub(a.pos), l = m.length(), v = K.ronda * dt; if (l < v || !l) { q.va = 1 - q.va; q.para = 1.1; } else { m.normalize(); a.pos.addScaledVector(m, v); q.dir.copy(m); a.run = 1; } } q.ang += angDiff(q.ang, Math.atan2(q.dir.x, q.dir.z)) * (1 - Math.exp(-5 * dt)); a.face(Math.sin(q.ang) * RIGHT.x + Math.cos(q.ang) * RIGHT.z); }
      const l = llano(a.pos, h), cerca = h.y < .9 && !this.calma; let sube = 0;
      if (cerca && q.duerme) { if (l < ruido) sube = l < 1 ? 2.2 : 1.1; }
      else if (cerca) { const ve = l < K.vista.largo && Math.abs(angDiff(q.ang, Math.atan2(h.x - a.pos.x, h.z - a.pos.z))) < K.vista.angulo * Math.PI / 180 && !this.tapado(r, a.pos, h); if (ve) sube = (2.9 - 2 * l / K.vista.largo) * (despacio ? .6 : 1) * k; else if (l < ruido * .75) { sube = .9; if (q.ruta) { const m = V(h.x - a.pos.x, 0, h.z - a.pos.z); if (m.lengthSq() > .01 && q.sosp > .5) q.dir.copy(m.normalize()); } } }
      q.sosp = clamp(q.sosp + (sube || -.7) * dt); if (q.sosp >= 1) { q.alerta = .45; q.sosp = 1; a.squash(.85, 1.2); this.fx.star(a.top.addScaledVector(UP, .2), .7, 'luz', .3); this.ui.float(a.top, '!', '#ffe08a'); snd('encuentro', { gain: .7 }); }
    }
  },
  pintaEnemigo(q, dt, oculto) {
    if (q.cono) { q.cono.visible = !oculto && !q.act.off; q.cono.position.set(q.act.pos.x, .05, q.act.pos.z); q.cono.rotation.y = q.ang; q.cono.material.uniforms.uFlash.value = clamp(q.sosp * 1.2); } if (oculto || q.act.off) return;
    q.zz = (q.zz || 0) - dt; if (q.zz > 0) return; if (q.duerme && !q.alerta) { q.zz = q.sosp > .25 ? .5 : 1.5; this.ui.float(q.act.top, q.sosp > .25 ? '?' : 'z', q.sosp > .25 ? '#ffd45a' : '#b8c8f0'); } else if (!q.duerme && q.sosp > .3 && !q.alerta) { q.zz = .5; this.ui.float(q.act.top, '?', '#ffd45a'); }
  },
  // Golpe de farol a un rival. Si no te ha visto, cuenta como emboscada
  ataca(q) { const h = this.hero.position, a = q.act, detras = q.duerme || Math.abs(angDiff(q.ang, Math.atan2(h.x - a.pos.x, h.z - a.pos.z))) > 1.35, sorpresa = !q.alerta && q.sosp < .95 && detras; a.hit(1); this.fx.star(a.mid, 1.4, 'luz'); if (sorpresa) snd('critico'); return this.reta(q, sorpresa); },
  reta(q, sorpresa) { if (this.mode !== 'explore') return; this.hero.visible = true; this.intocable = 0; this.foe = this.tr = q.act; this.foeT = q.T; this.room.spec.tr = this.sala.tr = q.tr; this.visto(); return this.fight(sorpresa); },
  // Fin de un combate dentro de una zona: el vencido se va, los demás vuelven a lo suyo
  sigueZona() {
    const s = this.sala, h = this.hero.position; for (const a of [...this.actors]) if (a.trainer && !s.enemigos.some(q => q.act === a)) { this.fx.dust(a.pos, 14, 2); this.tween(.35, t => { a.dis = t; }).then(() => a.dispose()); } for (const q of s.enemigos) if (!s.grupo.includes(q) && q.cono) { q.cono.parent?.remove(q.cono); q.cono.geometry.dispose(); q.cono = null; } s.enemigos = s.grupo; for (const q of s.enemigos) { q.sosp = 0; q.alerta = 0; } this.aparta(null, false); this.foe = this.tr = null; this.foeT = this.foeT || null; this.calma = 2.2; this.posa(this.antes || h.clone()); this.antes = null; this.mode = 'explore';
  },

  // ---------- pescar
  // Lanzar la caña a p y tirar cuando pique. Devuelve si ha salido algo
  async lanza(p) {
    const h = this.hero.position, R = this.run; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; this.sinEtiquetas(); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); this.heroCast = 1; snd('fallo', { rate: 1.3 });
    const hilo = () => { const o = this.lampPos(); for (let n = 1; n < 8; n++) { const q = o.clone().lerp(p, n / 8); q.y += Math.sin(n / 8 * Math.PI) * .3; this.fx.p(q.x, q.y, q.z, { l: .06, s: 1, s2: 1, ramp: 'luz' }); } }; await this.tween(.35, hilo); this.heroCast = 0; this.ui.tip('Espera a que pique y pulsa <kbd>Espacio</kbd>'); this.fx.ring(p, .8, 'vinculo'); let pulsa = false, pronto = false; this.alPulsar = () => { pulsa = true; };
    const pasa = (dur, cada) => this.tween(dur, t => { hilo(); if (Math.random() < cada) this.fx.ring(V(p.x, 0, p.z), .4 + Math.random() * .4, 'vinculo', .5); }); let ido = 0; const espera = 1.2 + this.rnd() * 2; while (ido < espera && !pulsa) { await pasa(.15, .12); ido += .15; } pronto = pulsa;
    if (!pronto) { this.ui.float(p.clone().setY(1.2), '!', '#ffe08a'); snd('encuentro'); this.fx.burst(p, 26, 'vinculo', 2.4, { up: 2 }); for (let k = 0; k < 9 && !pulsa; k++) await pasa(.09, .5); } this.alPulsar = null; this.ui.tip(''); if (this.run !== R) return false; this.mode = 'explore';
    if (pronto || !pulsa) { this.no(pronto ? 'Has tirado demasiado pronto' : 'Se ha escapado'); return false; } this.fx.burst(p, 40, 'vinculo', 3.4, { up: 3 }); snd('recoger'); return true;
  },
  async pesca(s, r, u, i, j) {
    if (!this.don('cana')) return this.no('Aún no tienes caña'); const T = r.terreno, h = this.hero.position, d = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => AGUA.includes(T.t(i + a, j + b))); if (!d) return; const [x, z] = T.centro(i + d[0], j + d[1]);
    if (!await this.lanza(V(x, T.n(i + d[0], j + d[1]) * PISO - .2, z))) return; this.puntos.splice(this.puntos.indexOf(u), 1);
    // Un solo combate salvaje por zona: si ya ha habido uno, solo salen cosas
    if (!s.sinHierba && !s.sinSalvajes && this.rnd() < .65) {
      const clase = this.D.piso.captura.sitios.clases.find(c => c.forma === 'pesca'), L = this.grupoSitio(s, clase); await necesita(L.map(c => c.id)); this.vaciaSitios(); this.mata = null; this.foeT = L;
      this.foes = L.map((c, k) => { const f = this.spawnAct(c.id), l = k ? .7 : -.7; f.pos.set(h.x - d[0] * 2 + d[1] * l, 0, h.z - d[1] * 2 + d[0] * l); f.flash = 1; f.squash(.5, 1.6); return f; }); this.foe = this.foes[0]; this.tr = null; this.visto(); this.aparta(null, true); return this.fight(false);
    }
    this.gana(12, h); this.daBolas(1, h); this.item('tesoro', h);
  }
};
