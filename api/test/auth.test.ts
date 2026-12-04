import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import { FirmaSesiones } from '../src/auth/sesion'
import { crearDbEmbebida, type Db } from '../src/db'
import { crearCooperativa, crearUsuario, firmaDeTest } from './ayudantes'

let db: Db
let app: ReturnType<typeof crearApp>

beforeAll(async () => {
  db = await crearDbEmbebida()
  app = crearApp(db, firmaDeTest)
  const cooperativa = await crearCooperativa(db)
  await crearUsuario(db, { email: 'tej@test', rol: 'cooperativa', cooperativaId: cooperativa, contrasena: 'correcta' })
})

afterAll(async () => {
  await db.cerrar()
})

describe('POST /api/auth/login', () => {
  it('devuelve un token y el usuario sin el hash de la contraseña', async () => {
    const respuesta = await request(app).post('/api/auth/login').send({ email: 'TEJ@test ', contrasena: 'correcta' })

    expect(respuesta.status).toBe(200)
    expect(respuesta.body.token).toEqual(expect.any(String))
    expect(respuesta.body.usuario).toMatchObject({ email: 'tej@test', rol: 'cooperativa' })
    expect(JSON.stringify(respuesta.body)).not.toMatch(/scrypt|password/i)
  })

  it('con el token se puede consultar /api/auth/yo', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'tej@test', contrasena: 'correcta' })
    const respuesta = await request(app).get('/api/auth/yo').set('Authorization', `Bearer ${login.body.token}`)

    expect(respuesta.status).toBe(200)
    expect(respuesta.body.email).toBe('tej@test')
  })

  it('responde 401 con el mismo mensaje para contraseña incorrecta y email inexistente', async () => {
    const mal = await request(app).post('/api/auth/login').send({ email: 'tej@test', contrasena: 'otra' })
    const nadie = await request(app).post('/api/auth/login').send({ email: 'nadie@test', contrasena: 'otra' })

    expect(mal.status).toBe(401)
    expect(nadie.status).toBe(401)
    expect(mal.body).toEqual(nadie.body)
  })

  it('responde 400 si faltan datos', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'tej@test' })).status).toBe(400)
  })

  it('rechaza un token firmado con otra clave o adulterado', async () => {
    const ajeno = new FirmaSesiones('otra-clave').emitir({ usuarioId: 1, rol: 'cooperativa', cooperativaId: 1 })
    const [datos, firma] = firmaDeTest.emitir({ usuarioId: 1, rol: 'comprador', cooperativaId: null }).split('.')
    const escalado = Buffer.from(
      JSON.stringify({ usuarioId: 1, rol: 'cooperativa', cooperativaId: 1, exp: Date.now() + 60000 }),
    ).toString('base64url')

    for (const token of [ajeno, `${escalado}.${firma}`, `${datos}.`, 'basura']) {
      const respuesta = await request(app).get('/api/auth/yo').set('Authorization', `Bearer ${token}`)
      expect(respuesta.status).toBe(401)
    }
  })

  it('rechaza un token vencido', () => {
    const token = firmaDeTest.emitir({ usuarioId: 1, rol: 'comprador', cooperativaId: null }, 0)
    expect(firmaDeTest.verificar(token)).toBeNull()
  })
})
