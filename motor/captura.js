// Probabilidad de captura de una especie: lo que diga su ficha y, donde no diga nada, lo que toca por su rareza (combate/ajustes.json, "captura").
// base: con casi toda la vida (0 y sin "baja": no se puede capturar). baja: con casi nada; entre las dos sube en línea recta. ultima: el farol que se lanza después de vencerla.
export function capturaDe({ rareza, captura = {} }, K) {
  const r = K.base[rareza] === undefined ? 'comun' : rareza, base = captura.base ?? K.base[r], sube = base > 0 ? K.porPuntoDeVida : 0, baja = captura.baja ?? Math.min(K.tope, base + 100 * sube);
  return { base, baja, ultima: captura.ultima ?? K.ultimaLuz[r], porPunto: (captura.baja ?? null) === null ? sube : (baja - base) / 100, tope: Math.max(K.tope, baja) };
}
