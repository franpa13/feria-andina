# Bitácora M4 · Calidad antes del deploy

Herramienta: Claude como agente, con el `AGENTS.md` y las skills `debug-error` y `refactor-seguro`. PR del módulo: `feat/calidad-m4`.

## Tests

- **Regla elegida:** stock del pedido (no se puede pedir más de lo que hay) y, junto con ella, el total en centavos y la máquina de estados `recibido → preparado → entregado`. Las reglas puras están en `api/src/services/reglas.ts` y sus tests en `api/test/reglas.test.ts`.
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ Cantidad **igual** al stock: se permite (límite).
  - ✅ Cantidad = stock **+ 1**: no se permite (límite + 1).
  - ✅ Producto con **stock 0**: no se puede pedir ni una unidad.
  - ✅ Varias líneas sin stock: se informan **todas**, no solo la primera.
  - ✅ Línea con un producto que no se cargó: falla en voz alta (es un bug de programación, no un error del usuario).
  - ✅ Total con precios chicos (`101 × 3 = 303`): sin errores de punto flotante, el caso `1.005` de M1.
  - ✅ Transiciones de estado: avanzar de a un paso, sin saltear, sin volver atrás y con `entregado` como estado final.
  - ❌ **Cantidad negativa** en la regla de stock: descartado como test unitario, porque la validación (`pedidos.validation.ts`) la rechaza con 400 antes de llegar a la regla. Queda cubierto en el test de integración (cantidad 0, decimal, texto y > 999).
  - ❌ **Dos pedidos simultáneos** por el último poncho: lo cubre el `SELECT … FOR UPDATE` dentro de la transacción, pero PGlite tiene una sola conexión y no permite probar concurrencia real de forma determinística. Queda anotado como prueba manual contra PostgreSQL.
- **Integración de `POST /api/pedidos`** (`api/test/pedidos.test.ts`, con Supertest y base PGlite real, sin mocks de la base):
  - 201 válido: total calculado en el servidor (se ignora el `totalCentavos: 1` que manda el cliente) y stock descontado.
  - 400 inválido: sin items, cantidad 0, decimal, texto, > 999 y producto repetido.
  - 409 sin stock: no crea el pedido ni toca el stock de las otras líneas, porque la transacción hace rollback.
  - Además: 404 si la cooperativa no existe, 422 si el producto es de otra cooperativa, 401 sin sesión y 403 si quien pide es una cooperativa.
- **Qué mostró la cobertura** (`npx vitest run --coverage` en `api/`): primera corrida **80,5 %** de líneas. Faltaba probar:
  - `manejarErrores.ts` (37 %): ni el 500 genérico ni el JSON inválido tenían test → agregué `api/test/errores.test.ts`, que además verifica que el 500 **no filtra** el mensaje de la base.
  - El 404 de "la cooperativa no existe" en `crearPedido` → test agregado.
  - El rango máximo de ids (`9999999999`) → test agregado.
  - `db/index.ts` (rama de PostgreSQL real) y `seed.ts`: siguen sin cubrir, porque los tests usan PGlite. Es una decisión: el código de conexión se prueba levantando la app.
  - Después de los cambios: **84,5 %**.

## Refactors

Diagnóstico pedido a la IA sobre `api/src/services/pedidos.service.ts`, sin cambiar nada:

1. `cambiarEstado` armaba una **sesión inventada** (`usuarioId: 0`) para poder reusar `obtenerPedido`. Es un dato falso que puede terminar en un log o en un control de acceso.
2. `crearPedido` era una **función larga** (~45 líneas) que mezclaba bloqueo, validación de stock e inserts.
3. `LIMIT 200` en `listarPedidos`: número mágico. Lo dejé así, porque está a la vista y un solo uso no justifica una constante.

Más un smell que vino de la bitácora de M3: la condición del catálogo estaba **duplicada** en `productos.service.ts`.

