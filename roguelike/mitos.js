// OJO, DESTRIPA: lo que pasa con los legendarios de las islas: las paredes con puntos, las pinturas, la que vuela, la isla que a veces está, las estrellas y el triángulo. Reglas y textos, en leyendas.js; las salas, en escenario/leyendas.js; la carrera, en diluvio.js.
// Entrar y salir de una sala oculta y la máquina de cápsulas son las de camara.js; el combate a la medida, el de santuarios.js; la que vuela usa lo de las errantes de parajes.js.
// Son métodos de Game (se añaden a su prototipo en game.js).
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import { enPuntos, alfabeto } from '../interfaz/cuaderno.js';
import * as sala from '../escenario/leyendas.js';
import { estrella as trozo } from '../escenario/peligros.js';
import { deUV, aUV } from '../escenario/santuarios.js';
import { easeOut } from '../nucleo/util.js';
import { LEYENDAS, PASIVAS, SALTOS, CHOQUE, ESCUCHA, nuevo, acabada, laOtra, seVe, abrePared, dosYDos, faltanEstrellas, dondeCae, ronda, ganchos, triangulo, recto, pisaLosa } from './leyendas.js';
import { snd, callaMusica } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const boton = (v, t, k) => `<button class="go" data-v="${v}" data-k="${k}"${k === 1 ? ' data-enter' : ''}>${t}</button>`;
const MURAL = { islote: 'mural_1', mural: 'mural_3' };

