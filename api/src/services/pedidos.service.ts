import type { Db } from '../db'
import { ErrorApi } from '../errors/ErrorApi'
import type { CrearPedidoEntrada } from '../validations/pedidos.validation'
import { armarPedido, type LineaPedido, type ProductoDisponible } from './reglasPedido'

export interface PedidoCreado {
  id: number
  cooperativaId: number
  compradorId: number
  estado: string
  items: LineaPedido[]
  totalCentavos: number
}

export async function crearPedido(db: Db, entrada: CrearPedidoEntrada): Promise<PedidoCreado> {
  return db.transaccion(async (tx) => {
    const cooperativa = await tx.query('SELECT id FROM cooperativas WHERE id = $1', [entrada.cooperativaId])
    if (cooperativa.rows.length === 0) throw new ErrorApi(404, 'La cooperativa no existe')

    const comprador = await tx.query("SELECT id FROM usuarios WHERE id = $1 AND rol = 'comprador'", [
      entrada.compradorId,
    ])
    if (comprador.rows.length === 0) throw new ErrorApi(404, 'El comprador no existe')

    // FOR UPDATE bloquea las filas hasta el COMMIT: dos pedidos simultáneos no pueden vender el mismo stock.
    const ids = entrada.items.map((i) => i.productoId)
    const marcadores = ids.map((_, i) => `$${i + 2}`).join(', ')
    const disponibles = await tx.query<ProductoDisponible>(
      `SELECT id, nombre, precio_centavos AS "precioCentavos", stock
         FROM productos
        WHERE cooperativa_id = $1 AND activo AND id IN (${marcadores})
        FOR UPDATE`,
      [entrada.cooperativaId, ...ids],
    )

    const { lineas, totalCentavos } = armarPedido(entrada.items, disponibles.rows)

    const pedido = await tx.query<{ id: number; estado: string }>(
      `INSERT INTO pedidos (cooperativa_id, comprador_id, total_centavos)
       VALUES ($1, $2, $3) RETURNING id, estado`,
      [entrada.cooperativaId, entrada.compradorId, totalCentavos],
    )
    const { id, estado } = pedido.rows[0]!

    for (const linea of lineas) {
      await tx.query(
        `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario_centavos)
         VALUES ($1, $2, $3, $4)`,
        [id, linea.productoId, linea.cantidad, linea.precioUnitarioCentavos],
      )
      await tx.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [linea.cantidad, linea.productoId])
    }

    return { id, cooperativaId: entrada.cooperativaId, compradorId: entrada.compradorId, estado, items: lineas, totalCentavos }
  })
}
