# Bitácora M5 · Feria Andina se verifica sola

Herramienta: Claude como agente, con acceso al repo, a la terminal y a la API de GitHub.

## README

- **Cómo lo generé:** le pasé a la IA `package.json` (raíz, `api/` y `web/`), `.env.example` y el árbol de carpetas, con secciones fijas: requisitos, puesta en marcha, cuentas de demo, variables, comandos, API y calidad.
- **Cómo lo verifiqué:** cloné la rama desde GitHub en una carpeta vacía (`/tmp/limpio`) y seguí el README al pie de la letra: `npm install`, `npm run dev:api`, `npm run dev:web`, `npm test`, `npm run lint`, `npm start` y el comando con `--env-file`. Probé cada paso con `curl` (`/api/salud`, `/api/productos?cooperativaId=1`, login con la cuenta de demo) y abrí el front.
- **Qué falló al seguirlo en limpio:** con `npm run dev:api` todavía corriendo, lancé el comando `node --env-file=.env …` en otra terminal y **se quedó colgado, sin ningún mensaje**. La base embebida (PGlite en `api/.pgdata`) admite un solo proceso a la vez. El README no lo decía y un compañero nuevo se iba a quedar mirando una terminal vacía.
- **Qué corregí:** agregué la sección "Problemas comunes": un solo proceso por base embebida, puerto ocupado (`EADDRINUSE`) y cómo empezar con datos limpios (`npm run db:reset`). Commit `66414de`. Todo lo demás funcionó como estaba escrito.

## OpenAPI

- **Qué se generó:** `docs/openapi.yaml` (OpenAPI 3.1) con `/salud`, `/auth/login`, `/auth/yo`, `/cooperativas`, `/productos`, `/pedidos`, `/pedidos/{id}` y `/pedidos/{id}/estado`, con todos los códigos de error.
- **Cómo lo comparé con las rutas:** en lugar de pedirle a la IA que "mire si coincide" (eso también se desactualiza), escribí `api/test/openapi.test.ts`. El test recorre el router real de Express y los paths del YAML, y falla si no coinciden. Comprobé que funciona cambiando a propósito el método de `/auth/yo` en el YAML: el test falló.
- **Diferencias que encontró la comparación:** **ninguna en paths y métodos** (9 de 9). La especificación salió del código ya escrito, así que era lo esperable. Lo valioso es que de ahora en más el CI avisa. En la revisión manual de los códigos de respuesta, que el test no cubre, vi que el 404 genérico de `/api/*` (ruta inexistente) no está documentado. Lo dejo así a propósito, porque no es un endpoint.

## PR y versión

- **PR:** https://github.com/franpa13/feria-andina/pull/3. Descripción generada con el comando `/describir-pr` (qué cambia, por qué, cómo probarlo y riesgos) y revisada: le agregué la aclaración de que el PR se apila sobre #1 y #2, cosa que la IA no podía saber solo con el diff.
- Todos los commits del módulo siguen Conventional Commits (`docs:`, `ci:`, `chore:`, `test:`, `fix:`).
- **Versión nueva y por qué (SemVer):** `0.3.0`. Desde `0.2.0` (catálogo) entraron funcionalidades nuevas sin romper nada: login, pedidos y estados (M4) y CI y docs (M5). En `0.x`, una funcionalidad nueva sube el **minor**. No hubo `BREAKING CHANGE`, y el `1.0.0` queda para el MVP completo de M6. Ver `CHANGELOG.md`.

## Pipeline

`.github/workflows/ci.yml`: corre en cada PR hacia `main` y en cada push a `main`, con `permissions: contents: read`, `persist-credentials: false`, `npm ci`, lint, tests de API con cobertura, tests de web, build y la cobertura como artefacto. Las versiones de `actions/checkout`, `actions/setup-node` y `actions/upload-artifact` (v7) las verifiqué clonando cada repo en el tag `v7` y revisando su `action.yml`, incluidos los inputs que uso.

- **Corrida en verde, la primera:** https://github.com/franpa13/feria-andina/actions/runs/47409709952
- **Corrida en rojo:** https://github.com/franpa13/feria-andina/actions/runs/47409926642. Rompí a propósito la regla de stock (`cantidad > stock` → `cantidad >= stock`, commit `90372df`). Fallaron **2 tests**: el unitario `pedir exactamente el stock disponible alcanza (límite)` y el de integración `pedir exactamente todo el stock está permitido y lo deja en 0`. El paso "Tests del front" y el build quedaron en `skipped`.
- **Corrida en verde, después del arreglo:** https://github.com/franpa13/feria-andina/actions/runs/47410206738 (commit `da69faa`).

## Automatizaciones

| Tarea | Script o IA | Por qué |
|---|---|---|
| Correr lo mismo que el CI antes de pushear | Script `npm run check` | Es fijo y determinístico: lint + tests. No hay nada que decidir. |
| Volver a la base de demo | Script `npm run db:reset` | Siempre son los mismos pasos (borrar `api/.pgdata`, crear el esquema, sembrar). Se niega a correr con `DATABASE_URL` para no borrar una base real. |
| Ver la cobertura | Script `npm run coverage` | Fijo. En el CI se sube como artefacto. |
| Describir un PR | IA: comando `/describir-pr` + skill en `.agents/skills/describir-pr/` | Requiere leer y resumir commits y diff, que es trabajo de lenguaje. Las secciones fijas y la regla "⚠️ COMPLETAR si no lo sabés" evitan que invente. |
| Verificar que el OpenAPI siga al código | Test (`openapi.test.ts`) | Pedírselo a la IA en cada PR es caro y no es repetible. Un test lo controla siempre y gratis. |

- **Lo que decidí no automatizar:** el CHANGELOG y la versión. La IA puede proponer el borrador desde los commits, pero decidir qué es visible para el usuario y si un cambio es `BREAKING` es una decisión del equipo. También dejé en manual el **merge** de los PRs: lo hace una persona, después de ver el check en verde.
