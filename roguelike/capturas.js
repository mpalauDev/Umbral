// Salas de captura: varias hierbas, charcas y puntos de pesca donde elegir. Solo se pelea en uno: al entrar en combate, los demás se vacían. Las reglas del reparto, en sitios.js; los datos, en piso.captura.sitios de partida.json.
import * as THREE from '../vendor/three.module.min.js';
import { sortearSitios, colocarSitios, pesosSitio } from './sitios.js';
import { encuentro } from './equilibrio.js';
import { plantaMata } from '../escenario/mata.js';
import { ponCharca } from '../escenario/charca.js';
import { necesita } from '../criaturas/actor.js';
import { icon, TC, TN } from '../interfaz/icons.js';
import { rng, hex } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), tono = c => hex(parseInt(c.slice(1), 16)), tactil = () => matchMedia('(pointer:coarse)').matches;

export const Capturas = {
  // Un sitio que pide una habilidad que aún no tienes. Si nadie la da en este catálogo, no se pide
  sitioCerrado(clase) { return !!clase.don && !!this.D.dones?.some(d => d.efecto === clase.don) && !this.don(clase.don); },
  // Quién se esconde en cada sitio de la sala, a la medida de tu pareja. Se rehace si ha cambiado tu equipo
  llenaSitios(s, firma) {
    if (s.firma === firma) return; const raro = this.suerte(s), marca = this.marcaSala(s);
    // la marca y el rastro raro de la sala son del primer sitio, que siempre es una hierba
    const suya = this.erranteEn(s), donde = s.sitios.findIndex(q => q.clase.forma === 'hierba'); s.sitios.forEach((q, i) => { q.grupo = this.grupoSitio(s, q.clase, { marca: i ? '' : marca, rara: !i && !!raro.raras, anteriores: q.anteriores, errante: i === donde ? suya : null }); });
    s.criaturas = s.sitios.flatMap(q => q.grupo.map(c => c.id)); s.firma = firma;
  },
  // Los dos salvajes de un sitio de esa clase, a la medida de tu pareja
  grupoSitio(s, clase, { marca = '', rara = false, anteriores, errante = null } = {}) {
    const R = this.run, entre = R.first && !clase.tipos ? R.sts.flatMap(id => this.D.partidaDemo.starters[id]?.primera ?? []) : [], pesos = pesosSitio(this.pesosSalvajes(), Object.fromEntries(Object.entries(this.censo).filter(([, q]) => !this.legendarias.has(q.num))), clase, { planta: this.planta, K: this.D.captura, tramo: this.tramo });
    const grupo = encuentro(this, { prof: s.prof, anteriores }, { i: this.recorrido.i, nivelExtra: this.riesgo('nivel_rival'), dureza: this.dureza(), brio: this.brio(), marca, rara, entre, pesos, legendaria: clase.forma !== 'hierba' ? null : this.enPrimera ? this.legendariaSalvaje() : errante }); if (errante && grupo[0]?.id === errante) this.marcaErrante(grupo[0]);
    this.sorteaShiny(grupo); if (clase.forma === 'pesca') for (const c of grupo) c.pescada = true;
    return grupo;
  },
  // Monta los sitios en la sala r. fijos: [[x, z]], si la sala ya dice dónde van sus hierbas (las zonas). Devuelve false si no cabe ninguno
  ponSitios(s, r, fijos = null) {
    const K = this.D.piso.captura.sitios, rnd = rng(s.semilla + 41); if (!K) return false;
    s.sitios ??= fijos ? sortearSitios({ ...K, hierbas: [fijos.length, fijos.length], clases: K.clases.filter(c => c.forma === 'hierba') }, rnd).map((clase, i) => ({ clase, x: fijos[i][0], z: fijos[i][1] })) : colocarSitios(sortearSitios(K, rnd), { lim: r.lim, free: r.free, entradas: r.doors.filter(d => !d.tapa).map(d => r.entrada(d.puerta.enlace)) }, rnd); if (!s.sitios.length) return false;
    this.llenaSitios(s, this.firmaSalvaje()); necesita(s.criaturas); this.foeT = null; this.mata = null;
    r.sitios ??= s.sitios.map((q, i) => {
      const p = V(q.x, 0, q.z), c = q.clase, m = c.forma === 'hierba' ? plantaMata(r, p, (x, z) => r.free(x, z, .12), rnd, c.color && tono(c.color)) : ponCharca(r, p, c.radio, { pesca: c.forma === 'pesca', mira: this.miraPesca(r, p, c.radio), semilla: s.semilla + i });
      m.clase = c; m.sitio = q; m.tope = { x: p.x, z: p.z, r: c.radio }; m.suerte = i ? this.D.gimnasios.salvajes.suerte[0] : this.suerte(s); return m;
    });
    // se pesca desde la orilla, y sin la habilidad el agua no se pisa
    for (const m of r.sitios) { const cierra = m.clase.forma === 'pesca' || m.clase.forma === 'agua' && this.sitioCerrado(m.clase), i = r.colliders.indexOf(m.tope); if (cierra && i < 0) r.colliders.push(m.tope); if (!cierra && i >= 0) r.colliders.splice(i, 1); }
    const hu = r.sitios.find(m => m.sitio.grupo[0].errante), luce = (m, c, i) => { r.luzMarca ||= this.luz(r, m.p.clone().setY(1), c, 4.5, i, 2); }, marca = this.marcaDe(r.sitios[0].sitio.grupo[0].marca), su = this.suerte(s); if (hu) luce(hu, tono(TC[this.D.criaturas[hu.sitio.grupo[0].id].tipos[0]]), 1.6); if (marca) luce(r.sitios[0], tono(marca.color), 1.3); if (su.color) luce(r.sitios[0], tono(su.color), 1.5);
    this.quitaCarteles(); this.puntos.push(...r.sitios.map(m => this.puntoSitio(m)));
    if (marca) this.ensenaAviso('marca', 'Una de las hierbas echa chispas: hay una criatura marcada. Es más dura, pero si la capturas conserva su ventaja.');
    this.ensenaAviso('sitios', 'Zona de captura. Elige bien dónde probar suerte: en cuanto empiece un combate, los demás sitios se vacían.'); return true;
  },
  // La lista de cosas a mano se guarda con la sala: se cambia sin hacer otra
  quitaCarteles() { for (let i = this.puntos.length - 1; i >= 0; i--) if (this.puntos[i].sitio) this.puntos.splice(i, 1); },
  // Hacia dónde sale el embarcadero: el lado de la charca con más suelo libre
  miraPesca(r, p, radio) { let a = 0, m = -1; for (let i = 0; i < 16; i++) { const b = i / 16 * Math.PI * 2, x = Math.cos(b), z = Math.sin(b); let n = 0; for (const d of [.7, 1.2, 1.8]) if (r.free(p.x + x * (radio + d), p.z + z * (radio + d), .35)) n++; n += (x + z) * .2; if (n > m) { m = n; a = b; } } return a; },
  // El cartel de un sitio: su nombre, qué tipos salen o qué te falta para usarlo. El de pesca es además donde se pulsa
  puntoSitio(m) {
    const c = m.clase, cerrado = this.sitioCerrado(c), pesca = c.forma === 'pesca', don = cerrado && this.D.dones.find(d => d.efecto === c.don), sale = c.tipos ? c.tipos.map(t => icon(t, TC[t], 1)).join('') + `<span>${c.tipos.length > 2 ? '' : c.tipos.map(t => TN[t]).join(' ')}</span>` : `<span>${c.pista}</span>`;
    const de = () => m.sitio.grupo[0], huellas = () => { const q = this.D.criaturas[de().id]; return `${icon(q.tipos[0], TC[q.tipos[0]], 2)}<b>Huellas recientes</b><span>${String(q.nombre).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)} está aquí</span>`; }; // las errantes sí se anuncian: hay que poder ir a por ellas
    const html = `${icon(c.icono, c.tinte, 2)}<b>${c.nombre}</b>${cerrado ? `<span>Te falta «${don.nombre}»</span>` : sale}`;
    return { sitio: true, p: m.p, y: pesca ? 1.5 : 2, cerca: pesca && !cerrado ? c.radio + 1.1 : 0, lejos: tactil() ? 20 : c.radio + 3.4, html: () => de()?.errante ? huellas() : html, go: () => { if (!m.quieta) this.entraSitio(m, false, pesca); } };
  },
  // El sitio que tienes más cerca de los que se pisan pasa a ser la mata de la sala, con lo que esconde
  eligeSitio() {
    const L = this.room?.sitios; if (!L || this.clear && !this.room.zona) return; const h = this.hero.position; let c = null, d = 1e9;
    for (const m of L) if (!m.quieta && m.clase.forma !== 'pesca' && !this.sitioCerrado(m.clase)) { const q = Math.hypot(m.p.x - h.x, m.p.z - h.z); if (q < d) { d = q; c = m; } } if (c !== this.mata) { this.mata = c; this.foeT = c && c.sitio.grupo.map(q => structuredClone(q)); } // copias: si hay que repetir el combate, vuelven enteros
  },
  async entraSitio(m, golpe, pesca) {
    this.mata = m; this.foeT = m.sitio.grupo.map(q => structuredClone(q));
    if (pesca) {
      if (!await this.lanza(m.p.clone())) return; // lo mismo que en las zonas (zona.js)
    }
    return this.asalta(golpe);
  },
  // Empieza el combate en el sitio m, o pescando en una zona si falta: los demás se vacían y ya no se puede entrar en ellos
  vaciaSitios(m) {
    const r = this.room; if (r.zona) this.sala.sinHierba = true; if (!r.sitios) return; this.quitaCarteles();
    for (const q of r.sitios) { q.baja(); if (q.clase.forma !== 'hierba' && !r.colliders.includes(q.tope)) r.colliders.push(q.tope); } // nadie pelea dentro del agua
    // de una charca se sale a la orilla, hacia quien ha entrado
    if (m && m.clase.forma !== 'hierba') { const h = this.hero.position, d = h.clone().sub(m.p).setY(0); if (d.length() < .1) d.set(1, 0, 1); d.normalize(); const l = V(-d.z, 0, d.x); m.focos.forEach((f, i) => { f.x = m.p.x + d.x * .4 + l.x * (i ? .7 : -.7); f.z = m.p.z + d.z * .4 + l.z * (i ? .7 : -.7); }); }
  },
  // Si el equipo se levanta y hay que repetir el combate, la sala vuelve a tener sus sitios
  reponSitios(r) { if (r.zona) this.sala.sinHierba = false; if (!r.sitios) return; for (const m of r.sitios) if (m.brota) m.brota(); else m.quieta = false; this.mata = null; },
  // Al ir hacia donde has tocado se rodean los sitios, salvo aquel al que vas
  estorbaSitio(x, z) { const D = this.destino?.p; return !!this.room?.sitios?.some(m => !m.quieta && Math.hypot(m.p.x - x, m.p.z - z) < m.r + .15 && !(D && Math.hypot(m.p.x - D.x, m.p.z - D.z) < m.r)); },
  mueveSitios(dt) {
    for (const m of this.room?.sitios || []) { m.tick(dt, this.time); if (m.quieta) continue; const q = m.focos[Math.random() * 2 | 0]; if (q.k <= .5) continue;
      if (m.clase.forma === 'hierba') { if (Math.random() < dt * 5) this.fx.burst(V(q.x, .8, q.z), 2, 'planta', 1.2, { up: 1, l: .6, x: { add: 0 } }); } else if (Math.random() < dt * 1.6) { this.fx.ring(V(q.x, .08, q.z), .55, 'agua', .5); this.fx.burst(V(q.x, .1, q.z), 3, 'agua', 1, { up: 1.4, l: .4, x: { add: 0 } }); } }
  }
};
