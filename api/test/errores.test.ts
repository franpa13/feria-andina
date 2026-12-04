import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { crearApp } from '../src/app'
import type { Db } from '../src/db'
import { firmaDeTest } from './ayudantes'

/** Base que siempre falla, para probar el manejador de errores sin depender de un fallo real. */
function dbQueFalla(): Db {
  const fallar = () => Promise.reject(new Error('relation "usuarios" does not exist at character 15'))
  return { query: fallar, transaccion: fallar, cerrar: () => Promise.resolve() }
}

describe('manejo de errores', () => {
  it('un error inesperado responde 500 genérico sin filtrar el detalle interno', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    const respuesta = await request(crearApp(dbQueFalla(), firmaDeTest)).get('/api/salud')

    expect(respuesta.status).toBe(500)
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' })
    expect(JSON.stringify(respuesta.body)).not.toMatch(/relation|usuarios|stack/)
    expect(consola).toHaveBeenCalled()
    consola.mockRestore()
  })

  it('un cuerpo que no es JSON válido responde 400', async () => {
    const respuesta = await request(crearApp(dbQueFalla(), firmaDeTest))
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ')

    expect(respuesta.status).toBe(400)
    expect(respuesta.body).toEqual({ error: 'El cuerpo no es JSON válido' })
  })
})
