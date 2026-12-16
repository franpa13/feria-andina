import type { NextFunction, Request, Response } from 'express'

/**
 * Cabeceras de seguridad básicas sin sumar dependencias (helmet).
 * OWASP A02:2025 · Security Misconfiguration.
 */
export function cabecerasSeguridad(_solicitud: Request, respuesta: Response, siguiente: NextFunction): void {
  respuesta.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  })
  siguiente()
}

/** Las respuestas de la API tienen datos que cambian (stock, pedidos): que no queden en caché. */
export function sinCache(_solicitud: Request, respuesta: Response, siguiente: NextFunction): void {
  respuesta.set('Cache-Control', 'no-store')
  siguiente()
}
