import { FirmaSesiones, type Sesion } from '../src/auth/sesion'
import type { Consultor } from '../src/db'

/** Firma fija para los tests: así se pueden emitir tokens sin pasar por el login. */
export const firmaDeTest = new FirmaSesiones('secreto-solo-para-tests')

export function cabeceraDe(sesion: Sesion): { Authorization: string } {
  return { Authorization: `Bearer ${firmaDeTest.emitir(sesion)}` }
}

export async function crearCooperativa(db: Consultor, nombre = 'Cooperativa de prueba'): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    'INSERT INTO cooperativas (nombre, localidad) VALUES ($1, $2) RETURNING id',
    [nombre, 'Tilcara'],
  )
  return rows[0]!.id
}

export async function crearProducto(
  db: Consultor,
  cooperativaId: number,
  datos: { nombre?: string; precioCentavos?: number; stock?: number; activo?: boolean } = {},
): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO productos (cooperativa_id, nombre, precio_centavos, stock, activo)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [cooperativaId, datos.nombre ?? 'Producto', datos.precioCentavos ?? 100000, datos.stock ?? 10, datos.activo ?? true],
  )
  return rows[0]!.id
}

export async function crearUsuario(
  db: Consultor,
  datos: { email: string; rol: 'cooperativa' | 'comprador'; cooperativaId?: number; contrasena?: string },
): Promise<number> {
  const { hashearContrasena } = await import('../src/auth/contrasenas')
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO usuarios (email, nombre, rol, password_hash, cooperativa_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [datos.email, datos.email.split('@')[0]!, datos.rol, await hashearContrasena(datos.contrasena ?? 'clave-de-test'), datos.cooperativaId ?? null],
  )
  return rows[0]!.id
}
