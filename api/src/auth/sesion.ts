import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export type Rol = 'cooperativa' | 'comprador'

export interface Sesion {
  usuarioId: number
  rol: Rol
  /** Solo para el rol cooperativa. */
  cooperativaId: number | null
}

const DURACION_MS = 8 * 60 * 60 * 1000

function obtenerSecreto(): string {
  const configurado = process.env.SESION_SECRETO
  if (configurado) return configurado
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Falta SESION_SECRETO en producción')
  }
  return randomBytes(32).toString('hex')
}

/** Firma y verifica sesiones con HMAC-SHA256 (formato `datos.firma`, en base64url). */
export class FirmaSesiones {
  private readonly secreto: string

  constructor(secreto: string = obtenerSecreto()) {
    this.secreto = secreto
  }

  private firmar(datos: string): string {
    return createHmac('sha256', this.secreto).update(datos).digest('base64url')
  }

  emitir(sesion: Sesion, ahora = Date.now()): string {
    const datos = Buffer.from(JSON.stringify({ ...sesion, exp: ahora + DURACION_MS })).toString('base64url')
    return `${datos}.${this.firmar(datos)}`
  }

  verificar(token: string, ahora = Date.now()): Sesion | null {
    const [datos, firma] = token.split('.')
    if (!datos || !firma) return null
    const esperada = Buffer.from(this.firmar(datos))
    const recibida = Buffer.from(firma)
    if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null

    try {
      const contenido: unknown = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'))
      if (!esSesionVigente(contenido, ahora)) return null
      return { usuarioId: contenido.usuarioId, rol: contenido.rol, cooperativaId: contenido.cooperativaId }
    } catch {
      return null
    }
  }
}

function esSesionVigente(valor: unknown, ahora: number): valor is Sesion & { exp: number } {
  if (!valor || typeof valor !== 'object') return false
  const v = valor as Record<string, unknown>
  return (
    typeof v.usuarioId === 'number' &&
    (v.rol === 'cooperativa' || v.rol === 'comprador') &&
    (v.cooperativaId === null || typeof v.cooperativaId === 'number') &&
    typeof v.exp === 'number' &&
    v.exp > ahora
  )
}
