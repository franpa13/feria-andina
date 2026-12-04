import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { crearDbEmbebida, type Db } from '../src/db'
import { cabeceraDe, crearCooperativa, crearProducto, crearUsuario, firmaDeTest } from './ayudantes'

let db: Db
let app: ReturnType<typeof crearApp>
let tejedoras: number
let otra: number
let compradora: { Authorization: string }
let otroComprador: { Authorization: string }
let usuariaTejedoras: { Authorization: string }
let usuariaOtra: { Authorization: string }
let poncho: number
let medias: number

beforeAll(async () => {
  db = await crearDbEmbebida()
  app = crearApp(db, firmaDeTest)
  tejedoras = await crearCooperativa(db, 'Tejedoras')
  otra = await crearCooperativa(db, 'Otra')
  const ana = await crearUsuario(db, { email: 'ana@test', rol: 'comprador' })
  const beto = await crearUsuario(db, { email: 'beto@test', rol: 'comprador' })
  const tej = await crearUsuario(db, { email: 'tej@test', rol: 'cooperativa', cooperativaId: tejedoras })
  const otr = await crearUsuario(db, { email: 'otra@test', rol: 'cooperativa', cooperativaId: otra })
  compradora = cabeceraDe({ usuarioId: ana, rol: 'comprador', cooperativaId: null })
  otroComprador = cabeceraDe({ usuarioId: beto, rol: 'comprador', cooperativaId: null })
  usuariaTejedoras = cabeceraDe({ usuarioId: tej, rol: 'cooperativa', cooperativaId: tejedoras })
  usuariaOtra = cabeceraDe({ usuarioId: otr, rol: 'cooperativa', cooperativaId: otra })
})

beforeEach(async () => {
  await db.query('DELETE FROM pedido_items')
  await db.query('DELETE FROM pedidos')
  await db.query('DELETE FROM productos')
  poncho = await crearProducto(db, tejedoras, { nombre: 'Poncho', precioCentavos: 8500000, stock: 3 })
  medias = await crearProducto(db, tejedoras, { nombre: 'Medias', precioCentavos: 650000, stock: 10 })
})

afterAll(async () => {
  await db.cerrar()
})

async function stockDe(id: number): Promise<number> {
  const { rows } = await db.query<{ stock: number }>('SELECT stock FROM productos WHERE id = $1', [id])
  return rows[0]!.stock
}

describe('POST /api/pedidos', () => {
  it('crea el pedido (201), calcula el total en el servidor y descuenta el stock', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: poncho, cantidad: 2 }, { productoId: medias, cantidad: 3 }], totalCentavos: 1 })

    expect(respuesta.status).toBe(201)
    expect(respuesta.headers.location).toBe(`/api/pedidos/${respuesta.body.id}`)
    expect(respuesta.body).toMatchObject({ estado: 'recibido', totalCentavos: 2 * 8500000 + 3 * 650000 })
    expect(respuesta.body.items).toHaveLength(2)
    expect(await stockDe(poncho)).toBe(1)
    expect(await stockDe(medias)).toBe(7)
  })

  it('pedir exactamente todo el stock está permitido y lo deja en 0', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: poncho, cantidad: 3 }] })

    expect(respuesta.status).toBe(201)
    expect(await stockDe(poncho)).toBe(0)
  })

  it('responde 409 si no alcanza el stock y no toca nada', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: medias, cantidad: 1 }, { productoId: poncho, cantidad: 4 }] })

    expect(respuesta.status).toBe(409)
    expect(respuesta.body.error).toMatch(/Poncho: pediste 4, hay 3/)
    expect(await stockDe(medias)).toBe(10)
    const { rows } = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM pedidos')
    expect(rows[0]!.n).toBe(0)
  })

  it.each([
    ['sin items', { items: [] }],
    ['cantidad 0', { items: [{ cantidad: 0 }] }],
    ['cantidad decimal', { items: [{ cantidad: 1.5 }] }],
    ['cantidad como texto', { items: [{ cantidad: '2' }] }],
    ['cantidad por encima del máximo', { items: [{ cantidad: 1000 }] }],
  ])('responde 400 con { error } si el pedido es inválido: %s', async (_caso, cambios) => {
    const items = cambios.items.map((item) => ({ productoId: poncho, ...item }))
    const respuesta = await request(app).post('/api/pedidos').set(compradora).send({ cooperativaId: tejedoras, items })

    expect(respuesta.status).toBe(400)
    expect(typeof respuesta.body.error).toBe('string')
  })

  it('responde 400 si el mismo producto está repetido', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: poncho, cantidad: 1 }, { productoId: poncho, cantidad: 1 }] })

    expect(respuesta.status).toBe(400)
    expect(respuesta.body.error).toMatch(/repetido/)
  })

  it('responde 422 si el producto es de otra cooperativa', async () => {
    const ajeno = await crearProducto(db, otra, { nombre: 'Ajeno', stock: 5 })
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: ajeno, cantidad: 1 }] })

    expect(respuesta.status).toBe(422)
  })

  it('responde 404 si la cooperativa no existe', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: 999999, items: [{ productoId: poncho, cantidad: 1 }] })

    expect(respuesta.status).toBe(404)
    expect(respuesta.body.error).toBe('La cooperativa no existe')
  })

  it('responde 401 sin sesión y 403 si quien pide es una cooperativa', async () => {
    const cuerpo = { cooperativaId: tejedoras, items: [{ productoId: poncho, cantidad: 1 }] }

    expect((await request(app).post('/api/pedidos').send(cuerpo)).status).toBe(401)
    expect((await request(app).post('/api/pedidos').set(usuariaTejedoras).send(cuerpo)).status).toBe(403)
  })
})

