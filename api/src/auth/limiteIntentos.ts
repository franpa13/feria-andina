export const MAX_INTENTOS_FALLIDOS = 5
export const BLOQUEO_MS = 15 * 60 * 1000

interface Registro {
  fallos: number
  bloqueadoHasta: number
}

/**
 * Freno contra fuerza bruta en el login (OWASP A07): después de 5 fallos seguidos
 * para el mismo email, se bloquea 15 minutos. Vive en memoria: alcanza para una
 * sola instancia de la API; con varias habría que moverlo a la base o a Redis.
 */
export class LimiteIntentos {
  private readonly registros = new Map<string, Registro>()

  estaBloqueado(clave: string, ahora = Date.now()): boolean {
    const registro = this.registros.get(clave)
    if (!registro) return false
    if (registro.bloqueadoHasta > ahora) return true
    if (registro.bloqueadoHasta !== 0) this.registros.delete(clave)
    return false
  }

  registrarFallo(clave: string, ahora = Date.now()): void {
    const registro = this.registros.get(clave) ?? { fallos: 0, bloqueadoHasta: 0 }
    registro.fallos += 1
    if (registro.fallos >= MAX_INTENTOS_FALLIDOS) {
      registro.bloqueadoHasta = ahora + BLOQUEO_MS
    }
    this.registros.set(clave, registro)
  }

  registrarExito(clave: string): void {
    this.registros.delete(clave)
  }
}
