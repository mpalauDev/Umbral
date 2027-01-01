// OJO, DESTRIPA: lo que pasa en la misión secreta de los ocho gimnasios. Reglas y textos, en origen.js; las salas y sus muebles, en escenario/camara.js; las cápsulas, en interfaz/capsulas.js.
// Son métodos de Game (se añaden a su prototipo en game.js). Las salas no son del piso: se añaden al entrar y se quitan al salir, así que ni el mapa ni la cuenta de salas las conocen.
import { enPie } from './caidas.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import { escenaCapsulas } from '../interfaz/capsulas.js';
import { antesala, archivo, espejo, esferas, grieta, salas } from '../escenario/camara.js';
import { rng, easeOut } from '../nucleo/util.js';
import { dentro } from './zonas.js';
import { MARCAS, NOTAS, ARCHIVO, nuevo, toca, salasDe, pisa, movimientos, premios, sorteaPremio, sorteaPasiva, pasivaDe, ganchosOrigen } from './origen.js';
import { SALAS, nuevo as nuevoAves, tocan, ganchosAves } from './aves.js';
import { LUGARES, ganchosLugares } from './lugares.js';
import { ganchosLeyendas } from './leyendas.js';
import { snd, callaMusica, vuelveMusica } from '../audio/audio.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const V = (x, y, z) => new THREE.Vector3(x, y, z), lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), tactil = () => matchMedia('(pointer:coarse)').matches;
const RISA = ['¡Ji, ji!', '¿Otra vez?', '¡Ji, ji, ji!'], SOMBRA = [.1, .07, .2];

