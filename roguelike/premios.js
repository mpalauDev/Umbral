// Lo que da un entrenador al vencerle: una sola cosa, al azar y sin elegir. Te la entrega en la misma sala, sin abrir ninguna pantalla. Las reliquias y las mechas no salen aquí: son de los cofres y de los jefes.
// Los premios son piso.premios en partida.json. sorteaBotin y quienSube, sin gráficos; Premios son métodos de Game (se añaden a su prototipo en game.js).
import { icon } from '../interfaz/icons.js';
import { entrega } from '../interfaz/entrega.js';
import { snd } from '../audio/audio.js';

// La fila que toca, o undefined si no hay ninguna. elite: si la da un rival de élite, que tiene otros pesos. vale(fila): si ahora sirve de algo
export function sorteaBotin(K, elite, vale, rnd) {
  const peso = p => p.peso[elite ? 1 : 0] ?? 0, L = K.lista.filter(p => peso(p) > 0 && vale(p)); let r = rnd() * L.reduce((s, p) => s + peso(p), 0); return L.find(p => (r -= peso(p)) < 0) ?? L.at(-1);
}
// A quién le toca subir: a la criatura de menos nivel; si empatan, a la que va antes en el equipo
export const quienSube = equipo => equipo.reduce((m, c) => !m || c.nivel < m.nivel ? c : m, null);

export const Premios = {
  // La bola de una fila: la calidad cuenta desde 1, de peor a mejor de las que haya en el juego o en el mod
  bolaPremio(p) { return this.D.bolas[p.calidad - 1]; },
  // ¿Queda algo de esta planta por enseñar en el mapa?
  get mapaPorVer() { const m = this.run.mapa; return !this.planoEntero && this.run.vista !== this.run.planta && m.piso.salas.some(s => s.tipo !== 'secreta' && !m.visitadas.includes(s.id) && !m.conocidas.includes(s.id)); },
  valePremio(p) { const b = p.bolas && this.bolaPremio(p); return (!p.bolas || !!b && b.desde <= this.puesto + 1) && (!p.mapa || this.mapaPorVer); },
  // tr: el entrenador vencido, de donde sale el botín; nombre: cómo se llama
  async premioEntrenador(tr, nombre, elite) {
    const q = sorteaBotin(this.D.piso.premios, elite, p => this.valePremio(p), this.rnd); if (!q) return; const R = this.run, b = q.bolas && this.bolaPremio(q), c = q.nivel ? quienSube(this.team) : null, color = this.menu.obj.rarezas[q.rareza]?.color ?? '#ffd45a';
    await entrega(this, { de: nombre, desde: tr.mid, color, dib: b ? this.ui.dibBola(b.id, 2.5) : icon(q.icono, color, 4), nombre: b ? `${q.bolas} × ${b.nombre}` : q.nombre, texto: b ? b.texto : c ? `${c.nombre} sube ${q.nivel === 1 ? '1 nivel' : `${q.nivel} niveles`}` : q.texto });
    if (this.run !== R) return; snd('recoger');
    if (b) this.ponBola(b.id, q.bolas); this.daLlaves(q.llaves, this.hero.position, true); if (q.mapa) this.revelaPlanta(false); this.ui.hud();
    if (c) { await this.creceCon({ nivel: q.nivel }, c); this.mode = 'choice'; }
  }
};
