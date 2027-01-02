// Qué mejoras del entrenador cuentan en un combate: las clases, el rasgo de quien lleva el farol y las pasivas ganadas en la partida. Sin DOM.
// "fuente" es la etiqueta que llevan sus efectos: con ella avisa el motor de cuáles se han notado ("mejoras", en motor/motor.js). Se pintan en interfaz/mejoras-ui.js
import { personajeDe } from './personajes.js';
import { rasgoEn, disponible } from './rasgos.js';
import { pasivaDe } from './origen.js';
import { pasivasAves } from './aves.js';
import { pasivasLugares } from './lugares.js';
import { pasivasLeyendas } from './leyendas.js';
import { textoDe } from './mechas.js';

// Lo que hacen los personajes y se nota peleando. Lo demás (llaves, tiendas, correr…) no sale
const PELEA = ['cazador', 'reves', 'rebobina', 'baraja_salvajes', 'captura', 'remate', 'salva', 'purga', 'conserva', 'relevo', 'regreso', 'ritmo', 'alquimia', 'fortaleza', 'hilo', 'devolucion', 'debil', 'venganza', 'apertura', 'ultima', 'pleamar', 'residual'];
// Una clase de lecciones() con la forma que pintan la ficha y el detalle
export const deClase = m => ({ fuente: 'clase.' + m.id, de: 'Tributo', nombre: m.nombre, texto: m.texto, lore: m.lore, icono: m.icono, color: m.color, nivel: m.nivel, max: m.max, textos: m.textos, niveles: m.niveles });
// clases: lo que devuelve lecciones() en roguelike/entrenador.js. todo: también los rasgos que no son de pelear. Devuelve [{ fuente, de, nombre, icono, color, nivel, max, textos, niveles, gastada }]
export function activas(run, clases, todo = false) {
  const L = clases.filter(m => m.nivel).map(deClase);
  const p = personajeDe(run.entrenador), q = rasgoEn(run), efecto = q?.efecto ?? p?.efecto;
  if (p && (todo || PELEA.includes(efecto))) L.push({ fuente: 'rasgo', de: `Rasgo de ${p.nombre}`, nombre: q?.nombre ?? p.pasiva, icono: 'farol', color: p.color, textos: [q?.texto ?? p.texto], gastada: !!q && q.ambito !== 'continuo' && !disponible(run, efecto) });
  for (const o of [pasivaDe(run.origen?.pasiva), ...pasivasAves(run.aves), ...pasivasLugares(run.lugares), ...pasivasLeyendas(run.leyendas)]) if (o?.efectos) L.push({ fuente: 'pasiva.' + o.id, de: 'Pasiva de esta partida', nombre: o.nombre, icono: o.icono, color: o.color, textos: [o.texto] });
  return L;
}
// La build entera, para el mapa y para elegir clase: clases que llevas, huecos libres, mechas (con lo que hace cada nivel) y lo demás. mechas: lo que devuelve mechas() en roguelike/farol.js; tope: su nivel máximo
export function build(run, clases, maxClases, mechas = [], tope = 0) {
  const L = activas(run, clases, true), C = L.filter(m => m.fuente.startsWith('clase.'));
  const M = mechas.map(m => ({ fuente: 'mecha.' + m.id, de: m.prendida ? 'Mecha prendida' : 'Mecha', nombre: m.nombre, icono: m.icono, color: m.color, nivel: m.real, max: Math.max(tope, m.real), textos: [m.dice], niveles: Array.from({ length: Math.max(tope, m.real) }, (_, i) => ({ texto: textoDe(m, i + 1), efectos: [{ id: 'mecha' }] })) }));
  return { clases: C, libres: Math.max(0, maxClases - C.length), otras: [...M, ...L.filter(m => !C.includes(m))] };
}
