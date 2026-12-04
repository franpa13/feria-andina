import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { FirmaSesiones } from './auth/sesion'
import type { Db } from './db'
import { manejarErrores } from './middlewares/manejarErrores'
import { rutasAuth } from './routes/auth.routes'
import { rutasPedidos } from './routes/pedidos.routes'
import { rutasCatalogo } from './routes/productos.routes'

const CARPETA_WEB = fileURLToPath(new URL('../../web/dist', import.meta.url))

export function crearApp(db: Db, firma: FirmaSesiones = new FirmaSesiones()): express.Express {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))

  const api = express.Router()
  api.get('/salud', async (_solicitud, respuesta) => {
    await db.query('SELECT 1')
    respuesta.json({ estado: 'ok' })
  })
  api.use(rutasAuth(db, firma))
  api.use(rutasCatalogo(db))
  api.use(rutasPedidos(db, firma))
  app.use('/api', api)
  app.use('/api', (_solicitud, respuesta) => {
    respuesta.status(404).json({ error: 'Ruta no encontrada' })
  })

  // En producción la API sirve el front ya compilado.
  if (existsSync(CARPETA_WEB)) {
    app.use(express.static(CARPETA_WEB))
    app.get(/^(?!\/api).*/, (_solicitud, respuesta) => {
      respuesta.sendFile('index.html', { root: CARPETA_WEB })
    })
  }

  app.use(manejarErrores)
  return app
}
