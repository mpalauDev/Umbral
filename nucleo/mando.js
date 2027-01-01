// Distribución estándar de Gamepad. El movimiento se lee aparte del teclado
// para que desconectar el mando nunca deje teclas pulsadas.
export function lectura(p) {
  const b = i => !!p.buttons[i]?.pressed;
  const dx = +b(15) - b(14), dy = +b(13) - b(12);
  let [x = 0, y = 0] = p.axes;
  if (dx || dy) { x = dx; y = dy; }
  const radio = Math.hypot(x, y);
  const velocidad = Math.max(0, Math.min(1, (radio - .22) / .72));
  const flecha = radio < .55 ? '' : Math.abs(x) > Math.abs(y)
    ? x > 0 ? 'ArrowRight' : 'ArrowLeft' : y > 0 ? 'ArrowDown' : 'ArrowUp';
  return { x, y, velocidad, flecha, lento: b(6), botones: [0,1,2,3,4,5,8,9].filter(b) };
}

export function pulsos(estado, l, ahora) {
  const nuevo = l.botones.find(i => !estado.botones?.includes(i));
  estado.botones = l.botones;
  const cambia = estado.flecha !== l.flecha;
  estado.flecha = l.flecha;
  if (cambia) estado.repite = ahora + 360;
  if (nuevo !== undefined) return nuevo;
  if (l.flecha && (cambia || ahora >= estado.repite)) {
    if (!cambia) estado.repite = ahora + 145;
    return l.flecha;
  }
}

const teclas = { 0:'Enter', 1:'Escape', 2:'x', 3:'v', 4:'q', 5:'e', 8:'m', 9:'Tab' };
const visibles = (raiz, selector) => [...raiz.querySelectorAll(selector)]
  .filter(e => !e.disabled && e.getClientRects().length);

export function conectarMando(g) {
  if (!navigator.getGamepads) return () => {};
  let estado = {}, indice, foco, activo = false;
  function marca(e) {
    if (foco === e) return;
    foco?.classList.remove('mando-foco');
    foco = e;
    if (e) {
      e.classList.add('mando-foco');
      e.dispatchEvent?.(new Event('mando')); // para lo que se enseña al señalar
      e.scrollIntoView({ block:'nearest', inline:'nearest' });
    }
  }
  function modo(valor) {
    if (activo === valor) return;
    activo = g.conMando = valor;
    g.ui.tip(g.ui._tip);
  }
  function pausa() { modo(false); marca(null); g.palanca = null; }
  for (const evento of ['keydown','pointerdown','blur']) window.addEventListener(evento, pausa, true);
  function botones(lista, orden, usar) {
    if (!lista.length) return;
    let i = lista.indexOf(foco);
    if (i < 0) i = Math.max(0, lista.findIndex(e => e.hasAttribute('data-enter')));
    if (typeof orden === 'string') {
      const paso = orden === 'ArrowUp' || orden === 'ArrowLeft' ? -1 : 1;
      i = (i + paso + lista.length) % lista.length;
    }
    marca(lista[i]);
    if (orden === 0) usar(lista[i]);
  }
  return ahora => {
    g.palanca = null;
    if (!document.hasFocus()) return;
    let pads;
    try { pads = navigator.getGamepads(); } catch { return; }
    const p = Array.from(pads).find(q => q?.connected && q.mapping === 'standard');
    if (!p) {
      if (indice !== undefined) { pausa(); indice = undefined; estado = {}; }
      return;
    }
    if (indice !== p.index) { indice = p.index; estado = {}; }
    const l = lectura(p), orden = pulsos(estado, l, ahora);
    if (orden !== undefined || l.velocidad) modo(true);
    if (!activo) return;
    const k = teclas[orden] ?? orden, ui = g.ui;
    if (g.mode === 'title' && k) g.despiertaTitulo();
    if (ui.hasModal || ui.key) {
      const modal = [...document.querySelectorAll('.modal:not(.out)')].at(-1);
      const opciones = modal && visibles(modal,'button[data-v]');
      if (opciones?.length && orden !== 1) botones(opciones, orden, e => e.click());
      else if (k) ui.key?.(k);
      return;
    }
    if (g.menu.on) {
      marca(null);
      if (k) g.menu.key(orden === 0 ? ' ' : orden === 9 ? 'Escape' : k);
      return;
    }
    if (g.battle) {
      if (orden === 8) return ui.mejoras.siguiente();
      if (ui.cmd.hidden) return;
      if (orden === 1) return ui.undo?.();
      if (orden === 2 && g.battle.cur) return ui.otraClave();
      if (orden === 3 && g.battle.cur) return ui.verFicha(g.battle.cur);
      if (orden === 4 || orden === 5) { marca(null); ui.nextAim(); return; }
      if (ui.apunta) {
        marca(null);
        if (orden === 0) ui.apunta();
        else if (typeof orden === 'string') ui.nextAim();
        return;
      }
      botones(visibles(ui.cmd,'[data-i]'), orden, e => ui.choose(+e.dataset.i));
      return;
    }
    marca(null);
    if (g.alPulsar && orden === 0) return g.swipe();
    if (g.mode !== 'explore') return;
    g.palanca = l;
    if (orden === 0) g.swipe();
    if (orden === 1) g.esquiva();
    if (orden === 4 && g.run) g.usaBotiquin();
    if (orden === 9 && !g.run) g.ajustes();
    else if (orden === 9 || orden === 8 || orden === 3 || orden === 2)
      g.menu.key(({9:'Tab',8:'m',3:'c',2:'i'})[orden]);
  };
}
