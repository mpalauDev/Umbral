// Un piso en marcha: monta salas y pasillos, abre y cierra puertas, y deja caminar de una sala a otra sin cortes.
// La sala actual está siempre en (0, 0). Al cruzar a otra, todo se desplaza de golpe y no se nota: así el combate,
// las colisiones y los efectos siguen trabajando en coordenadas de sala, como hasta ahora.
import { ENV } from '../render/gfx.js';
import { hex, clamp, damp, easeOut } from '../nucleo/util.js';
import { construirSala, construirPasillo, COLOR, NORMAL } from './salas.js';

// Salas que se cierran al entrar hasta vencer a quien haya dentro. Con piso.captura.opcional (partida.json) las de captura se quedan abiertas
const HOSTIL = new Set(['entrenador', 'capitan', 'jefe', 'captura', 'zona', 'guarida', 'maestro']), SIN_SABER = hex(0xb8a8d0);
// Donde se juntan sala y pasillo, los dos bordes dejan un cuello casi tan estrecho como el jugador. A 120 imágenes por segundo cada paso es tan corto
// que el empujón del borde lo anula y parece un muro invisible, así que el hueco de la puerta se cuenta como suelo de sobra
const FONDO = 2.2, ANCHO = 1.35;
function umbral(room, enlace, x, z) {
  const d = room.doors.find(d => d.puerta.enlace === enlace); if (!d) return 1e9; const [nx, nz] = NORMAL[d.puerta.lado], u = (x - d.puerta.x) * nx + (z - d.puerta.z) * nz, v = (x - d.puerta.x) * nz - (z - d.puerta.z) * nx;
  return Math.hypot(Math.max(-FONDO - u, 0, u - FONDO), v) - ANCHO;
}
export class PisoVivo {
  // alMover(dx, dz): resta (dx, dz) a todo lo que esté suelto en el mundo. alEntrar(sala, room, enlace): acaba de pisar la sala.
  // alDescubrir(sala, tipo): se ha abierto un paso; tipo es '' si era un muro falso. rompe(tipo): ¿puede el jugador abrir esa barrera? Si cuesta algo, lo gasta aquí. alChocar(puerta, tipo): ha golpeado una sin poder
  // Tipos de barrera: 'rocas', 'zarzas', 'sello', 'cerradura' y 'reja', la de un atajo que se abre desde el otro lado
  constructor({ piso, gfx, fx, alMover, alEntrar, alDescubrir, rompe = () => false, alChocar, sabe = () => true, opcional = false }) {
    Object.assign(this, { piso, gfx, fx, alMover, alEntrar, alDescubrir, rompe, alChocar, sabe, opcional }); this.t = 0;
    this.sala = Object.fromEntries(piso.salas.map(s => [s.id, { s, room: null, dis: 1, muro: 0 }]));
    this.paso = piso.enlaces.map(e => ({ e, pas: null, dis: 1, abierto: !e.secreto && !e.atajo && !e.barrera }));
    this.mapa = { piso, actual: null, visitadas: [], conocidas: [], limpias: [] };
  }
  get actual() { return this.mapa.actual; }
  get room() { return this.sala[this.mapa.actual].room; }
  hostil(id) { const t = this.sala[id].s.tipo; return HOSTIL.has(t) && !(t === 'captura' && this.opcional); }
  limpia(id) { return this.mapa.limpias.includes(id); }
  enlaces(id) { return this.paso.filter(p => p.e.a === id || p.e.b === id); }
  otro(p, id) { return p.e.a === id ? p.e.b : p.e.a; }
  construir(id) { const q = this.sala[id]; if (!q.room) { const r = q.room = construirSala(q.s); r.group.visible = false; this.gfx.scene.add(r.group); for (const l of r.lights) l.p0 = l.p.clone(); for (const d of r.doors) { const o = this.sala[d.puerta.destino].s; d.exit = { kind: o.tipo, foes: o.criaturas, id: o.id }; d.ab = 0; } r.move = (p, m) => this.mover(p, m); } return q.room; }
  tender(p) { if (!p.pas) { p.pas = construirPasillo(p.e); p.pas.group.visible = false; this.gfx.scene.add(p.pas.group); for (const l of p.pas.lights) l.p0 = l.p.clone(); } return p.pas; }

