import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { crearDbEmbebida, type Db } from '../src/db'

let db: Db
let app: ReturnType<typeof crearApp>
let cooperativaId: number
let otraCooperativaId: number

beforeAll(async () => {
  db = await crearDbEmbebida()
  app = crearApp(db)
  const coop = await db.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre, localidad) VALUES ('Coop Test', 'Tilcara') RETURNING id",
  )
  cooperativaId = coop.rows[0]!.id
  const otra = await db.query<{ id: number }>(
    "INSERT INTO cooperativas (nombre, localidad) VALUES ('Otra Coop', 'Maimará') RETURNING id",
  )
  otraCooperativaId = otra.rows[0]!.id

  // 25 productos activos para probar la paginación, uno inactivo y uno de otra cooperativa.
  for (let i = 1; i <= 25; i++) {
    await db.query(
      'INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock) VALUES ($1, $2, $3, $4)',
      [cooperativaId, `Producto ${String(i).padStart(2, '0')}`, 100000 + i, i % 5],
    )
  }
  await db.query(
    "INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock, activo) VALUES ($1, 'Inactivo', 1000, 3, false)",
    [cooperativaId],
  )
  await db.query("INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock) VALUES ($1, 'Ajeno', 1000, 3)", [
    otraCooperativaId,
  ])
})

afterAll(async () => {
  await db.cerrar()
})

describe('GET /api/productos', () => {
  it('devuelve la primera página de 20 productos activos de la cooperativa', async () => {
    const respuesta = await request(app).get(`/api/productos?cooperativaId=${cooperativaId}`)

    expect(respuesta.status).toBe(200)
    expect(respuesta.body.pagina).toBe(1)
    expect(respuesta.body.porPagina).toBe(20)
    expect(respuesta.body.total).toBe(25)
    expect(respuesta.body.productos).toHaveLength(20)
    expect(Object.keys(respuesta.body.productos[0]).sort()).toEqual(['id', 'nombre', 'precioCentavos', 'stock'])
    const nombres = respuesta.body.productos.map((p: { nombre: string }) => p.nombre)
    expect(nombres).not.toContain('Inactivo')
    expect(nombres).not.toContain('Ajeno')
  })

  it('devuelve el resto en la página 2', async () => {
    const respuesta = await request(app).get(`/api/productos?cooperativaId=${cooperativaId}&pagina=2`)
    expect(respuesta.status).toBe(200)
    expect(respuesta.body.productos).toHaveLength(5)
  })

  it('responde 400 si falta cooperativaId', async () => {
    const respuesta = await request(app).get('/api/productos')
    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'cooperativaId es obligatorio' })
  })

  it.each(['abc', '0', '-3', '1.5', "1' OR '1'='1"])('responde 400 si cooperativaId es %j', async (valor) => {
    const respuesta = await request(app).get('/api/productos').query({ cooperativaId: valor })
    expect(respuesta.status).toBe(400)
    expect(respuesta.body.error).toMatch(/cooperativaId/)
  })

  it('responde 400 si pagina no es un entero positivo', async () => {
    const respuesta = await request(app).get(`/api/productos?cooperativaId=${cooperativaId}&pagina=0`)
    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'pagina tiene que ser un entero positivo' })
  })

  it('responde 400 si cooperativaId viene repetido (array)', async () => {
    const respuesta = await request(app).get('/api/productos?cooperativaId=1&cooperativaId=2')
    expect(respuesta.status).toBe(400)
  })
})
