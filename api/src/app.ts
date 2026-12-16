import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import type { Db } from './db'
import { manejarErrores } from './middlewares/manejarErrores'
import { crearRouterPedidos } from './routes/pedidos.routes'
import { crearRouterProductos } from './routes/productos.routes'

const CARPETA_WEB = fileURLToPath(new URL('../../web/dist', import.meta.url))

export function crearApp(db: Db): express.Express {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))

  const api = express.Router()
  api.get('/salud', async (_solicitud, respuesta) => {
    await db.query('SELECT 1')
    respuesta.json({ estado: 'ok' })
  })
  api.use('/productos', crearRouterProductos(db))
  api.use('/pedidos', crearRouterPedidos(db))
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
