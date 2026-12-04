import type { NextFunction, Request, Response } from 'express'
import type { FirmaSesiones, Rol, Sesion } from '../auth/sesion'
import { ErrorApi } from '../errors/ErrorApi'

declare module 'express-serve-static-core' {
  interface Request {
    sesion?: Sesion
  }
}

/** Exige un token `Authorization: Bearer …` válido y, si se indica, un rol. */
export function requerirSesion(firma: FirmaSesiones, rol?: Rol) {
  return (solicitud: Request, _respuesta: Response, siguiente: NextFunction) => {
    const cabecera = solicitud.get('authorization') ?? ''
    const [tipo, token] = cabecera.split(' ')
    const sesion = tipo === 'Bearer' && token ? firma.verificar(token) : null
    if (!sesion) {
      throw new ErrorApi(401, 'Tenés que iniciar sesión')
    }
    if (rol && sesion.rol !== rol) {
      throw new ErrorApi(403, 'No tenés permiso para esta acción')
    }
    solicitud.sesion = sesion
    siguiente()
  }
}

/** Para usar después de `requerirSesion`: TypeScript no sabe que ya está. */
export function sesionDe(solicitud: Request): Sesion {
  if (!solicitud.sesion) throw new ErrorApi(401, 'Tenés que iniciar sesión')
  return solicitud.sesion
}

/** Igual que `sesionDe`, pero garantiza que es una cooperativa con su id. */
export function cooperativaDe(solicitud: Request): number {
  const sesion = sesionDe(solicitud)
  if (sesion.rol !== 'cooperativa' || sesion.cooperativaId === null) {
    throw new ErrorApi(403, 'No tenés permiso para esta acción')
  }
  return sesion.cooperativaId
}
