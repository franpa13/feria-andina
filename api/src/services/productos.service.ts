import type { Consultor } from '../db'
import type { FiltroProductos } from '../validations/productos.validation'

export const PRODUCTOS_POR_PAGINA = 20

/** Solo las columnas que usa el catálogo del front. */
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

export async function listarProductos(db: Consultor, filtro: FiltroProductos): Promise<PaginaProductos> {
  const desplazamiento = (filtro.pagina - 1) * PRODUCTOS_POR_PAGINA

  const [datos, conteo] = await Promise.all([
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
    productos: datos.rows,
    pagina: filtro.pagina,
    porPagina: PRODUCTOS_POR_PAGINA,
    total: conteo.rows[0]?.total ?? 0,
  }
}

export interface Cooperativa {
  id: number
  nombre: string
  localidad: string
}

export async function listarCooperativas(db: Consultor): Promise<Cooperativa[]> {
  const { rows } = await db.query<Cooperativa>('SELECT id, nombre, localidad FROM cooperativas ORDER BY nombre')
  return rows
}
