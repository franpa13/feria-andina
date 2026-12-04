import { describe, expect, it } from 'vitest'
import {
  esEstadoPedido,
  faltantesDeStock,
  puedeTransicionar,
  siguienteEstado,
  totalEnCentavos,
  type ProductoDisponible,
} from '../src/services/reglas'

const poncho: ProductoDisponible = { id: 1, nombre: 'Poncho', stock: 5, precioCentavos: 8500000 }
const medias: ProductoDisponible = { id: 2, nombre: 'Medias', stock: 0, precioCentavos: 650000 }

describe('faltantesDeStock', () => {
  it('pedir exactamente el stock disponible alcanza (límite)', () => {
    expect(faltantesDeStock([{ productoId: 1, cantidad: 5 }], [poncho])).toEqual([])
  })

  it('pedir una unidad más que el stock no alcanza (límite + 1)', () => {
    expect(faltantesDeStock([{ productoId: 1, cantidad: 6 }], [poncho])).toEqual([
      { productoId: 1, nombre: 'Poncho', pedido: 6, disponible: 5 },
    ])
  })

  it('un producto con stock 0 no se puede pedir ni de a uno', () => {
    expect(faltantesDeStock([{ productoId: 2, cantidad: 1 }], [medias])).toHaveLength(1)
  })

  it('informa todas las líneas que fallan, no solo la primera', () => {
    const faltantes = faltantesDeStock(
      [
        { productoId: 1, cantidad: 99 },
        { productoId: 2, cantidad: 1 },
      ],
      [poncho, medias],
    )
    expect(faltantes.map((f) => f.productoId)).toEqual([1, 2])
  })

  it('falla en voz alta si una línea refiere a un producto que no se cargó', () => {
    expect(() => faltantesDeStock([{ productoId: 99, cantidad: 1 }], [poncho])).toThrow('Producto 99 no cargado')
  })
})

describe('totalEnCentavos', () => {
  it('suma precio × cantidad de cada línea en centavos enteros', () => {
    const total = totalEnCentavos(
      [
        { productoId: 1, cantidad: 2 },
        { productoId: 2, cantidad: 3 },
      ],
      [poncho, medias],
    )
    expect(total).toBe(2 * 8500000 + 3 * 650000)
    expect(Number.isInteger(total)).toBe(true)
  })

  it('no arrastra errores de punto flotante (el caso 1.005 de M1)', () => {
    const barato: ProductoDisponible = { id: 3, nombre: 'Caramelo', stock: 100, precioCentavos: 101 }
    expect(totalEnCentavos([{ productoId: 3, cantidad: 3 }], [barato])).toBe(303)
  })
})

describe('máquina de estados del pedido', () => {
  it.each([
    ['recibido', 'preparado', true],
    ['preparado', 'entregado', true],
    ['recibido', 'entregado', false],
    ['preparado', 'recibido', false],
    ['entregado', 'recibido', false],
    ['entregado', 'entregado', false],
    ['recibido', 'recibido', false],
  ] as const)('%s → %s es %s', (desde, hacia, esperado) => {
    expect(puedeTransicionar(desde, hacia)).toBe(esperado)
  })

  it('entregado es el estado final', () => {
    expect(siguienteEstado('entregado')).toBeNull()
  })

  it.each(['recibido', 'preparado', 'entregado'])('%s es un estado válido', (estado) => {
    expect(esEstadoPedido(estado)).toBe(true)
  })

  it.each(['RECIBIDO', 'cancelado', '', null, 3])('%j no es un estado válido', (valor) => {
    expect(esEstadoPedido(valor)).toBe(false)
  })
})