  empezar(id = this.piso.inicio) { this.construir(id); this.poner(id, null); this.sala[id].dis = 0; }
  // Cambia la sala actual y recoloca el mundo
  poner(id, enlace) {
    const m = this.mapa, de = m.actual, s = this.sala[id].s, o = de ? this.sala[de].s : s, dx = s.x - o.x, dz = s.z - o.z;
    m.actual = id; ENV.uOrg.value.set(s.x, 0, s.z); if (dx || dz) this.alMover?.(dx, dz); this.recolocar();
    const nueva = !m.visitadas.includes(id); if (nueva) m.visitadas.push(id); m.conocidas = m.conocidas.filter(k => k !== id);
    if (!this.hostil(id) && !this.limpia(id)) m.limpias.push(id);
    if (this.limpia(id)) this.abrir(); this.ver(); this.alEntrar?.(s, this.room, enlace, nueva);
  }
  ver() { const m = this.mapa; for (const p of this.enlaces(m.actual)) { const k = this.otro(p, m.actual); if ((!(p.e.secreto || p.e.barrera && p.e.barrera !== 'cerradura') || p.abierto) && !m.visitadas.includes(k) && !m.conocidas.includes(k)) m.conocidas.push(k); } }
  recolocar() {
    const o = this.sala[this.mapa.actual].s, pon = (q, x, z) => { q.group.position.set(x - o.x, 0, z - o.z); for (const l of q.lights) { l.p0 ||= l.p.clone(); l.p.copy(l.p0); l.p.x += x - o.x; l.p.z += z - o.z; } };
    for (const id in this.sala) { const q = this.sala[id]; if (q.room) pon(q.room, q.s.x, q.s.z); } for (const p of this.paso) if (p.pas) pon(p.pas, p.pas.x, p.pas.z); if (this.paisaje) pon(this.paisaje, 0, 0);
  }
  // Se llama al vencer la sala: abre sus puertas, y los atajos que solo se abren desde aquí
  abrir() { const id = this.mapa.actual; if (!this.limpia(id)) this.mapa.limpias.push(id); for (const p of this.enlaces(id)) if (p.e.atajo === id) p.abierto = true; this.ver(); }
  abierta(d) { const p = this.paso[d.puerta.enlace]; return p.abierto && this.limpia(this.mapa.actual); }
  barrera(d) { return this.paso[d.puerta.enlace].e.barrera || 'reja'; }
  // Barrera sin abrir que esté cerca de h, en una sala ya superada
  bloqueo(h, r = 3.2) { return this.limpia(this.mapa.actual) ? this.room.doors.find(d => { const q = this.paso[d.puerta.enlace]; return !q.abierto && !d.tapa && Math.hypot(d.pos.x - h.x, d.pos.z - h.z) < r; }) ?? null : null; }
  // Golpe de farol en p: si hay un muro falso cerca, se viene abajo; las barreras, solo si puede abrirlas
  golpear(p, r = 1.9) { for (const d of this.room.doors) { const q = this.paso[d.puerta.enlace]; if (!q.abierto && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r) { if (!d.tapa) { if (!this.limpia(this.mapa.actual)) continue; if (!this.rompe(this.barrera(d))) { this.alChocar?.(d, this.barrera(d)); return false; } } q.abierto = true; d.k = 1; this.ver(); const c = d.pos.clone().setY(1.3), t = d.tapa ? '' : this.barrera(d); this.fx?.burst(c, 60, { zarzas: 'fuego', sello: 'luz', cerradura: 'luz' }[t] || 'piedra', 4, { up: 2, l: 1, x: { add: t && t !== 'rocas' ? 1 : 0 } }); if (t !== 'sello') this.fx?.dust(d.pos, 24, 2.6); this.alDescubrir?.(this.sala[this.otro(q, this.mapa.actual)].s, t); return true; } } return false; }

