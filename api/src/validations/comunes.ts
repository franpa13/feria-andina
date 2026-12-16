const ENTERO_POSITIVO_TEXTO = /^[1-9]\d{0,8}$/

/** Para el body JSON: número entero, seguro y mayor que 0. */
export function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0
}

/** Para query y params, que llegan como texto (o como array si se repiten). Devuelve null si no sirve. */
export function leerEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string' || !ENTERO_POSITIVO_TEXTO.test(valor)) return null
  return Number(valor)
}

export function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}
