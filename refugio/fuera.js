// De puertas afuera: une el Refugio, su exterior y el Salón de la Fama, y lleva al capitán, el mapamundi y el viaje en barco.
// toHub (nucleo/game.js) llama a enRefugio, que devuelve true cuando hay que empezar una partida (la planta va en g.salida y lo demás en g.encargo) o false si se sale al título.
import { RIGHT } from '../render/gfx.js';
import { snd } from '../audio/audio.js';
import { Trainer, loadTrainer, necesita, medidas, cargada } from '../criaturas/actor.js';
import { dialogo } from '../interfaz/dialogo.js';
import { mapamundi } from '../interfaz/mapamundi.js';
import { completada, regionDe, tramoDe, abierta } from '../roguelike/regiones.js';
import { enterHub } from './hub.js';
import { buildExterior, PUENTE } from './exterior.js';
import { enSalon } from './salon.js';
import { pasea } from './paseo.js';
import { V } from './piezas-exterior.js';

const num = c => parseInt(c.slice(1), 16), CAPITAN = 'capitan';
// Mientras dura una escena, cualquier tecla, toque o botón del mando la salta. Devuelve { va: si se ha saltado, fin() }
function saltable(g) {
  const q = { va: false }, b = document.createElement('button'); b.className = 'salta'; b.textContent = 'Saltar'; document.body.append(b); const t0 = performance.now(), salta = () => { if (performance.now() - t0 > 300) q.va = true; }; b.onclick = () => { q.va = true; }; g.ui.key = salta;
  q.fin = () => { if (g.ui.key === salta) g.ui.key = null; b.remove(); }; return q;
}
const pausa = async (g, s, q) => { for (let t = 0; t < s && !q.va; t += .1) await g.wait(.1); };

// Un estandarte en la fachada por cada región completada; dorado si también lo está en Hardcore
export const estandartes = (K, meta) => K.lista.filter(r => completada(meta, r.id) || completada(meta, r.id, true)).map(r => ({ color: num(r.color), oro: completada(meta, r.id, true) }));

export async function enRefugio(g) {
  g.encargo = null; let desde = 'inicio';
  for (;;) {
    const v = await enterHub(g, desde); if (v !== 'fuera') return v; let de = 'casa';
    for (;;) { const f = await enExterior(g, de); if (f === 'casa') { desde = 'fuera'; break; } if (f === 'salon') { if (await enSalon(g) === false) return false; de = 'salon'; continue; } return f; }
  }
}

// Criaturas que ya conoces y pasean por el jardín. No chocan ni gastan luces
async function vecinas(g, p) {
  const D = g.D, C = D.criaturas, L = (g.meta.seen || []).filter(i => C[i] && C[i].rareza !== 'jefe' && !D.piso.legendarios?.numeros.includes(C[i].num)), T = L.sort(() => Math.random() - .5).slice(0, 9); await Promise.race([necesita(T), new Promise(r => setTimeout(r, 2500))]);
  const sitios = [[-16, 2.6], [-9.5, 4.4], [-6, 3.6], [6.5, 3.6], [-11, 5]], vienen = T.filter(i => cargada(i) && medidas(i).alto <= 56).slice(0, sitios.length); if (g.room !== p.room) return;
  p.gente = vienen.map((id, i) => { const a = g.spawnAct(id), [x, z] = sitios[i]; a.lit = 0; a.pos.set(x, 0, z); return { a, c: [x, z], va: null, espera: 1 + Math.random() * 3 }; });
}
function pasean(g, p, dt) {
  for (const q of p.gente || []) { const a = q.a; if (a.off) continue; if (q.va) { const d = q.va.clone().sub(a.pos).setY(0), l = d.length(); if (l < .08) { q.va = null; q.espera = 1.5 + Math.random() * 5; continue; } d.normalize(); a.pos.addScaledVector(d, Math.min(l, dt * .9)); a.face(d.dot(RIGHT)); a.y = Math.abs(Math.sin(g.time * 8)) * .1; }
    else { a.y = 0; if ((q.espera -= dt) < 0) { const n = V(q.c[0] + (Math.random() - .5) * 3.4, 0, q.c[1] + (Math.random() - .5) * 2.4); if (p.room.free(n.x, n.z, .4) && p.room.free((n.x + a.pos.x) / 2, (n.z + a.pos.z) / 2, .4)) q.va = n; else q.espera = .4; } } }
}

