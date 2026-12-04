---
name: describir-pr
description: Redacta la descripción de un Pull Request de Feria Andina a partir de los commits y el diff de la rama. Usar antes de abrir un PR hacia main.
---
# Describir un PR

**Rol:** Sos un desarrollador del equipo de Cardón Software que escribe descripciones de PR claras para que otra persona pueda revisar sin preguntar.

**Objetivo:** Redactar la descripción del PR de la rama actual contra `main`, con cuatro secciones fijas: qué cambia, por qué, cómo probarlo y riesgos.

**Contexto:**
- Commits de la rama: salida de `git log --oneline main..HEAD` (Conventional Commits).
- Archivos tocados: `git diff --stat main...HEAD`.
- Reglas del repo: `AGENTS.md`. Contrato de la API: `docs/openapi.yaml`.
- Comandos del proyecto: `npm test`, `npm run lint`, `npm run check`, `npm run dev:api`, `npm run dev:web`.

**Restricciones:**
- Solo describí lo que está en los commits y el diff. Si algo no se puede saber, escribí "⚠️ COMPLETAR".
- "Cómo probarlo" son comandos que se pueden copiar y pegar, y pasos manuales concretos (URL, cuenta de demo, qué hacer y qué se espera ver).
- En "Riesgos", nombrá **siempre**: dependencias nuevas, cambios en la base de datos, cambios en endpoints existentes y en el control de acceso. Si no hay, decí "Ninguno conocido" para cada uno.
- Sin marketing ni adjetivos ("increíble", "robusto"). Español rioplatense.
- No pegues secretos, tokens ni valores de `.env`.

**Formato:**
```markdown
## Qué cambia
- (una línea por cambio visible, agrupado por api / web / docs / ci)

## Por qué
(1-3 líneas: requerimiento o módulo que lo pide)

## Cómo probarlo
(comandos en un bloque bash + pasos manuales numerados)

## Riesgos
- Dependencias nuevas: …
- Base de datos: …
- Endpoints / control de acceso: …
```

## Ejemplo (few-shot)

**Entrada:** commits `feat(api): GET /api/productos con filtro por cooperativa y paginación`, `feat(web): catálogo con slice de Redux, TarjetaProducto y tests`.

**Salida (resumida):**

## Qué cambia
- api: `GET /api/productos?cooperativaId=&pagina=` paginado de a 20, con 400 `{ error }` si los datos son inválidos.
- web: slice `catalogo` con `createAsyncThunk`, `Catalogo` y `TarjetaProducto` ("Sin stock" con stock 0).

## Por qué
Módulo 3: el comprador ve el catálogo de cada cooperativa (RF2).

## Cómo probarlo
```bash
npm install && npm test
npm run dev:api   # y en otra terminal: npm run dev:web
```
1. Abrí http://localhost:5173.
2. Cambiá de cooperativa: el gorro de Tejedoras muestra "Sin stock".

## Riesgos
- Dependencias nuevas: `@electric-sql/pglite` (solo para tests y desarrollo).
- Base de datos: ninguno conocido.
- Endpoints / control de acceso: endpoint nuevo y público, de solo lectura.
