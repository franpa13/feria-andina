# Bitácora M5 · Feria Andina se verifica sola

## README

- **Cómo lo generé:** le pasé a la IA el `package.json` de la raíz y de cada workspace, el `.env.example` y la estructura de carpetas, y le pedí un README con requisitos, instalación, configuración, scripts y endpoints.
- **Qué falló al seguirlo en limpio:** cloné el repo en una carpeta vacía y seguí el README al pie de la letra (`npm ci`, `npm run dev:api`, `curl /api/salud`, `npm run check`). Todo anduvo salvo la configuración: el README decía "copiá `.env.example` a `api/.env`", pero la API **nunca leía ese archivo** (no hay `dotenv` ni nada que lo cargue). Probé con `PORT=3998` en `api/.env` y la API seguía en el 3001. El error venía del `.env.example`, y la IA lo copió sin verificarlo.
- **Qué corregí:** `api/src/index.ts` ahora carga `api/.env` con `process.loadEnvFile` (nativo de Node 22, sin sumar dependencias) si el archivo existe. Lo volví a probar y levantó en el 3998. También le saqué al primer borrador un `npm install` (en el README dejé `npm ci`, igual que el CI) y una sección de Docker que no existe en el repo.

## OpenAPI

- **Diferencias que encontró la comparación** entre `docs/openapi.yaml`, las rutas de `api/src/routes/` y el diseño del M2 (`docs/api-pedidos.md`):
  - El diseño del M2 usa errores `{ "error": { "codigo", "mensaje" } }`; lo implementado devuelve `{ "error": "mensaje" }`, como pide `AGENTS.md`. El OpenAPI documenta lo implementado.
  - Los estados del pedido en el M2 son `pendiente/confirmado/enviado/entregado/cancelado`; en `schema.sql` y en la API son `recibido/preparado/entregado`.
  - El M2 pide `comprador { nombre, telefono }`; la base tiene `comprador_id` y la API recibe `compradorId`.
  - `GET /api/pedidos/:id` y `PATCH /api/pedidos/:id/estado` están en el diseño pero todavía no existen.
  - La IA puso `/productos` sin el `404` de "cooperativa inexistente": está bien, la API devuelve una lista vacía (200). Lo dejé así a propósito.
- Sumé una nota al principio de `docs/api-pedidos.md` aclarando que es el diseño y que el contrato vigente es `openapi.yaml`.

## PR y versión

- **PR:** LINK_AL_PR_DEL_M5 (descripción redactada con `/describir-pr` y revisada: le saqué un "mejora la performance" que no estaba en el diff).
- **Commits:** todos con Conventional Commits (`ci:`, `chore:`, `fix:`, `docs:`).
- **Versión nueva y por qué (SemVer):** `0.1.0` → **`0.2.0`**. Hay funcionalidades nuevas compatibles (catálogo, pedidos, CI) y ningún cambio que rompa lo anterior: es un *minor*. Como seguimos en `0.x`, todavía no hay API pública estable. Detalle en `CHANGELOG.md` (formato Keep a Changelog).

## Pipeline

`.github/workflows/ci.yml`: corre en cada PR hacia `main` (y en push a `main`) con `npm ci`, `npm run lint` y `npm test`. Permisos mínimos (`contents: read`), `persist-credentials: false` y versiones verificadas en los repos oficiales: `actions/checkout@v7` (v7.0.1) y `actions/setup-node@v7` (v7.2.0).

- **Corrida en rojo:** LINK_CORRIDA_ROJA · rompí a propósito `TarjetaProducto` (`stock > 0` → `stock >= 0`) y falló `muestra «Sin stock» cuando el stock es 0`.
- **Corrida en verde:** LINK_CORRIDA_VERDE · después de revertir el cambio.

## Automatizaciones

| Tarea | Script o IA | Por qué |
|---|---|---|
| Correr lint + tests como el CI | Script `npm run check` | Es fija y siempre igual: no necesita criterio, necesita ser idéntica al pipeline. |
| Borrar la base local y volver a sembrar | Script `npm run db:reset` | Tarea mecánica; con un script no hay que acordarse de la ruta `api/.pgdata`. |
| Cobertura de la API | Script `npm run test:cobertura -w api` | Comando largo que se usa seguido en los Aplicá de calidad. |
| Redactar la descripción del PR | IA: comando `/describir-pr` (`.claude/commands/`) | Requiere leer el diff y resumirlo; la IA lo hace bien si le doy el formato, y yo reviso que no invente. |

- **Lo que decidí no automatizar:** el merge a `main` y el release (el tag `v0.2.0`). El CI verifica, pero decidir si algo está listo para las cooperativas y qué número de versión le toca lo sigo decidiendo yo. Tampoco automaticé arreglos de lint con `--fix` en el pipeline: el CI tiene que avisar, no cambiar código.
