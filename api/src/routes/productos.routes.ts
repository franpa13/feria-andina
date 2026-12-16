import { Router } from 'express'
import type { Db } from '../db'
import { crearControladorProductos } from '../controllers/productos.controller'

export function crearRouterProductos(db: Db): Router {
  const router = Router()
  const controlador = crearControladorProductos(db)
  router.get('/', controlador.listar)
  return router
}
