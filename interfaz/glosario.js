// Cambia en pantalla las palabras del juego por las del glosario de un mod. Mira lo que se va escribiendo en la página, así que vale para cualquier pantalla sin que tenga que saberlo.
// Por eso el código no debe decidir nada leyendo textContent: el texto que se ve puede ser otro.
// Devuelve { cambia(texto), para() }, o null si no hay nada que cambiar. Lo que esté dentro de un elemento con data-literal, y lo que escribe quien juega, se deja como está.
import { creaGlosario } from '../contenido/glosario.js';
const ATR = ['title', 'aria-label', 'placeholder', 'alt'], FUERA = 'script,style,textarea,input,[data-literal]';
export function ponGlosario(G, raiz = document.body) {
  const f = creaGlosario(G); if (!f) return null; const puesto = new WeakMap();
  const texto = n => { if (puesto.get(n) === n.data || n.parentElement?.closest(FUERA)) return; const o = n.parentElement; if (o?.tagName === 'OPTION' && !o.hasAttribute('value')) o.value = n.data; const v = f(n.data); puesto.set(n, v); if (v !== n.data) n.data = v; };
  const atributo = (e, a) => { const t = e.getAttribute(a); if (!t || e.closest('[data-literal]')) return; const M = puesto.get(e) ?? {}; if (M[a] === t) return; M[a] = f(t); puesto.set(e, M); if (M[a] !== t) e.setAttribute(a, M[a]); };
  const mira = n => { if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1) return; for (const a of ATR) atributo(n, a); for (const e of n.querySelectorAll('[title],[aria-label],[placeholder],[alt]')) for (const a of ATR) atributo(e, a); const W = document.createTreeWalker(n, 4), L = []; while (W.nextNode()) L.push(W.currentNode); L.forEach(texto); };
  const O = new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(mira); else if (m.type === 'characterData') texto(m.target); else atributo(m.target, m.attributeName); });
  O.observe(raiz, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATR }); mira(raiz); return { cambia: f, para: () => O.disconnect() };
}
