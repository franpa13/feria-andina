import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { crearDbEmbebida, type Db } from '../src/db'

let db: Db

beforeAll(async () => {
  db = await crearDbEmbebida()
})

afterAll(async () => {
  await db.cerrar()
})

describe('GET /api/salud', () => {
  it('responde ok cuando la base está disponible', async () => {
    const respuesta = await request(crearApp(db)).get('/api/salud')
    expect(respuesta.status).toBe(200)
    expect(respuesta.body).toEqual({ estado: 'ok' })
  })

  it('responde 404 con { error } para una ruta desconocida', async () => {
    const respuesta = await request(crearApp(db)).get('/api/no-existe')
    expect(respuesta.status).toBe(404)
    expect(respuesta.body).toEqual({ error: 'Ruta no encontrada' })
  })
})
