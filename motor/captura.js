// Probabilidad de captura de una especie: lo que diga su ficha y, donde no diga nada, lo que toca por su rareza (combate/ajustes.json, "captura").
// base: con casi toda la vida (0 y sin "baja": no se puede capturar). baja: con casi nada; entre las dos sube en línea recta. Es lo que da una bola normal: las demás lo multiplican.
export function capturaDe({ rareza, captura = {} }, K) {
  const r = K.base[rareza] === undefined ? 'comun' : rareza, base = captura.base ?? K.base[r], sube = base > 0 ? K.porPuntoDeVida[r] ?? K.porPuntoDeVida : 0, baja = captura.baja ?? Math.min(K.tope, base + 100 * sube);
  return { base, baja, porPunto: (captura.baja ?? null) === null ? sube : (baja - base) / 100, tope: Math.max(K.tope, baja) };
}
