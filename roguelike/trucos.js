// Modo trucos: ayudas para probar el juego. Se abre con el botón «···» (interfaz/trucos-ui.js) y nada cuenta hasta que se enciende algo.
// Son métodos de Game (se añaden a su prototipo en game.js). Lo encendido vive en meta.trucos y dura entre partidas.
// El motor los lee en criatura.mods como truco.<id>: solo los lleva tu equipo, porque sus criaturas comparten run.mods.
import { SALAS, ORDEN } from './aves.js';
import { LUGARES } from './lugares.js';
import { LEYENDAS } from './leyendas.js';
import { cuantasShiny } from '../criaturas/trajes.js';
export const TRUCOS = [
  { id: 'dano', nombre: 'Daño infinito', texto: 'Todo golpe tuyo que acierte derriba' },
  { id: 'inmortal', nombre: 'Inmortal', texto: 'Tu equipo no pierde vida' },
  { id: 'primero', nombre: 'Atacar siempre primero', texto: 'Vas antes que cualquier rival' },
  { id: 'acierto', nombre: 'No fallar nunca', texto: 'Tus ataques aciertan siempre' },
  { id: 'pp', nombre: 'PP infinitos', texto: 'Tus movimientos no se gastan' },
  { id: 'captura', nombre: 'Captura segura', texto: 'Tus bolas no fallan con salvajes' },
  { id: 'shiny', nombre: 'Salvajes shiny', texto: 'Desde la próxima sala, salen shiny todas las que tengan su dibujo' }
];
// Por qué un truco no haría nada con los mods que hay puestos, o vacío si funciona
export const pegaTruco = id => id === 'shiny' && !cuantasShiny() ? 'Ninguno de tus mods trae dibujos shiny. Añade uno que los traiga desde Mods, en el menú principal' : '';
// Los que enciende «Modo dios» de una vez
export const DIOS = ['dano', 'inmortal', 'primero', 'acierto'];
export const esDios = activos => DIOS.every(id => activos?.[id]);
export const modsTrucos = activos => Object.fromEntries(TRUCOS.filter(t => activos?.[t.id]).map(t => ['truco.' + t.id, 1]));