export const Mitos = {
  get mitos() { return this.run.leyendas ??= nuevo(); },
  hayLeyenda(id) { return !!this.aveDe(id); },
  // Lo que se recuerda de otras partidas
  haVisto(id) { return !!this.meta.leyendas?.includes(id); },
  apuntaVisto(id) { if (!this.haVisto(id)) { (this.meta.leyendas ||= []).push(id); this.save(); } },
  get nombreLeyenda() { return id => esc(this.D.criaturas[this.aveDe(id)]?.nombre ?? ''); },

  // ---------- lo que hay en cada sala de las islas
  leyendaEn(s, r) {
    const P = this.run.puntos[s.id] ||= []; for (let i = P.length - 1; i >= 0; i--) if (P[i].mito) P.splice(i, 1); const L = this.mitos, pon = q => P.push({ mito: true, fijo: true, ...q });
    if (r.signos) { if (s.lugar === 'puntos') pon(this.paredFondo(s, r)); else this.paredSello(s, r, pon); }
    if (r.piedra) pon({ p: r.piedra, y: 2, cerca: 2, lejos: 6, html: c => `${icon('ojo', '#c8e8f0', 2)}<b>Una piedra con puntos</b>${c ? '<span>tocarla</span>' : ''}`, go: () => this.leePared('alfabeto', alfabeto()) });
    if (r.mural) { const id = this.isla.aire ? 'mural_2' : MURAL[s.lugar]; if (id) pon({ p: r.mural, y: 2.6, cerca: 2.3, lejos: 7, html: c => `${icon('ojo', '#a8f0b8', 2)}<b>Una pintura muy vieja</b>${c ? '<span>mirarla</span>' : ''}`, go: () => this.leePared(id) }); }
    if (r.lente) pon(this.telescopio(s, r)); if (s.tipo === 'inicio' && r.muelle) this.rumbosRaros(r, pon); this.ponEstrella(s, r, pon); this.quietud = 0; if (this.pv.actual === s.id) this.puntos = P;
    if (L.cae && L.cae.planta === this.planta.id && L.cae.sala !== s.id && !L.cae.dicho) { L.cae.dicho = true; this.diceHeroe('He visto caer algo que brilla, no muy lejos', 3); }
  },
  async leePared(id, extra = '') {
    if (this.mode !== 'explore') return; const q = this.D.costa.cuaderno[id]; this.mode = 'choice'; snd('ui_confirmar', { rate: .6 }); await this.ui.modal(`<div class="lap" style="--c:#a8dce8"><h2>${esc(q.titulo)}</h2><p>${esc(q.texto)}</p>${q.puntos ? enPuntos(q.puntos) : ''}${extra}</div>${boton('ok', 'Seguir', 1)}`, 0, 'enc'); this.mode = 'explore'; this.anotaCuaderno(id);
  },
  async entraMito(leyenda, que, p = deUV(0, -3.6), S = [sala.salaLeyenda(leyenda, que, this.run.seed)]) { this.meteSalas(S); necesita([this.aveDe(leyenda)].filter(Boolean)); callaMusica(); await this.pasaA(S[0].id, p); },

  // ---------- las tres paredes
  paredFondo(s, r) {
    return { p: r.signos, y: 2.8, cerca: 2.3, lejos: 8, html: c => `${icon('ojo', '#8ae8ff', 2)}<b>Una pared con puntos</b>${c ? '<span>tocarla</span>' : ''}`, go: async () => {
      const L = this.mitos; await this.leePared('pared_fondo'); if (L.abierto || !abrePared(this.team.map(c => c.tipos))) return; L.abierto = true; this.mode = 'trans'; this.heroSpd = 0; this.sinEtiquetas(); const g = this.gfx; await this.wait(.5); snd('derrumbe_fuerte'); this.tween(3, t => { g.shake = .35 * (1 - t) + .05; }); for (let k = 0; k < 5; k++) { snd('sacudida', { gain: .7, rate: .6 + k * .05 }); this.fx.burst(r.signos.clone().setY(2), 30, 'agua', 4, { up: 1 }); this.fx.dust(this.hero.position, 16, 4); await this.wait(.5); }
      this.ui.banner('Ha temblado todo el mar', 'Lejos de aquí, tres puertas de piedra se han movido', 'agua', true); await this.wait(2); g.shake = 0; this.save(); this.mode = 'explore';
    } };
  },
  leyendaDe(s) { return s.lugar === 'camara' ? Object.keys(LEYENDAS).find(id => LEYENDAS[id].isla === this.planta.id) ?? null : null; },
  paredSello(s, r, pon) { const id = this.leyendaDe(s), Q = LEYENDAS[id]; if (!id) return; pon({ p: r.signos, y: 2.8, cerca: 2.3, lejos: 8, vale: () => !acabada(this.mitos, id), html: c => `${icon('ojo', Q.color, 2)}<b>Una pared con puntos</b>${c ? '<span>tocarla</span>' : ''}`, go: async () => { await this.leePared(Q.nota); const no = this.selloCerrado(id); if (no) this.diceHeroe(no, 3.5); } }); },
  selloCerrado(id) { const Q = LEYENDAS[id]; return !this.mitos.abierto ? 'Detrás está hueco, pero algo la cierra desde otro sitio' : Q.marea && Q.marea !== this.marea ? Q.marea === 'baja' ? 'La pared chorrea. Con el mar tan alto no cede' : 'La pared está seca y muda. Le falta el mar' : ''; },
  selloListo(s) { const id = s && !this.enCamara && this.leyendaDe(s); return id && this.hayLeyenda(id) && !acabada(this.mitos, id) && !this.selloCerrado(id) ? id : null; },
  // Un golpe de vara en p. Devuelve si aquí significaba algo
  golpeaLeyenda(p) {
    if (this.room?.golpea) return this.room.golpea(p); const id = this.isla && this.selloListo(this.sala), h = this.hero.position, r = this.room; if (!id) return false;
    if (id === 'piedra') { const d = h.clone().sub(r.signos.clone().setZ(r.signos.z - 1)); if (![d, h].some(d => dosYDos([d.x, d.z], [d.dot(RIGHT), -d.dot(BACK)]))) return false; this.abreSello(id); return true; }
    if (id === 'metal' && Math.hypot(h.x, h.z) < 1.25) { this.gfx.flash = .8; this.gfx.flashC = [1, 1, .85]; this.abreSello(id); return true; } return false;
  },
  leyendaTick(s, r, dt) {
    const c = this.mitos.cae; if (c?.m && c.sala === s.id) { c.m.rotation.y += dt * 1.6; c.m.position.y = .12 + Math.sin(this.time * 2) * .08; if (Math.random() < dt * 16) this.fx.p(c.p.x + (Math.random() - .5) * .6, .3, c.p.z + (Math.random() - .5) * .6, { vy: 1.3, l: 1, s: 4, s2: 1, ramp: 'luz', sw: 1 }); }
    if (r.signos && this.mode === 'explore' && this.selloListo(s) === 'escarcha') { if (this.heroSpd > .05 || this.dash || this.swing < .5) { this.quietud = 0; return; } const a = Math.floor(this.quietud); this.quietud += dt; if (Math.floor(this.quietud) > a && a >= 1) { snd('curar', { gain: .08 + a * .05, rate: .5 + a * .06 }); this.fx.ring(r.signos, 1 + a * .3, 'hielo', .9); } if (this.quietud > ESCUCHA) { this.quietud = 0; this.abreSello('escarcha'); } }
  },
  async abreSello(id) { const r = this.room, g = this.gfx; this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.sinEtiquetas(); snd('derrumbe_fuerte', { gain: .6 }); snd('puerta', { rate: .6, delay: .3 }); this.fx.dust(r.signos, 40, 4); this.fx.burst(r.signos.clone().setY(1.6), 60, LEYENDAS[id].rampa, 4, { up: 1 }); await this.tween(1.2, t => { g.shake = .3 * (1 - t); }); await this.entraMito(id, 'arena', deUV(0, -3.8)); },

  // ---------- el muelle: la isla que a veces está y la roca que humea
  seVeLaIsla() { const L = this.mitos; return !!L.vuela && this.cuantasGanadas >= 4 && !acabada(L, laOtra(L.vuela)) && this.hayLeyenda(laOtra(L.vuela)) && seVe(this.run.seed, this.run.giros || 0); },
  seVeElCrater() { return this.haVisto('cielo') && this.cuantasGanadas >= LEYENDAS.forastera.pide && !acabada(this.mitos, 'forastera') && this.hayLeyenda('forastera'); },
  rumbosRaros(r, pon) {
    const p = r.muelle, L = this.mitos, libre = d => [d, d.clone().negate()].map(q => p.clone().add(q)).find(q => r.free(q.x, q.z, .5)) ?? p.clone().add(d.clone().multiplyScalar(.5)), rema = (id, que, t) => async () => { if (this.mode !== 'explore') return; this.mode = 'choice'; const si = await this.ui.modal(`<h2>${t[0]}</h2><p>${t[1]}</p>${boton('si', 'Remar hasta allí', 1)}${boton('no', 'Quedarse en tierra', 2)}`); this.mode = 'explore'; if (si === 'si') return this.entraMito(id, que, deUV(0, -3.8)); };
    pon({ p: libre(BACK.clone().multiplyScalar(2.4)), y: 1.6, cerca: 1.5, lejos: 9, vale: () => this.seVeLaIsla(), html: c => `${icon('ojo', '#ffe0a0', 2)}<b>Hoy se ve una isla</b>${c ? '<span>no sale en la carta</span>' : ''}`, go: () => rema(laOtra(L.vuela), 'arena', ['Una isla que no sale en la carta', 'Está ahí, con su arena y sus palmeras. Cuando el mar se mueva, quién sabe.'])() });
    pon({ p: libre(RIGHT.clone().multiplyScalar(2.4)), y: 1.6, cerca: 1.5, lejos: 9, vale: () => this.seVeElCrater(), html: c => `${icon('ojo', '#ff9ac8', 2)}<b>Algo humea en el horizonte</b>${c ? '<span>cayó del cielo hace poco</span>' : ''}`, go: rema('forastera', 'triangulo', ['Un cráter en medio del mar', 'No estaba la última vez que pasaste por aquí. El agua hierve alrededor.']) });
  },
  // Tras hablar con quien vio la sombra
  async trasCharla(q) {
    const L = this.mitos; if (q.quien !== 'bajamar_vecina' || L.vuela || this.cuantasGanadas < LEYENDAS.roja.pide || !this.hayLeyenda('roja') || !this.hayLeyenda('azul')) return;
    const v = await this.ui.modal(`<h2>«Ayer pasó una sombra volando por encima del puerto»</h2><p>«Iba tan deprisa que dejó una raya en el agua. Yo juraría que tú también la viste. ¿De qué color era?»</p>${boton('roja', 'Roja', 1)}${boton('azul', 'Azul', 2)}`, 0, 'enc'); L.vuela = v === 'azul' ? 'azul' : 'roja'; const o = this.run.lugares; o.libres = true; (o.errantes ||= {})[this.aveDe(L.vuela)] = { vida: 1 }; this.save(); this.diceHeroe('Pues anda suelta por estas islas', 3);
  },

  // ---------- los trozos de estrella
  get hayNoche() { return this.fase?.id === 'noche'; },
  // Uno por noche y en islas distintas. Cae en una sala al aire libre de la isla en la que estás
  ponEstrella(s, r, pon) {
    const L = this.mitos, R = this.run, n = R.dia?.n ?? 0; if (L.cae && (L.cae.planta !== this.planta.id || !this.hayNoche)) L.cae = null;
    if (!L.cae && this.hayNoche && this.hayLeyenda('deseo') && this.cuantasGanadas >= LEYENDAS.deseo.pide && !acabada(L, 'deseo') && faltanEstrellas(L, this.haVisto('deseo')) && !L.estrellas.includes(this.planta.id) && L.apagada !== n && !this.isla.aire) {
      const ok = R.mapa.piso.salas.filter(q => !q.mapa && !q.oculta && !['inicio', 'jefe', 'secreta', 'tienda', 'hoguera'].includes(q.tipo) && !q.lugar && !R.mapa.piso.enlaces.some(e => (e.a === q.id || e.b === q.id) && e.marea)), ya = ok.filter(q => q.id !== s.id), id = dondeCae(R.seed, n, (ya.length ? ya : ok).map(q => q.id)); if (id) L.cae = { planta: this.planta.id, sala: id, n };
    }
    const c = L.cae; if (!c || c.sala !== s.id) return; const p = c.p = this.sitioEn(s, r, 311 + c.n, { entre: 2.4 }) ?? V(1.5, 0, 1.5); if (c.m) c.m.parent?.remove(c.m); c.m = trozo(r, p.x, p.z); c.l = this.luz(r, p.clone().setY(1.2), [1.5, 1.3, .6], 5, 1.6, 2);
    pon({ p, y: 1.8, cerca: 1.6, lejos: 12, vale: () => L.cae === c, html: k => `${icon('estrella', '#ffe89a', 2)}<b>Algo que brilla</b>${k ? '<span>recogerlo</span>' : ''}`, go: () => { if (this.mode !== 'explore' || L.cae !== c) return; L.estrellas.push(this.planta.id); this.apagaEstrella(); snd('reliquia'); this.fx.burst(p.clone().setY(1), 60, 'luz', 4, { up: 2 }); this.sinEtiquetas(); this.ui.banner('Un trozo de estrella', faltanEstrellas(L, this.haVisto('deseo')) ? 'Está templado. Le falta algo' : 'Tira de ti hacia alguna parte', 'hada', true); this.anotaCuaderno('estrella'); this.save(); } });
  },
  apagaEstrella() { const c = this.mitos.cae; if (!c) return; if (c.m) c.m.visible = false; if (c.l) c.l.base = 0; this.mitos.cae = null; },
  // Al mover el mar: se apaga lo que brillaba y cambia lo que se ve desde el muelle
  leyendaMarea() { this.run.giros = (this.run.giros || 0) + 1; if (this.mitos.cae) { this.mitos.apagada = this.run.dia?.n ?? 0; this.apagaEstrella(); this.diceHeroe('Lo que brillaba se ha apagado al moverse el mar', 3); } },

  // ---------- el telescopio y la sala de las estrellas
  telescopio(s, r) {
    const L = this.mitos, faltan = () => faltanEstrellas(L, this.haVisto('deseo')); return { p: r.lente, y: 3, cerca: 2.3, lejos: 8, html: c => `${icon('estrella', '#ffe89a', 2)}<b>El telescopio</b>${c ? `<span>${acabada(L, 'deseo') ? 'solo se ve el cielo' : faltan() ? 'mirar' : 'poner los trozos en el hueco'}</span>` : ''}`, go: async () => {
      if (this.mode !== 'explore') return; if (acabada(L, 'deseo') || faltan() || !this.hayLeyenda('deseo')) { const n = L.estrellas.length; this.mode = 'choice'; await this.ui.lee({ titulo: 'Un telescopio sin lente', texto: acabada(L, 'deseo') ? 'El hueco de la lente está vacío otra vez. Arriba solo hay estrellas.' : n ? `Donde va la lente hay un hueco con forma de estrella. Has encajado ${n === 1 ? 'un trozo' : n + ' trozos'} y se sujeta${n > 1 ? 'n' : ''} solo${n > 1 ? 's' : ''}, pero no está entera.` : 'Donde va la lente hay un hueco con forma de estrella, partido en tres. No se ve nada.' }, { color: '#ffe89a' }); this.mode = 'explore'; return; }
      this.mode = 'trans'; this.heroSpd = 0; this.sinEtiquetas(); const g = this.gfx, p = r.lente; callaMusica(); for (let k = 0; k < 3; k++) { snd('curar', { rate: .8 + k * .25 }); this.fx.ring(p, 1.5 + k, 'hada', .9); this.fx.burst(p.clone().setY(1.6), 24, 'luz', 2.4, { up: 2 }); await this.wait(.7); } snd('puerta', { rate: .5 }); this.ui.banner('La cúpula se abre', 'Y el cielo baja un escalón', 'hada', true); await this.tween(2.4, t => { g.shake = .06; g.flash = t * .6; g.flashC = [1, .95, .75]; for (let k = 0; k < 2; k++) this.fx.p(p.x + (Math.random() - .5) * 2, t * 5, p.z + (Math.random() - .5) * 2, { vy: 2, l: 1.2, s: 5, s2: 1, ramp: 'luz', sw: 1 }); }); g.shake = 0; await this.entraMito('deseo', 'estrellas', deUV(0, -4.8));
    } };
  },
  monta_estrellas(s, r) {
    const S = r.S = sala.estrellas(r, s), id = this.aveDe('deseo'), L = this.mitos; r.encuadre = [6.5, 7.5]; this.base = .8; let visto = false; this.run.puntos[s.id] = [];
    necesita([id]).then(() => { if (this.room !== r) return; const a = r.quien = this.spawnAct(id); a.pos.copy(S.quien); a.alza = 2.6; a.face(-1); a.dis = 1; });
    r.tick = dt => { if (Math.random() < dt * 14) this.fx.p((Math.random() - .5) * 14, -.5, (Math.random() - .5) * 14, { vy: .7, l: 3, s: 3, s2: 1, ramp: 'luz', sw: 2 }); const a = r.quien; if (a && !visto) a.alza = 2.6 + Math.sin(this.time * 1.5) * .15; if (a && !visto && this.mode === 'explore' && lejos(this.hero.position, S.quien) < 5.2) { visto = true; this.unaVez(s, r, a, L); } };
  },
  // Sin combate. Una sola bola, y da igual cuál
  async unaVez(s, r, a, L) {
    const g = this.gfx, h = this.hero.position, D = this.D.criaturas[a.id], R = this.run, t0 = g.target.clone(), t1 = a.pos.clone().lerp(h, .45).setY(1.4), K = this.D.piso.leyendas; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; this.apuntaVisto('deseo'); this.hero.rotation.y = Math.atan2(a.pos.x - h.x, a.pos.z - h.z); snd('reliquia', { gain: .5, rate: .7 });
    await this.tween(3, t => { a.dis = Math.max(0, 1 - t * 1.3); a.alza = 2.6 - 1.7 * easeOut(t); g.target.lerpVectors(t0, t1, easeOut(t)); this.fx.p(a.pos.x + Math.cos(t * 20) * (1.6 - t), a.alza + 1, a.pos.z + Math.sin(t * 20) * (1.6 - t), { l: .9, s: 5, s2: 1, ramp: 'hada' }); }); this.ui.banner(esc(D.nombre), 'Duerme mil años y se despierta siete noches', 'hada', true); await this.wait(2.2);
    const bolas = Object.entries(R.bolas ?? {}).filter(q => q[1] > 0).map(q => q[0]), bola = bolas.at(-1) ?? this.D.bolas[0].id; await this.ui.modal(`<h2>Te mira sin miedo</h2><p>No quiere pelear. Solo tienes un intento, y ninguna bola es mejor que otra.</p>${boton('ok', 'Lanzar una bola', 1)}`, 0, 'enc'); this.mode = 'trans';
    const m = this.bolaMesh(bola), p0 = this.lampPos(), T = a.pos.clone().setY(a.alza + .9), si = this.rnd() < K.atrapa; g.scene.add(m); snd('capturar'); this.heroCast = 1; await this.tween(.7, t => { m.position.lerpVectors(p0, T, t); m.position.y += Math.sin(t * Math.PI) * 1.8; m.rotation.z = -t * 12; this.fx.p(m.position.x, m.position.y, m.position.z, { l: .5, s: 5, s2: 1, ramp: 'vinculo' }); }); this.heroCast = 0; this.fx.star(T, 1.8, 'hada'); snd('atrapa'); await this.tween(.5, t => { a.dis = t; m.position.y = T.y; }); a.vis = false; await this.tween(.3, t => { m.position.y = T.y + (.35 - T.y) * t * t; }); m.rotation.z = 0; this.fx.dust(m.position.clone().setY(0), 10, 1.4);
    const veces = si ? 3 : 1 + Math.floor(this.rnd() * 2.9); for (let k = 0; k < veces; k++) { await this.wait(.9); snd('sacudida', { rate: .9 + k * .12 }); await this.tween(.35, t => { m.rotation.z = Math.sin(t * Math.PI * 3) * (1 - t) * .6; }); this.fx.ring(m.position.clone().setY(0), 1 + k * .4, 'hada', .5); } await this.wait(1);
    const quita = () => { g.scene.remove(m); m.children[0].geometry.dispose(); m.children[0].material.dispose(); };
    if (si) {
      L.hechos.push('deseo'); this.abreLegendario(a.id); snd('juramento'); g.flash = .7; g.flashC = [1, .95, .7]; this.fx.burst(m.position.clone().setY(1), 120, 'luz', 6, { up: 3 }); this.ui.banner(esc(D.nombre), 'Se queda contigo', 'hada', true); await this.wait(2); quita(); a.dispose(); r.quien = null; const nivel = Math.max(...this.team.map(t => t.nivel)), c = this.mk(a.id, nivel, this.M.tirarGenes(K.ivs, false)); this.mode = 'choice'; await this.join(c); this.followers();
    } else {
      L.perdidos.push('deseo'); snd('captura_mal'); this.fx.burst(m.position.clone().setY(.6), 50, 'hada', 4, { up: 2 }); quita(); a.vis = true; await this.tween(.4, t => { a.dis = 1 - t; }); await this.wait(.8); a.squash(.85, 1.2); this.ui.banner(esc(D.nombre), 'Te sonríe y cierra los ojos', 'hada', true); await this.tween(3, t => { a.alza = .9 + t * t * 8; a.dis = Math.max(0, t * 1.5 - .5); this.fx.p(a.pos.x + (Math.random() - .5), a.alza + .5, a.pos.z + (Math.random() - .5), { vy: -.6, l: 1.4, s: 4, s2: 1, ramp: 'luz' }); }); a.dispose(); r.quien = null; await this.wait(.6);
    }
    L.estrellas = []; await this.dejaCamara(); this.ui.hud(); this.mode = 'choice'; await this.ui.modal(si ? `<h2>${esc(D.nombre)} viaja contigo</h2><p>La cúpula se cierra sin hacer ruido. En tu mochila algo respira muy despacio.</p>${boton('ok', 'Seguir', 1)}` : `<h2>La cúpula se ha cerrado</h2><p>En esta partida no volverá. Pero ya sabes dónde duerme: la próxima vez bastará con un trozo de estrella.</p>${boton('ok', 'Seguir', 1)}`, 0, 'enc'); this.save(); this.open();
  },

  // ---------- el cráter: el triángulo se aparta, y solo se deja alcanzar si vas derecho
  monta_triangulo(s, r) {
    const S = r.S = sala.crater(r, s), T = triangulo(this.run.seed), h = this.hero.position; r.encuadre = [6.6, 7]; this.base = .9; let n = 0, andado = 0, va = null, de = aUV(deUV(0, -3.8)), ult = h.clone(), fin = false; S.ponTri(...T[0]); r.e = () => ({ n, T }); this.run.puntos[s.id] = [this.cuerdaLugar(s, S)];
    r.tick = dt => {
      if (!fin) S.tri.rotation.y += dt * .4; if (va) { va.t = Math.min(1, va.t + dt * 2.4); const k = easeOut(va.t); S.ponTri(va.a[0] + (va.b[0] - va.a[0]) * k, va.a[1] + (va.b[1] - va.a[1]) * k); if (va.t === 1) { va = null; S.brilla.visible = false; } } if (fin || this.mode !== 'explore') { ult.copy(h); return; }
      andado += lejos(h, ult); ult.copy(h); const q = T[n], aqui = aUV(h); if (va || Math.hypot(aqui[0] - q[0], aqui[1] - q[1]) > 1.35) return; const d = Math.hypot(q[0] - de[0], q[1] - de[1]) - 1.35, bien = recto(andado, d); this.anotaCuaderno('triangulo'); andado = 0; de = aqui;
      if (!bien) { snd('ui_error', { rate: .7 }); this.diceHeroe(n > 1 ? 'Ha vuelto a empezar. No le gusta que dé rodeos' : 'Se ha apartado', 2.6); n = 0; if (Math.hypot(T[0][0] - aqui[0], T[0][1] - aqui[1]) < 1.5) n = 1; } else n++;
      if (n === SALTOS) { fin = true; return this.rompeTriangulo(s, r, S); } S.brilla.visible = true; snd('ui_confirmar', { rate: .6 + n * .08 }); this.fx.ring(deUV(...q), 1.4, 'psiquico', .6); va = { a: q, b: T[n], t: 0 };
    };
  },
  async rompeTriangulo(s, r, S) { const g = this.gfx, p = S.tri.getWorldPosition(V(0, 0, 0)).clone(); this.mode = 'trans'; this.heroSpd = 0; S.brilla.visible = true; snd('jefe_carga'); await this.tween(1.8, t => { S.tri.rotation.y += .1 + t * .5; g.shake = t * .25; this.fx.burst(this.hero.position.clone().setY(1), 2, 'psiquico', 3); }); snd('derrumbe_fuerte'); g.flash = 1; g.flashC = [1, .6, .85]; S.tri.visible = false; this.meteMas(sala.salaLeyenda('forastera', 'arena', this.run.seed)); await this.pasaA('origen_ley_arena_forastera0', deUV(0, -3.8), [1, .6, .85]); return p; },
  // Una sala oculta más sin perder por dónde se vuelve
  meteMas(...S) { const v = this.vuelta; this.meteSalas(S); this.vuelta = v; },

  // ---------- la torre hundida
  monta_losas(s, r) {
    const S = r.S = sala.torreLosas(r, s, this.run.seed), h = this.hero.position; r.encuadre = [6.4, 7.6]; this.base = .95; const pisadas = new Set(); let en = null, fin = false; r.e = () => ({ S, pisadas }); if (s.n === 0) this.run.puntos[s.id] = []; else this.run.puntos[s.id] = [];
    const nuevoIntento = () => { pisadas.clear(); en = null; S.pon(pisadas); }; r.inicio = S.inicio; this.run.puntos[s.id].push(this.cruce(S.sube, () => fin && r.subible, () => this.pasaA(s.n < 2 ? `origen_ley_losas_cielo${s.n + 1}` : 'origen_ley_arena_cielo0', null, [.8, 1, .85])));
    r.tick = dt => {
      S.tick(dt); if (Math.random() < dt * 20) this.fx.p((Math.random() - .5) * 14, 4, (Math.random() - .5) * 14, { vx: 3 * RIGHT.x, vz: 3 * RIGHT.z, vy: -3, l: 1.2, s: 3, s2: 1, ramp: 'agua' }); if (fin || this.mode !== 'explore') return; const [u, v] = aUV(h); let q = null; for (const [k, l] of S.losas) if (Math.abs(u - l.u) < .6 && Math.abs(v - l.v) < .6) q = k; if (q === null || q === en) return; en = q; const x = pisaLosa(S.P, pisadas, q);
      if (x === 'rota') { S.pon(pisadas, q); snd('derrumbe', { gain: .7 }); this.fx.dust(h, 20, 2.4); this.mode = 'trans'; const l = S.losas.get(q); return this.tween(.4, t => { h.y = -3 * t * t; }).then(() => { h.y = 0; return this.otraVez(S.inicio, l ? 'Cada losa aguanta una pisada' : '', nuevoIntento); }); }
      S.pon(pisadas); snd('muro', { gain: .4, rate: 1 + pisadas.size * .03 }); this.fx.dust(h, 6, 1); if (x !== 'abre') return; fin = true; snd('puerta'); this.gfx.shake = .2; this.diceHeroe(s.n < 2 ? 'Ha bajado una escalera' : 'Arriba no se oye nada. Ni el viento', 2.4); S.abierta = true; this.wait(1).then(() => { r.subible = true; });
    };
  },

  // El truco que lleva directo a cada uno (trucos.js)
  trucoLeyenda(id) {
    const L = this.mitos; for (const k of ['hechos', 'perdidos']) L[k] = L[k].filter(q => q !== id); if (id === 'tierra' || id === 'mar') { this.run.carrera = { ayudas: 0 }; return this.empiezaDiluvio(id === 'mar' ? 'origen_ley_brecha_0' : undefined); }
    if (id === 'cielo') { this.meteSalas([...[0, 1, 2].map(n => sala.salaLeyenda('cielo', 'losas', this.run.seed, n)), sala.salaLeyenda('cielo', 'arena', this.run.seed)]); callaMusica(); return this.pasaA('origen_ley_losas_cielo0', null); }
    return this.entraMito(id, { deseo: 'estrellas', forastera: 'triangulo' }[id] ?? 'arena', deUV(0, id === 'deseo' ? -4.8 : -3.8));
  },

  // ---------- el encuentro
  monta_leyenda(s, r) { this.base = 1; this['monta_' + s.que](s, r); },
  monta_arena(s, r) {
    const id = s.leyenda, S = r.S = sala.arena(r, s, id), ra = LEYENDAS[id].rampa, bicho = this.aveDe(id); this.run.puntos[s.id] = []; let empieza = false; const mar = id === 'mar', lluvia = () => { if (Math.random() < .5) this.fx.p((Math.random() - .5) * 16, 6, (Math.random() - .5) * 16, { vy: -9, l: .7, s: 3, s2: 2, ramp: 'agua' }); };
    r.tick = dt => { if (mar) lluvia(); if (Math.random() < dt * 12) this.fx.p((Math.random() - .5) * 13, .2, (Math.random() - .5) * 13, { vy: 1, l: 2.4, s: 3, s2: 1, ramp: ra, sw: 2 }); if (!empieza && this.mode === 'explore' && r.quien) { empieza = true; this.presentaLeyenda(s, r, S); } };
    necesita([bicho]).then(() => { if (this.room !== r) return; const a = r.quien = this.spawnAct(bicho); a.pos.copy(S.ave); a.alza = 3.4; a.face(-1); if (a.big) a.agranda(.8); this.aparece(a); });
  },
  async presentaLeyenda(s, r, S) {
    const id = s.leyenda, Q = LEYENDAS[id], a = r.quien, g = this.gfx, D = this.D.criaturas[a.id]; this.apuntaVisto(id); this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; s.paso = 3; const suyo = this.equipoAve(id), t0 = g.target.clone(), t1 = deUV(0, .8, .6); this.posa(deUV(-3.2, -1.2)); this.hero.rotation.y = Math.atan2(RIGHT.x, RIGHT.z); snd('jefe_carga', { gain: .5 });
    this.ui.banner(esc(D.nombre), Q.entrada, D.tipos[0], true); await this.tween(1.5, t => { g.target.lerpVectors(t0, t1, easeOut(t)); a.alza = 3.4 + (S.alto - 3.4) * easeOut(t); if (Math.random() < .6) this.fx.burst(a.mid, 2, Q.rampa, 2); }); a.squash(1.3, .7); snd('derrumbe_fuerte', { gain: .5 }); g.shake = .35; g.flash = .5; g.flashC = [1, 1, .9]; this.fx.ring(a.pos, 3, Q.rampa); this.fx.dust(a.pos, 30, 4);
    this.foeT = await suyo; await this.wait(.9); this.entraEnCombate(r, a); return this.fight(false);
  },
  // Antes de cada ronda (lo llama combate/battle.js): lo que cambia a media pelea
  async rondaCombate(b) {
    const id = this.sala?.leyenda, c = this.foeT?.[0], u = b.F.find(q => q.c === c); if (!id || !u) return; const E = b.mito ||= {}, q = ronda(id, b.round, c.vida / c.vidaMax, E); if (!q) return; const Q = LEYENDAS[id], uno = ganchos(id, [...Q.rasgos ?? [], ...q.rasgos]); c.mods = { ...c.mods, 'entrenador.pasivas': uno }; const campo = k => { const m = this.D.islas.climas; for (const x of Object.values(m)) b.field[x] = 0; if (k) this.M.estados.ponCampo(b.field, m[k], c, 3); this.ui.refresh(b); };
    if (q.campo !== undefined) campo(q.campo);
    if (id === 'metal') { if (q.cubre) { snd('muro'); this.fx.ring(u.act.pos, 2.4, 'acero', .8); u.act.squash(1.2, .8); this.ui.banner(esc(c.nombre), 'Se ha cerrado. Este turno apenas le haces daño', 'acero'); await this.wait(.7); } else if (q.avisa) { this.ui.float(u.act.top, 'Se está cerrando…', '#c8d4e4'); await this.wait(.4); } }
    if (id === 'forastera' && q.cambia) { snd('cambio', { rate: .7 }); this.fx.burst(u.act.mid, 50, 'psiquico', 4); u.act.squash(.6, 1.5); this.ui.banner(esc(c.nombre), { ataque: 'Se afila: pega más y aguanta menos', defensa: 'Se cierra: aguanta más y pega menos', velocidad: 'Se estira: ahora es muy rápida' }[q.forma], 'psiquico'); await this.wait(.8); }
    if (id !== 'tierra' && id !== 'mar') return; E.choque = q.choque; const otra = id === 'tierra' ? 'mar' : 'tierra', O = LEYENDAS[otra];
    if (q.fase !== E.fase) { E.fase = q.fase; if (q.fase > 1) { snd('jefe_carga'); this.gfx.shake = .3; this.ui.banner(q.fase === 2 ? this.nombreLeyenda(otra) : esc(c.nombre), q.fase === 2 ? 'No se ha ido. Se mete en la pelea' : 'Último aliento: pega más fuerte y ya no se protege', O.rampa, true); await this.wait(1.4); } }
    if (q.avisa) { this.ui.float(b.center.clone().setY(3), `${otra === 'mar' ? 'El mar se está levantando' : 'El suelo se está abriendo'}…`, O.color); snd('sacudida', { gain: .5 }); await this.wait(.6); }
    if (q.golpea) { this.ui.banner(this.nombreLeyenda(otra), otra === 'mar' ? 'Una ola barre todo el campo' : 'El suelo revienta bajo todo el campo', O.rampa); snd(otra === 'mar' ? 'huida' : 'derrumbe_fuerte', { rate: .7 }); this.gfx.shake = .5; this.gfx.flash = .5; this.gfx.flashC = otra === 'mar' ? [.4, .7, 1] : [1, .5, .2]; for (const x of b.all) { const n = Math.min(x.c.vida - 1, Math.round(x.c.vidaMax * CHOQUE)); this.fx.burst(x.act.mid, 40, O.rampa, 4, { up: 2 }); x.act.flash = 1; if (n > 0) { x.c.vida -= n; this.ui.float(x.act.top, `−${n}`, O.color); } } this.ui.refresh(b); await this.wait(.9); }
  },

  // ---------- cómo acaba
  async premiaLeyenda() {
    const s = this.sala, r = this.room, id = s.leyenda, K = this.D.piso.leyendas, W = K.salas[id], Q = LEYENDAS[id], L = this.mitos, g = this.gfx, h = this.hero.position, S = r.S, bicho = this.aveDe(id), D = this.D.criaturas[bicho], p = S.ave.clone(); this.mode = 'trans'; this.heroSpd = 0; if (!L.hechos.includes(id)) L.hechos.push(id); const estrena = this.abreLegendario(bicho);
    const a = this.spawnAct(bicho); a.pos.copy(p); a.alza = S.alto; if (a.big) a.agranda(.8); a.face(-1); this.aparece(a); const t0 = g.target.clone(), m = p.clone().lerp(h, .4).setY(1.4); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a.squash(1.2, .85); this.ui.banner(esc(D.nombre), 'Reconoce tu fuerza', D.tipos[0], true); await this.wait(1.6);
    this.ui.banner(esc(D.nombre), Q.salida, D.tipos[0], true); snd('huida', { rate: .8 }); snd('reliquia', { gain: .6 }); const y0 = a.alza, baja = ['tierra', 'mar', 'piedra', 'escarcha', 'metal'].includes(id); await this.tween(2, t => { a.alza = baja ? y0 - t * t * 1.5 : y0 + t * t * 9; a.dis = Math.max(0, t * 1.8 - .8); this.fx.burst(a.mid, 2, Q.rampa, 2, { l: 1.1 }); }); a.dispose();
    await this.maquina({ menos: W.numero, pasiva: () => ({ id: Q.pasiva, ...PASIVAS[Q.pasiva] }), ivs: K.ivs, extra: K.extra, prefiere: i => this.D.criaturas[i].tipos.some(t => W.tipos.includes(t)) ? K.preferencia : 1 });
    await this.dejaCamara(); this.ui.hud(); if (estrena) { this.mode = 'choice'; snd('mejora'); await this.ui.modal(`<h2>Has desbloqueado a ${esc(D.nombre)}</h2><div class="nace">${this.ui.dibujo(bicho)}</div><p>Desde ahora puede salir en las máquinas de cápsulas y, con muchísima suerte, en la hierba alta. En esta partida y en todas las que vengan.</p>${boton('ok', 'Seguir', 1)}`); } if (['tierra', 'mar', 'cielo'].includes(id)) await this.acabaDiluvio(id, true); this.save(); this.open();
  },
  async caeLeyenda() {
    const id = this.sala.leyenda, n = this.nombreLeyenda(id), L = this.mitos, gran = ['tierra', 'mar', 'cielo'].includes(id); if (!L.perdidos.includes(id)) L.perdidos.push(id); this.mode = 'trans'; this.gfx.sat = .3; await this.wait(.6); this.ui.banner(`${n} ha podido contigo`, 'Se marcha sin mirar atrás', LEYENDAS[id].rampa, true); await this.wait(1.4); this.reponVivas(this.D.piso.aves.combate.derrota); this.clearActors(); this.foeT = this.nuevas = null; this.antes = null; this.lampMul = 1; this.gfx.dim = this.base = 1; this.followers(); await this.dejaCamara(); this.gfx.sat = 1.08; this.mode = 'choice';
    await this.ui.modal(`<h2>Despiertas con arena en la boca</h2><p>${gran ? `${n} ha vuelto a dormirse sin que nadie le gane. La tormenta afloja sola.` : `${n} ya no está.`} En esta partida no volverá; en la próxima, quién sabe.</p>${boton('ok', 'Seguir', 1)}`); if (gran) await this.acabaDiluvio(id, false); this.ui.hud(); this.save(); this.open();
  }
};
