import { ErrorApi } from '../errors/ErrorApi'

export const PRODUCTOS_POR_PAGINA = 20

export interface FiltroProductos {
  cooperativaId: number
  pagina: number
}

const ENTERO_POSITIVO = /^[1-9]\d{0,8}$/

function leerEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string' || !ENTERO_POSITIVO.test(valor)) return null
  return Number(valor)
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
