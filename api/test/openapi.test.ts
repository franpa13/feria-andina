import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { crearApp } from '../src/app'
import type { Db } from '../src/db'
import { firmaDeTest } from './ayudantes'

interface Capa {
  route?: { path: string; methods: Record<string, boolean> }
  handle?: { stack?: Capa[] }
}

/** Recorre el router de Express y devuelve "METODO /ruta" en formato OpenAPI ({id} en vez de :id). */
function rutasDeExpress(): string[] {
  const dbFalsa = {} as Db
  const app = crearApp(dbFalsa, firmaDeTest) as unknown as { router: { stack: Capa[] } }
  const rutas: string[] = []
  const recorrer = (capas: Capa[]) => {
    for (const capa of capas) {
      if (capa.route) {
        for (const metodo of Object.keys(capa.route.methods)) {
          rutas.push(`${metodo.toUpperCase()} ${capa.route.path.replace(/:(\w+)/g, '{$1}')}`)
        }
      } else if (capa.handle?.stack) {
        recorrer(capa.handle.stack)
      }
    }
  }
  recorrer(app.router.stack)
  return rutas.filter((r) => !r.startsWith('GET ^')).sort()
}

/** Lee paths y métodos del YAML sin dependencias: alcanza con la indentación fija del archivo. */
function rutasDeOpenApi(): string[] {
  const yaml = readFileSync(new URL('../../docs/openapi.yaml', import.meta.url), 'utf8')
  const rutas: string[] = []
  let actual: string | null = null
  let enPaths = false
  for (const linea of yaml.split('\n')) {
    if (/^paths:/.test(linea)) enPaths = true
    else if (/^\S/.test(linea)) enPaths = false
    if (!enPaths) continue
    const ruta = /^ {2}(\/\S*):\s*$/.exec(linea)
    if (ruta) actual = ruta[1]!
    const metodo = /^ {4}(get|post|put|patch|delete):/.exec(linea)
    if (metodo && actual) rutas.push(`${metodo[1]!.toUpperCase()} ${actual}`)
  }
  return rutas.sort()
}

describe('docs/openapi.yaml', () => {
  it('documenta exactamente las rutas que expone la API', () => {
    expect(rutasDeExpress().length).toBeGreaterThan(5)
    expect(rutasDeOpenApi()).toEqual(rutasDeExpress())
  })
})