  // --- caminar: la sala, más los pasillos abiertos y lo que hay al otro lado
  campo(x, z) {
    const id = this.mapa.actual, o = this.sala[id].s, r = this.sala[id].room; let m = r.suelo(x, z); if (m < -1 || !this.limpia(id)) return m;
    for (const d of r.doors) { if (d.ab < .6) continue; const p = this.paso[d.puerta.enlace]; if (!p.pas) continue; m = Math.min(m, p.pas.suelo(x + o.x - p.pas.x, z + o.z - p.pas.z)); const q = this.sala[this.otro(p, id)]; if (q.room) m = Math.min(m, q.room.suelo(x + o.x - q.s.x, z + o.z - q.s.z)); m = Math.min(m, umbral(r, d.puerta.enlace, x, z), q.room ? umbral(q.room, d.puerta.enlace, x + o.x - q.s.x, z + o.z - q.s.z) : 1e9); }
    return m;
  }
  mover(p, r) {
    this.room.choca(p, r); const o = this.sala[this.mapa.actual].s;
    for (const d of this.room.doors) { const c = this.paso[d.puerta.enlace].pas; if (d.ab > .6 && c) { const q = { x: p.x + o.x - c.x, z: p.z + o.z - c.z }; c.choca(q, r); p.x = q.x - o.x + c.x; p.z = q.z - o.z + c.z; } }
    for (let i = 0; i < 5; i++) { const e0 = this.campo(p.x, p.z) + r + .1; if (e0 <= 0) break; const h = .06, gx = this.campo(p.x + h, p.z) - this.campo(p.x - h, p.z), gz = this.campo(p.x, p.z + h) - this.campo(p.x, p.z - h), l = Math.hypot(gx, gz) || 1, e = Math.min(e0, 1.5); p.x -= gx / l * e * .9; p.z -= gz / l * e * .9; }
  }
  // Punto al que caminar para entrar en la sala id por ese enlace, en coordenadas de la actual. null si no se puede ir
  meta(id, enlace) {
    const act = this.mapa.actual, q = this.sala[id]; if (id === act) return this.room.entrada(enlace); if (!this.limpia(act)) return null; const d = this.room.doors.find(d => d.puerta.enlace === enlace); if (!d || !this.abierta(d)) return null;
    if (!q.room || d.ab < .6) return d.pos; const o = this.sala[act].s, p = q.room.entrada(enlace); p.x += q.s.x - o.x; p.z += q.s.z - o.z; return p;
  }
  // Pasillo en el que está el punto, o null si está dentro de la sala
  enPasillo(h) { const id = this.mapa.actual, o = this.sala[id].s; if (this.room.edge(h.x, h.z) < -.4) return null; for (const d of this.room.doors) { const p = this.paso[d.puerta.enlace]; if (p.pas && d.ab > .6 && p.pas.edge(h.x + o.x - p.pas.x, h.z + o.z - p.pas.z) < .3) return p; } return null; }