const CENIZA = 500, BOLAS = 5;
export const Trucos = {
  truco(id) { return !!this.meta.trucos?.activos?.[id]; },
  // Deja en run.mods justo lo encendido. Una partida con trucos queda apuntada: no entra en los récords
  ponTrucos() { if (!this.run) return; const M = this.run.mods, T = modsTrucos(this.meta.trucos?.activos); for (const k in M) if (k.startsWith('truco.')) delete M[k]; Object.assign(M, T); if (Object.keys(T).length) this.run.trucos = 1; },
  // Enciende o apaga uno, o los de «Modo dios» a la vez
  cambiaTruco(id) {
    const A = (this.meta.trucos ||= {}).activos ||= {}, on = id === 'dios' ? !esDios(A) : !A[id]; for (const k of id === 'dios' ? DIOS : [id]) if (on) A[k] = 1; else delete A[k];
    this.ponTrucos(); this.save(); if (this.battle?.dec && !this.menu.on && !this.ui.key) this.ui.reopen?.(); return on;
  },
  // ¿Se puede usar ahora una acción? Solo andando por la mazmorra o mientras eliges órdenes, para no cortar nada a medias
  puedeTruco(id) {
    if (id === 'torre') return this.puedeIrTorre(); if (id === 'islas') return this.puedeIrIslas();
    if (!this.run || this.menu.on || this.ui.hasModal || this.ui.key) return false; const lucha = !!this.battle?.dec, anda = !this.battle && this.mode === 'explore' && !!this.run.mapa;
    if (id === 'cambista') return anda && !this.enCamara && !this.room.zona && this.clear && !this.sala.vecino && !this.sala.cambista && this.team.length > 0;
    if (id.startsWith('ley_')) return anda && !this.enCamara && !this.room.zona && !!this.archipielago && this.hayLeyenda(id.slice(4));
    if (id.startsWith('lugar_') || id === 'sombra') return anda && !this.enCamara && !this.room.zona && (id === 'sombra' ? this.enHardcore : !this.enPrimera && this.hayLugar(id.slice(6)));
    return id === 'ganar' ? lucha : id === 'camara' || id.startsWith('ave_') ? anda && !this.enCamara && !!(id === 'camara' ? this.guardiana : this.aveDe(id.slice(4))) && this.mode === 'explore' && !this.room.zona : id === 'mapa' ? anda : lucha || anda;
  },
  haceTruco(id) {
    if (!this.puedeTruco(id)) return false; if (id === 'torre') { this.irTorre(); return true; } if (id === 'islas') { this.irIslas(); return true; } this.run.trucos = 1; const p = this.hero.position;
    if (id === 'ganar') { this.battle.corta(); return true; }
    if (id === 'curar') for (const c of this.team) { c.vida = c.vidaMax; this.M.descansa(c); }
    if (id === 'ceniza') this.run.ceniza += CENIZA;
    if (id === 'bolas') this.daBolas(BOLAS, p);
    if (id === 'mapa') this.revelaPlanta();
    if (id === 'cambista') { const L = this.D.trueques.lista; this.sala.cambista = { id: L[Math.floor(Math.random() * L.length)].id, resto: [] }; const v = this.ponCambistaEn(this.sala, this.room); if (v) this.puntos = this.run.puntos[this.sala.id]; return !!v; }
    if (id === 'camara') { this.run.origen.fin = ''; this.entraCamara(); return true; }
    if (id.startsWith('ave_')) { const o = this.run.aves, k = id.slice(4); o.hechas = o.hechas.filter(q => q !== k); o.perdidas = (o.perdidas ?? []).filter(q => q !== k); o.armonia = false; this.entraAve(k); return true; }
    if (id.startsWith('ley_')) { this.trucoLeyenda(id.slice(4)); return true; }
    if (id.startsWith('lugar_')) { const o = this.run.lugares, k = id.slice(6); for (const q of ['hechos', 'perdidos']) o[q] = o[q].filter(x => x !== k); this.entraLugar(k); return true; }
    if (id === 'sombra') { this.entraSombra(); return true; }
    this.ui.hud(); if (this.battle) this.ui.reopen?.(); return true;
  }
};
export const ACCIONES = [
  { id: 'ganar', nombre: 'Ganar el combate ya' },
  { id: 'curar', nombre: 'Curar al equipo' },
  { id: 'torre', nombre: 'Ir a la torre de Akari' },
  { id: 'islas', nombre: 'Ir a las islas, aún a medio hacer' },
  { id: 'ceniza', nombre: `+${CENIZA} de ceniza` },
  { id: 'bolas', nombre: `+${BOLAS} bolas` },
  { id: 'mapa', nombre: 'Ver el mapa entero' },
  { id: 'cambista', nombre: 'Traer a quien cambia criaturas' },
  { id: 'camara', nombre: 'Ir a la sala sin nombre' },
  ...ORDEN.map(id => ({ id: 'ave_' + id, nombre: `Ir a la sala ${'I'.repeat(SALAS[id].cifra)}` })),
  ...Object.entries(LEYENDAS).filter(([id]) => id !== 'azul').map(([id, l]) => ({ id: 'ley_' + id, nombre: `Islas: ${{ roja: 'la isla que a veces está', tierra: 'la carrera del diluvio', mar: 'La Brecha' }[id] ?? l.nombre.toLowerCase()}` })),
  ...Object.entries(LUGARES).map(([id, l]) => ({ id: 'lugar_' + id, nombre: `Akari: ${l.nombre.toLowerCase()}` })),
  { id: 'sombra', nombre: 'Hardcore: la sala sin luz' }
];
