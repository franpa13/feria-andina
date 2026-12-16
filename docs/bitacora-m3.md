# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

Claude (agente con acceso al repo `feria-andina`). Como contexto usó `AGENTS.md`, la skill `.agents/skills/nuevo-endpoint`, `api/src/app.ts`, `api/src/db/`, `web/src/app/` y la consigna del Aplicá. Le pedí el código, los tests y la documentación juntos, y revisé cada propuesta antes de commitear.

## Decisiones sobre el código de la IA

### 1. Validar `cooperativaId` y `pagina` con regex de entero positivo
- Decisión: 🟢 aceptar
- Por qué: la alternativa obvia, `Number()` o `parseInt()`, deja pasar `'1.5'`, `' 3 '` o `'3abc'`, y si la query viene repetida (`?cooperativaId=1&cooperativaId=2`) Express entrega un array. La regex `/^[1-9]\d{0,8}$/` solo acepta un string con un entero positivo que entra en `INTEGER`.
- Qué cambié: nada en el código; verifiqué que los tests cubran `abc`, `0`, `-3`, `1.5`, un intento de inyección y el parámetro repetido.

### 2. Traer solo las columnas que usa el front
- Decisión: 🟢 aceptar
- Por qué: la consulta trae `id, nombre, precio_centavos AS "precioCentavos", stock` en vez de `SELECT *`, así no expone `cooperativa_id`, `activo` ni `creado_en`.
- Qué cambié: nada; el test verifica que la respuesta tenga exactamente esas 4 claves.

### 3. Filtrar los productos inactivos y ordenar la paginación
- Decisión: 🟡 ajustar
- Por qué: la consigna no dice nada de `activo`, pero un producto dado de baja no tiene que aparecer en el catálogo. Además, sin `ORDER BY` estable la paginación puede repetir o saltear productos.
- Qué cambié: `AND activo` también en el `count(*)` (si no, el total no cierra con lo que se lista), y `ORDER BY nombre, id`. En los datos del test hay un producto inactivo y uno de otra cooperativa.

### 4. `SELECT` y `count(*)` en paralelo con `Promise.all`, fuera de una transacción
- Decisión: 🟡 ajustar (queda anotado)
- Por qué: si alguien da de alta un producto entre las dos consultas, el total puede no coincidir con la página. Para un catálogo el desfase de uno no rompe nada, así que lo dejé así y lo anoté para el code review del M4.
- Qué cambié: nada en el código.

### 5. Formatear el precio con `Intl.NumberFormat('es-AR', { currency: 'ARS' })`
- Decisión: 🟢 aceptar
- Por qué: en el estado todo sigue en centavos enteros y recién se convierte al mostrar. Sumé un test con centavos sueltos (`380050` → `$ 3.800,50`).

### 6. "Mutar" el estado dentro de `createSlice` (`estado.productos = …`)
- Decisión: 🟢 aceptar
- Por qué: parece un error, pero Redux Toolkit usa Immer y esas asignaciones generan un estado nuevo.

### 7. Cancelar el pedido en el cleanup del `useEffect`
- Decisión: 🟢 aceptar
- Por qué: si cambia la cooperativa o se desmonta el componente, una respuesta vieja podría pisar el estado. El thunk se aborta en el cleanup y el `rejected` ignora los abortos para no mostrar un error falso (con `StrictMode` en desarrollo se ve un pedido cancelado en Network, y es esperable).

### 8. El catálogo no tiene controles de paginación
- Decisión: 🔴 descartar como está (pendiente)
- Por qué: la API pagina de a 20 pero el front siempre pide la página 1. Con las cooperativas de demo alcanza, pero queda como deuda para la próxima iteración.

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
