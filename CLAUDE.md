# WebPageBrunell: notas para Claude

Página de presentación de **Brunell** (`bfigueroa99/Brunell_Node`): un solo `index.html` en español,
inglés en `assets/js/i18n.js`, escenas en `<canvas>`, sin build, sin dependencias, sin CDN. Se sirve
desde `master` con GitHub Pages. Prosa, comentarios, commits y PR en español con tildes.

## Reglas

- **`MEJORAS.md` manda** sobre el prompt de la Routine y sobre cualquier «Siguiente» anterior: ahí
  están la directiva, cómo se elige cada iteración, la hoja de ruta, los pendientes y la bitácora.
- **Fidelidad:** toda afirmación de la página existe hoy en `origin/dev` de Brunell_Node o está en
  `#roadmap` como no hecha. Las cifras de `#roadmap` las escribe sólo `node tools/producto.mjs
  --aplicar`, nunca a mano. Lo dudoso va a «Pendiente de Benjamin», no a la página.
- **Hosts externos:** sólo los de `HOSTS_PERMITIDOS` en `tools/check.mjs` (hoy Google Fonts).
- **Puerta:** `bash tools/verificar.sh` en verde antes de subir algo (no hay CI; GitHub Actions no
  corre en esta cuenta). Lo nuevo llega con una prueba que falle sin ello.
- **Brunell_Node** (`/home/user/Brunell_Node`) es sólo lectura: `git fetch`, `archive`, `log`,
  `tag`, `diff`, `ls-remote`. Nunca `checkout`, `merge`, `reset`, ni escribir archivos ahí: tiene
  sus propias Routines escribiendo en `dev`.
- **Git:** nunca push directo a `master`, nunca force-push, nunca `git push --delete`. Una rama
  por iteración: `loop/<N>-<slug>`.
- **Routines:** nunca crear ni borrar una; sólo `update_trigger` desde la skill, con el prompt de
  `docs/ROUTINE.md`. Nunca `fire_trigger`.

## Pull requests y merge

El dueño del repositorio autorizó que Claude abra pull requests y los fusione por su cuenta, sin
pedir permiso cada vez:

- Al terminar un cambio verificado, abre el pull request contra `master` desde `loop/<N>-<slug>`,
  con título y descripción en español.
- Fusiónalo con squash, con el título del PR seguido de `(#N)` como en el historial, en cuanto
  `tools/verificar.sh` esté en verde y el PR sin conflictos ni hilos de revisión pendientes. No
  hace falta esperar aprobación.
- Si el usuario pidió revisar antes, o el cambio toca algo que él marcó como delicado, espera a
  que lo diga.
- Los permisos para hacerlo sin confirmaciones están en `.claude/settings.json`.

El loop autónomo sigue `.claude/skills/pagina-loop/SKILL.md`.

<!-- skillsf99:enlace -->
## Skills y herramientas: skillsf99 y supermcp

Las skills de este repo salen de [skillsf99](https://github.com/bfigueroa99/skillsf99) y sus herramientas de
[supermcp](https://github.com/bfigueroa99/supermcp), los dos de la cuenta. Los comandos están en `ENLACE.md` de
skillsf99. Esto es para el agente que trabaja en el repo: las reglas de este archivo sobre ramas, puerta y
vendorizado siguen mandando, y lo que el proyecto construye (sus propios conectores, servidores MCP o skills para
quien lo usa) sigue sus reglas.

- **Buscar y elegir** una skill, también para un paso del loop: `elegir-skills` de skillsf99, y el modelo y el
  esfuerzo de cada paso con `elegir-modelo`. skillsf99 va primero; buscar afuera (`find-skills`, skills.sh) es solo
  para lo que su catálogo no tiene, y lo que sirva se anota para que entre a skillsf99.
- **Rotar**: cada iteración del loop suma, a las skills fijas de su tabla, una de turno: la que hace más que este repo
  no usa. La nombra `python3 "$SKILLSF99/loop/loop.py" rotar .` (`SKILLSF99` es el clon, en `dev`), con lo que hay que
  mirar y su ruta. Se lee entera, se usa en el trabajo y queda en el cuerpo de un commit de la iteración como
  `Skill-de-turno: <nombre>`. Si no se puede correr, sigue con la tabla y dilo.
- **Guardar** una skill nueva o mejorada: la que sirve a otros proyectos va a skillsf99 (PR a su `dev`, o un issue
  allí si esta sesión no puede) y vuelve aquí con `elegir.py copiar`; la que es solo de este repo vive en su carpeta
  de skills y skillsf99 la guarda en `propias/`. Nunca una instalación global ni `npx skills update`.
- **Herramientas**: un servidor MCP, una API o un programa de terminal se conecta como conector de supermcp, con
  versión fija y su aprobación, no suelto en este repo (`.mcp.json`) ni con la clave en el repo.
- **Sin los repos a mano**: en Claude Code en la nube, adjunta `bfigueroa99/skillsf99` (y `bfigueroa99/supermcp`
  si hace falta) con `add_repo`, de solo lectura. Si no se puede, sigue con lo que hay y dilo.
<!-- /skillsf99:enlace -->
