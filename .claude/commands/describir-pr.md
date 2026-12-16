---
description: Redacta la descripción del PR de la rama actual con el formato del equipo.
---

Redactá la descripción del Pull Request de la rama actual hacia `main` de Feria Andina.

1. Corré `git log --oneline main..HEAD` y `git diff --stat main...HEAD` para ver qué cambió. Leé los archivos modificados que haga falta.
2. Escribí la descripción en español con estas secciones, en este orden:
   - **Qué cambia**: 3 a 6 bullets concretos (endpoints, componentes, scripts), sin repetir los mensajes de commit.
   - **Por qué**: el problema o pedido que resuelve, en 2 o 3 líneas.
   - **Cómo probarlo**: comandos exactos desde la raíz (`npm ci`, `npm run check`, `npm run dev:api`…) y qué se tiene que ver.
   - **Riesgos**: qué podría romperse, migraciones o cambios de contrato. Si no hay, decilo.
   - **Versión**: qué cambio de SemVer corresponde (major, minor o patch) y por qué.
3. Reglas:
   - No inventes cambios que no estén en el diff. Si algo no está claro, ponelo como pregunta al final.
   - No incluyas secretos, tokens ni contenido de archivos `.env`.
   - Máximo 250 palabras.

Devolvé solo el Markdown de la descripción, listo para pegar en GitHub.
