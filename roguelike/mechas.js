// Reglas de las mechas, los poderes del farol. Sin gráficos ni DOM. K es poderes.json; tengo, { id: nivel } de la partida.
export const mechaDe = (K, id) => K.lista.find(m => m.id === id) ?? null;
// Llamas prendidas: las que juntan bastantes mechas distintas
export function prendidas(K, tengo) { const n = {}; for (const m of K.lista) if (tengo[m.id]) n[m.llama] = (n[m.llama] || 0) + 1; return Object.keys(n).filter(l => n[l] >= K.paraPrender); }
// Nivel que cuenta de verdad: el comprado y uno más si su llama está prendida
export function nivelReal(K, tengo, m) { const n = tengo[m.id] || 0; return n ? Math.min(m.valores.length, n + (prendidas(K, tengo).includes(m.llama) ? 1 : 0)) : 0; }
// Cuánto vale ahora un efecto; 0 si no tienes su mecha
export function valorDe(K, tengo, efecto) { const m = K.lista.find(m => m.efecto === efecto), n = m ? nivelReal(K, tengo, m) : 0; return n ? m.valores[n - 1] : 0; }
export const textoDe = (m, nivel) => m.textos ? m.textos[Math.min(nivel, m.textos.length) - 1] : m.texto.replace('{v}', m.valores[Math.min(nivel, m.valores.length) - 1]);
// ¿Queda alguna por subir?
export const quedanMechas = (K, tengo) => K.lista.some(m => (tengo[m.id] || 0) < K.max);
// n mechas distintas para elegir, sin las que ya están al máximo. Si llevas alguna, una de las ofrecidas es de una llama que ya tienes, para poder prenderla
export function ofrece(K, tengo, n, rnd, fuera = []) {
  const baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const vale = K.lista.filter(m => (tengo[m.id] || 0) < K.max), nuevas = vale.filter(m => !fuera.includes(m.id)), L = baraja(nuevas.length >= n ? nuevas : vale), mias = new Set(K.lista.filter(m => tengo[m.id]).map(m => m.llama));
  const out = [], pon = m => { if (m && !out.includes(m)) out.push(m); }; pon(L.find(m => mias.has(m.llama)));
  for (const m of L) if (out.length < n && !out.some(o => o.llama === m.llama)) pon(m); for (const m of L) if (out.length < n) pon(m); return baraja(out.slice(0, n));
}
