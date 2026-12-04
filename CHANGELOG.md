# Changelog

Todos los cambios importantes de Feria Andina se registran en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/). Mientras la versión sea `0.x`, una funcionalidad nueva sube el número del medio.

## [Unreleased]

## [0.3.0] - 2026-12-04

### Added
- Pipeline de CI en GitHub Actions: `npm ci`, lint, tests con cobertura y build en cada PR hacia `main`, con permisos `contents: read`.
- `README.md` verificado en una carpeta limpia, con cuentas de demo y problemas comunes.
- `docs/openapi.yaml` con `/salud`, `/auth`, `/cooperativas`, `/productos` y `/pedidos`, más un test que falla si la especificación y las rutas de Express no coinciden.
- Scripts `npm run check`, `npm run db:reset` y `npm run coverage`.
- Skill y comando `/describir-pr` para redactar descripciones de PR.
- Login con roles cooperativa y comprador (`POST /api/auth/login`, `GET /api/auth/yo`).
- `POST /api/pedidos` con control de stock (409), `GET /api/pedidos[/:id]` y `PATCH /api/pedidos/:id/estado` (`recibido → preparado → entregado`).

### Changed
- `crearPedido` partido en funciones más chicas y alcance explícito por cooperativa o comprador, sin cambios de comportamiento.

### Fixed
- Login sin límite de intentos: ahora bloquea 15 minutos después de 5 fallos (OWASP A07).
- `?cooperativaId=1&cooperativaId=2` respondía "es obligatorio" en vez de un error de formato.
- El catálogo no mostraba ningún mensaje si fallaba la carga de cooperativas.

### Security
- Cada cooperativa solo puede ver y cambiar sus pedidos: si el pedido es ajeno, responde 404.

## [0.2.0] - 2026-12-04

### Added
- `GET /api/productos` con filtro obligatorio por cooperativa, paginación de a 20 y 400 con `{ error }`.
- `GET /api/cooperativas`.
- Catálogo en el front con Redux Toolkit (`createAsyncThunk`), `TarjetaProducto` y CSS Modules.

## [0.1.0] - 2026-12-04

### Added
- Base del monorepo: `api/` (Express 5 + PostgreSQL/PGlite) y `web/` (React + TypeScript + Redux), con ESLint, Vitest y `AGENTS.md`.

[Unreleased]: https://github.com/franpa13/feria-andina/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/franpa13/feria-andina/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/franpa13/feria-andina/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/franpa13/feria-andina/releases/tag/v0.1.0