describe('PATCH /api/pedidos/:id/estado', () => {
  async function crearPedidoDeAna(): Promise<number> {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: medias, cantidad: 1 }] })
    return respuesta.body.id
  }

  it('la cooperativa avanza recibido → preparado → entregado', async () => {
    const id = await crearPedidoDeAna()

    const preparado = await request(app).patch(`/api/pedidos/${id}/estado`).set(usuariaTejedoras).send({ estado: 'preparado' })
    expect(preparado.status).toBe(200)
    expect(preparado.body.estado).toBe('preparado')

    const entregado = await request(app).patch(`/api/pedidos/${id}/estado`).set(usuariaTejedoras).send({ estado: 'entregado' })
    expect(entregado.body.estado).toBe('entregado')
  })

  it('responde 409 si se saltea un estado', async () => {
    const id = await crearPedidoDeAna()
    const respuesta = await request(app).patch(`/api/pedidos/${id}/estado`).set(usuariaTejedoras).send({ estado: 'entregado' })

    expect(respuesta.status).toBe(409)
    expect(respuesta.body.error).toMatch(/el siguiente estado es preparado/)
  })

  it('otra cooperativa recibe 404 y el pedido no cambia (control de acceso)', async () => {
    const id = await crearPedidoDeAna()
    const respuesta = await request(app).patch(`/api/pedidos/${id}/estado`).set(usuariaOtra).send({ estado: 'preparado' })

    expect(respuesta.status).toBe(404)
    const { rows } = await db.query<{ estado: string }>('SELECT estado FROM pedidos WHERE id = $1', [id])
    expect(rows[0]!.estado).toBe('recibido')
  })

  it('un comprador no puede cambiar estados (403)', async () => {
    const id = await crearPedidoDeAna()
    const respuesta = await request(app).patch(`/api/pedidos/${id}/estado`).set(compradora).send({ estado: 'preparado' })

    expect(respuesta.status).toBe(403)
  })

  it('responde 400 con un estado desconocido', async () => {
    const id = await crearPedidoDeAna()
    const respuesta = await request(app).patch(`/api/pedidos/${id}/estado`).set(usuariaTejedoras).send({ estado: 'cancelado' })

    expect(respuesta.status).toBe(400)
  })
})

describe('GET /api/pedidos', () => {
  it('cada comprador y cada cooperativa ven solo sus pedidos', async () => {
    await request(app).post('/api/pedidos').set(compradora).send({ cooperativaId: tejedoras, items: [{ productoId: medias, cantidad: 1 }] })

    expect((await request(app).get('/api/pedidos').set(compradora)).body).toHaveLength(1)
    expect((await request(app).get('/api/pedidos').set(otroComprador)).body).toHaveLength(0)
    expect((await request(app).get('/api/pedidos').set(usuariaTejedoras)).body).toHaveLength(1)
    expect((await request(app).get('/api/pedidos').set(usuariaOtra)).body).toHaveLength(0)
  })

  it('un comprador no puede ver el pedido de otro por id (404)', async () => {
    const creado = await request(app)
      .post('/api/pedidos')
      .set(compradora)
      .send({ cooperativaId: tejedoras, items: [{ productoId: medias, cantidad: 1 }] })

    expect((await request(app).get(`/api/pedidos/${creado.body.id}`).set(otroComprador)).status).toBe(404)
    expect((await request(app).get(`/api/pedidos/${creado.body.id}`).set(compradora)).status).toBe(200)
  })
})
