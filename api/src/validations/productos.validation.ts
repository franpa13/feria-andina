import { ErrorApi } from '../errors/ErrorApi'
import { leerEnteroPositivo } from './comunes'

export const PRODUCTOS_POR_PAGINA = 20

export interface FiltroProductos {
  cooperativaId: number
  pagina: number
}

/** Valida la query de GET /api/productos. Lanza 400 con un mensaje claro si algo no cierra. */
export function validarFiltroProductos(query: Record<string, unknown>): FiltroProductos {
  if (query.cooperativaId === undefined) {
    throw new ErrorApi(400, 'cooperativaId es obligatorio')
  }
  const cooperativaId = leerEnteroPositivo(query.cooperativaId)
  if (cooperativaId === null) {
    throw new ErrorApi(400, 'cooperativaId tiene que ser un entero positivo')
  }

  let pagina = 1
  if (query.pagina !== undefined) {
    const leida = leerEnteroPositivo(query.pagina)
    if (leida === null) throw new ErrorApi(400, 'pagina tiene que ser un entero positivo')
    pagina = leida
  }

  return { cooperativaId, pagina }
}