  update(dt, h) {
    this.t += dt; const id = this.mapa.actual, S = this.sala, o = S[id].s, limpia = this.limpia(id);
    // cruzar: el jugador ya ha pasado la puerta del otro lado
    const pas = limpia ? this.enPasillo(h) : null; this.dentroDe = pas;
    if (limpia && this.room.edge(h.x, h.z) > .5) for (const d of this.room.doors) { const p = this.paso[d.puerta.enlace], k = this.otro(p, id), q = S[k]; if (d.ab < .6 || !q.room) continue; const x = h.x + o.x - q.s.x, z = h.z + o.z - q.s.z; if (q.room.suelo(x, z) < -.6) { this.poner(k, p.e.id); return this.update(0, h); } }
    // construir con tiempo: como mucho una pieza por fotograma, lo más cercano primero
    let falta = null, dm = 1e9; if (dt) { for (const d of this.room.doors) { const p = this.paso[d.puerta.enlace]; if (!p.abierto && !d.tapa) continue; const q = S[this.otro(p, id)], l = Math.hypot(h.x - d.pos.x, h.z - d.pos.z); if ((!p.pas || !q.room) && l < dm) { dm = l; falta = [p, q]; } } if (falta && this.t > (this.pausa || 0)) { const [p, q] = falta; if (!p.pas) this.tender(p); else this.construir(q.s.id); this.recolocar(); this.pausa = this.t + .12; } }
    // qué se ve: esta sala, sus pasillos abiertos y las salas ya visitadas; las nuevas no se ven hasta entrar
    for (const k in S) { const q = S[k]; if (!q.room) continue; const p = this.enlaces(id).find(p => this.otro(p, id) === k), ve = k === id || (p && p.abierto && limpia && this.mapa.visitadas.includes(k)) || !!this.paisaje && this.cercaDe(q.s, o, 62) && this.mapa.visitadas.includes(k); q.dis = damp(q.dis, ve ? 0 : 1, ve ? 7 : 5, dt); if (k === id) q.dis = Math.min(q.dis, .5); if (q.dis < .02) q.dis = 0; const r = q.room, e = r.env; e.uDis.value = q.dis > .98 ? 1 : q.dis; r.group.visible = q.dis < .97;
      // los muros de una sala que queda entre la cámara y el jugador se deshacen
      const tapa = k === id ? !!pas && this.room.edge(h.x, h.z) > -.2 && (() => { for (let t = 1; t < 8; t += .7) if (r.edge(h.x + t * .7, h.z + t * .7) < 0) return true; return false; })() : (q.s.x - o.x - h.x) + (q.s.z - o.z - h.z) > 0;
      q.muro = damp(q.muro, tapa ? 1 : 0, 8, dt); if (q.muro < .02) q.muro = 0; const w = Math.max(q.muro, q.dis); e.uMuro.value = w; r.muros.visible = w < .97;
      for (const d of r.doors) { const ab = k === id ? this.abierta(d) : this.paso[d.puerta.enlace].abierto; d.ab = clamp(d.ab + (ab ? 1 : -1) * dt * (ab ? 1.8 : 4)); const g = d.gate, z = easeOut(d.ab); if (d.tapa) g.visible = !this.paso[d.puerta.enlace].abierto; else if (d.atras) { g.position.y = 3.5 * z; g.scale.y = Math.max(.02, 1 - z); } else g.position.y = -1.25 * z; const des = S[d.puerta.destino].s, sabe = this.sabe(des); if (!d.tapa && d.sabe !== sabe) { d.sabe = sabe; d.light.c = sabe ? hex(COLOR[des.tipo]) : SIN_SABER.slice(); } d.light.i = 0; d.brillo = (sabe && des.tipo === 'jefe' ? 2.4 : 1.5) * d.ab; }
      this.luces(r, r.group.visible, 1 - q.dis, 1 - w);
    }
    for (const p of this.paso) { if (!p.pas) continue; const ve = p.abierto && (limpia && (p.e.a === id || p.e.b === id) || !!this.paisaje && [p.e.a, p.e.b].every(k => S[k].room && S[k].dis < .5)); p.dis = damp(p.dis, ve ? 0 : 1, 5, dt); if (p.dis < .02) p.dis = 0; p.pas.env.uDis.value = p.dis; p.pas.group.visible = p.dis < .97; this.luces(p.pas, p.pas.group.visible, 1 - p.dis, 1); }
    if (this.paisaje) { this.paisaje.update(dt, this.t, this.gfx.target); this.luces(this.paisaje, true, 1, 1); }
    // la luz general pasa poco a poco de un tema a otro
    const g = this.gfx.th, t = this.room.th, k = 1 - Math.exp(-2.5 * dt); for (const c of ['sunC', 'aT', 'aB', 's1', 's2']) { const q = this.tinte?.[c], w = this.paisaje?.nivel && this.paisaje.bajo[c], n = this.paisaje?.nivel; g[c] = g[c].map((v, i) => v + (t[c][i] * (q ? q[i] : 1) * (w ? 1 + (w[i] - 1) * n : 1) - v) * k); } g.ray += (t.ray - g.ray) * k;
  }
  // El terreno que rodea las salas de una isla (escenario/isla.js). Se mueve con ellas
  cercaDe(s, o, d) { return Math.abs(s.x - o.x) < d && Math.abs(s.z - o.z) < d; }
  ponPaisaje(q) { this.paisaje = q; this.gfx.hondo = q.hondo; this.gfx.scene.add(q.group); for (const l of q.lights) l.p0 = l.p.clone(); }
  luces(q, ve, k, muro) { const L = this.gfx.lights; if (ve !== !!q.enc) { q.enc = ve; if (ve) L.push(...q.lights.filter(l => !L.includes(l))); else this.gfx.lights = L.filter(l => !q.lights.includes(l)); } if (ve) for (const l of q.lights) { const m = l.muro || l.puerta?.atras ? muro : 1, f = l.base ? l.base * (this.lampara ?? 1) * (l.slow ? .85 + .15 * Math.sin(this.t * 1.5 + l.fl) : .86 + .14 * Math.sin(this.t * 8.3 + l.fl) * Math.sin(this.t * 5.1 + l.fl * 2)) : l.puerta?.brillo || 0; l.i = f * k * m; } }
  // Llamas: todas las antorchas a la vista, en coordenadas de la sala actual
  *llamas() { const o = this.sala[this.mapa.actual].s; for (const k in this.sala) { const q = this.sala[k]; if (!q.room?.group.visible || q.dis > .3) continue; for (const t of q.room.torches) if (!t.muro || q.muro < .4) yield { x: t.p.x + q.s.x - o.x, y: t.p.y, z: t.p.z + q.s.z - o.z, s: t.s, ramp: q.room.th.ramp }; } }

