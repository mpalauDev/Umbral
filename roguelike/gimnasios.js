// Los gimnasios durante la partida: el recorrido de plantas, el líder de cada una, sus medallas, las salas con varios entrenadores y la suerte de la hierba alta.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, sin gráficos, están en lideres.js; los datos, en gimnasios.json.
import { equipoIsla } from './islas.js';
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT } from '../render/gfx.js';
import { Actor, Trainer, necesita } from '../criaturas/actor.js';
import { rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';
import { sortea, aTono } from './zonas.js';
import { repartirRivales } from './rivales.js';
import { recorridoDe, liderDe, equipoDe, cenizaDe, gruposDe, suerteDe } from './lideres.js';
import { ruleta, entregaMedalla } from '../interfaz/escenas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const Gimnasios = {
  // Las plantas de esta partida: { plantas, desde, hasta, n: cuántas, i: cuántas has superado, en: el puesto de esta }. Bajando de una en una, i y en son lo mismo; entre islas, no
  get recorrido() { const p = this.run?.planta || 0, r = recorridoDe(this.D.plantas, p); return { ...r, i: this.archipielago ? Math.min(this.cuantasGanadas, r.hasta - r.desde) : p - r.desde, en: p - r.desde, n: r.hasta - r.desde + 1, plantas: this.D.plantas.slice(r.desde, r.hasta + 1) }; },
  // ¿Vencer al jefe de esta planta termina la partida?
  get final() { return this.archipielago ? !!this.planta.fin : this.run.planta >= this.recorrido.hasta; },
  // El líder de esta planta, o null si la guarda un jefe
  get lider() { return liderDe(this.D.gimnasios, this.planta); },
  // Quién espera en la sala final: el líder o el jefe
  guardian(s) { return s.torre ? this.T[s.tr].nombre : this.lider ? this.T[this.lider.id].nombre : this.datosJefe(s.criatura).nombre; },

  // ---------- líder
  // Se elige al generar la planta: quién la guarda y con qué equipo
  ponLider(piso) {
    const l = this.lider && { ...this.lider, ...(this.archipielago && !this.planta.fin ? { equipo: equipoIsla(this.cuantasGanadas), crece: true } : {}) }, s = piso.salas.find(q => q.tipo === 'jefe'); if (piso.torre) return this.criaturasTorre(); if (!l) return []; const r = rng(s.semilla + 5); s.tr = l.id;
    const de = q => equipoDe(q, this.censo, this.pesosPlanta(), this.tramo, id => this.cabe(id) && !this.reservadas.has(this.D.criaturas[id].num), L => r.shuffle(L.slice())), E = de(l); if (!this.enHardcore) return s.equipo = E;
    // En Hardcore lleva alguna más, de otra familia, delante de su as
    const raiz = id => this.prog.base(id), { criaturas, companera, ...suelto } = l, mas = de({ ...suelto, equipo: 6 }).reverse().filter(id => !E.some(q => raiz(q) === raiz(id))).slice(0, Math.max(0, Math.min(this.D.regiones.hardcore.equipoLider, 6 - E.length))); return s.equipo = [...E.slice(0, -1), ...mas, E.at(-1)];
  },
  rivales_lider(s, r) {
    if (s.torre) return this.rivales_maestro(s, r);
    const l = this.lider, K = this.D.gimnasios.lideres, lv = this.nivelSala(), [masVida, masAtaque] = l.fuerza ?? [1, 1], duro = this.dureza('lider') * (1 + this.riesgo('vida_jefe') / 100) * masVida, brio = this.brio('lider') * masAtaque;
    this.foeT = s.equipo.map((id, i) => { const as = i === s.equipo.length - 1, q = as ? K.as : K.normal, n = lv + q.nivelExtra; return this.mk(l.criaturas && (!this.archipielago || this.planta.fin) || id === l.companera ? id : this.formaAqui(id, n), n, { multVida: q.multVida * duro, multAtaque: q.multAtaque * brio, entrenador: true, elite: as, objeto: as ? this.menu.sortear('entrenador', this.rnd, o => o.equipa && !o.pide) : null, ...this.M.tirarGenes(q.ivsPerfectos, false) }); });
    necesita(this.foeT.map(c => c.id)); const f = this.foe = this.tr = new Trainer(this, l.id); this.actors.add(f); f.pos.copy(this.enfrente(r, 3.2)); this.aparece(f); f.face(this.hero.position.clone().sub(f.pos).dot(RIGHT)); this.visto(); snd('puerta', { gain: .6 }); this.music(null); this.ponCompanera(f, this.foeT.at(-1).id);
  },
  // La criatura más fuerte del líder espera a su lado hasta que empieza el combate
  async ponCompanera(f, id) { await necesita([id]); if (f.off || this.foe !== f || this.mode === 'battle') return; const a = this.acompana = new Actor(this, id, this.D.criaturas[id]), d = f.rs + a.rs + .35, p = [1, -1].map(s => f.pos.clone().addScaledVector(RIGHT, s * d)); a.pos.copy(p.find(q => this.room.free(q.x, q.z, .4)) ?? p[0]); this.actors.add(a); a.flip = f.flip; this.aparece(a); },
  // La primera medalla de cada líder enseña una habilidad; las siguientes se cambian por ceniza
  async premiaMedalla(l) {
    const M = this.meta.medallas ||= {}, nueva = !M[l.id], d = this.D.dones?.find(q => q.id === l.don && !this.meta.dones?.includes(q.id)); const MD = this.meta.medallasDuras ||= {}, dura = this.enHardcore && (MD[l.id] ? true : 'nueva'); if (dura) MD[l.id] = 1; M[l.id] = (M[l.id] || 0) + 1; if (d) (this.meta.dones ||= []).push(d.id); this.save(); this.apuntaMedalla();
    const p = this.hero.position; snd('mejora'); this.fx.burst(p.clone().setY(1.2), 60, 'luz', 4, { up: 2 }); this.fx.ring(p, 3, 'luz'); const c = d ? 0 : this.gana(cenizaDe(this.D.gimnasios, this.recorrido.i)); await entregaMedalla(this, l, { nueva, don: d, ceniza: c, veces: M[l.id], dura }); if (nueva) await this.llamaGuia();
  },

  // ---------- salas con varios entrenadores
  // Reparte los entrenadores y el rival de élite de la planta (rivales.js). s.trs lleva todos los de una sala; s.tr, el que da la cara
  ponEntrenadores(piso) {
    const E = piso.salas.filter(s => s.tipo === 'entrenador').sort((a, b) => a.orden - b.orden), caben = s => s.mapa.join('').replace(/[^dgkl]/g, '').length; repartirRivales(piso.salas, this.rivales, this.run.rivales ||= [], this.rnd, { ...gruposDe(this.D.gimnasios, E.map(s => s.id), this.recorrido.i, rng(piso.semilla + 71)), ...Object.fromEntries(E.filter(s => s.mapa).map(s => [s.id, caben(s)])) }); for (const s of E) if (s.mapa) s.rivales = s.trs; // en un puesto, los que dibuje su mapa
    // En las zonas hay tantos como dibuje el mapa; en la guarida, dos o tres bandidos
    const Z = piso.salas.filter(s => s.tipo === 'zona' || s.tipo === 'guarida').sort((a, b) => a.orden - b.orden).map(s => ({ s, id: s.id, orden: s.orden, tipo: 'entrenador', n: s.mapa ? caben(s) : 2 + (s.semilla % 5 < 2) })).filter(q => q.n); repartirRivales(Z, this.rivales, this.run.rivales, this.rnd, Object.fromEntries(Z.map(q => [q.id, q.n]))); for (const { s, trs } of Z) if (s.mapa) s.rivales = trs; else { s.trs = trs; s.tr = trs[0]; }
  },
  // Lo que lleva cada uno cuando son varios
  equipoGrupo(tr) { const K = this.D.gimnasios.grupos, lv = this.nivelSala(), n = K.equipo + this.riesgo('rivales'), ids = this.rnd.shuffle(aTono(this.caben(this.D.entrenadores.lista[tr].criaturas), this.censo, this.tramo, n)).slice(0, n), T = ids.map(i => this.mk(this.formaAqui(i, lv), lv, { multVida: K.multVida * this.dureza(), multAtaque: K.multAtaque * this.brio(), entrenador: true, ...this.M.tirarGenes(0, false) })); necesita(T.map(c => c.id)); return T; },
  rivales_grupo(s, r) {
    const h = this.hero.position, ya = []; s.vencidos ||= []; s.grupo = [];
    for (const t of s.trs) {
      if (s.vencidos.includes(t)) continue; const T = this.equipoGrupo(t); this.foeT = T; this.visto();
      // Cada uno por su lado: lejos de ti y de los demás, para que elijas a quién te enfrentas primero
      let p = this.enfrente(r, 2.4), m = -1e9; for (let k = 0; k < 90; k++) { const x = this.rnd.r(-s.w, s.w), z = this.rnd.r(-s.h, s.h); if (!r.free(x, z, .8)) continue; const d = Math.min(7, Math.hypot(x - h.x, z - h.z)) + Math.min(5, ...ya.map(q => Math.hypot(q.x - x, q.z - z))) * 1.4 - Math.hypot(x, z) * .25; if (d > m) { m = d; p = V(x, 0, z); } } ya.push(p);
      const act = new Trainer(this, t); this.actors.add(act); act.pos.copy(p); this.aparece(act); act.face(h.clone().sub(p).dot(RIGHT)); s.grupo.push({ tr: t, act, T });
    }
    if (s.tipo === 'entrenador') this.ponVigiasSala(s, r, s.grupo.slice());
    this.foe = this.tr = null; this.eligeRival(); snd('puerta', { gain: .6 }); if (s.grupo.length > 1 && s.tipo !== 'guarida') this.ensenaAviso('grupo', 'Aquí hay varios entrenadores. Se pelea con uno cada vez y tú eliges el orden. El último suelta lo bueno.');
  },
  // El rival es siempre el que tengas más cerca. Quien ya te ha visto no cede el turno
  eligeRival() {
    const G = this.sala?.grupo; if (this.room?.zona || !G?.length || this.clear || this.foe?.alert) return; const h = this.hero.position, d = q => Math.hypot(q.act.pos.x - h.x, q.act.pos.z - h.z), c = G.reduce((a, b) => d(b) < d(a) ? b : a); if (d(c) > 5.2) c.act.calma = false; if (this.foe === c.act) return;
    this.foe = this.tr = c.act; this.foeT = c.T; this.room.spec.tr = this.sala.tr = c.tr;
  },
  // Los demás se apartan durante el combate y vuelven a su sitio después
  aparta(act, si) { for (const q of this.sala?.grupo || []) if (q.act !== act) { const a = q.act, d = a.dis; this.tween(.3, t => { a.dis = d + ((si ? 1 : 0) - d) * t; }); } },
  // Se ha vencido al entrenador de este combate. Devuelve cuántos quedan en la sala
  vence(act) { const s = this.sala; if (!s?.grupo) return 0; const q = s.grupo.find(q => q.act === act); s.grupo = s.grupo.filter(o => o !== q); if (q) s.vencidos.push(q.tr); return s.grupo.length; },
  // Un respiro entre combates: no vienen a por ti hasta que te alejes o te acerques mucho
  sigueGrupo() { const n = this.sala.grupo.length; for (const q of this.sala.grupo) { q.act.calma = true; q.act.alert = 0; } this.calma = 2.2; this.aparta(null, false); this.mode = 'explore'; this.ui.tip(n === 1 ? `Queda ${this.T[this.sala.grupo[0].tr].nombre}. Acércate cuando estés listo` : `Quedan ${n} entrenadores. Acércate a uno cuando estés listo`); },

  // ---------- hierba alta
  // La suerte de una sala, siempre la misma para esa sala. Con un rastro raro, el primer hueco es de una criatura rara
  suerte(s) {
    if (s.suerte) return s.suerte; const K = this.D.gimnasios, r = rng(s.semilla + 17); s.suerte = K.salvajes.suerte[0]; if (s.prof === 1 && !this.recorrido.i) return s.suerte;
    const q = suerteDe(K, r, 1 + (this.talento('rastro') + this.favor('raras') + (this.don('raras')?.valor ?? 0)) / 100); if (!q.raras) return s.suerte = q; const P = this.pesosSalvajes(), mias = this.team.map(c => this.prog.base(c.id)), L = Object.keys(P).filter(i => this.D.criaturas[i].rareza === 'rara' && !mias.includes(this.prog.base(i)) && !s.criaturas.includes(i)); if (L.length) { s.criaturas[0] = sortea(L, P, r); s.suerte = q; } return s.suerte;
  },
  // Lo que se esconde en la hierba se descubre girando
  async descubre(s, suerte = this.suerte(s)) { const T = this.foeT.slice(0, 2), N = this.nuevas || []; this.nuevas = null; await necesita(T.flatMap(c => [c.id, traje(c)])); await ruleta(this, T.map(c => ({ c, nueva: N.includes(c.id), marca: this.marcaDe(c.marca) })), suerte, Object.keys(this.pesosSalvajes())); }
};
