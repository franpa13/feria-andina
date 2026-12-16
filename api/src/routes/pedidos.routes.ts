import { Router } from 'express'
import type { Db } from '../db'
import { crearControladorPedidos } from '../controllers/pedidos.controller'

export function crearRouterPedidos(db: Db): Router {
  const router = Router()
  const controlador = crearControladorPedidos(db)
  router.post('/', controlador.crear)
  return router
}
