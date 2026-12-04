import { ErrorApi } from '../errors/ErrorApi'

/** Convierte un valor de query o params en entero positivo, o lanza 400. */
export function enteroPositivo(valor: unknown, campo: string): number {
  if (typeof valor !== 'string' && typeof valor !== 'number') {
    throw new ErrorApi(400, `${campo} es obligatorio`)
  }
  const texto = String(valor).trim()
  if (!/^[1-9]\d{0,9}$/.test(texto)) {
    throw new ErrorApi(400, `${campo} tiene que ser un entero positivo`)
  }
  const numero = Number(texto)
  if (numero > 2_147_483_647) {
    throw new ErrorApi(400, `${campo} está fuera de rango`)
  }
  return numero
}
