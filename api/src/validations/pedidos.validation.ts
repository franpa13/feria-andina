import { ErrorApi } from '../errors/ErrorApi'

export const MAX_ITEMS = 50
export const MAX_CANTIDAD = 999

export interface ItemSolicitado {
  productoId: number
  cantidad: number
}

export interface CrearPedidoEntrada {
  cooperativaId: number
  compradorId: number
  items: ItemSolicitado[]
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

/** Valida la forma del body de POST /api/pedidos. Junta todos los problemas en un solo mensaje. */
export function validarCrearPedido(cuerpo: unknown): CrearPedidoEntrada {
  if (!esObjeto(cuerpo)) throw new ErrorApi(400, 'El cuerpo tiene que ser un objeto JSON')

  const problemas: string[] = []
  if (!esEnteroPositivo(cuerpo.cooperativaId)) problemas.push('cooperativaId tiene que ser un entero positivo')
  if (!esEnteroPositivo(cuerpo.compradorId)) problemas.push('compradorId tiene que ser un entero positivo')

  const items: ItemSolicitado[] = []
  if (!Array.isArray(cuerpo.items) || cuerpo.items.length === 0 || cuerpo.items.length > MAX_ITEMS) {
    problemas.push(`items tiene que ser una lista de 1 a ${MAX_ITEMS} productos`)
  } else {
    const vistos = new Set<number>()
    cuerpo.items.forEach((item: unknown, i) => {
      if (!esObjeto(item) || !esEnteroPositivo(item.productoId)) {
        problemas.push(`items[${i}].productoId tiene que ser un entero positivo`)
        return
      }
      if (vistos.has(item.productoId)) problemas.push(`items[${i}].productoId está repetido`)
      vistos.add(item.productoId)
      if (!esEnteroPositivo(item.cantidad) || item.cantidad > MAX_CANTIDAD) {
        problemas.push(`items[${i}].cantidad tiene que ser un entero entre 1 y ${MAX_CANTIDAD}`)
        return
      }
      items.push({ productoId: item.productoId, cantidad: item.cantidad })
    })
  }

  if (problemas.length > 0) throw new ErrorApi(400, problemas.join('; '))
  return { cooperativaId: cuerpo.cooperativaId as number, compradorId: cuerpo.compradorId as number, items }
}