| Smell | Archivo | Commit |
|---|---|---|
| Dato inventado / acoplamiento a `Sesion` | `api/src/services/pedidos.service.ts` | `b3afd0a` refactor(api): reemplazar la sesión inventada de cambiarEstado por un alcance explícito |
| Función larga | `api/src/services/pedidos.service.ts` | `d6ef94d` refactor(api): partir crearPedido en bloquear, exigir stock y registrar |
| Duplicación | `api/src/services/productos.service.ts` | `fc7354e` refactor(api): filtro único del catálogo para la página y el total |

Los tres con los 64 tests en verde antes y después de cada commit.

## Code review (PR: https://github.com/franpa13/feria-andina/pull/1)

Review con IA del PR del catálogo (M3), publicado como comentarios en el PR.

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| 1. `?cooperativaId=1&cooperativaId=2` llega como array y responde "es obligatorio", que es engañoso | 🟢 Correcto | Lo reproduje con Supertest. Corregido en `335437b`, con test. |
| 2. La condición del catálogo está duplicada entre los datos y el conteo | 🟢 Correcto | Ya lo había visto al romper los tests en M3. Corregido en `fc7354e`. |
| 3. Las dos consultas en paralelo, sin transacción, pueden dar un `total` inconsistente con la página | 🟡 Discutible | Es cierto, pero el efecto es un número de páginas desfasado por un instante en un catálogo. No justifica más complejidad ahora. Si molesta, `count(*) OVER()` lo resuelve en una consulta. |
| 4. `cuerpo as T` en `api.ts` sin validar; sugiere zod | 🔴 Incorrecto | El `AGENTS.md` no permite sumar dependencias sin acuerdo, y la API es nuestra y comparte los tipos. La validación de datos de entrada está en el back, que es donde importa. |
| 5. El guard contra respuestas viejas del slice no tiene test | 🟢 Correcto | Agregué `catalogoSlice.test.ts`. Comprobé que si borro el guard, fallan 2 tests. |

- **Mi observación (la IA no la hizo):** si falla `GET /api/cooperativas`, el slice no manejaba el `rejected`: el comprador veía un selector vacío y ningún mensaje. Agregué el caso de error y su test (`aaa7deb`).

## Seguridad

- **npm audit:** `found 0 vulnerabilities`. Revisé el historial con `git log -p --all` buscando contraseñas, tokens y claves: no hay secretos ni archivos `.env` (solo `.env.example`, sin valores reales). La contraseña de las cuentas de demo (`feria1234`) está en `seed.ts` a propósito y no se siembra con `NODE_ENV=production`.
- **Revisión OWASP Top 10:2025 de los endpoints, empezando por control de acceso:**
  - A01 · Broken Access Control: `PATCH /pedidos/:id/estado` filtra por el `cooperativaId` **de la sesión**, nunca del body. Otra cooperativa recibe 404 y el pedido no cambia. Un comprador no ve pedidos ajenos. Todo con tests.
  - A05 · Injection: todas las consultas son parametrizadas, incluido `ANY($1::int[])`. Test con `1' OR '1'='1`.
  - A02 · Security Misconfiguration: `x-powered-by` está desactivado y el body JSON tiene un límite de 100 kb. **Pendiente:** cabeceras de seguridad (CSP, etc.), porque requiere una dependencia (helmet) o configurarlas a mano.
  - A07 · Authentication Failures: **el login no tenía límite de intentos**. Se podía probar contraseñas sin freno.
- **Vulnerabilidad corregida:** fuerza bruta en `POST /api/auth/login` (categoría OWASP: **A07 · Authentication Failures**). Con 5 fallos seguidos para el mismo email, se bloquea 15 minutos (429). Un login exitoso borra los fallos. Commit `a5a962a`.
- **Test que lo demuestra:** `bloquea el login con 429 después de 5 intentos fallidos seguidos para el mismo email` en `api/test/auth.test.ts`. **Antes del fix falló** con `expected 200 to be 429`: el sexto intento, con la contraseña correcta, entraba igual. Después del fix pasa. Limitación anotada en el código: el contador vive en memoria, así que con varias instancias habría que moverlo a la base.
