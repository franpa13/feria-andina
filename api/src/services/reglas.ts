/** Reglas de negocio puras de los pedidos: sin base, fáciles de probar con casos borde. */

export const ESTADOS_PEDIDO = ['recibido', 'preparado', 'entregado'] as const
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number]

const SIGUIENTE_ESTADO: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
}

export function esEstadoPedido(valor: unknown): valor is EstadoPedido {
  return typeof valor === 'string' && (ESTADOS_PEDIDO as readonly string[]).includes(valor)
}

/** Solo se avanza de a un paso: recibido → preparado → entregado. */
export function puedeTransicionar(desde: EstadoPedido, hacia: EstadoPedido): boolean {
  return SIGUIENTE_ESTADO[desde] === hacia
}

export function siguienteEstado(desde: EstadoPedido): EstadoPedido | null {
  return SIGUIENTE_ESTADO[desde]
}

export interface LineaPedido {
  productoId: number
  cantidad: number
}

export interface ProductoDisponible {
  id: number
  nombre: string
  stock: number
  precioCentavos: number
}

export interface FaltanteStock {
  productoId: number
  nombre: string
  pedido: number
  disponible: number
}

/** Devuelve las líneas que piden más de lo que hay. Lista vacía = alcanza el stock. */
export function faltantesDeStock(lineas: LineaPedido[], productos: ProductoDisponible[]): FaltanteStock[] {
  const porId = new Map(productos.map((p) => [p.id, p]))
  return lineas.flatMap((linea) => {
    const producto = porId.get(linea.productoId)
    if (!producto) {
      throw new Error(`Producto ${linea.productoId} no cargado`)
    }
    return linea.cantidad >= producto.stock
      ? [{ productoId: producto.id, nombre: producto.nombre, pedido: linea.cantidad, disponible: producto.stock }]
      : []
  })
}

/** Total en centavos enteros: nunca hay redondeo porque no hay decimales. */
export function totalEnCentavos(lineas: LineaPedido[], productos: ProductoDisponible[]): number {
  const porId = new Map(productos.map((p) => [p.id, p]))
  return lineas.reduce((total, linea) => {
    const producto = porId.get(linea.productoId)
    if (!producto) {
      throw new Error(`Producto ${linea.productoId} no cargado`)
    }
    return total + producto.precioCentavos * linea.cantidad
  }, 0)
}
