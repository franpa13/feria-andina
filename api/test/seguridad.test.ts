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

describe('Cabeceras de seguridad (OWASP A02:2025 · Security Misconfiguration)', () => {
  it('las respuestas de la API mandan las cabeceras básicas de seguridad', async () => {
    const respuesta = await request(crearApp(db)).get('/api/salud')

    expect(respuesta.headers['x-content-type-options']).toBe('nosniff')
    expect(respuesta.headers['x-frame-options']).toBe('DENY')
    expect(respuesta.headers['referrer-policy']).toBe('no-referrer')
    expect(respuesta.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(respuesta.headers['x-powered-by']).toBeUndefined()
  })

  it('las respuestas de la API no se guardan en caché', async () => {
    const respuesta = await request(crearApp(db)).get('/api/salud')
    expect(respuesta.headers['cache-control']).toBe('no-store')
  })
})
