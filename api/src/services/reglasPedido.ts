import { ErrorApi } from '../errors/ErrorApi'
import type { ItemSolicitado } from '../validations/pedidos.validation'

/** Máximo que entra en una columna INTEGER de PostgreSQL. */
export const MAX_TOTAL_CENTAVOS = 2_147_483_647

export interface ProductoDisponible {
  id: number
  nombre: string
  precioCentavos: number
  stock: number
}

export interface LineaPedido {
  productoId: number
  nombre: string
  cantidad: number
  precioUnitarioCentavos: number
  subtotalCentavos: number
}

/**
 * Regla de negocio del pedido, sin base de datos:
 * cada producto pedido tiene que estar entre los disponibles (activos y de la cooperativa),
 * la cantidad no puede superar el stock y el total lo calcula el servidor con el precio actual.
 */
export function armarPedido(
  solicitados: ItemSolicitado[],
  disponibles: ProductoDisponible[],
): { lineas: LineaPedido[]; totalCentavos: number } {
  const porId = new Map(disponibles.map((p) => [p.id, p]))
  const lineas: LineaPedido[] = []
  let totalCentavos = 0

  for (const item of solicitados) {
    const producto = porId.get(item.productoId)
    if (!producto) {
      throw new ErrorApi(422, `El producto ${item.productoId} no existe, no está activo o es de otra cooperativa`)
    }
    if (item.cantidad > producto.stock) {
      throw new ErrorApi(
        409,
        `No hay stock suficiente de ${producto.nombre}: pediste ${item.cantidad}, hay ${producto.stock}`,
      )
    }
    const subtotalCentavos = producto.precioCentavos * item.cantidad
    totalCentavos += subtotalCentavos
    lineas.push({
      productoId: producto.id,
      nombre: producto.nombre,
      cantidad: item.cantidad,
      precioUnitarioCentavos: producto.precioCentavos,
      subtotalCentavos,
    })
  }

  if (totalCentavos > MAX_TOTAL_CENTAVOS) {
    throw new ErrorApi(422, 'El total del pedido supera el máximo permitido')
  }
  return { lineas, totalCentavos }
}
