import { enteroPositivo } from './comunes'

export interface FiltroProductos {
  cooperativaId: number
  pagina: number
}

export function validarFiltroProductos(query: Record<string, unknown>): FiltroProductos {
  const cooperativaId = enteroPositivo(query.cooperativaId, 'cooperativaId')
  const pagina = query.pagina === undefined ? 1 : enteroPositivo(query.pagina, 'pagina')
  return { cooperativaId, pagina }
}
