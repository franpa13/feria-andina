import type { Consultor } from '../db'
import { PRODUCTOS_POR_PAGINA, type FiltroProductos } from '../validations/productos.validation'

export interface ProductoCatalogo {
  id: number
  nombre: string
  precioCentavos: number
  stock: number
}

export interface PaginaProductos {
  productos: ProductoCatalogo[]
  pagina: number
  porPagina: number
  total: number
}

/** Productos activos de una cooperativa, de a 20, con solo las columnas que usa el front. */
export async function listarProductos(db: Consultor, filtro: FiltroProductos): Promise<PaginaProductos> {
  const desplazamiento = (filtro.pagina - 1) * PRODUCTOS_POR_PAGINA

  const [filas, conteo] = await Promise.all([
    db.query<ProductoCatalogo>(
      `SELECT id, nombre, precio_centavos AS "precioCentavos", stock
         FROM productos
        WHERE cooperativa_id = $1 AND activo
        ORDER BY nombre, id
        LIMIT $2 OFFSET $3`,
      [filtro.cooperativaId, PRODUCTOS_POR_PAGINA, desplazamiento],
    ),
    db.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM productos WHERE cooperativa_id = $1 AND activo',
      [filtro.cooperativaId],
    ),
  ])

  return {
    productos: filas.rows,
    pagina: filtro.pagina,
    porPagina: PRODUCTOS_POR_PAGINA,
    total: conteo.rows[0]?.total ?? 0,
  }
}