// La primera vez, el puente se levanta tabla a tabla
async function alzaPuente(g, p) {
  const { room } = p, m = g.meta; g.mode = 'cine'; const q = saltable(g); p.camara = V(-.4, 0, .8); await pausa(g, .9, q); snd('ui_confirmar');
  for (const t of room.tablas) { t.visible = true; if (q.va) { t.position.y = 0; continue; } g.tween(.3, k => { t.position.y = 3.2 * (1 - k * k); }).then(() => { snd('golpe', { gain: .45, rate: 1.2 + Math.random() * .3 }); g.gfx.shake = Math.max(g.gfx.shake, .05); }); await g.wait(.11); }
  await g.wait(q.va ? .05 : .4); for (const t of room.tablas) t.position.y = 0; room.ponPuente(true); g.fx.burst(V(0, 1.2, PUENTE.z), 60, 'luz', 5, { up: 2 }); g.fx.ring(V(0, .6, PUENTE.z), 3.4, 'luz'); snd('mejora'); m.regiones.puente = 1; g.save(); g.ui.banner('El puente está en pie', 'El puerto queda al otro lado', 'luz', true);
  await pausa(g, 1.4, q); q.fin(); p.camara = null;
}

// Subir a bordo y zarpar. Se puede saltar en cualquier momento
async function zarpa(g, p, r) {
  const { room, h } = p, nave = room.nave, q = saltable(g); g.mode = 'cine'; p.root.hidden = true; const a = h.position.clone(), b = V(13.2, 0, .5), c = V(13.4, .3, -1.6), anda = async (de, a2, s) => { h.rotation.y = Math.atan2(a2.x - de.x, a2.z - de.z); g.heroSpd = .8; await g.tween(q.va ? .01 : s, t => { h.position.lerpVectors(de, a2, t); p.alto = h.position.y; }); };
  p.aBordo = true; await anda(a, b, .9); await anda(b, c, .8); g.heroSpd = 0; h.rotation.y = Math.PI / 2; room.pasarela.visible = false; p.cap?.face(1); snd('ui_confirmar'); snd('escaleras');
  const x0 = nave.position.x; p.camara = V(14.5, 0, -1); await g.tween(q.va ? .01 : 4.6, t => { const k = t * t * 15; nave.position.x = x0 + k; h.position.set(c.x + Math.min(2.7, t * 9) + k, nave.position.y + 1.19, -2.1); if (p.cap) { p.cap.pos.set(c.x - 1.7 + k, 0, -2.1); p.cap.alza = nave.position.y + 1.19; } p.camara.x = 14.5 + k * .92; if (Math.random() < .5) g.fx.p(nave.position.x - 4.4, -.4, -2.1 + (Math.random() - .5) * 1.6, { vy: .5, vx: -1.2, vz: (Math.random() - .5) * 1.4, l: 1, s: 4, s2: 2, ramp: 'agua', g: 1.4, fade: 1 }); if (t > .82) { g.gfx.wipeAt = h.position.clone().setY(2); g.gfx.wipe = Math.min(g.gfx.wipe, 1 - (t - .82) / .18); } });
  g.gfx.wipe = 0; g.gfx.wipeAt = null; q.fin(); g.salida = tramoDe(g.D.plantas, r).desde;
}

