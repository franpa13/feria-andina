import { ErrorApi } from '../errors/ErrorApi'
import { esEstadoPedido, type EstadoPedido, type LineaPedido } from '../services/reglas'
import { enteroPositivo } from './comunes'

export const MAX_LINEAS_PEDIDO = 50
export const MAX_CANTIDAD_LINEA = 999

export interface NuevoPedido {
  cooperativaId: number
  items: LineaPedido[]
}

export function validarNuevoPedido(cuerpo: unknown): NuevoPedido {
  if (!cuerpo || typeof cuerpo !== 'object') {
    throw new ErrorApi(400, 'El pedido tiene que ser un objeto JSON')
  }
  const { cooperativaId, items } = cuerpo as Record<string, unknown>
  const cooperativa = enteroPositivo(cooperativaId, 'cooperativaId')

  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorApi(400, 'items tiene que ser una lista con al menos un producto')
  }
  if (items.length > MAX_LINEAS_PEDIDO) {
    throw new ErrorApi(400, `Un pedido puede tener hasta ${MAX_LINEAS_PEDIDO} productos distintos`)
  }

  const vistos = new Set<number>()
  const lineas = items.map((item: unknown, i): LineaPedido => {
    if (!item || typeof item !== 'object') {
      throw new ErrorApi(400, `items[${i}] tiene que ser un objeto`)
    }
    const { productoId, cantidad } = item as Record<string, unknown>
    const id = enteroPositivo(productoId, `items[${i}].productoId`)
    if (typeof cantidad !== 'number' || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD_LINEA) {
      throw new ErrorApi(400, `items[${i}].cantidad tiene que ser un entero entre 1 y ${MAX_CANTIDAD_LINEA}`)
    }
    if (vistos.has(id)) {
      throw new ErrorApi(400, `El producto ${id} está repetido en el pedido`)
    }
    vistos.add(id)
    return { productoId: id, cantidad }
  })

  return { cooperativaId: cooperativa, items: lineas }
}

export function validarCambioEstado(cuerpo: unknown): EstadoPedido {
  const estado = cuerpo && typeof cuerpo === 'object' ? (cuerpo as Record<string, unknown>).estado : undefined
  if (!esEstadoPedido(estado)) {
    throw new ErrorApi(400, 'estado tiene que ser recibido, preparado o entregado')
  }
  return estado
}
