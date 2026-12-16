# Changelog

Todos los cambios importantes de Feria Andina se registran en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [0.2.0] - 2026-12-16

### Agregado
- `GET /api/productos`: catálogo de una cooperativa, solo productos activos, paginado de a 20.
- `POST /api/pedidos`: crea un pedido, calcula el total en el servidor y descuenta el stock en una transacción.
- Catálogo en el front con Redux Toolkit (`catalogoSlice`), `Catalogo` y `TarjetaProducto` («Sin stock» cuando no hay).
- Cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy`) y `Cache-Control: no-store` en la API.
- Pipeline de CI con lint y tests en cada PR hacia `main`.
- Scripts `npm run check`, `npm run db:reset` y `npm run test:cobertura -w api`.
- Comando de IA `/describir-pr`.
- `docs/openapi.yaml` y README con instalación, scripts y endpoints.

### Cambiado
- La ruta `/api/salud` y las validaciones comunes se movieron a sus propios módulos (sin cambios de comportamiento).

### Corregido
- La API ahora carga `api/.env` cuando existe; antes se ignoraba aunque el `.env.example` decía lo contrario.

## [0.1.0] - 2026-12-04

### Agregado
- Base del monorepo: API con Express 5 y PGlite, front con React + Vite, `GET /api/salud`.

[Sin publicar]: https://github.com/franpa13/feria-andina/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/franpa13/feria-andina/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/franpa13/feria-andina/releases/tag/v0.1.0
