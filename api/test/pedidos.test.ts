import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { crearDbEmbebida, type Db } from '../src/db'

let db: Db
let app: ReturnType<typeof crearApp>
let cooperativaId: number
let compradorId: number
let ponchoId: number
let gorroId: number

beforeAll(async () => {
  db = await crearDbEmbebida()
  app = crearApp(db)
  cooperativaId = (
    await db.query<{ id: number }>(
      "INSERT INTO cooperativas (nombre, localidad) VALUES ('Tejedoras', 'Tilcara') RETURNING id",
    )
  ).rows[0]!.id
  compradorId = (
    await db.query<{ id: number }>(
      "INSERT INTO usuarios (email, nombre, rol, password_hash) VALUES ('ana@test.com', 'Ana', 'comprador', 'x') RETURNING id",
    )
  ).rows[0]!.id
})

beforeEach(async () => {
  await db.query('DELETE FROM pedido_items')
  await db.query('DELETE FROM pedidos')
  await db.query('DELETE FROM productos')
  ponchoId = (
    await db.query<{ id: number }>(
      "INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock) VALUES ($1, 'Poncho', 8500000, 6) RETURNING id",
      [cooperativaId],
    )
  ).rows[0]!.id
  gorroId = (
    await db.query<{ id: number }>(
      "INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock) VALUES ($1, 'Gorro', 1200000, 0) RETURNING id",
      [cooperativaId],
    )
  ).rows[0]!.id
})

afterAll(async () => {
  await db.cerrar()
})

async function stockDe(id: number): Promise<number> {
  return (await db.query<{ stock: number }>('SELECT stock FROM productos WHERE id = $1', [id])).rows[0]!.stock
}

describe('POST /api/pedidos', () => {
  it('crea el pedido, calcula el total y descuenta el stock (201)', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({ cooperativaId, compradorId, items: [{ productoId: ponchoId, cantidad: 2 }], totalCentavos: 1 })

    expect(respuesta.status).toBe(201)
    expect(respuesta.headers.location).toBe(`/api/pedidos/${respuesta.body.id}`)
    expect(respuesta.body.totalCentavos).toBe(17000000) // ignora el total que mandó el cliente
    expect(respuesta.body.estado).toBe('recibido')
    expect(await stockDe(ponchoId)).toBe(4)
  })

  it('responde 400 con { error } si el body es inválido', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({ cooperativaId: '1', compradorId, items: [{ productoId: ponchoId, cantidad: 0 }] })

    expect(respuesta.status).toBe(400)
    expect(respuesta.body.error).toContain('cooperativaId')
    expect(respuesta.body.error).toContain('items[0].cantidad')
  })

  it('responde 409 si no hay stock y no descuenta nada', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({
        cooperativaId,
        compradorId,
        items: [
          { productoId: ponchoId, cantidad: 1 },
          { productoId: gorroId, cantidad: 1 },
        ],
      })

    expect(respuesta.status).toBe(409)
    expect(respuesta.body).toEqual({ error: 'No hay stock suficiente de Gorro: pediste 1, hay 0' })
    expect(await stockDe(ponchoId)).toBe(6) // la transacción hizo rollback
    const pedidos = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM pedidos')
    expect(pedidos.rows[0]!.n).toBe(0)
  })

  it('responde 404 si la cooperativa no existe', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({ cooperativaId: 9999, compradorId, items: [{ productoId: ponchoId, cantidad: 1 }] })
    expect(respuesta.status).toBe(404)
  })

  it('responde 400 si un producto viene repetido o un ítem no es un objeto', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({
        cooperativaId,
        compradorId,
        items: [{ productoId: ponchoId, cantidad: 1 }, { productoId: ponchoId, cantidad: 2 }, 'poncho'],
      })
    expect(respuesta.status).toBe(400)
    expect(respuesta.body.error).toContain('items[1].productoId está repetido')
    expect(respuesta.body.error).toContain('items[2].productoId')
  })

  it('responde 404 si el comprador no existe', async () => {
    const respuesta = await request(app)
      .post('/api/pedidos')
      .send({ cooperativaId, compradorId: 9999, items: [{ productoId: ponchoId, cantidad: 1 }] })
    expect(respuesta.status).toBe(404)
    expect(respuesta.body).toEqual({ error: 'El comprador no existe' })
  })

  it('responde 400 si el JSON está mal formado', async () => {
    const respuesta = await request(app).post('/api/pedidos').set('Content-Type', 'application/json').send('{"x":')
    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'El cuerpo no es JSON válido' })
  })
})
