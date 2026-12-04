---
description: Redacta la descripción del PR de la rama actual contra main
allowed-tools: Bash(git log:*), Bash(git diff:*), Read
---
Seguí la skill `.agents/skills/describir-pr/SKILL.md` al pie de la letra.

Datos de la rama:
- Commits: !`git log --oneline main..HEAD`
- Archivos: !`git diff --stat main...HEAD`

$ARGUMENTS
