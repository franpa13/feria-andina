import { Router } from 'express'
import { verificarContrasena } from '../auth/contrasenas'
import { LimiteIntentos } from '../auth/limiteIntentos'
import type { FirmaSesiones, Rol } from '../auth/sesion'
import type { Db } from '../db'
import { ErrorApi } from '../errors/ErrorApi'
import { requerirSesion, sesionDe } from '../middlewares/autenticar'

interface FilaUsuario {
  id: number
  email: string
  nombre: string
  rol: Rol
  cooperativaId: number | null
  passwordHash: string
}

const COLUMNAS_USUARIO = `id, email, nombre, rol, cooperativa_id AS "cooperativaId", password_hash AS "passwordHash"`

function usuarioPublico(usuario: FilaUsuario) {
  return { id: usuario.id, email: usuario.email, nombre: usuario.nombre, rol: usuario.rol, cooperativaId: usuario.cooperativaId }
}

export function rutasAuth(db: Db, firma: FirmaSesiones): Router {
  const rutas = Router()
  const limite = new LimiteIntentos()

  rutas.post('/auth/login', async (solicitud, respuesta) => {
    const { email, contrasena } = (solicitud.body ?? {}) as Record<string, unknown>
    if (typeof email !== 'string' || typeof contrasena !== 'string' || !email || !contrasena) {
      throw new ErrorApi(400, 'email y contrasena son obligatorios')
    }
    const clave = email.trim().toLowerCase()
    if (limite.estaBloqueado(clave)) {
      throw new ErrorApi(429, 'Demasiados intentos fallidos. Probá de nuevo en 15 minutos.')
    }
    const { rows } = await db.query<FilaUsuario>(`SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE email = $1`, [clave])
    const usuario = rows[0]
    // Mismo mensaje si no existe el email o si la contraseña es incorrecta.
    if (!usuario || !(await verificarContrasena(contrasena, usuario.passwordHash))) {
      limite.registrarFallo(clave)
      throw new ErrorApi(401, 'Email o contraseña incorrectos')
    }
    limite.registrarExito(clave)
    const token = firma.emitir({ usuarioId: usuario.id, rol: usuario.rol, cooperativaId: usuario.cooperativaId })
    respuesta.json({ token, usuario: usuarioPublico(usuario) })
  })

  rutas.get('/auth/yo', requerirSesion(firma), async (solicitud, respuesta) => {
    const { rows } = await db.query<FilaUsuario>(`SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = $1`, [
      sesionDe(solicitud).usuarioId,
    ])
    if (!rows[0]) throw new ErrorApi(401, 'Tenés que iniciar sesión')
    respuesta.json(usuarioPublico(rows[0]))
  })

  return rutas
}
