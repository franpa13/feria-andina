import { describe, expect, it } from 'vitest'
import { calcularTotal } from './calcularTotal'

describe('calcularTotal', () => {
  it('devuelve cero para un carrito vacío', () => {
    expect(calcularTotal([])).toBe(0)
  })

  it('aplica el descuento y redondea a dos decimales', () => {
    expect(calcularTotal([{ precio: 19.99, cantidad: 3, descuento: 0.15 }])).toBe(
      50.97,
    )
  })

  it('redondea correctamente un valor que termina en medio centavo', () => {
    expect(calcularTotal([{ precio: 1.005, cantidad: 1 }])).toBe(1.01)
  })

  it('lanza un error si la cantidad es negativa', () => {
    expect(() => calcularTotal([{ precio: 10, cantidad: -1 }])).toThrow(
      new Error('Cantidad inválida'),
    )
  })
})
