import type { NextFunction, Request, Response } from 'express'
import { ErrorApi } from '../errors/ErrorApi'

export function manejarErrores(
  error: unknown,
  _solicitud: Request,
  respuesta: Response,
  _siguiente: NextFunction,
): void {
  if (error instanceof ErrorApi) {
    respuesta.status(error.estado).json({ error: error.message })
    return
  }
  if (error instanceof SyntaxError && 'body' in error) {
    respuesta.status(400).json({ error: 'El cuerpo no es JSON válido' })
    return
  }
  // El detalle queda en el log del servidor; al cliente nunca le llega.
  console.error(error)
  respuesta.status(500).json({ error: 'Error interno del servidor' })
}