export const Camara = {
  // Quien guarda la cámara: la criatura con el número de piso.origen. null si no la hay
  get guardiana() { const n = this.D.piso.origen?.numero; return Object.keys(this.D.criaturas).find(i => this.D.criaturas[i].num === n && !this.D.criaturas[i].formaDe) ?? null; },
  // Un legendario se desbloquea al capturarlo. Lo que los desbloquee de otra forma apunta aquí su especie raíz: meta.legendarios
  legendarioAbierto(id) { return this.tengo(id) || !!this.meta.legendarios?.includes(this.prog.base(id)); },
  // Desbloquea para siempre a una legendaria: podrá salir en las máquinas de cápsulas y en la hierba. Devuelve si no lo estaba
  abreLegendario(id) { const b = this.prog.base(id), antes = this.legendarioAbierto(id); if (!this.meta.legendarios?.includes(b)) { (this.meta.legendarios ||= []).push(b); this.save(); } return !antes; },
  // Las que pueden salir en la hierba, y si en este encuentro toca una. Casi nunca: piso.legendarios.salvaje
  get legendariasAbiertas() { const K = new Set(this.D.piso.legendarios?.numeros), C = this.D.criaturas; return Object.keys(C).filter(i => K.has(C[i].num) && C[i].rareza !== 'jefe' && !C[i].formaDe && !C[i].varianteDe && dentro(this.censo[i], this.planta) && this.legendarioAbierto(i)); },
  legendariaSalvaje() { if (!(this.rnd() < (this.D.piso.legendarios?.salvaje ?? 0))) return null; const L = this.legendariasAbiertas; return L.length ? L[Math.floor(this.rnd() * L.length)] : null; },
  get enCamara() { return !!this.sala?.oculta; },
  ganchosOrigen() { const G = ganchosOrigen(this.run?.origen); for (const Q of [ganchosAves(this.run?.aves), ganchosLugares(this.run?.lugares), ganchosLeyendas(this.run?.leyendas)]) for (const [h, L] of Object.entries(Q)) G[h] = [...G[h] ?? [], ...L]; return G; },

  // ---------- la grieta
  // Al generar la planta: qué hay escondido (lo de los azulejos y las salas de las aves) y en qué salas puede estar cada grieta. Empiezan a buscar sitio en salas distintas
  ponOrigen(piso) {
    const R = this.run, K = this.D.piso.origen; R.origen ??= nuevo(rng(R.seed + 151)); const casa = this.enPrimera, que = casa && this.guardiana && toca(K, R.origen, this.recorrido.i, !!this.lider);
    R.aves ??= nuevoAves(); const Q = [...que ? [{ que }] : [], ...(casa ? tocan(this.D.piso.aves, R.aves, this.recorrido.i, !!this.lider).filter(id => this.aveDe(id)).map(ave => ({ que: 'ave', ave })) : []), ...this.lugaresAqui()], L = Q.length ? salasDe(K, piso, rng(R.seed + R.planta * 389 + 5)) : []; for (const s of piso.salas) if (L.includes(s.id)) s.grieta = true;
    piso.grietas = Q.map((q, i) => ({ ...q, salas: L.map((_, k) => L[(k + i) % L.length]), en: null, t: 0, paso: 0, polvo: 1 }));
  },
  // Al entrar en una sala. Si en la primera de la lista no hay muro libre, o ya hay otra grieta, pasa a la siguiente
  ponGrieta(s, r) {
    const G = this.run.mapa?.piso.grietas ?? [], w = r.reserva, o = this.run.origen; let libre = !!w && !G.some(q => q.en === s.id), q = null; for (const c of G) if (!c.en && c.salas[0] === s.id) { if (c.lugar && !LUGARES[c.lugar].oculto) { if (!this.ponPortal(c, s, r)) c.salas.shift(); } else if (libre) { q = c; libre = false; } else c.salas.shift(); } if (!q) return;
    q.en = s.id; q.p = w.p; q.marca = q.que === 'marca' ? MARCAS[o.orden[o.n]] : null; q.g = grieta(r, w, q.marca);
  },
  get grietaAqui() { return this.run?.mapa?.piso.grietas?.find(q => !q.hecha && !q.portal && q.en === this.pv?.actual) ?? null; },
  // Cómo suenan los pasos: junto a una grieta, a hueco
  suenaPaso() { const q = this.grietaAqui; return q && lejos(q.p, this.hero.position) < 2.6 ? { gain: .75, rate: .55 } : { gain: .4 }; },
  // Se llama en cada fotograma: quedarse quieto delante hace ceder el muro
  pasaOrigen(dt) {
    if (this.enCamara && (this.sala.paso < 3 || this.room.quien)) for (const a of this.allies) a.vis = false; // tus criaturas no salen hasta que hay que pelear
    const q = this.grietaAqui; if (!q || this.mode !== 'explore' || this.battle || this.pv.dentroDe) return; const d = lejos(q.p, this.hero.position), K = this.D.piso.origen, muro = q.g.g.position, quieto = q.abierta ? .6 : K.quieto; if (q.sale) { q.sale = d < 2.2; return; } // recién salido: hay que apartarse para volver a entrar
    if (q.ave && d < 7 && (q.polvo -= dt) < 0) { q.polvo = .12 + Math.random() * .25; const S = SALAS[q.ave], f = q.ave === 'hielo' ? { vy: -.5, g: -.4, l: 1.5, s: 3, s2: 1, sw: 1 } : q.ave === 'rayo' ? { vy: (Math.random() - .3) * 2, g: -3, l: .35, s: 3, s2: 1 } : { vy: .9, l: 1.2, s: 3, s2: 1, sw: 2 }, n = q.p.clone().sub(muro).setY(0).normalize(); for (let i = 0; i < (q.ave === 'rayo' ? 3 : 1); i++) this.fx.p(muro.x + (Math.random() - .5) * .4, .5 + Math.random() * 1.2, muro.z + (Math.random() - .5) * .4, { vx: n.x * (.3 + Math.random() * .5), vz: n.z * (.3 + Math.random() * .5), ramp: S.rampa, ...f }); if (d < 4.5 && !q.dicho) { q.dicho = true; this.diceHeroe(S.pista, 3); } }
    if (!q.ave && d < 7 && (q.polvo -= dt) < 0) { q.polvo = 3 + Math.random() * 4; for (let i = 0; i < 7; i++) this.fx.p(muro.x + (Math.random() - .5) * .5, 1.2 + Math.random() * .7, muro.z + (Math.random() - .5) * .5, { vy: -.4, g: -2.5, l: .8, s: 2, s2: 1, ramp: 'polvo', add: 0, floor: 0 }); }
    if (q.lugar && d < 4.5 && !q.dicho) { q.dicho = true; this.diceHeroe(LUGARES[q.lugar].pista, 3); }
    if (d < 1.5 && this.heroSpd < .05 && !q.abierta) { const no = this.grietaCerrada(q); if (no) { if (!(this.time - q.queja < 6)) { q.queja = this.time; this.diceHeroe(no, 4); } return; } }
    if (d > 1.5 || this.heroSpd > .05 || this.dash) { q.t = Math.max(0, q.t - dt * 2); q.paso = Math.floor(q.t / (quieto / 4)); return; } q.t += dt;
    const n = Math.floor(q.t / (quieto / 4)); if (n > q.paso) { q.paso = n; snd('golpe', { gain: .18 + n * .1, rate: .6 }); this.gfx.shake = .04 * n; this.fx.dust(muro.clone().setY(0), 5 + n * 3, 1.4); } if (q.t >= quieto) this.abreGrieta(q);
  },
  // Un golpe de vara en p. Devuelve si le ha dado
  golpeaGrieta(p) { const q = this.grietaAqui; if (!q || Math.min(lejos(q.p, p), lejos(q.g.g.position, p)) > 1.25) return false; const no = this.grietaCerrada(q); if (no) { this.diceHeroe(no, 4); return true; } this.abreGrieta(q); return true; },
  async abreGrieta(q) {
    const o = this.run.origen, g = q.g.g.position; q.hecha = q.abierta = true; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; this.sinEtiquetas(); snd('golpe', { rate: .7 }); snd('muro', { delay: .12 }); this.gfx.shake = .3; await this.wait(.25); q.g.abre();
    this.fx.burst(g.clone().setY(1.2), 50, 'piedra', 3.4, { up: 1, l: .9, x: { add: 0 } }); this.fx.dust(g.clone().setY(0), 26, 2.6); await this.wait(.7); if (q.ave) return this.entraAve(q.ave, q); if (q.lugar) return this.entraLugar(q.lugar, q); if (q.que === 'sombra') return this.entraSombra(q); if (q.que === 'camara') return this.entraCamara(q);
    o.n++; this.mode = 'choice'; snd('curar', { gain: .5, rate: .7 }); await this.leeAzulejo(q.marca, o.n); this.mode = 'explore';
  },
  leeAzulejo(m, n) {
    const L = this.run.origen.orden.map((k, i) => icon(i < n ? MARCAS[k].icono : 'duda', i < n ? MARCAS[k].color : '#5a4c74', i === n - 1 ? 4 : 2)).join(' ');
    return this.ui.modal(`<div class="lap" style="--c:${m.color}"><p>${L}</p><h2>Detrás del muro hay un azulejo</h2><p>Lleva grabada ${m.nombre}. Al dorso, alguien escribió:</p><p><i>«${NOTAS[n - 1]}»</i></p>${n === MARCAS.length ? '<p>No hay más azulejos como este.</p>' : ''}</div><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, 0, 'enc');
  },

  // ---------- entrar, pasar de una sala a otra y salir
  // q: la grieta por la que se entra, para volver por ella. Sin ella se entra con el truco
  meteSalas(S, q = null) { const m = this.run.mapa; this.vuelta = { id: this.pv.actual, p: this.hero.position.clone(), q }; for (const s of S) { m.piso.salas.push(s); this.pv.sala[s.id] = { s, room: null, dis: 1, muro: 0 }; } },
  async entraCamara(q) {
    const S = salas(this.run.seed); this.meteSalas(S, q);
    necesita([this.guardiana]); callaMusica(); await this.pasaA(S[0].id, V(-2.8, 0, 2.6));
  },
  async pasaA(id, p, tono = null) {
    const g = this.gfx, h = this.hero.position; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; this.sinEtiquetas(); this.ui.tip(''); snd('escaleras', { rate: .8 }); if (tono) { g.flash = .8; g.flashC = tono; } g.wipeAt = h.clone().setY(1); await this.tween(.4, t => { g.wipe = 1 - t; });
    this.room.alSalir?.(); this.pv.viajar(id, true); this.posa((p ?? this.room.inicio ?? V(0, 0, 0)).clone()); for (const a of this.allies) { a.vis = !this.enCamara; this.pv.mover(a.pos, .35); } this.hero.rotation.y = -Math.PI * .75; g.target.copy(h).addScaledVector(BACK, 1.3); if (this.room.encuadre) this.encuadra(g.target); if (this.mini) this.mini.cam = null; await this.wait(.15); await this.abreTelon(); this.mode = 'explore';
  },
  // Vuelve a la sala del piso en la que estaba la grieta y borra las otras. entera: el muro se cierra; si no, se puede volver a entrar
  async dejaCamara(entera = true) {
    const m = this.run.mapa, pv = this.pv, v = this.vuelta, q = v.q; if (q?.portal) { if (entera) { q.hecha = true; q.portal.quita(); } } else if (q && entera) q.g.g.visible = false; else if (q) Object.assign(q, { hecha: false, sale: true, t: 0, paso: 0 }); await this.pasaA(v.id, v.p); this.vuelta = null;
    for (const s of m.piso.salas.filter(s => s.oculta)) { const q = pv.sala[s.id]; if (q.room) { this.gfx.scene.remove(q.room.group); this.gfx.lights = this.gfx.lights.filter(l => !q.room.lights.includes(l)); q.room.dispose(); } delete pv.sala[s.id]; delete this.run.puntos[s.id]; delete this.run.hecho[s.id]; }
    const fuera = id => !String(id).startsWith('origen_'); m.piso.salas = m.piso.salas.filter(s => !s.oculta); for (const k of ['visitadas', 'conocidas', 'limpias']) m[k] = m[k].filter(fuera); this.followers(); this.ui.hud(); vuelveMusica();
  },
  monta_origen(s, r) { this[['monta_antesala', 'monta_archivo', 'monta_reflejo', 'monta_jardin'][s.paso]](s, r); },
  // Un paso que se cruza al acercarse, cuando está abierto
  cruce(p, abierto, go) { return { p: p.clone(), solo: true, cerca: 1.1, vale: abierto, go }; },

  // Tres baldosas y un reloj que va hacia atrás
  monta_antesala(s, r) {
    const o = this.run.origen, A = antesala(r, o.orden.map(k => MARCAS[k])), P = []; let espera = 0, hecho = false; this.base = .7;
    this.run.puntos[s.id] = [this.cruce(A.sale.p, () => A.sale.k > .9, () => this.pasaA('origen_1', V(-6, 0, 1))),
      { p: A.reloj, y: 4, cerca: 2.1, lejos: 5, html: () => `${icon('duda', '#e8e0d0', 2)}<b>Un reloj</b><span>anda hacia atrás</span>`, go: async () => { this.mode = 'choice'; await this.ui.lee({ titulo: 'Un reloj parado que anda', texto: 'Las agujas giran al revés. Debajo de la esfera, tres marcas grabadas con uno, dos y tres puntos. Las mismas que has ido encontrando, y en el mismo orden.' }, { color: '#e8e0d0' }); this.mode = 'explore'; } },
      { p: A.entrada, y: 2.4, cerca: 1.3, lejos: 3, html: () => `${icon('escalera', '#e8e0d0', 2)}<b>La grieta</b><span>volver por donde has venido</span>`, go: () => this.dejaCamara(false) }];
    r.tick = dt => {
      A.tick(dt, this.time); if (hecho || this.mode !== 'explore') return; if (espera > 0 && (espera -= dt) <= 0) { for (const b of A.baldosas) b.on = false; P.length = 0; }
      for (const b of A.baldosas) { const antes = b.pisa; b.pisa = !this.dash && Math.max(Math.abs((b.p.x - this.hero.position.x) + (b.p.z - this.hero.position.z)), Math.abs((b.p.x - this.hero.position.x) - (b.p.z - this.hero.position.z))) < 1; if (!b.pisa || antes || b.on || espera > 0) continue; // solo cuenta al pisarla, no por seguir encima
        b.on = true; P.push(b.k); snd('ui_confirmar', { rate: .6 + P.length * .2 }); this.fx.dust(b.p, 8, 1.2); const q = pisa(o.orden, P.map(k => o.orden[k]));
        if (q === 'mal') { espera = .7; snd('ui_error'); snd('golpe', { gain: .5, rate: .6 }); this.gfx.shake = .15; } else if (q === 'abre') { hecho = true; A.sale.va = 1; snd('puerta', { rate: .7 }); snd('cofre', { gain: .5, rate: .7, delay: .3 }); this.gfx.shake = .3; this.fx.dust(A.sale.p, 24, 2.4); }
      }
    };
  },

  // El archivo vacío. La puerta desaparece a tu espalda; la otra se abre cuando lo has leído todo
  monta_archivo(s, r) {
    const A = archivo(r), leidas = new Set(), N = ['Una estantería vacía', 'Una camilla rota', 'Una silla']; this.base = .62; let cerrada = false;
    this.run.puntos[s.id] = [this.cruce(A.sale.p, () => A.sale.k > .9, () => this.pasaA('origen_2', V(.4, 0, 6.6))), ...A.notas.map((p, i) => ({ p: p.clone(), y: 2, cerca: 1.9, lejos: 5, html: () => `${icon(leidas.has(i) ? 'ojo' : 'duda', '#c8d8ec', 2)}<b>${N[i]}</b><span>${leidas.has(i) ? 'ya la has leído' : 'hay una nota'}</span>`, go: async () => {
      this.mode = 'choice'; await this.ui.lee(ARCHIVO[i], { color: '#9ae0ff' }); this.mode = 'explore'; leidas.add(i); if (leidas.size === ARCHIVO.length && !A.sale.va) { A.sale.va = 1; snd('puerta', { rate: .7 }); this.gfx.shake = .25; this.gfx.dim = .15; this.fx.dust(A.sale.p, 24, 2.4); this.diceHeroe('Esa puerta no estaba ahí', 3); }
    } }))];
    r.tick = dt => { A.tick(dt); if (!cerrada && this.mode === 'explore' && lejos(A.entra.p, this.hero.position) > 3.6) { cerrada = true; A.entra.va = 0; snd('golpe', { gain: .3, rate: .5 }); setTimeout(() => { if (this.room === r && this.mode === 'explore') this.diceHeroe('¿Y la puerta?', 2.6); }, 900); } };
  },

  // El espejo: detrás de tu reflejo hay alguien. Correr o atacar te devuelve al principio; quedarse quieto en el centro lo abre
  monta_reflejo(s, r) {
    const E = espejo(r, this.hero), salida = V(.4, 0, 6.6), h = this.hero.position; let prisa = 0, quieto = 0, calma = 1.6, fallos = 0, hecho = false, paso = 0, a = null; this.base = .75;
    for (const p of E.velas) for (const x of [p.x, E.vuelta(p.x)]) this.luz(r, V(x, 1.4, p.z), [.35, 1, .95], 4, x === p.x ? 1.1 : .7, p.z); r.alSalir = () => { E.quita(); a?.dispose(); a = null; };
    necesita([this.guardiana]).then(() => { if (this.room !== r) return; a = this.spawnAct(this.guardiana); if (a.big) a.agranda(.6); a.tint = [...SOMBRA]; a.lit = 0; a.pos.set(E.vuelta(h.x) - .9, 0, h.z - 1); });
    const falla = async () => {
      hecho = true; prisa = quieto = 0; fallos++; this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; const g = this.gfx; snd('fallo', { rate: .5 }); this.rie(a); g.shake = .3; await this.wait(.35); g.wipeAt = h.clone().setY(1); await this.tween(.25, t => { g.wipe = 1 - t; }); this.posa(salida.clone()); g.target.copy(h).addScaledVector(BACK, 1.3);
      await this.abreTelon(); this.ui.tip(fallos < 2 ? 'Ha echado a correr contigo' : tactil() ? 'Toca el suelo para ir despacio, y quédate quieto en el centro' : 'Mantén <kbd>Mayús</kbd> para ir despacio, y quédate quieto en el centro'); calma = 1.2; hecho = false; this.mode = 'explore';
    };
    const cruza = async () => {
      hecho = true; this.mode = 'trans'; this.heroSpd = 0; snd('reliquia', { rate: .7 }); this.ui.tip(''); const o = h.clone(), p0 = a?.pos.clone(); for (let i = 0; i < 3; i++) this.fx.ring(V(E.X + .3, 1.6, h.z), 1.4 + i, 'hada', .7 + i * .2); this.hero.rotation.y = -Math.PI / 2;
      await this.tween(1.3, t => { if (a) { a.tint = SOMBRA.map(v => v + (1 - v) * t); a.lit = t; a.pos.lerpVectors(p0, V(E.X - .8, 0, h.z - 1.1), easeOut(t)); a.y = .4 * t; } if (Math.random() < .8) this.fx.p(E.X + .2, .5 + Math.random() * 3.4, h.z + (Math.random() - .5) * 4, { vx: .5, vy: .2, l: .8, s: 4, s2: 1, ramp: 'vinculo' }); }); await this.wait(.4); this.rie(a); await this.wait(.7);
      snd('escaleras'); this.heroSpd = .5; await this.tween(.7, t => { h.x = o.x + (E.X - .2 - o.x) * t; }); await this.pasaA('origen_3', V(3.6, 0, 3.6), [1, .75, .95]); this.heroSpd = 0;
    };
    r.tick = dt => {
      E.tick(); if (a) { if (!hecho) { const p = V(E.vuelta(h.x) - .9 + quieto * .12, 0, h.z - 1.15); a.pos.lerp(p, 1 - Math.exp(-5 * dt)); a.y = .25 + Math.sin(this.time * 2) * .1; } a.face(1); a.vis = hecho || E.cabe(a.pos); } if (hecho || this.mode !== 'explore') return; calma -= dt;
      const corre = this.heroSpd > .6; prisa = Math.max(0, prisa + (corre && calma < 0 ? dt : -dt * 2)); if (prisa > .3 || calma < 0 && (this.dash || this.swing < .3)) return falla();
      if (Math.abs(h.z) < 1.3 && this.heroSpd < .05) { quieto += dt; const n = Math.floor(quieto / .7); if (n > paso) { paso = n; snd('curar', { gain: .2 + n * .08, rate: .5 + n * .12 }); this.fx.ring(V(E.X + .3, 1.6, h.z), .8 + n * .5, 'vinculo', .9); } if (quieto >= this.D.piso.origen.quieto) cruza(); } else { quieto = 0; paso = 0; }
    };
  },
  rie(a, texto = RISA[Math.random() * RISA.length | 0]) { [1.9, 2.2, 2, 2.4].forEach((rate, i) => snd('ui_mover', { rate, gain: .9, delay: i * .09 })); if (!a) return; a.squash(1.2, .82); this.dice(() => a.top.setY(a.top.y + .2), texto, 1.8); },

  // El claro: se deja ver, da dos vueltas a tu alrededor y quiere jugar
  monta_jardin(s, r) {
    const E = esferas(r), id = this.guardiana; this.base = 1; const L = [0, 1].map(i => this.luz(r, V(0, 1.6, 0), i ? [.6, 1, 1.2] : [1.3, .7, 1.1], 7, 1.6, i * 3)); this.luz(r, V(-3.6, 3.6, -3.6), [1.4, .8, 1.2], 9, 1.8, 2); r.esferas = E; let empieza = false; r.centro = V(0, 1.6, 0);
    r.tick = dt => { const c = r.quien ? r.quien.mid : r.centro; E.tick(this.time, c, r.quien?.big ? 1.3 : 1); L[0].p.copy(c).add(V(.8, .2, .8)); if (!empieza && this.mode === 'explore' && r.quien) { empieza = true; this.presentaGuardiana(s, r); } };
    necesita([id]).then(() => { if (this.room !== r) return; const a = r.quien = this.spawnAct(id); a.pos.set(0, 0, 0); a.y = 1; a.dis = 1; this.aparece(a); });
  },
  async presentaGuardiana(s, r) {
    const a = r.quien, h = this.hero.position; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; await this.wait(2.4); a.squash(.8, 1.25); this.rie(a, '?'); await this.wait(.9);
    const o = a.pos.clone(), w0 = Math.atan2(o.z - h.z, o.x - h.x), d0 = lejos(o, h), g = this.gfx, t0 = g.target.clone(), m = V((o.x + h.x) / 2, 1, (o.z + h.z) / 2); let k = 0;
    await this.tween(4.2, t => { const e = t * t * (3 - 2 * t), w = w0 + e * Math.PI * 4, d = d0 + (2.3 - d0) * Math.sin(Math.min(1, t * 4) * Math.PI / 2) * (t < .8 ? 1 : (1 - t) / .2), p = V(h.x + Math.cos(w) * d, 0, h.z + Math.sin(w) * d); if (t > .8) p.copy(h).add(V(Math.cos(w), 0, Math.sin(w)).multiplyScalar(2.3 + (d0 - 2.3) * (t - .8) / .2)); a.face(p.clone().sub(a.pos).dot(RIGHT)); a.pos.copy(p); a.y = 1 + Math.sin(t * 22) * .35; this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); g.target.lerpVectors(t0, m, Math.min(1, t * 3)); if (t * 40 > k) { k++; this.fx.burst(a.mid, 3, k % 2 ? 'hada' : 'vinculo', 1, { l: .9 }); if (k % 7 === 0) snd('curar', { gain: .18, rate: 1.6 + (k % 3) * .2 }); } });
    this.rie(a, '¡Ji, ji, ji!'); await this.wait(1); const T = this.foeT = this.equipoOrigen(), L = T.slice(0, 2); await necesita(T.map(c => c.id)); this.ui.banner(T[0].nombre, 'Quiere jugar contigo', T[0].tipos[0], true); await this.wait(1.4);
    this.foes = [a]; const f = L[1] && this.spawnAct(L[1].id); if (f) { f.pos.copy(a.pos).addScaledVector(RIGHT, 1.6); this.pv.mover(f.pos, .5); f.tint = [.62, .5, .95]; this.aparece(f); this.foes.push(f); snd('invocar'); this.fx.burst(f.mid, 40, 'hada', 3); await this.wait(.6); } this.foe = a; this.tr = null; this.visto(); this.nuevas = null; this.clear = false; r.quien = null; r.esferas.ve(false); for (const q of this.allies) { q.vis = true; q.flash = 1; this.fx.burst(q.mid, 24, 'luz', 2.4); } this.mode = 'explore'; return this.fight(false);
  },
  // Ella, con los movimientos que más te duelen, y ecos de tus propias criaturas
  equipoOrigen() {
    const K = this.D.piso.origen, id = this.guardiana, vivas = this.team.filter(enPie), mias = vivas.slice(0, 3), lv = Math.max(this.nivelSala(), Math.round(mias.reduce((n, c) => n + c.nivel, 0) / mias.length) - K.distancia), v = this.dureza('origen') * (1 + this.riesgo('vida_jefe') / 100), b = this.brio('origen'), campo = this.M.campo(), c = this.mk(id, lv + K.jefe.nivel, { multVida: K.jefe.multVida * v, multAtaque: K.jefe.multAtaque * b, jefe: true, elite: true, ...this.M.tirarGenes(K.jefe.ivs, false) });
    const L = movimientos(K, this.D.ataques, this.D.basico, mias, c.tipos, (t, q) => this.M.dano(c, t, q, campo, { azar: false }) / t.vidaMax); if (L.length > 1) { c.ataques = L; this.M.descansa(c); }
    return [c, ...vivas.slice(0, K.cuantosEcos).map(t => { const e = this.mk(t.id, lv, { multVida: K.ecos.multVida * v, multAtaque: K.ecos.multAtaque * b, entrenador: true }); e.nombre = `Eco de ${t.nombre}`; e.eco = 1; return e; })];
  },

  // ---------- cómo acaba. Los llama fight() (nucleo/game.js)
  // Perder no acaba la partida: se aburre, y despiertas donde estaba la grieta. En esta partida ya no hay más
  async caeOrigen() {
    if (this.sala.leyenda) return this.caeLeyenda(); if (this.sala.lugar) return this.caeLugar();
    const ave = this.sala.ave, o = this.run.aves, nombre = ave && esc(this.D.criaturas[this.aveDe(ave)].nombre); if (ave) (o.perdidas ??= []).push(ave); else this.run.origen.fin = 'perdida'; this.mode = 'trans'; this.gfx.sat = .3; await this.wait(.6); this.ui.banner(ave ? `${nombre} ha podido contigo` : 'Se ha aburrido', ave ? 'Levanta el vuelo sin mirar atrás' : 'Hoy no quiere jugar más', ave ? SALAS[ave].rampa : 'psiquico', true); await this.wait(1.4); this.reponVivas((ave ? this.D.piso.aves.combate : this.D.piso.origen).derrota); this.clearActors(); this.foeT = this.nuevas = null; this.antes = null; this.lampMul = 1; this.gfx.dim = this.base = 1;
    this.followers(); await this.dejaCamara(); this.gfx.sat = 1.08; this.mode = 'choice'; await this.ui.modal('<h2>Despiertas junto a la grieta</h2>' + (ave ? `<p>El muro está entero y al otro lado no se oye nada. ${nombre} se ha ido.</p><p>En esta partida ya no va a volver. En la próxima, su sala te estará esperando.</p>` : '<p>El muro está entero, como si nunca se hubiera roto. Alguien se ríe al otro lado.</p><p>En esta partida ya no se va a abrir. En la próxima, quién sabe.</p>') + '<button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>'); this.ui.hud(); this.open();
  },
  // La máquina de cápsulas: una criatura por rangos y una pasiva. pasiva(): la que toca; menos: el número que no puede salir; ivs, extra: genes perfectos y fuerza de más; prefiere(id): cuántas veces más sale
  async maquina({ pasiva, menos = 0, ivs, extra, prefiere, rangos = null, nivel = Math.max(...this.team.map(t => t.nivel)) }) { // rangos: los que se sortean, si no son los de siempre
    const W = rangos ?? premios(this.D.piso.origen.premio, this.D.criaturas, this.team.map(c => this.prog.base(c.id)), menos, this.D.piso.legendarios.numeros, i => this.legendarioAbierto(i)), { id, rango } = sorteaPremio(W, this.rnd, prefiere), pas = pasiva(); await necesita([id]);
    const c = this.mk(id, nivel, this.M.tirarGenes(ivs, false)); c.extra = extra; if (this.run.dos) c.j = this.rnd() < .5 ? 0 : 1; this.mode = 'choice'; this.ui.hasModal = true; await escenaCapsulas(this, { c, rango, rangos: W, pasiva: pas }); this.ui.hasModal = false;
    this.ponMejoras(); await this.join(c); const mia = this.team.find(q => this.prog.base(q.id) === this.prog.base(c.id)); if (mia && enPie(mia)) mia.vida = mia.vidaMax; this.followers();
  },
  async premiaOrigen() {
    if (this.sala.leyenda) return this.premiaLeyenda(); if (this.sala.ave) return this.premiaAve(this.sala, this.room, this.room.S); if (this.sala.tipo === 'sombra') return this.premiaSombra(); if (this.sala.lugar) return this.premiaLugar(this.sala, this.room);
    const o = this.run.origen, K = this.D.piso.origen, P = K.premio, r = this.room, id = this.guardiana; o.fin = 'ganada'; this.mode = 'trans'; const a = r.quien = this.spawnAct(id); a.pos.copy(this.enfrente(r, 2.4)); a.y = 1; this.aparece(a); r.esferas.ve(true); this.gfx.target.copy(this.hero.position).lerp(a.pos, .5); await this.wait(.7); this.rie(a, '¡Me gusta!'); await this.wait(1.3);
    this.abreLegendario(id); await this.maquina({ pasiva: () => pasivaDe(o.pasiva = sorteaPasiva(this.rnd)), menos: K.numero, ivs: P.ivs, extra: P.extra }); this.halla('camara'); this.mode = 'trans'; this.rie(a, '¡Hasta otra!'); await this.wait(.8); const p = a.pos.clone(); snd('huida', { rate: 1.4 }); await this.tween(.7, t => { a.y = 1 + t * t * 7; a.pos.copy(p).addScaledVector(RIGHT, t * 3); this.fx.burst(a.mid, 2, 'hada', 1); }); a.dispose(); r.quien = null; r.esferas.ve(false); await this.dejaCamara(); this.open();
  }
};
