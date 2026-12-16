import { Router } from 'express'
import type { Db } from '../db'

export function crearRouterSalud(db: Db): Router {
  const router = Router()
  router.get('/', async (_solicitud, respuesta) => {
    await db.query('SELECT 1')
    respuesta.json({ estado: 'ok' })
  })
  return router
}
