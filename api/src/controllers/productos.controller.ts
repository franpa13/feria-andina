import type { Request, Response } from 'express'
import type { Db } from '../db'
import { listarProductos } from '../services/productos.service'
import { validarFiltroProductos } from '../validations/productos.validation'

export function crearControladorProductos(db: Db) {
  return {
    async listar(solicitud: Request, respuesta: Response): Promise<void> {
      const filtro = validarFiltroProductos(solicitud.query as Record<string, unknown>)
      respuesta.json(await listarProductos(db, filtro))
    },
  }
}
