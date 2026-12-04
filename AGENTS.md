# Feria Andina · instrucciones para agentes de IA

## Stack
- Front: React + TypeScript + Redux Toolkit + CSS Modules (carpeta `web/`, Vite).
- Back: Node + Express 5 + PostgreSQL (carpeta `api/`). En desarrollo y tests se usa PGlite (PostgreSQL embebido).
- Monorepo con npm workspaces: un solo `package-lock.json` en la raíz.

## Comandos (desde la raíz)
- Instalar dependencias: `npm install` (en CI: `npm ci`)
- Levantar la API: `npm run dev:api` · Levantar el front: `npm run dev:web`
- Correr tests: `npm test`
- Revisar estilo y tipos: `npm run lint`

## Convenciones
- TypeScript estricto: no usar `any`.
- Nombres del dominio en español: producto, pedido, cooperativa, comprador.
- Dinero siempre en centavos enteros (`precioCentavos`, `totalCentavos`).
- SQL siempre con consultas parametrizadas (`$1, $2…`). Nombres de columna solo desde listas blancas.
- Errores de la API: `{ "error": "mensaje" }` con el código HTTP que corresponda. Nunca devolver el stack ni el mensaje interno de la base.
- Cada cooperativa ve y modifica solo lo suyo: toda consulta de recursos de una cooperativa filtra por el `cooperativaId` de la sesión, no por el que manda el cliente.
- Commits con Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `ci:`, `chore:`).
- Cambios por Pull Request hacia `main`; el pipeline de CI tiene que estar en verde.

## No hacer
- No agregar dependencias nuevas sin avisar y justificar.
- No leer ni modificar archivos `.env`. No subir secretos, ni siquiera de prueba.
- No cambiar la estructura de carpetas sin acordarlo.
- No mockear la lógica que se está probando: los tests de integración usan una base de prueba real (PGlite).
