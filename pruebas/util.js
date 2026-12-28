import { readFileSync, existsSync } from 'node:fs';
import { leeCarpeta, presta, revisa } from '../contenido/cargador.js';
import { proyecta, monta } from '../contenido/proyeccion.js';
const R = new URL('../', import.meta.url);
export const J = f => JSON.parse(readFileSync(new URL(f, R), 'utf8')), legado = f => J('pruebas/legado/' + f);
export const leeDisco = async f => existsSync(new URL(f, R)) ? J(f) : null;
export const ajustes = J('combate/ajustes.json');
export const abre = async id => { const p = await leeCarpeta(id, leeDisco); p.avisos = revisa(p, ajustes); return p; };
// El catálogo que traía el juego antes de los 1000 bichos genéricos: con él se compara el motor nuevo con el antiguo
export const abreLegado = async () => { const p = await leeCarpeta('umbral', async f => await leeDisco(f.replace('paquetes/umbral/', 'pruebas/legado/catalogo/'))); p.tablas = await presta(p, leeDisco, ajustes); p.avisos = revisa(p, ajustes); return p; };
export const resto = () => ({ ajustes, partida: J('roguelike/partida.json'), equipos: J('entrenadores/equipos.json') });
export const montar = (p, version, opciones = resto()) => monta(proyecta(p, version), p.juego, opciones);
export const azar = s => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
