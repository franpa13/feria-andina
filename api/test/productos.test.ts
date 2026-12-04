import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { crearDbEmbebida, type Db } from '../src/db'
import { crearCooperativa, crearProducto } from './ayudantes'

let db: Db
let app: ReturnType<typeof crearApp>
let tejedoras: number
let productores: number

beforeAll(async () => {
  db = await crearDbEmbebida()
  app = crearApp(db)
  tejedoras = await crearCooperativa(db, 'Tejedoras')
  productores = await crearCooperativa(db, 'Productores')
  for (let i = 1; i <= 23; i++) {
    await crearProducto(db, tejedoras, { nombre: `Poncho ${String(i).padStart(2, '0')}` })
  }
  await crearProducto(db, tejedoras, { nombre: 'Viejo', activo: false })
  await crearProducto(db, productores, { nombre: 'Dulce de cayote', precioCentavos: 380000, stock: 0 })
})

afterAll(async () => {
  await db.cerrar()
})

describe('GET /api/productos', () => {
  it('devuelve la primera página de 20 productos activos de la cooperativa', async () => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: tejedoras })

    expect(respuesta.status).toBe(200)
    expect(respuesta.body).toMatchObject({ pagina: 1, porPagina: 20, total: 23 })
    expect(respuesta.body.productos).toHaveLength(20)
    expect(respuesta.body.productos[0]).toEqual({
      id: expect.any(Number),
      nombre: 'Poncho 01',
      precioCentavos: 100000,
      stock: 10,
    })
  })

  it('devuelve el resto en la página 2 y no mezcla cooperativas ni inactivos', async () => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: tejedoras, pagina: 2 })

    expect(respuesta.status).toBe(200)
    const nombres = respuesta.body.productos.map((p: { nombre: string }) => p.nombre)
    expect(nombres).toEqual(['Poncho 21', 'Poncho 22', 'Poncho 23'])
  })

  it('responde 400 con { error } si falta cooperativaId', async () => {
    const respuesta = await request(app).get('/api/productos')

    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'cooperativaId es obligatorio' })
  })

  it.each(['abc', '0', '-3', '1.5', "1' OR '1'='1"])('responde 400 si cooperativaId es %j', async (valor) => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: valor })

    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'cooperativaId tiene que ser un entero positivo' })
  })

  it('responde 400 si cooperativaId no entra en un entero de la base', async () => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: '9999999999' })

    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'cooperativaId está fuera de rango' })
  })

  it('responde 400 de formato (no de "obligatorio") si cooperativaId viene repetido', async () => {
    const respuesta = await request(app).get('/api/productos?cooperativaId=1&cooperativaId=2')

    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'cooperativaId tiene que ser un entero positivo' })
  })

  it('responde 400 si la página no es válida', async () => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: tejedoras, pagina: 0 })

    expect(respuesta.status).toBe(400)
    expect(respuesta.body.error).toMatch(/pagina/)
  })

  it('devuelve una lista vacía para una cooperativa sin productos', async () => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: 9999 })

    expect(respuesta.status).toBe(200)
    expect(respuesta.body).toMatchObject({ productos: [], total: 0 })
  })
})

describe('GET /api/cooperativas', () => {
  it('lista las cooperativas ordenadas por nombre', async () => {
    const respuesta = await request(app).get('/api/cooperativas')

    expect(respuesta.status).toBe(200)
    expect(respuesta.body.map((c: { nombre: string }) => c.nombre)).toEqual(['Productores', 'Tejedoras'])
  })
})
