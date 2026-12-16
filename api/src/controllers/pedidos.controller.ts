import type { Request, Response } from 'express'
import type { Db } from '../db'
import { crearPedido } from '../services/pedidos.service'
import { validarCrearPedido } from '../validations/pedidos.validation'

export function crearControladorPedidos(db: Db) {
  return {
    async crear(solicitud: Request, respuesta: Response): Promise<void> {
      const entrada = validarCrearPedido(solicitud.body)
      const pedido = await crearPedido(db, entrada)
      respuesta.status(201).location(`/api/pedidos/${pedido.id}`).json(pedido)
    },
  }
}
