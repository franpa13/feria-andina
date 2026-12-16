import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { crearApp } from './app'
import { crearDbEmbebida, crearDbPostgres } from './db'
import { sembrarSiVacia } from './db/seed'

// api/.env es opcional: si existe, lo cargamos con el soporte nativo de Node (sin dotenv).
const RUTA_ENV = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(RUTA_ENV)) process.loadEnvFile(RUTA_ENV)

const puerto = Number(process.env.PORT ?? 3001)
const url = process.env.DATABASE_URL

const db = url
  ? await crearDbPostgres(url)
  : await crearDbEmbebida(fileURLToPath(new URL('../.pgdata', import.meta.url)))

if (await sembrarSiVacia(db)) {
  console.info('Base vacía: se cargaron los datos de demo.')
}

crearApp(db).listen(puerto, () => {
  console.info(`API de Feria Andina en http://localhost:${puerto}`)
})
