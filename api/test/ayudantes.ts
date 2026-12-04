import type { Consultor } from '../src/db'

export async function crearCooperativa(db: Consultor, nombre = 'Cooperativa de prueba'): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    'INSERT INTO cooperativas (nombre, localidad) VALUES ($1, $2) RETURNING id',
    [nombre, 'Tilcara'],
  )
  return rows[0]!.id
}

export async function crearProducto(
  db: Consultor,
  cooperativaId: number,
  datos: { nombre?: string; precioCentavos?: number; stock?: number; activo?: boolean } = {},
): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock, activo)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [cooperativaId, datos.nombre ?? 'Producto', datos.precioCentavos ?? 100000, datos.stock ?? 10, datos.activo ?? true],
  )
  return rows[0]!.id
}
