// Una partida sin pantalla para probar la captura adaptativa: lo justo de Game que usa roguelike/equilibrio.js
import { J } from './util.js';
import { Progreso } from '../criaturas/progreso.js';
import { crearMotor } from '../motor/motor.js';
import { rng } from '../nucleo/util.js';
import { pesosDe, avanceDe, cifrasDe } from '../roguelike/zonas.js';
// D: el catálogo montado con las plantas. pareja: ids de los titulares. planta: puesto en la lista. nivel: el del equipo y el de la sala
export function partida(D, { pareja, planta = 0, nivel = 1, wins = nivel - 1, first = nivel === 1, semilla = 317 }) {
  const prog = new Progreso(D, {}), rnd = rng(semilla), M = crearMotor(D, rnd), P = D.plantas[planta]; prog.K = D.progreso = J('criaturas/progreso.json');
  const censo = Object.fromEntries(Object.entries(D.criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: c.zonas, evolucionada: !!c.previa, tipos: c.tipos, raiz: c.raiz, cifras: cifrasDe(c) }])), pesos = pesosDe(censo, P, P.id, D.captura, avanceDe(D.plantas, planta));
  const g = { D, M, prog, rnd, run: { wins, planta, first }, pesosSalvajes: () => pesos, nivelSala: () => wins + 1, mk: (id, n, { marca, ...x } = {}) => M.crear(id, n, { ataques: prog.ataques(id, n), habilidad: prog.habilidadDeSerie(id, rnd), ...x }) };
  g.team = pareja.map(id => g.mk(id, nivel)); return g;
}
