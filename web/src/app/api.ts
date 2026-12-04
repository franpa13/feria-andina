/** Cliente HTTP mínimo: lanza Error con el mensaje `{ error }` que manda la API. */
export async function pedirApi<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await fetch(`/api${ruta}`, {
    ...opciones,
    headers: { 'Content-Type': 'application/json', ...opciones.headers },
  })
  const cuerpo: unknown = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    const mensaje =
      cuerpo && typeof cuerpo === 'object' && 'error' in cuerpo && typeof cuerpo.error === 'string'
        ? cuerpo.error
        : `Error ${respuesta.status}`
    throw new Error(mensaje)
  }
  return cuerpo as T
}
