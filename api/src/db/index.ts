import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

export type Parametro = string | number | boolean | null | number[]

export interface Consultor {
  query<T>(texto: string, parametros?: Parametro[]): Promise<{ rows: T[] }>
}

export interface Db extends Consultor {
  transaccion<T>(trabajo: (tx: Consultor) => Promise<T>): Promise<T>
  cerrar(): Promise<void>
}

const RUTA_ESQUEMA = new URL('./schema.sql', import.meta.url)

export async function aplicarEsquema(db: { exec(sql: string): Promise<unknown> }): Promise<void> {
  const sql = await readFile(RUTA_ESQUEMA, 'utf8')
  await db.exec(sql)
}

/** PostgreSQL embebido. Sin `directorio` vive en memoria (tests). */
export async function crearDbEmbebida(directorio?: string): Promise<Db> {
  const pglite = directorio ? new PGlite(directorio) : new PGlite()
  await aplicarEsquema(pglite)

  return {
    async query<T>(texto: string, parametros: Parametro[] = []) {
      const resultado = await pglite.query<T>(texto, parametros)
      return { rows: resultado.rows }
    },
    async transaccion<T>(trabajo: (tx: Consultor) => Promise<T>) {
      return pglite.transaction(async (tx) =>
        trabajo({
          async query<R>(texto: string, parametros: Parametro[] = []) {
            const resultado = await tx.query<R>(texto, parametros)
            return { rows: resultado.rows }
          },
        }),
      )
    },
    cerrar: () => pglite.close(),
  }
}

/** PostgreSQL real a partir de DATABASE_URL. */
export async function crearDbPostgres(url: string): Promise<Db> {
  const pool = new pg.Pool({ connectionString: url })
  const cliente = await pool.connect()
  try {
    await aplicarEsquema({ exec: (sql) => cliente.query(sql) })
  } finally {
    cliente.release()
  }

  return {
    async query<T>(texto: string, parametros: Parametro[] = []) {
      const resultado = await pool.query(texto, parametros)
      return { rows: resultado.rows as T[] }
    },
    async transaccion<T>(trabajo: (tx: Consultor) => Promise<T>) {
      const conexion = await pool.connect()
      try {
        await conexion.query('BEGIN')
        const resultado = await trabajo({
          async query<R>(texto: string, parametros: Parametro[] = []) {
            const r = await conexion.query(texto, parametros)
            return { rows: r.rows as R[] }
          },
        })
        await conexion.query('COMMIT')
        return resultado
      } catch (error) {
        await conexion.query('ROLLBACK')
        throw error
      } finally {
        conexion.release()
      }
    },
    cerrar: () => pool.end(),
  }
}
