// Minimapa de esquina, en la misma vista isométrica que el juego. Lee run.mapa y no guarda nada.
import { icon } from './icons.js';
const FONDO = { inicio: '#8af0dc', captura: '#a8dc5c', entrenador: '#ff8a3c', capitan: '#ff5a4a', tesoro: '#ffd45a', tienda: '#8af0dc', hoguera: '#ff9a4a', jefe: '#ff5a8a', secreta: '#b896f0', altar: '#ff9a5a', boveda: '#ffd45a', encuentro: '#e0a0ff', zona: '#9ad0ff', guardian: '#ff8a5a', guarida: '#ff9ac8', maestro: '#ff8a5a' };
const DE = { inicio: null, captura: 'planta', entrenador: 'combate', capitan: 'elite', tesoro: 'cofre', tienda: 'ceniza', hoguera: 'hoguera', jefe: 'jefe', secreta: 'duda', altar: 'mecha', boveda: 'cerradura', encuentro: 'ojo', zona: 'escalera', guardian: 'jefe', guarida: 'jaula', maestro: 'elite' };
export const iconoSala = t => DE[t];
export class Minimapa {
  constructor(padre, alPulsar) {
    const b = this.el = document.createElement('button'); b.id = 'mini'; b.type = 'button'; b.setAttribute('aria-label', 'Mapa del piso'); b.innerHTML = '<canvas></canvas><div></div>'; padre.append(b);
    this.c = b.firstChild; this.x = this.c.getContext('2d'); this.i = b.lastChild; this.ico = {}; b.addEventListener('click', e => { e.stopPropagation(); alPulsar?.(); }); this.cam = null;
  }
  // m: run.mapa; h: posición del jugador en unidades respecto a la sala actual; sabe(sala): si se conoce lo que hay dentro; si no, sale un interrogante
  pintar(m, h, conoce, dt = 1) {
    const W = 84, H = 58, x = this.x, P = m.piso, S = Object.fromEntries(P.salas.map(s => [s.id, s])), a = S[m.actual]; if (this.c.width !== W) { this.c.width = W; this.c.height = H; }
    const iso = (i, j) => [i - j, (i + j) / 2], yo = iso(a.rejilla.x + a.ci + h.x / 2, a.rejilla.y + a.cj + h.z / 2); this.cam ||= yo.slice(); const k = 1 - Math.exp(-6 * dt); this.cam = this.cam.map((v, i) => v + (yo[i] - v) * k); const ox = Math.round(W / 2 - this.cam[0]), oy = Math.round(H / 2 - this.cam[1]);
    x.clearRect(0, 0, W, H); const casilla = (i, j, c) => { const [u, v] = iso(i, j); x.fillStyle = c; x.fillRect(ox + u, oy + Math.floor(v), 2, 1); };
    const vis = new Set(m.visitadas), con = new Set(m.conocidas), hay = id => vis.has(id) || con.has(id);
    for (const e of P.enlaces) if ((vis.has(e.a) || vis.has(e.b)) && hay(e.a) && hay(e.b)) for (const [i, j] of e.celdas) casilla(i, j, vis.has(e.a) && vis.has(e.b) ? '#8a7aa4' : '#4a3e60');
    for (const s of P.salas) { if (!hay(s.id)) continue; const es = s.id === m.actual, v = vis.has(s.id), c = es ? '#fff3e0' : v ? '#a898c4' : '#3a3050', b = es ? '#ffb84a' : v ? '#5c4e78' : '#5a4c74'; s.filas.forEach((l, j) => [...l].forEach((q, i) => { if (q !== '#') return; const borde = s.filas[j + 1]?.[i] !== '#' || s.filas[j][i + 1] !== '#' || s.filas[j - 1]?.[i] !== '#' || s.filas[j][i - 1] !== '#'; casilla(s.rejilla.x + i, s.rejilla.y + j, borde ? b : c); })); }
    x.fillStyle = '#160c1e'; x.fillRect(ox + Math.round(yo[0]) - 2, oy + Math.round(yo[1]) - 2, 5, 5); x.fillStyle = '#ff5a3c'; x.fillRect(ox + Math.round(yo[0]) - 1, oy + Math.round(yo[1]) - 1, 3, 3);
    for (const s of P.salas) { const sabe = hay(s.id) && conoce(s), n = sabe ? s.id === P.faro ? 'agua' : DE[s.tipo] : con.has(s.id) ? 'duda' : null; let e = this.ico[s.id]; if (!n || s.id === m.actual || (m.limpias.includes(s.id) && ['captura', 'entrenador', 'capitan', 'secreta', 'encuentro', 'zona', 'guardian', 'guarida', 'maestro'].includes(s.tipo) && s.id !== m.actual)) { if (e) e.hidden = true; continue; }
      if (!e || e._n !== n) { e?.remove(); e = this.ico[s.id] = document.createElement('span'); e._n = n; e.innerHTML = icon(n, sabe ? s.id === P.faro ? '#8ad0ff' : FONDO[s.tipo] : '#b8a8d0', 1); this.i.append(e); } const [u, v] = iso(s.rejilla.x + s.ci, s.rejilla.y + s.cj), px = ox + u + 1, py = oy + v; e.hidden = px < 5 || px > W - 5 || py < 5 || py > H - 5; e.style.left = px / W * 100 + '%'; e.style.top = py / H * 100 + '%'; }
  }
  mostrar(si) { this.el.hidden = !si; } quitar() { this.el.remove(); }
}