export function enExterior(g, desde = 'casa') {
  const m = g.meta, K = g.D.regiones, R = m.regiones, casa = desde === 'casa', entero = !!R.puente; let capitan = null;
  const cartel = (p, t, L) => p.abre(() => g.ui.modal(`<h2>${t}</h2>${L.map(q => `<p>${q}</p>`).join('')}<button class="go" data-v="ok" data-k="Escape" data-enter>Seguir</button>`));
  async function habla(p) {
    await p.abre(async () => {
      const s = K.lista.find(r => r.tras && abierta(K, m, r.id) && tramoDe(g.D.plantas, r) && !completada(m, r.id)), hechas = K.lista.filter(r => completada(m, r.id)).length;
      if (!R.capitan) { await dialogo(g, CAPITAN, ['¡Eh! ¿Tú eres quien ha limpiado la casa de cristal? Te hacía más alto. No te ofendas, me pasa con todo el mundo.', 'Soy Brea. Este barco lleva doce años amarrado esperando a que alguien arreglara ese puente.', s ? `Al otro lado del agua está ${s.nombre}. ${s.texto} Cuando quieras, zarpamos.` : 'Tengo el mapa a bordo. Elige rumbo y suelto la amarra.', 'Una cosa más. Lo que llevas encima se queda aquí: allí se empieza de cero. Las mañas, esas sí viajan contigo.']); R.capitan = 1; g.save(); }
      else if (Math.random() < .5) await dialogo(g, CAPITAN, [[hechas > 1 ? 'Se habla de ti en dos orillas. En una bien y en la otra, también bien, pero con miedo.' : 'El viento viene de Akari. Huele a farol recién encendido.', 'He soñado con esa costa que no sale en los mapas. Me saludaba. No le devolví el saludo.', 'La marea está de tu parte. Yo también, pero la marea es más puntual.', 'Si oyes una campana de noche en el mar, no preguntes. Rema.'][Math.floor(Math.random() * 4)]]);
      const v = await mapamundi(g, s?.id ?? K.lista[0].id); if (!v) return; const r = regionDe(K, v.id);
      if (v.hardcore && await g.ui.modal(`<h2>${r.nombre} en Hardcore</h2><ul class="hc">${K.hardcore.avisos.map(t => `<li>${t}</li>`).join('')}</ul><p>No se puede combinar con las sombras.</p><button class="go" data-v="si" data-k="1" data-enter>Zarpar en Hardcore</button><button class="lnk" data-v="" data-k="Escape">Mejor no</button>`) !== 'si') return;
      if (!await g.pideNombres(m.dos ? 2 : 1, 'Aún no, volver al muelle', 'Zarpar')) return; g.encargo = { hardcore: v.hardcore }; await zarpa(g, p, r); p.zarpo = true;
    }); if (p.zarpo) p.fin(true);
  }
  return pasea(g, {
    build: () => buildExterior(g, { estandartes: estandartes(K, m), entero }), titulo: 'El exterior', sub: 'Junto al Refugio', inicio: casa ? [-13, -.7, Math.PI * .25] : [-6.1, -1.6, Math.PI * .25],
    sitios: p => { const r = p.room; return [
      { k: 'casa', p: r.casa, r: 1.5, y: 3.4, name: 'El Refugio', verb: 'Entrar', ic: 'hoguera', c: '#ffc070', solo: true, go: () => { snd('escaleras'); p.fin('casa'); } },
      { k: 'salon', p: r.salon, r: 1.5, y: 3.3, name: 'Salón de la Fama', verb: 'Entrar', ic: 'cofre', c: '#ffd45a', solo: true, go: () => { snd('escaleras'); p.fin('salon'); } },
      { k: 'cap', p: r.muelle, r: 1.9, y: 2.5, at: r.capitan, name: g.T[CAPITAN]?.nombre ?? 'Capitán', verb: 'Hablar y ver el mapa', ic: 'escalera', c: '#8af0dc', oculto: () => !r.puenteEntero(), go: () => habla(p) },
      { k: 'oeste', p: r.oeste, r: 1.4, y: 2, name: 'Camino cerrado', verb: 'Leer el cartel', ic: 'cerradura', c: '#c8a878', go: () => cartel(p, 'Camino cortado', ['El sendero del oeste sigue en obras y nadie recuerda quién las encargó.', 'Debajo, escrito a mano: «Yo sí me acuerdo. Es que no me creéis».']) },
      { k: 'sur', p: r.sur, r: 1.4, y: 2, name: 'Embarcadero viejo', verb: 'Leer el cartel', ic: 'cerradura', c: '#c8a878', go: () => cartel(p, 'Embarcadero cerrado', ['El último barco salió hacia una costa que no viene en las cartas.', 'La fecha está borrada. Las tablas, todavía húmedas.']) }
    ]; },
    alMontar: async p => { await loadTrainer(CAPITAN); if (g.room !== p.room) return; capitan = p.cap = new Trainer(g, CAPITAN); g.actors.add(capitan); capitan.pos.copy(p.room.capitan); capitan.lit = 0; capitan.face(-1); void vecinas(g, p); },
    alEmpezar: async p => { if (!entero) await alzaPuente(g, p); },
    tick: (dt, p) => { p.room.vive(dt, g.time, g.fx, p.h.position); pasean(g, p, dt); if (capitan && !p.aBordo) capitan.face(p.h.position.clone().sub(capitan.pos).dot(RIGHT)); if (p.aBordo) p.room.altura = null; }
  });
}
