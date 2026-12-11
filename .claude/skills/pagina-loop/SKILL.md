---
name: pagina-loop
description: Run one fully autonomous iteration of the WebPageBrunell loop — syncs the roadmap figures with Brunell_Node, picks N/mode/item from MEJORAS.md, implements, runs the gate (tools/verificar.sh), logs, opens the PR and squash-merges it. Use to advance the page loop.
---

# Una iteración del loop de la página

Sesión nueva, sin memoria: todo lo que hace falta está en `origin/master`. Las reglas de fondo
(directiva, modos, hoja de ruta, pendientes) están en `MEJORAS.md` y mandan sobre este texto.
Cero preguntas: lo que sea del humano va a «Pendiente de Benjamin» y al informe.

## §0 Arranque

- `git fetch origin master` y `git checkout --detach origin/master`. Si en la misma máquina corre
  otra iteración, cada una en su worktree: `git worktree add --detach ../wpb-<algo> origin/master`
  (ver «## Varias iteraciones a la vez»).
- `git ls-remote --heads origin 'loop/*'`: las ramas sin PR abierto van al informe; no se borran
  ni se rescatan (`tools/loop.mjs --siguiente` las esquiva solo).

## §1 Elegir

- `node tools/producto.mjs --medir`. Si sale 2 («sin medir»): seguir con el `docs/producto.json`
  de master, usar `--sin-producto` en cada `verificar.sh` de esta iteración y decirlo en el informe.
- `node tools/loop.mjs --siguiente --reclamar` → `N`, `modo`, `eje`, `item`, `cifras`, `rama`,
  `corrida` y `vence` (si la rama determinista ya existía en origin, imprime `-2`, `-3`… y un
  AVISO). Reserva N en origin (`refs/loop-claims/iter/<N>`): guardar `corrida` como `C`, la piden
  §2, §6 y el informe. Si `--reclamar` sale 2 porque no puede leer ni empujar reclamos, seguir con
  `--siguiente` a secas y decir en el informe que esta corrida no reservó N.
- Si sale **4**: ya corren `LOOP_MAX_PARALELO` iteraciones (o perdió seis carreras seguidas). No se
  itera: el informe dice `tope de corridas` con la línea que imprimió, y se termina.
- Si sale **3** (ya hay PR #k para N; el reclamo de N queda a nombre de esta corrida): `git fetch origin <rama del PR> && git checkout -B
  <rama del PR> FETCH_HEAD`, `bash tools/verificar.sh --en-curso`. Verde → si la bitácora dice
  `PR: pendiente` (la sesión anterior murió antes de anotarlo), escribir `PR: #k`, tachar el ítem
  `hecho en #k` si falta, `bash tools/verificar.sh --rapido` → `Todo en verde.`, commit, `git push
  origin <rama del PR>`; después `mcp__github__merge_pull_request` squash con `commit_title
  "<título> (#k)"`. Rojo por otra cosa → `mcp__github__add_issue_comment` con el paso que falló y
  `mcp__github__update_pull_request` `state=closed` (la rama queda). Volver a §0.
- Si sale 0: `git checkout -B <rama> origin/master` con la rama que imprimió.
- Si sale 2: no se puede decidir (hoja vacía, archivo mal formado); arreglar eso es la iteración.

## §2 Cifras

`node tools/loop.mjs --candado cifras --corrida C`. Sale **0**: esta corrida es la dueña de las
cifras y `docs/producto.json` refrescado por `--medir` entra **siempre** en este PR, haya o no
desvío: es el «previo» de la próxima FIDELIDAD y la vigencia de 7 días mira el JSON de master. Si
`cifras=desvío` → además `node tools/producto.mjs --aplicar`. Sale **4**: otra corrida en paralelo
las tiene; ésta usa la medición para leer (FIDELIDAD), pero deja `docs/producto.json` y los
literales como en master (`git checkout origin/master -- docs/producto.json`) y, si la puerta da
rc 2 por JSON viejo, usa `--sin-producto` y lo dice. Así dos PR no tocan las mismas líneas.

## §3 Hacer el ítem

Según el modo, como dice «## Cómo elige cada iteración» de `MEJORAS.md`:

- **FIDELIDAD:** diff del producto entre el `commit_dev` de master y el nuevo
  (`git -C /home/user/Brunell_Node diff <previo>..origin/dev -- README.md docs/ROADMAP.md`);
  revisar capacidades, incidentes, cifras, etapas (contra `quedan`) y FAQ contra «## Qué hace» del
  README. Cada afirmación revisada deja su fila en la bitácora. Nunca inventar.
- **EXPANSIÓN:** el ítem que dio `--siguiente`, entero, en es y en, con una prueba que falle sin
  él (paso del smoke, caso de `node --test` o guarda de `tools/check.mjs`).
- **CALIDAD:** el primer pendiente de «## Calidad: pendientes»; si no hay, QA activa en Chromium y
  §7.

Presupuesto 90 min; a los 75 se cierra con lo verde. Hasta que existan `loop --huerfanas`,
`producto --diff` y `smoke --capturas`, esos pasos se hacen con los comandos a mano de arriba.

## §4 Puerta

`bash tools/verificar.sh --en-curso` → `Todo en verde.` Si `--medir` salió 2, la puerta es
`bash tools/verificar.sh --en-curso --sin-producto` y el informe lo dice. Si no está en verde, se
arregla o se recorta: nunca se sube en rojo.

## §5 Registrar

La entrada de bitácora va en su propio archivo, `docs/bitacora/<N>.md` (una sola entrada
`### AAAA-MM-DD · Iteración N · MODO · Eje` con `- PR: pendiente`, `- Validado: …` y
`- **Siguiente:** …`), nunca al final de `MEJORAS.md`: dos iteraciones simultáneas que escriben
al final del mismo archivo chocan al fusionar. En `MEJORAS.md`, sólo lo propio: fila del Mapa de
alcance; Calidad; Pendiente de Benjamin. El ítem hecho se tacha recién en §6, cuando se sabe el
número del PR; reponer la Hoja de ruta a 12 (si quedan menos de 8) también se hace en §6, con el
candado `fusion`, para que dos corridas no agreguen los mismos números.

## §6 Cerrar

- Commits en español; `git push -u origin loop/<N>-<slug>`. Si origin lo rechaza igual
  (non-fast-forward: la rama ya existía): `git branch -m loop/<N>-<slug>-<HHMM>` y
  `git push -u origin loop/<N>-<slug>-<HHMM>`; el PR se abre desde esa rama.
- `mcp__github__create_pull_request` base `master`, head la rama empujada, título
  `Iteración N · <MODO>: <qué>`, cuerpo en español con la salida de `node tools/producto.mjs
  --json` y la tabla de `verificar.sh`.
- `PR: pendiente` → `PR: #k` en `docs/bitacora/<N>.md`; tachar el ítem
  `~~**Título**~~ hecho en #k · Eje.`.
- **Fusión serializada.** `node tools/loop.mjs --candado fusion --corrida C`; si sale 4, esperar
  2 min y reintentar (hasta el minuto 85 del presupuesto; si sigue ocupado, el PR queda abierto
  con la rama empujada y el informe lo dice: la próxima corrida lo retoma por la salida 3). Con
  el candado: `git fetch origin master && git merge origin/master`. Choques: en `MEJORAS.md` se
  conservan los cambios de los dos lados (filas, tachados, pendientes); en `docs/producto.json`
  queda el de `medido_en` más nuevo y, si `producto --check` da 1 y esta corrida tiene `cifras`,
  `--aplicar`. `en/index.html`, `sitemap.xml` y `robots.txt` no se resuelven a mano: se
  regeneran con `node tools/prerender.mjs` (si otra corrida cambió `index.html` o `i18n.js`,
  `prerender --check` lo detecta). Reponer la Hoja si hace falta. `bash tools/verificar.sh --rapido` (sin
  `--en-curso`; con `--sin-producto` si aplica) → `Todo en verde.`; commit; `git push origin
  <rama>`.
- `mcp__github__merge_pull_request` method `squash`, `commit_title "<título> (#k)"`. Si aun así
  master avanzó (alguien fusionó fuera del loop), repetir el paso anterior una vez.
- `node tools/loop.mjs --soltar --corrida C`: libera `iter/N`, `cifras` y `fusion`. Si la corrida
  se descarta sin fusionar, también se suelta: su N queda libre para la próxima.
- Sin `mcp__github__*`: `gh api repos/bfigueroa99/WebPageBrunell/pulls -X POST -f title=… -f
  head=… -f base=master -f body=…` (y `…/pulls/<k>/merge -X PUT -f merge_method=squash -f
  commit_title=…`). Si tampoco: dejar la rama empujada y decirlo en el informe.

## §7 Sólo en CALIDAD

`mcp__claude-code-remote__get_trigger` con el `trig_` de `docs/ROUTINE.md`; si
`derived_state.prompt` o `cron_expression` difieren del archivo → `update_trigger` con lo del repo.
Nunca `enabled`, nunca borrar, nunca `fire_trigger`.

## §8 Informe (5 líneas)

`N/modo/eje · corrida C` · `PR #k` · `cifras: commit_dev <sha12>` (o `cifras: de otra corrida`) ·
`validación: …` · `Para Benjamin: …` (lo nuevo de esa sección más las ramas `loop/*` sin PR y los
reclamos vencidos de `node tools/loop.mjs --reclamos`).

## Varias iteraciones a la vez

Cada corrida es una sesión con su propio clon (o su worktree si comparten máquina) y sigue esta
skill entera; nada más hace falta para lanzar N a la vez.

- **Tope:** `LOOP_MAX_PARALELO` (por defecto 3). La corrida que llega con el tope lleno sale 4 en
  §1 y no itera. Más de 3 no conviene: cada EXPANSIÓN toca `index.html` e `i18n.js`, y los choques
  de §6 crecen con cada una.
- **Qué no choca:** N (reclamo atómico), el ítem (el que está en curso no se repite), la rama
  (`loop/<N>-…`), la bitácora (un archivo por N), las cifras (candado `cifras`) y la fusión
  (candado `fusion`, de a una). El smoke levanta su servidor en un puerto libre.
- **Qué puede chocar igual:** dos ítems que editan las mismas líneas de `index.html`, `i18n.js` o
  `MEJORAS.md`. Se resuelve en §6, con el candado, conservando los dos lados.
- **Vencimientos:** `iter/<N>` vence a los `LOOP_RECLAMO_MIN` (120) minutos; si una corrida se
  pasa del presupuesto, `node tools/loop.mjs --renovar --corrida C` antes de §6. Una corrida que
  muere deja su reclamo vencido y la próxima reusa su N.
- **Reclamos:** son refs `refs/loop-claims/*` de origin, no ramas; nunca se borran ni se fuerzan.
  `node tools/loop.mjs --reclamos` los lista. Para probar, un remoto falso:
  `git clone --bare . /tmp/falso.git && git remote add falso /tmp/falso.git` y
  `LOOP_REMOTO=falso node tools/loop.mjs …` (así lo hacen las pruebas de `tools/loop.test.mjs`).

## Reglas

- Cero preguntas. Una capacidad por PR. Nunca tocar `/home/user/Brunell_Node` ni `master`
  directo; nunca force-push ni `git push --delete`.
- Si el ítem no cierra en 75 min, se descarta con motivo y se fusiona igual la entrada
  «Iteración N · descartada» (con las cifras, si se aplicaron) para que N avance.
- Nada que el producto no tenga hoy en `origin/dev`. Cifras sólo por `producto.mjs --aplicar`.