  puedeViajar(id) { return id !== this.mapa.actual && this.limpia(this.mapa.actual) && this.mapa.visitadas.includes(id); }
  // ¿Se puede ir andando desde aquí hasta id por lo que está abierto ahora? En las islas la marea corta caminos
  llega(id) { const ve = new Set([this.mapa.actual]); for (const a of ve) for (const p of this.enlaces(a)) if (p.abierto) ve.add(this.otro(p, a)); return ve.has(id); }
  // Quita una sala montada, que se construirá de nuevo con lo que tenga ahora su ficha
  rehace(id) { const q = this.sala[id], r = q.room; if (!r || id === this.mapa.actual) return; this.gfx.scene.remove(r.group); this.gfx.lights = this.gfx.lights.filter(l => !r.lights.includes(l)); r.dispose(); q.room = null; q.dis = 1; q.muro = 0; }
  // libre: quien llama ya ha comprobado que se puede, aunque la sala esté sin pisar
  viajar(id, libre = false) { if (!libre && !this.puedeViajar(id)) return false; this.construir(id); this.poner(id, null); this.sala[id].dis = 0; return true; }
  destruir() { ENV.uOrg.value.set(0, 0, 0); this.gfx.hondo = .6; for (const q of [...Object.values(this.sala).map(q => q.room), ...this.paso.map(p => p.pas), this.paisaje]) if (q) { this.gfx.scene.remove(q.group); this.gfx.lights = this.gfx.lights.filter(l => !q.lights.includes(l)); q.dispose(); } }
}
