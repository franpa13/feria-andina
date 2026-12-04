import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { crearDbEmbebida } from '../src/db'
import { sembrarSiVacia } from '../src/db/seed'

// Borra la base embebida de desarrollo (api/.pgdata) y la vuelve a crear con los datos de demo.
// No toca ninguna base de DATABASE_URL: para eso hay que hacerlo a mano, a propósito.
if (process.env.DATABASE_URL) {
  console.error('db:reset solo funciona con la base embebida. Sacá DATABASE_URL para usarlo.')
  process.exit(1)
}

const carpeta = fileURLToPath(new URL('../.pgdata', import.meta.url))
await rm(carpeta, { recursive: true, force: true })
const db = await crearDbEmbebida(carpeta)
await sembrarSiVacia(db)
await db.cerrar()
console.info('Base de desarrollo reiniciada con los datos de demo.')
