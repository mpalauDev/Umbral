// Lo que da un entrenador al vencerle: se elige una carta entre varias, y siempre hay una de subir de nivel. Las reliquias y las mechas no salen aquí: son de los cofres y de los jefes.
// Los premios son piso.premios en partida.json. reparte, sin gráficos; Premios son métodos de Game (se añaden a su prototipo en game.js).
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';

// Las cartas de esta vez. elite: si las da un rival de élite, que tiene otros pesos. vale(fila): si ahora sirve de algo. Nunca salen dos del mismo grupo; una fila sin grupo va por su cuenta
export function reparte(K, elite, vale, rnd) {
  const peso = p => p.peso[elite ? 1 : 0] ?? 0, L = [], saca = T => {
    let r = rnd() * T.reduce((s, p) => s + peso(p), 0); const p = T.find(q => (r -= peso(q)) < 0) ?? T.at(-1); if (p) L.push(p); return !!p;
  }, quedan = () => K.lista.filter(p => peso(p) > 0 && vale(p) && !L.some(q => q === p || p.grupo && q.grupo === p.grupo));
  saca(quedan().filter(p => p.nivel)); while (L.length < K.opciones && saca(quedan())); return L;
}

export const Premios = {
  // La bola de una fila: la calidad cuenta desde 1, de peor a mejor de las que haya en el juego o en el mod
  bolaPremio(p) { return this.D.bolas[p.calidad - 1]; },
  // ¿Queda algo de esta planta por enseñar en el mapa?
  get mapaPorVer() { const m = this.run.mapa; return !this.planoEntero && this.run.vista !== this.run.planta && m.piso.salas.some(s => s.tipo !== 'secreta' && !m.visitadas.includes(s.id) && !m.conocidas.includes(s.id)); },
  valePremio(p) { const b = p.bolas && this.bolaPremio(p); return (!p.bolas || !!b && b.desde <= this.run.planta + 1) && (!p.mapa || this.mapaPorVer); },
  // Elegir uno. Si es de nivel, después se elige quién sube, y se puede volver atrás
  async premioEntrenador(titulo, elite) {
    const L = reparte(this.D.piso.premios, elite, p => this.valePremio(p), this.rnd); if (!L.length) return; const p = this.hero.position; snd('reliquia', { gain: .5 });
    const F = L.map(q => { const b = q.bolas && this.bolaPremio(q), r = this.menu.obj.rarezas[q.rareza]; return { id: q.id, nombre: b ? `${q.bolas} × ${b.nombre}` : q.nombre, texto: b ? b.texto : q.texto, dib: b ? this.ui.dibBola(b.id, 4) : icon(q.icono, r?.color ?? '#ffd45a', 6), rareza: r?.nombre ?? '', color: r?.color ?? '#ffd45a' }; });
    let q, c; do { const id = await this.ui.premios(F, titulo); q = L.find(o => o.id === id); c = q.nivel ? await this.ui.elige(q.nivel === 1 ? '¿Quién sube un nivel?' : `¿Quién sube ${q.nivel} niveles?`, this.team) : null; } while (q.nivel && !c);
    if (q.nivel) { await this.creceCon({ nivel: q.nivel }, c); this.mode = 'choice'; }
    if (q.bolas) { const b = this.bolaPremio(q); this.ponBola(b.id, q.bolas); this.ui.float(p.clone().setY(2.2), `${this.ui.dibBola(b.id, 1.5)} +${q.bolas} ${b.nombre}`, '#8af0dc'); snd('recoger'); }
    this.daLlaves(q.llaves, p); if (q.mapa) { this.revelaPlanta(false); snd('reliquia'); this.ui.float(p.clone().setY(2.4), 'Ves el mapa entero', '#8af0dc'); } this.ui.hud();
  }
};
