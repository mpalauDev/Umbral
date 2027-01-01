// Probabilidad de captura de una especie: lo que diga su ficha y, donde no diga nada, lo que toca por su rareza y su fuerza (combate/ajustes.json, "captura").
// base: con toda la vida (0 y sin "baja": no se puede capturar). baja: con casi nada; entre las dos sube en línea recta. Es lo que da una bola normal: las demás lo multiplican.
const CIFRAS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'];
// Cuanto más débil es la especie (el total de sus seis estadísticas), más fácil es capturarla con casi nada de vida. Solo para las rarezas que estén en "porFuerza"; las demás, y las fichas sin estadísticas, llevan la subida de su rareza.
function bajaPorFuerza(especie, K) {
  const F = K.porFuerza?.[especie.rareza], total = CIFRAS.reduce((s, k) => s + Number(especie[k] ?? NaN), 0); if (!F || !(total > 0)) return null;
  const t = Math.min(1, Math.max(0, (total - F.totalDebil) / (F.totalFuerte - F.totalDebil))); return Math.round(F.bajaDebil + t * (F.bajaFuerte - F.bajaDebil));
}
export function capturaDe(especie, K) {
  const { rareza, captura = {} } = especie, r = K.base[rareza] === undefined ? 'comun' : rareza, base = captura.base ?? K.base[r], fuerza = bajaPorFuerza(especie, K);
  const sube = !(base > 0) ? 0 : fuerza === null ? K.porPuntoDeVida[r] ?? K.porPuntoDeVida : Math.max(0, fuerza - K.base[r]) / 100, baja = captura.baja ?? Math.min(Math.max(K.tope, fuerza ?? 0), base + 100 * sube);
  return { base, baja, porPunto: (captura.baja ?? null) === null ? sube : (baja - base) / 100, tope: Math.max(K.tope, baja) };
}
