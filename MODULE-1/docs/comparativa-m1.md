# Comparativa M1 · calcularTotal

## Alcance y evidencia

Comparo el trabajo de Copilot en el workspace actual con el snapshot de la rama
`test/claude}` (commit `7b6d29a`). No son dos ramas igualmente preparadas para
una comparación Git: `test/copilot` apunta a `b5d8ddc`, que no contiene
`MODULE-1`; el módulo actual está sin seguimiento localmente. Por eso comparé
el código de ese workspace con el commit de Claude, sin cambiar de rama ni
alterar los cambios locales.

Verifiqué los tests y lint de Claude en una copia temporal aislada. En Copilot,
`npm test` y `npm run lint` se ejecutaron en el workspace actual.

## Herramientas usadas

- Herramienta A: Copilot (este trabajo en VS Code).
- Herramienta B: Claude (`test/claude}`).

## Comparación

| Criterio | Copilot | Claude |
|---|---|---|
| Tiempo hasta una versión aceptable | No medido con un cronómetro común; el historial no permite compararlo de forma fiable. | No medido con un cronómetro común; el historial no permite compararlo de forma fiable. |
| Correcciones necesarias | Hubo que reintentar un parche porque `main.tsx` ya existía. La revisión comparativa también encontró y corrigió el redondeo de `1.005`. | El snapshot no conserva el proceso de edición, así que no puedo afirmar cuántas correcciones internas hubo. El código ya incluye `Number.EPSILON`. |
| Tests y casos borde | Build, tests y lint pasan. Incluye carrito vacío, descuento, cantidad negativa y el borde `1.005`. | Tests (3) y lint pasan en la copia aislada. Prueba vacío, descuento y cantidad negativa; no prueba el borde `1.005`. El workspace de API no tiene tests y Vitest termina correctamente con `--passWithNoTests`. |
| Fidelidad a `AGENTS.md` | Tipos explícitos, nombres del dominio en español y Vitest añadido tras avisar que era una dependencia nueva. Se mantuvo la estructura existente del módulo. | Tipos explícitos y nombres en español. También incorpora Vitest y conserva el área `web/src/carrito`; el commit además incluye el scaffold completo del módulo, por lo que su alcance es más amplio. No hay evidencia suficiente para comparar si Claude avisó antes de añadir la dependencia. |

## Qué acepté, qué corregí y por qué

Ambas implementaciones calculan cada línea como `precio * cantidad * (1 -
descuento)` y lanzan `Error("Cantidad inválida")` para cantidades negativas.
Ambas cubren los tres casos solicitados y sus suites pasan.

Conservé la estructura concisa de Copilot, pero adopté la corrección de
redondeo con `Number.EPSILON` que ya tenía Claude. La versión inicial de
Copilot usaba `Math.round(total * 100) / 100`, que puede devolver `1` para
`1.005` por la representación binaria de `number`. Añadí ese caso como test.

## Un caso borde que el prompt no contemplaba

El prompt no especifica cómo resolver un empate de medio centavo. Para
`precio: 1.005`, `cantidad: 1` y sin descuento, el test fija el resultado en
`1.01`. `Number.EPSILON` corrige este caso frecuente de representación
flotante; no convierte `number` en aritmética decimal exacta para cualquier
magnitud.

## Para qué tarea usaría cada herramienta

- **Copilot:** cambios acotados dentro de un workspace que ya puedo inspeccionar
  y validar iterativamente con sus comandos reales.
- **Claude:** una primera implementación acompañada de más documentación
  inline, como en este snapshot. La usaría también para comparar alternativas,
  verificando siempre las suites y el alcance en el repositorio destino.

La diferencia más clara en esta tarea es de estilo: Claude documenta más el
código y el workaround de redondeo; Copilot mantuvo el cambio más compacto y,
al revisar la comparación, añadió el caso de medio centavo que faltaba.