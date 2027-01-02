// Lo que trae y lo que esconde cada marea, para que merezca la pena moverla: restos que solo están con una, hierbas que se vuelven a llenar, criaturas distintas y huertos que crecen con la lluvia.
// Son métodos de Game (se añaden a su prototipo en game.js). Qué hay de cada cosa y en qué salas, en islas.json («restos» y «trae»); dónde cae en cada partida, en islas.js; el dibujo, en escenario/lugares.js.
// En cada sala: gastos, lo ya recogido; peleadas, las mareas con las que ya se ha peleado en su hierba; huerto, { crece, sembrado, veces }.
import * as THREE from '../vendor/three.module.min.js';
import { chest } from '../escenario/world.js';
import { icon } from '../interfaz/icons.js';
import { necesita } from '../criaturas/actor.js';
import { traje } from '../criaturas/trajes.js';
import { RIGHT } from '../render/gfx.js';
import { encuentro } from './equilibrio.js';
import { resto, huerto } from '../escenario/lugares.js';
import { MAREAS } from './islas.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), COSECHAS = 2;

export const Mareas = {
  // ---------- quién sale con cada marea
  // Multiplica el peso de las criaturas de los tipos de la marea. No quita a nadie: solo cambia quién sale más
  pesosMarea(P) { const K = this.isla && this.D.islas.mareas[this.marea]; if (!K?.tipos) return P; return Object.fromEntries(Object.entries(P).map(([id, p]) => [id, p * (this.D.criaturas[id].tipos.some(t => K.tipos.includes(t)) ? K.peso : 1)])); },
  // Con el mar en el otro sitio, la hierba donde ya peleaste vuelve a tener quien se esconda en ella. Una vez por marea
  rebrota(antes, ahora) {
    const R = this.run, pv = this.pv; for (const s of R.mapa.piso.salas) {
      if (s.tipo !== 'captura' && !(s.mapa && s.tipo === 'zona')) continue; const P = s.peleadas ||= [], hecha = s.tipo === 'captura' ? R.hecho[s.id] : s.sinHierba; if (hecha && !P.includes(antes)) P.push(antes); if (s.sitios || s.grupoSalvaje) { delete s.sitios; delete s.grupoSalvaje; s.firma = null; if (s.id !== pv.actual) { pv.rehace(s.id); s.montada = false; } }
      if (!hecha || P.includes(ahora)) { if (P.includes(ahora)) { if (s.tipo === 'captura') R.hecho[s.id] = 1; else s.sinHierba = true; } continue; } if (s.tipo === 'captura') delete R.hecho[s.id]; else s.sinHierba = false;
    }
  },

  // ---------- los restos: lo que solo está con una marea
  restosAqui(s) { return (this.run.mapa.piso.trae ?? []).filter(q => q.sala === s.id && q.marea === this.marea && !s.gastos?.includes('resto_' + q.id)); },
  ponRestos(s, r) {
    const P = this.run.puntos[s.id] ||= [], K = this.D.islas.restos; for (const q of r.restos || []) q.m.visible = false; r.restos = []; for (let i = P.length - 1; i >= 0; i--) if (P[i].resto) P.splice(i, 1);
    for (const q of this.restosAqui(s)) { const k = K[q.tipo], p = V(q.x, 0, q.z), m = resto(r, q.tipo, q.x, q.z), u = { resto: true, p, y: 1.6, cerca: 1.7, lejos: 6, vale: () => this.pv.limpia(s.id), html: c => `${icon(k.icono, k.color, 2)}<b>${k.nombre}</b>${c ? `<span>${k.hace}</span>` : ''}`, go: () => this.mode === 'explore' && this['resto_' + k.que](s, r, q, u) }; u.m = m; r.restos.push({ m }); P.push(u); }
    if (s.huerto !== undefined || (this.isla.huertos || []).includes(s.id)) this.ponHuerto(s, r, P);
    if (this.pv.actual === s.id) this.puntos = P;
  },
  gastaResto(s, q, u) { (s.gastos ||= []).push('resto_' + q.id); const P = this.run.puntos[s.id], i = P.indexOf(u); if (i >= 0) P.splice(i, 1); this.sinEtiquetas(); u.m.visible = false; this.suceso('resto', { tipo: q.tipo }); },
  async resto_cofre(s, r, q, u) {
    const k = this.D.islas.restos[q.tipo], K = this.D.piso.cofres[k.clase], c = chest(r.group, k.clase); c.g.position.copy(u.p); const l = this.luz(r, u.p.clone().setY(1.2), [.7, 1, 1.3], 5, 1.2, 1); this.gastaResto(s, q, u); snd('derrumbe', { gain: .4 }); this.fx.burst(u.p.clone().setY(.4), 30, 'agua', 3, { up: 2 }); r.colliders.push({ x: u.p.x, z: u.p.z, r: .8 }); return this.openChest(c, l, { ...K, nombre: k.nombre }, k.clase);
  },
  async resto_perlas(s, r, q, u) { const n = this.D.islas.restos[q.tipo].ceniza * (1 + this.cuantasGanadas) * (this.don('restos')?.valor ?? 1); this.gastaResto(s, q, u); snd('recoger'); this.fx.burst(u.p.clone().setY(.5), 30, 'luz', 3, { up: 2 }); this.gana(n, u.p); this.ui.float(u.p.clone().setY(1.6), `+${n} de ceniza`, '#ffe08a'); this.save(); },
  // Un papel que enseña una de las salas ocultas de la isla que aún no conocías
  async resto_botella(s, r, q, u) {
    const m = this.run.mapa, L = m.piso.salas.filter(x => x.tipo === 'secreta' && !m.conocidas.includes(x.id) && !m.visitadas.includes(x.id) && m.piso.enlaces.some(e => e.secreto && [e.a, e.b].includes(x.id))), e = L.length && m.piso.enlaces.find(e => e.secreto && [e.a, e.b].includes(L[0].id)), de = e && m.piso.salas.find(x => x.id === (e.a === L[0].id ? e.b : e.a)); this.gastaResto(s, q, u); snd('cristal'); this.mode = 'choice';
    await this.ui.lee({ titulo: 'Un papel mojado', texto: e ? `La tinta se ha corrido, pero se lee un nombre: «${de.nombre}». Debajo hay un muro dibujado y una cruz al otro lado.` : 'La tinta se ha corrido del todo. Solo queda el dibujo de una gaviota muy satisfecha.' }, { color: '#9ae0ff' }); if (L.length) m.conocidas.push(L[0].id); this.gana(8, u.p); this.mode = 'explore';
  },
  // Una criatura que se ha quedado atrapada, o que ha entrado con el agua. Sale una rara de los tipos de la marea
  async resto_bicho(s, r, q, u) {
    const K = this.D.islas.mareas[this.marea], R = this.run, P = this.pesosSalvajes(), mias = new Set(this.team.map(c => this.prog.base(c.id))), raras = Object.entries(P).filter(([id]) => this.D.criaturas[id].tipos.some(t => K.tipos.includes(t))), nuevas = raras.filter(([id]) => !mias.has(this.prog.base(id))), L = nuevas.length ? nuevas : raras, pesos = L.length ? Object.fromEntries(L) : P;
    const T = encuentro(this, { prof: 9 }, { i: this.recorrido.i, nivelExtra: this.riesgo('nivel_rival'), dureza: this.dureza(), brio: this.brio(), cuantos: 1, rara: true, pesos }); this.sorteaShiny(T); this.mode = 'trans'; this.heroSpd = 0; await necesita(T.map(traje)); if (this.run !== R) return; this.gastaResto(s, q, u);
    snd('encuentro', { gain: .7 }); this.fx.burst(u.p.clone().setY(.4), 50, 'agua', 4, { up: 3 }); const a = this.spawnAct(traje(T[0])); a.pos.copy(u.p); a.face(this.hero.position.clone().sub(u.p).dot(RIGHT)); a.flash = 1; a.squash(.5, 1.6); this.foeT = T; this.foes = [a]; this.foe = a; this.tr = null; this.visto(); this.mode = 'explore'; return this.fight(false);
  },
  // El buhonero del mar: tres cosas, y solo te llevas una
  async resto_trato(s, r, q, u) {
    const R = this.run, n = this.D.islas.restos[q.tipo].precio * (2 + this.cuantasGanadas), o = { reliquia: Math.round(n * 1.5), mecha: n, corazones: Math.round(n * .6) }, si = k => R.ceniza >= o[k], b = (k, t) => `<button ${si(k) ? '' : 'disabled '}data-v="${k}">${t} · ${icon('ceniza', '#ffc94a', 1)} ${o[k]}</button>`; this.mode = 'choice';
    const v = await this.ui.modal(`<h2>El buhonero del mar</h2><p>Una barca cargada hasta arriba ha entrado con la marea. «Una cosa y me voy, que esto baja».</p>${b('reliquia', 'Una reliquia')}${b('mecha', 'Una mecha')}${b('corazones', 'Dos corazones')}<button class="go" data-v="no" data-enter data-esc>Otro día</button>`); if (!o[v] || !si(v)) { this.mode = 'explore'; return; }
    R.ceniza -= o[v]; this.gastaResto(s, q, u); this.anota('compras'); if (v === 'reliquia') await this.relic('Del fondo de la barca'); else if (v === 'mecha') await this.eligeMecha('Del fondo de la barca'); else this.daCorazones(2, this.hero.position); this.ui.hud(); this.mode = 'explore';
  },

  // ---------- el huerto: se siembra en seco y la lluvia lo hace crecer
  ponHuerto(s, r, P) {
    const q = s.huerto ||= { sembrado: false, crece: false, veces: 0 }, p = this.run.mapa.piso.huertos?.[s.id]; if (!p) return; r.huerto ||= huerto(r, p.x, p.z); const max = COSECHAS + (this.don('huerto')?.valor ?? 0); r.huerto.pon(q.crece ? 2 : q.sembrado ? 1 : 0);
    const T = () => q.crece ? ['Bayas maduras', 'recogerlas'] : q.sembrado ? ['Recién sembrado', 'le hace falta lluvia'] : q.veces >= max ? ['Un huerto', 'la tierra está cansada'] : this.marea === 'baja' ? ['Un huerto', 'sembrar'] : ['Un huerto', 'está encharcado: se siembra en seco'];
    P.push({ resto: true, p: V(p.x, 0, p.z), y: 1.5, cerca: 2, lejos: 6, vale: () => this.pv.limpia(s.id), html: c => `${icon('planta', '#9ae05a', 2)}<b>${T()[0]}</b>${c ? `<span>${T()[1]}</span>` : ''}`, go: async () => {
      if (this.mode !== 'explore') return; if (q.crece) { q.crece = q.sembrado = false; q.veces++; r.huerto.pon(0); snd('recoger'); this.fx.burst(V(p.x, .6, p.z), 40, 'planta', 3, { up: 2 }); this.cura(.35); this.daCorazones(1, this.hero.position); this.item('tesoro', this.hero.position); this.suceso('huerto', {}); this.ui.hud(); return; }
      if (q.sembrado || q.veces >= max || this.marea !== 'baja') return this.no(T()[1]); q.sembrado = true; r.huerto.pon(1); snd('paso'); this.fx.dust(V(p.x, 0, p.z), 16, 1.6); this.diceHeroe('Ahora, que llueva', 1.8);
    } });
  },
  // El mar acaba de cambiar: lo que se nota en toda la isla
  trasMarea(antes, ahora) {
    const R = this.run, piso = R.mapa.piso; this.rebrota(antes, ahora); this.trasPeligro(); if (ahora === 'alta') { for (const s of piso.salas) if (s.huerto?.sembrado) s.huerto.crece = true; for (const q of Object.values(R.islas || {})) for (const s of Object.values(q.salas || {})) if (s.huerto?.sembrado) s.huerto.crece = true; }
    for (const s of piso.salas) { const r = this.pv.sala[s.id]?.room; if (r && s.montada) this.ponRestos(s, r); } this.puntos = R.puntos[this.pv.actual] || [];
    // Solo nombra sitios donde ya has estado; lo demás se encuentra andando
    const L = [...new Set((piso.trae ?? []).filter(q => q.marea === ahora && R.mapa.visitadas.includes(q.sala) && !piso.salas.find(s => s.id === q.sala).gastos?.includes('resto_' + q.id)).map(q => piso.salas.find(s => s.id === q.sala).nombre))], bayas = piso.salas.some(s => s.huerto?.crece);
    const t = [L.length ? `${ahora === 'alta' ? 'El mar ha traído algo a' : 'El mar ha dejado algo en'} ${L.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' y $1')}` : '', bayas ? 'Las bayas han crecido' : '', 'En la hierba hay criaturas nuevas'].filter(Boolean).join('. '); this.wait(1.6).then(() => { if (this.run === R && !this.battle) this.ui.tip(t); });
  },
  // Salas con algo de esta marea por recoger, para el mapa
  conResto(s) { return !!this.isla && this.run.mapa.visitadas.includes(s.id) && (this.restosAqui(s).length > 0 || !!s.huerto?.crece); }
};
export { MAREAS };
