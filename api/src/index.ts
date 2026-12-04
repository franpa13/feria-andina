import { fileURLToPath } from 'node:url'
import { crearApp } from './app'
import { crearDbEmbebida, crearDbPostgres } from './db'
import { sembrarSiVacia } from './db/seed'

const puerto = Number(process.env.PORT ?? 3001)
const url = process.env.DATABASE_URL

const db = url
  ? await crearDbPostgres(url)
  : await crearDbEmbebida(fileURLToPath(new URL('../.pgdata', import.meta.url)))

if (process.env.NODE_ENV !== 'production' && (await sembrarSiVacia(db))) {
  console.info('Base vacía: se cargaron los datos de demo.')
}

crearApp(db).listen(puerto, () => {
  console.info(`API de Feria Andina en http://localhost:${puerto}`)
})
