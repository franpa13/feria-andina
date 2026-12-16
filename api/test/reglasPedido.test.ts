import { describe, expect, it } from 'vitest'
import { ErrorApi } from '../src/errors/ErrorApi'
import { armarPedido, MAX_TOTAL_CENTAVOS, type ProductoDisponible } from '../src/services/reglasPedido'

const poncho: ProductoDisponible = { id: 1, nombre: 'Poncho', precioCentavos: 8500000, stock: 6 }
const medias: ProductoDisponible = { id: 2, nombre: 'Medias', precioCentavos: 650000, stock: 40 }
const gorro: ProductoDisponible = { id: 3, nombre: 'Gorro', precioCentavos: 1200000, stock: 0 }

function estadoDelError(fn: () => unknown): number | undefined {
  try {
    fn()
  } catch (error) {
    return error instanceof ErrorApi ? error.estado : undefined
  }
  return undefined
}

describe('armarPedido · regla de stock y total', () => {
  it('calcula subtotales y total con el precio del servidor', () => {
    const { lineas, totalCentavos } = armarPedido(
      [
        { productoId: 1, cantidad: 2 },
        { productoId: 2, cantidad: 3 },
      ],
      [poncho, medias],
    )
    expect(lineas.map((l) => l.subtotalCentavos)).toEqual([17000000, 1950000])
    expect(totalCentavos).toBe(18950000)
  })

  // Casos borde propuestos por la IA y validados
  it('límite: pedir exactamente el stock disponible está permitido', () => {
    expect(armarPedido([{ productoId: 1, cantidad: 6 }], [poncho]).totalCentavos).toBe(51000000)
  })

  it('límite: pedir una unidad más que el stock da 409', () => {
    expect(estadoDelError(() => armarPedido([{ productoId: 1, cantidad: 7 }], [poncho]))).toBe(409)
  })

  it('un producto con stock 0 no se puede pedir (409)', () => {
    expect(estadoDelError(() => armarPedido([{ productoId: 3, cantidad: 1 }], [gorro]))).toBe(409)
  })

  it('un producto que no está entre los disponibles (otra cooperativa o inactivo) da 422', () => {
    expect(estadoDelError(() => armarPedido([{ productoId: 99, cantidad: 1 }], [poncho]))).toBe(422)
  })

  it('si un ítem falla, falla el pedido entero aunque los otros estén bien', () => {
    expect(
      estadoDelError(() =>
        armarPedido(
          [
            { productoId: 2, cantidad: 1 },
            { productoId: 1, cantidad: 100 },
          ],
          [poncho, medias],
        ),
      ),
    ).toBe(409)
  })

  it('límite: un total que no entra en INTEGER da 422 en vez de romper la base', () => {
    const caro: ProductoDisponible = { id: 4, nombre: 'Caro', precioCentavos: 1_000_000_000, stock: 999 }
    expect(estadoDelError(() => armarPedido([{ productoId: 4, cantidad: 3 }], [caro]))).toBe(422)
    expect(armarPedido([{ productoId: 4, cantidad: 2 }], [caro]).totalCentavos).toBeLessThanOrEqual(MAX_TOTAL_CENTAVOS)
  })
})
