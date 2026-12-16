# Bitácora M4 · Calidad antes del deploy

## Tests

- **Regla elegida:** stock y total del pedido (`api/src/services/reglasPedido.ts` → `armarPedido`). Para poder probarla primero implementé `POST /api/pedidos` (commit `3b750b2`): valida el body, bloquea los productos con `FOR UPDATE`, controla stock, calcula el total en el servidor y descuenta el stock en una sola transacción.
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ Pedir exactamente el stock disponible → se permite (límite).
  - ✅ Pedir stock + 1 → 409 (límite).
  - ✅ Producto con stock 0 → 409.
  - ✅ Producto de otra cooperativa o inactivo → 422.
  - ✅ Un ítem falla y los demás están bien → falla el pedido entero y no se descuenta nada (se prueba también en integración: rollback).
  - ✅ Total que no entra en `INTEGER` (2.147.483.647) → 422 en vez de un 500 de la base. Este no se me había ocurrido.
  - ❌ "Precio con decimales (`0.1 + 0.2`)": no aplica, el dinero ya viaja en centavos enteros y la validación rechaza no enteros.
  - ❌ "Cantidad negativa en `armarPedido`": no aplica a la función pura, eso lo frena la validación antes (está cubierto con `cantidad: 0` en el test de 400).
  - ➕ Sumado por mí: producto repetido en el mismo pedido → 400 (si no, se saltea el control de stock sumando cantidades en dos líneas).
- **Integración (`api/test/pedidos.test.ts`, Supertest + PGlite real):** 201 válido (ignora el `totalCentavos` que manda el cliente), 400 inválido, 409 sin stock con rollback, 404 cooperativa y comprador inexistentes, JSON mal formado.
- **Qué mostró la cobertura (`npm run test:cobertura -w api`):** al principio no estaban probados los ítems repetidos, un ítem que no es objeto y el comprador inexistente (líneas 35-41 de `pedidos.validation.ts` y 23 de `pedidos.service.ts`). Sumé esos tests (commit `27050b2`). Queda sin cubrir `db/index.ts` en su rama de PostgreSQL real (`crearDbPostgres`) y `seed.ts`: los tests usan PGlite y no corren el seed.

## Refactors

| Smell | Archivo | Commit |
|---|---|---|
| Código duplicado: la validación de "entero positivo" estaba escrita dos veces y distinta (regex en productos, `Number.isSafeInteger` en pedidos) | `api/src/validations/productos.validation.ts`, `pedidos.validation.ts` → `validations/comunes.ts` | `5b65225` |
| Responsabilidades mezcladas: `app.ts` armaba la app y además tenía la lógica de `/salud` inline, distinto al resto de las rutas | `api/src/app.ts` → `routes/salud.routes.ts` | `e304254` |

Los dos con `npm test` en verde antes y después.

## Code review (PR: LINK_AL_PR_DEL_M3)

Trabajo solo, así que revisé con IA mi PR del catálogo del Módulo 3.

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| "El `SELECT` y el `count(*)` corren en paralelo fuera de una transacción: el total puede no coincidir con la página si alguien da de alta un producto en el medio." | 🟡 discutible | Es cierto, pero para un catálogo el desfase de un producto no rompe nada. No vale una transacción por cada listado. |
| "Agregá zod para validar la query." | 🔴 incorrecto | `AGENTS.md` prohíbe sumar dependencias sin justificar, y la validación a mano ya cubre todo con tests. |
| "`Catalogo` muestra 'Cargando…' también en el estado `inactivo`, antes del primer dispatch." | 🟢 correcto | Es intencional y está bien: evita un parpadeo de "no hay productos" antes de que arranque el fetch. |
| "El thunk se aborta en el cleanup del `useEffect`: con `StrictMode` en desarrollo se va a ver un pedido cancelado en la pestaña Network." | 🟢 correcto | Es el comportamiento esperado de StrictMode y el `rejected` ignora los abortos, así que no muestra error. |
| "Falta `aria-live` en el mensaje de carga." | 🟡 discutible | Suma accesibilidad, pero el error ya usa `role="alert"`. Lo anoto para después. |

- **Mi observación:** si el catálogo falla (por ejemplo, la API está caída), `Catalogo` muestra el error pero no hay forma de reintentar sin recargar toda la página. La IA revisó que el error se muestre, pero no qué puede hacer la persona después. Hace falta un botón «Reintentar» que vuelva a despachar `cargarProductos`.

## Seguridad

- **npm audit:** `found 0 vulnerabilities`. Revisé también el historial con `git log -p --all` buscando contraseñas, tokens y claves: no hay secretos ni archivos `.env` versionados (solo `.env.example` sin valores reales).
- **Revisión OWASP Top 10:2025 con IA, empezando por control de acceso:**
  - A01 Broken Access Control: `POST /api/pedidos` recibe `compradorId` en el body porque todavía no hay login. Cuando exista la sesión, el comprador tiene que salir de ahí y no del cliente (queda anotado como pendiente; hoy no hay sesión que usar).
  - A05 Injection: todas las consultas son parametrizadas; los `IN (...)` de pedidos se arman con marcadores `$n`, nunca con valores.
  - A02 Security Misconfiguration: la API no mandaba ninguna cabecera de seguridad. **Esta es la que corregí.**
- **Vulnerabilidad corregida:** faltaban `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors` (clickjacking), `Referrer-Policy` y `Content-Security-Policy`, y las respuestas de la API (stock, pedidos) se podían cachear. Lo resolví con el middleware `cabecerasSeguridad` y `sinCache`, sin sumar `helmet` (categoría OWASP: **A02:2025 Security Misconfiguration**).
- **Test que lo demuestra:** `api/test/seguridad.test.ts`. Lo commiteé primero en rojo (`f5b0c8f`, 2 tests fallando) y después el fix (`d93925e`), con los 28 tests de la API en verde.
