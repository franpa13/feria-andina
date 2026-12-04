# Feria Andina

Marketplace para que las cooperativas de la Quebrada de Humahuaca publiquen su catálogo, reciban pedidos y vean qué se vende. El comprador elige una cooperativa, arma un pedido y lo confirma.

Monorepo con npm workspaces:

```
feria-andina/
├── api/            Node + Express 5 + PostgreSQL (API REST en /api)
│   ├── src/        rutas, servicios, validaciones, auth y base de datos
│   ├── test/       tests de integración (Supertest + PostgreSQL embebido)
│   └── scripts/    tareas de desarrollo (db:reset)
├── web/            React 19 + TypeScript + Redux Toolkit + CSS Modules (Vite)
├── docs/           OpenAPI, plan, bitácoras y medición de impacto
├── .agents/skills/ prompts reutilizables del equipo
└── .github/        pipeline de CI
```

## Requisitos

- **Node.js 22 o superior** (`node -v`) y npm 10 o superior.
- **No hace falta instalar PostgreSQL:** si no configurás `DATABASE_URL`, la API usa PostgreSQL embebido ([PGlite](https://pglite.dev)) y guarda los datos en `api/.pgdata/`.

## Puesta en marcha

```bash
git clone https://github.com/franpa13/feria-andina.git
cd feria-andina
npm install
```

Después, en **dos terminales**:

```bash
npm run dev:api   # API en http://localhost:3001  (la primera vez carga datos de demo)
npm run dev:web   # front en http://localhost:5173 (le pasa /api a la API)
```

Abrí http://localhost:5173.

Para levantar todo junto en un solo proceso, como en producción: `npm start`. Compila el front y la API lo sirve en http://localhost:3001.

### Cuentas de demo

Se crean solas la primera vez que arranca la API con la base vacía. **Contraseña de todas: `feria1234`.** Son solo para desarrollo: con `NODE_ENV=production` no se crean.

| Rol | Email | Qué puede hacer |
|---|---|---|
| Comprador | `comprador@feria.test` | Ver catálogos, hacer pedidos, ver sus pedidos |
| Cooperativa | `tejedoras@feria.test` | Gestionar productos y pedidos de *Tejedoras de la Quebrada* |
| Cooperativa | `maimara@feria.test` | Lo mismo para *Productores de Maimará* |

### Variables de entorno (opcionales)

Copiá `.env.example` como `api/.env` solo si querés cambiar algo:

| Variable | Para qué | Por defecto |
|---|---|---|
| `PORT` | Puerto de la API | `3001` |
| `DATABASE_URL` | PostgreSQL real (`postgres://usuario:clave@host:5432/base`) | PGlite en `api/.pgdata/` |
| `SESION_SECRETO` | Clave para firmar las sesiones. **Obligatoria en producción.** | Una al azar en cada arranque (en desarrollo) |

Node no lee `api/.env` solo. Para usarlo: `cd api && node --env-file=.env --import tsx src/index.ts`, o exportá las variables en tu terminal.

### Problemas comunes

- **La API no arranca y no muestra nada:** la base embebida (`api/.pgdata`) admite **un solo proceso a la vez**. Si ya tenés `npm run dev:api` o `npm start` corriendo en otra terminal, cerralo primero.
- **`EADDRINUSE: address already in use :::3001`:** otro proceso usa el puerto. Cerralo o cambiá `PORT`.
- **Quiero empezar con datos limpios:** `npm run db:reset` (con la API apagada).

## Comandos

Todos se corren desde la raíz:

| Comando | Qué hace |
|---|---|
| `npm run dev:api` | API con recarga automática |
| `npm run dev:web` | Front con Vite |
| `npm test` | Tests de API y web |
| `npm run lint` | ESLint (sin `any`) + chequeo de tipos de api y web |
| `npm run check` | `lint` + `test`: lo mismo que corre el CI |
| `npm run coverage` | Cobertura de la API (`api/coverage/`) |
| `npm run db:reset` | Borra la base de desarrollo y vuelve a cargar los datos de demo |
| `npm start` | Compila el front y lo sirve desde la API |

## API

La especificación completa está en [`docs/openapi.yaml`](docs/openapi.yaml). Todos los errores responden `{ "error": "mensaje" }`.

| Método | Ruta | Quién | Qué hace |
|---|---|---|---|
| GET | `/api/salud` | Público | Estado de la API |
| POST | `/api/auth/login` | Público | Inicia sesión y devuelve un token |
| GET | `/api/auth/yo` | Con sesión | Datos del usuario |
| GET | `/api/cooperativas` | Público | Lista de cooperativas |
| GET | `/api/productos?cooperativaId=&pagina=` | Público | Catálogo paginado de a 20 |
| POST | `/api/pedidos` | Comprador | Crea un pedido (409 si no hay stock) |
| GET | `/api/pedidos` · `/api/pedidos/:id` | Con sesión | Pedidos propios (comprador) o recibidos (cooperativa) |
| PATCH | `/api/pedidos/:id/estado` | Cooperativa | `recibido → preparado → entregado` |

## Calidad

- Tests de integración con Supertest contra un **PostgreSQL real embebido**, sin mocks de la base.
- CI en GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): en cada PR hacia `main` corre `npm ci`, lint y tests.
- Convenciones del repo para personas e IA: [`AGENTS.md`](AGENTS.md).

## Próximos pasos (fuera del MVP)

Pagos en línea, envíos con seguimiento, notificaciones y app nativa.
