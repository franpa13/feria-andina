import { Router } from 'express'
import type { FirmaSesiones } from '../auth/sesion'
import type { Db } from '../db'
import { cooperativaDe, requerirSesion, sesionDe } from '../middlewares/autenticar'
import { alcanceDeSesion, cambiarEstado, crearPedido, listarPedidos, obtenerPedido } from '../services/pedidos.service'
import { enteroPositivo } from '../validations/comunes'
import { validarCambioEstado, validarNuevoPedido } from '../validations/pedidos.validation'

export function rutasPedidos(db: Db, firma: FirmaSesiones): Router {
  const rutas = Router()

  rutas.post('/pedidos', requerirSesion(firma, 'comprador'), async (solicitud, respuesta) => {
    const nuevo = validarNuevoPedido(solicitud.body)
    const pedido = await crearPedido(db, sesionDe(solicitud).usuarioId, nuevo)
    respuesta.status(201).location(`/api/pedidos/${pedido.id}`).json(pedido)
  })

  rutas.get('/pedidos', requerirSesion(firma), async (solicitud, respuesta) => {
    respuesta.json(await listarPedidos(db, alcanceDeSesion(sesionDe(solicitud))))
  })

  rutas.get('/pedidos/:id', requerirSesion(firma), async (solicitud, respuesta) => {
    const id = enteroPositivo(solicitud.params.id, 'id')
    respuesta.json(await obtenerPedido(db, alcanceDeSesion(sesionDe(solicitud)), id))
  })

  rutas.patch('/pedidos/:id/estado', requerirSesion(firma, 'cooperativa'), async (solicitud, respuesta) => {
    const id = enteroPositivo(solicitud.params.id, 'id')
    const estado = validarCambioEstado(solicitud.body)
    respuesta.json(await cambiarEstado(db, cooperativaDe(solicitud), id, estado))
  })

  return rutas
}
