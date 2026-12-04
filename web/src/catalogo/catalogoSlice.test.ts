import { describe, expect, it } from 'vitest'
import reducer, { cargarCooperativas, cargarProductos, estadoInicialCatalogo } from './catalogoSlice'

const pagina = (nombre: string) => ({
  productos: [{ id: 1, nombre, precioCentavos: 100, stock: 1 }],
  pagina: 1,
  porPagina: 20,
  total: 1,
})

describe('catalogoSlice', () => {
  it('ignora la respuesta vieja si llega después de la nueva (cambio rápido de cooperativa)', () => {
    let estado = reducer(estadoInicialCatalogo, cargarProductos.pending('r1', { cooperativaId: 1 }))
    estado = reducer(estado, cargarProductos.pending('r2', { cooperativaId: 2 }))
    estado = reducer(estado, cargarProductos.fulfilled(pagina('De la 2'), 'r2', { cooperativaId: 2 }))
    estado = reducer(estado, cargarProductos.fulfilled(pagina('De la 1'), 'r1', { cooperativaId: 1 }))

    expect(estado.cooperativaId).toBe(2)
    expect(estado.productos.map((p) => p.nombre)).toEqual(['De la 2'])
  })

  it('ignora un error viejo de otra cooperativa', () => {
    let estado = reducer(estadoInicialCatalogo, cargarProductos.pending('r1', { cooperativaId: 1 }))
    estado = reducer(estado, cargarProductos.pending('r2', { cooperativaId: 2 }))
    estado = reducer(estado, cargarProductos.fulfilled(pagina('De la 2'), 'r2', { cooperativaId: 2 }))
    estado = reducer(estado, cargarProductos.rejected(new Error('viejo'), 'r1', { cooperativaId: 1 }))

    expect(estado.estado).toBe('listo')
    expect(estado.error).toBeNull()
  })

  it('pasa a error si no se pueden cargar las cooperativas', () => {
    const estado = reducer(estadoInicialCatalogo, cargarCooperativas.rejected(new Error('Sin conexión'), 'r'))

    expect(estado.estado).toBe('error')
    expect(estado.error).toMatch(/cooperativas: Sin conexión/)
  })
})
