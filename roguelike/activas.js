// Qué mejoras del entrenador cuentan en un combate: las clases, el rasgo de quien lleva el farol y las pasivas ganadas en la partida. Sin DOM.
// "fuente" es la etiqueta que llevan sus efectos: con ella avisa el motor de cuáles se han notado ("mejoras", en motor/motor.js). Se pintan en interfaz/mejoras-ui.js
import { personajeDe } from './personajes.js';
import { rasgoEn, disponible } from './rasgos.js';
import { pasivaDe } from './origen.js';
import { pasivasAves } from './aves.js';
import { pasivasLugares } from './lugares.js';

// Lo que hacen los personajes y se nota peleando. Lo demás (llaves, tiendas, correr…) no sale
const PELEA = ['captura', 'remate', 'salva', 'purga', 'conserva', 'relevo', 'regreso', 'ritmo', 'alquimia', 'fortaleza', 'hilo', 'devolucion', 'debil', 'venganza', 'apertura', 'ultima', 'residual'];
// clases: lo que devuelve lecciones() en roguelike/entrenador.js. Devuelve [{ fuente, de, nombre, icono, color, nivel, max, textos, gastada }]
export function activas(run, clases) {
  const L = clases.filter(m => m.nivel).map(m => ({ fuente: 'clase.' + m.id, de: 'Clase de entrenador', nombre: m.nombre, icono: m.icono, color: m.color, nivel: m.nivel, max: m.max, textos: m.textos }));
  const p = personajeDe(run.entrenador), q = rasgoEn(run), efecto = q?.efecto ?? p?.efecto;
  if (p && PELEA.includes(efecto)) L.push({ fuente: 'rasgo', de: `Rasgo de ${p.nombre}`, nombre: q?.nombre ?? p.pasiva, icono: 'farol', color: p.color, textos: [q?.texto ?? p.texto], gastada: !!q && q.ambito !== 'continuo' && !disponible(run, efecto) });
  for (const o of [pasivaDe(run.origen?.pasiva), ...pasivasAves(run.aves), ...pasivasLugares(run.lugares)]) if (o?.efectos) L.push({ fuente: 'pasiva.' + o.id, de: 'Pasiva de esta partida', nombre: o.nombre, icono: o.icono, color: o.color, textos: [o.texto] });
  return L;
}
