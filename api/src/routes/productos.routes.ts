import { Router } from 'express'
import type { Db } from '../db'
import { listarCooperativas, listarProductos } from '../services/productos.service'
import { validarFiltroProductos } from '../validations/productos.validation'

export function rutasCatalogo(db: Db): Router {
  const rutas = Router()

  rutas.get('/cooperativas', async (_solicitud, respuesta) => {
    respuesta.json(await listarCooperativas(db))
  })

  rutas.get('/productos', async (solicitud, respuesta) => {
    const filtro = validarFiltroProductos(solicitud.query)
    respuesta.json(await listarProductos(db, filtro))
  })

  return rutas
}
