# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

Claude (agente con acceso al repo `feria-andina`). Como contexto usó `AGENTS.md`, la skill `.agents/skills/nuevo-endpoint`, `api/src/app.ts`, `api/src/db/`, `web/src/app/` y la consigna del Aplicá. Le pedí el código, los tests y la documentación juntos, y revisé cada propuesta antes de commitear.

## Decisiones sobre el código de la IA

### 1. Validar `cooperativaId` con `Number()` / `parseInt()`
- Decisión: 🟡 ajustar
- Por qué: `Number('1.5')`, `Number(' 3 ')` y `parseInt('3abc')` pasan como números válidos, y si la query trae `?cooperativaId=1&cooperativaId=2` Express entrega un array.
- Qué cambié: la validación acepta solo un string que matchee `/^[1-9]\d{0,8}$/` (entero positivo, sin ceros a la izquierda y sin pasarse del rango de `INTEGER`). Sumé tests con `abc`, `0`, `-3`, `1.5`, un intento de inyección y el parámetro repetido.

### 2. `SELECT *` en la consulta de productos
- Decisión: 🔴 descartar
- Por qué: devolvía `descripcion`, `cooperativa_id`, `activo` y `creado_en`, que el front no usa, y en snake_case.
- Qué cambié: la consulta trae solo `id, nombre, precio_centavos AS "precioCentavos", stock`. El test verifica que la respuesta tenga exactamente esas 4 claves.

### 3. No filtrar los productos inactivos
- Decisión: 🟡 ajustar
- Por qué: la primera versión listaba todo lo de la cooperativa, incluso lo dado de baja (`activo = false`).
- Qué cambié: `WHERE cooperativa_id = $1 AND activo`, también en el `count(*)` para que el total de la paginación cierre. Hay un producto inactivo y uno de otra cooperativa en los datos del test.

### 4. Paginación con `LIMIT`/`OFFSET` interpolados en el string
- Decisión: 🟡 ajustar
- Por qué: aunque los valores ya estaban validados, `AGENTS.md` pide consultas parametrizadas siempre.
- Qué cambié: `LIMIT $2 OFFSET $3`. Agregué `ORDER BY nombre, id`: sin orden estable, la paginación puede repetir o saltear productos entre páginas.

### 5. El precio en el front como `precio / 100 + ' $'`
- Decisión: 🔴 descartar
- Por qué: mostraba `85000 $` sin separadores ni centavos.
- Qué cambié: `formatearPesos` usa `Intl.NumberFormat('es-AR', { currency: 'ARS' })` y solo convierte al mostrar; en el estado sigue todo en centavos.

### 6. Mutar el estado dentro de `createSlice` (`estado.productos = …`)
- Decisión: 🟢 aceptar
- Por qué: parece un error, pero Redux Toolkit usa Immer y esas "mutaciones" generan un estado nuevo. Lo dejé.

### 7. `useEffect` sin cancelar el pedido
- Decisión: 🟡 ajustar
- Por qué: si cambia la cooperativa o se desmonta el componente, podía llegar una respuesta vieja.
- Qué cambié: guardo la promesa del thunk y llamo a `abort()` en el cleanup; en `rejected` ignoro los abortos para no mostrar un error falso.

## Prueba de los tests

- En `TarjetaProducto` cambié `producto.stock > 0` por `producto.stock >= 0`. Fallaron `TarjetaProducto › muestra «Sin stock» cuando el stock es 0` y `Catalogo › muestra los productos que devuelve la API`.
- En el servicio saqué `AND activo` del `WHERE`. Fallaron `devuelve la primera página de 20 productos activos de la cooperativa` y `devuelve el resto en la página 2` (el total pasó de 25 a 26).
- Volví los dos cambios y `npm test` quedó en verde.

## Lo que sumaría al AGENTS.md

- Validar los parámetros numéricos de query y ruta con regex de entero positivo, nunca con `Number()` o `parseInt()` solos, y contemplar que un parámetro repetido llega como array.
- Toda consulta paginada lleva un `ORDER BY` estable (que termine en `id`).
- El dinero se formatea solo al mostrarlo, con `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`.

## Documentación del endpoint

`GET /api/productos?cooperativaId={id}&pagina={n}`

| Parámetro | Regla |
|---|---|
| `cooperativaId` | Obligatorio. Entero positivo. |
| `pagina` | Opcional (por defecto 1). Entero positivo. |

**200**
```json
{
  "productos": [{ "id": 3, "nombre": "Gorro con orejeras", "precioCentavos": 1200000, "stock": 0 }],
  "pagina": 1,
  "porPagina": 20,
  "total": 4
}
```

**400** `{ "error": "cooperativaId es obligatorio" }`, `{ "error": "cooperativaId tiene que ser un entero positivo" }` o `{ "error": "pagina tiene que ser un entero positivo" }`.

Solo devuelve productos activos, ordenados por nombre.
