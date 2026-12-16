# Feria Andina

Marketplace para que las cooperativas de la Quebrada de Humahuaca publiquen sus productos y reciban pedidos.

Monorepo con npm workspaces:

| Carpeta | Qué es | Stack |
|---|---|---|
| `api/` | API REST | Node 22 + Express 5 + PostgreSQL (PGlite embebido en desarrollo y tests) |
| `web/` | Front | React 19 + TypeScript + Redux Toolkit + CSS Modules (Vite) |
| `docs/` | Contratos, OpenAPI y bitácoras | Markdown / YAML |

## Requisitos

- Node.js **22 o más** (`node -v`).
- npm 10 o más.
- No hace falta instalar PostgreSQL: si no configurás `DATABASE_URL`, la API usa una base embebida en `api/.pgdata`.

## Instalación

```bash
git clone https://github.com/franpa13/feria-andina.git
cd feria-andina
npm ci
```

## Configuración (opcional)

Todo funciona sin configurar nada. Para cambiar el puerto o usar un PostgreSQL real, copiá el ejemplo:

```bash
cp .env.example api/.env
```

| Variable | Para qué | Por defecto |
|---|---|---|
| `PORT` | Puerto de la API | `3001` |
| `DATABASE_URL` | PostgreSQL real | Base embebida en `api/.pgdata` |
| `SESION_SECRETO` | Firma de sesiones (obligatoria en producción) | Aleatoria en cada arranque |

## Levantar el proyecto

En dos terminales, desde la raíz:

```bash
npm run dev:api   # API en http://localhost:3001 (la primera vez carga datos de demo)
npm run dev:web   # Front en http://localhost:5173 (redirige /api a la API)
```

Para probar que la API anda: `curl http://localhost:3001/api/salud` → `{"estado":"ok"}`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev:api` / `npm run dev:web` | Levanta la API o el front en modo desarrollo |
| `npm test` | Tests de la API (Vitest + Supertest + PGlite) y del front (Vitest + Testing Library) |
| `npm run lint` | ESLint y chequeo de tipos de los dos proyectos |
| `npm run check` | `lint` + `test`: lo mismo que corre el CI |
| `npm run test:cobertura -w api` | Tests de la API con reporte de cobertura |
| `npm run db:reset` | Borra la base embebida local; al levantar la API se vuelve a sembrar |
| `npm run build` / `npm start` | Compila el front y lo sirve desde la API (producción) |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salud` | Estado de la API y la base |
| GET | `/api/productos?cooperativaId=&pagina=` | Productos activos de una cooperativa, de a 20 |
| POST | `/api/pedidos` | Crea un pedido y descuenta el stock |

Contrato completo en [`docs/openapi.yaml`](docs/openapi.yaml). Los errores siempre son `{ "error": "mensaje" }`.

## Cómo trabajamos

- Reglas para personas y agentes de IA: [`AGENTS.md`](AGENTS.md).
- Commits con [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) y cambios por Pull Request hacia `main`.
- El CI (`.github/workflows/ci.yml`) corre `npm ci`, `npm run lint` y `npm test` en cada PR: tiene que estar en verde para mergear.
- Para redactar la descripción de un PR con IA: comando `/describir-pr` (`.claude/commands/`).
- Cambios de cada versión en [`CHANGELOG.md`](CHANGELOG.md).
