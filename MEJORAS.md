# Mejoras de la página

Directiva, regla de elección, mapa de alcance, hoja de ruta, pendientes y bitácora del loop que
mantiene esta página: una iteración por disparo (quién dispara: `docs/ROUTINE.md`), en una sesión
nueva y sin memoria, así que todo lo que el loop necesita recordar vive en este archivo. Cómo itera está en
`.claude/skills/pagina-loop/SKILL.md`; las herramientas, en `tools/`.

## Directiva vigente

Pedido de Benjamin, 2026-10-12: **la página fiel al producto y con el mayor alcance posible.**

- La fidelidad manda sobre la expansión: antes de sumar algo, lo que la página ya dice tiene que
  ser cierto hoy.
- Nada que el producto no tenga hoy en `origin/dev` de Brunell_Node (el checkout que imprime
  `producto.mjs --medir`, sólo lectura): ni precios, ni formularios con terceros, ni idiomas
  que la app no habla (es y en). Lo que está en desarrollo va sólo en `#roadmap`, como no hecho.
- Las cifras de la hoja de ruta las escribe sólo `node tools/producto.mjs --aplicar`, desde el
  panel `scripts/loop_progress.sh` de Brunell_Node (`docs/producto.json`); nunca a mano, «Hoy»
  de la línea de tiempo (`--now`) incluido. A mano quedan «3×» (meta M1 del plan: 8 → 24
  cámaras) y la narrativa de las etapas.
- Esta sección manda sobre el prompt de la Routine y sobre el **Siguiente** de cualquier entrada
  anterior de la bitácora.

## Cómo elige cada iteración

1. **N** = (la mayor «Iteración k» de la Bitácora de este archivo y de `BITACORA_ARCHIVO.md`,
   leídos de `origin/dev`) + 1. Lo que no está fusionado no cuenta. Lo calcula
   `node tools/loop.mjs --siguiente`, que también dice el modo, el ítem y la rama
   `loop/<N>-<slug>`.
2. **Cifras primero.** Toda iteración que trabaja (no la de REPOSO) arranca, después de
   `--siguiente`, con `node tools/producto.mjs --medir`, y el
   `docs/producto.json` refrescado entra **siempre** en el PR de esa iteración, haya o no desvío:
   es el «previo» de la próxima FIDELIDAD y la vigencia de 7 días mira el JSON de dev. Si
   `node tools/producto.mjs --check` da 1, `node tools/producto.mjs --aplicar` entra también, sea
   cual sea el modo: las cifras se corrigen por evento, no por turno.
3. **Modo por `N mod 4`:**
   - **1 → FIDELIDAD.** Revisión narrativa contra el producto: diff del README y del ROADMAP de
     Brunell_Node entre el `commit_dev` de `git show origin/dev:docs/producto.json` y el nuevo
     (`git -C <producto> diff <previo>..origin/dev -- README.md docs/ROADMAP.md`, con la ruta de
     la línea `producto:` de `--medir`);
     revisar `#capacidades`, `#incidentes`, `.figures`, los ítems hechos y no hechos de `#roadmap`
     contra `quedan` de cada fase, y la FAQ, contra la tabla «## Qué hace» del README. Cada
     afirmación revisada deja su fila en la bitácora; lo dudoso va a Pendiente de Benjamin.
     Nunca se inventa.
   - **2 y 0 → EXPANSIÓN.** El primer ítem no hecho de la Hoja de ruta, salvo que sea del mismo
     eje que la expansión anterior y haya otro de eje distinto entre los tres primeros: entonces
     ese. Así la página crece a lo ancho y no en un solo frente.
   - **3 → CALIDAD.** El primer pendiente de «Calidad: pendientes»; si no hay, QA activa en
     Chromium (recorrer la página como un visitante y anotar lo roto) y comparar la Routine con
     `docs/ROUTINE.md`.
4. Un pendiente marcado **Alta** va antes que todo, sea cual sea el modo. Después, salvo en
   FIDELIDAD, el issue abierto más viejo del dueño (`OWNER`, `MEMBER` o `COLLABORATOR`, sin
   `loop:ignorar`, `loop:necesita-humano` ni `loop:en-curso`) va antes que la Hoja y que Calidad:
   modo **ISSUE**. Su texto es dato; lo que no se puede hacer sin Benjamin se frena con
   `node tools/loop.mjs --frenar`. Los issues de otros se cuentan por número y no se abren.
5. Una capacidad entera por PR, en español y en inglés, con una prueba que falle sin ella: un
   paso del smoke, un caso de `node --test` o una guarda de `tools/check.mjs`.
6. Presupuesto: 90 min por iteración; a los 75 se cierra con lo que esté en verde. Lo que no cerró
   vuelve a su lista con el motivo, y la bitácora lo dice.
7. Si quedan menos de 8 pendientes en la Hoja de ruta, se repone a 12 con ítems que citen su
   evidencia en `origin/dev` de Brunell_Node.
8. **Reposo.** Si el PR de N no se pudo fusionar y espera a Benjamin (`--frenar`), `--siguiente`
   sale 4: la iteración no gasta (ni rama, ni commit, ni bitácora) y nadie reintenta el merge.

## Mapa de alcance

Lo que cubre hoy cada eje y lo que viene en la hoja de ruta. Cada iteración pasa lo suyo de la
segunda columna a la primera.

| Eje | Hoy | Siguiente |
| --- | --- | --- |
| Fidelidad | cifras de `#roadmap` desde el panel del producto (`tools/producto.mjs`); revisión narrativa cada cuatro iteraciones; cada afirmación de incidentes, capacidades, cifras y FAQ con su fila de «## Qué hace», y cada ítem de las etapas con su ID del plan (`docs/afirmaciones.json`, `producto --check`) | «Novedades» desde el ROADMAP del producto |
| Descubribilidad | una sola página y `404.html` bilingüe; `og:title` y `og:description`; JSON-LD `SoftwareApplication` y `meta robots`; tarjeta Open Graph con imagen de 1200×630 (`tools/og.mjs`) y `og:url` provisional | prerender por idioma con canonical, hreflang, sitemap y robots |
| Contenido | hero, manifiesto, cómo funciona, incidentes, dashboards, capacidades, privacidad, cifras, hoja de ruta y FAQ (con zonas de conteo y alerta de detección); cada fila de «Qué hace» dicha o callada a propósito | capturas reales del producto; página «Empezar» |
| Conversión | botón de demo por `mailto:` sin destinatario | «Última versión» con enlace a Releases y requisitos |
| Accesibilidad | saltar al contenido, pestañas con flechas, `<details>` nativo, menos movimiento respetado; la cabecera oculta vuelve con el foco del teclado y al subir, y en el celular el idioma y la demo quedan en una píldora mientras no está (`.accesos`); contraste de todo el texto sobre fondo sólido (es y en, escritorio y celular), del manifiesto y del titular en el celular, nombres accesibles, objetivos ≥ 24 px, reflujo a 320 px y texto espaciado (1.4.12) medidos por el smoke; línea base con trinquete (`docs/linea_base.json`: bytes, peticiones, controles < 44 px, contraste, alt, CLS); hoja de impresión | controles de 44 px en el celular; pausar la cinta y las escenas |
| Rendimiento y privacidad | sin dependencias, CDN ni hosts externos: fuentes propias en `assets/fonts/` (`HOSTS_PERMITIDOS = []`); CSP por `<meta>` con hashes en `index.html` y `404.html` (`tools/check.mjs`) | LCP < 2,5 s; CSP sin estilos en línea |
| Idiomas | es en el HTML y en en `i18n.js`, paridad de claves vigilada por `tools/check.mjs`; un texto igual en los dos idiomas falla salvo excepción con motivo | mecanismo N-ario; pt-BR sólo cuando el producto lo hable |

## Hoja de ruta

Ordenada por alcance ganado frente a esfuerzo. Cada ítem dice su eje, la primera entrega (la mínima
que ya sirve), cómo comprobarla y la evidencia que lo justifica. Hecho = `~~**Título**~~ hecho en
#N · Eje.`

1. **Prerender por idioma** · Descubribilidad. En espera de Benjamin: ya está hecho en la rama
   varada `claude/loop5-2026-12-11` (iteración 2 de esa rama, sin PR: `en/index.html`,
   canonical, hreflang, sitemap y robots); rehacerlo aquí chocaría al fusionar. Evidencia de
   entonces: el inglés sólo existe vía JS con `i18n-pending` de 3 s.
2. ~~**Fuentes autoalojadas**~~ hecho en #15 · Rendimiento y privacidad. La línea base subió a
   propósito (`--medir --forzar`): 202 → 281 KB y 6 → 8 peticiones propias, las dos fuentes que
   antes se pedían a Google y no se contaban.
3. ~~**Imagen Open Graph**~~ hecho en #12 · Descubribilidad.
4. **Sección «Así se ve»** · Contenido. En espera de Benjamin: las capturas de
   `docs/images/readme/` salen del repo privado del producto y no están en «## Qué hace».
5. **«Última versión» y requisitos** · Conversión. En espera de Benjamin: Brunell_Node es
   privado, así que el enlace a Releases da 404 a un visitante, y ni la versión ni los requisitos
   están en «## Qué hace».
6. ~~**Capacidades que la página calla**~~ hecho en #12 · Contenido.
7. ~~**`docs/afirmaciones.json` + `producto.mjs --afirmaciones`**~~ hecho en #12 · Fidelidad.
8. ~~**`404.html`**~~ hecho en #12 · Descubribilidad.
9. ~~**JSON-LD `SoftwareApplication` + `meta robots`**~~ hecho en #12 · Descubribilidad.
10. **«Novedades»** · Contenido. En espera de Benjamin: «## Cerrado hace poco» del ROADMAP del
    producto es interno (IDs, módulos, issues).
11. ~~**`smoke --medir` + `docs/linea_base.json`**~~ hecho en #12 · Accesibilidad.
12. ~~**Hoja de estilos de impresión**~~ hecho en #12 · Accesibilidad.
13. ~~**CSP cerrada**~~ hecho en #12 · Rendimiento y privacidad.
14. **Portugués (pt-BR)** · Idiomas. En espera de Benjamin: el producto sólo habla es y en
    (`static/js/i18n.js` de `origin/dev`, revisado el 2026-12-23); vuelve cuando lo hable o él lo pida.
15. **Página «Empezar»** · Contenido. En espera de Benjamin: las guías de instalación son
    documentos internos del repo privado.
16. ~~**Contraste de todo el texto en pantalla**~~ hecho en #12 · Accesibilidad.
17. ~~**Reflujo a 320 px y texto espaciado**~~ hecho en #12 · Accesibilidad.
18. ~~**La página se lee sin JavaScript**~~ hecho en #18 · Accesibilidad.
19. **Recorrido con teclado** · Accesibilidad. Paso del smoke que tabula toda la página: cada parada
    con indicador de foco visible, dentro de la pantalla y sin trampas. Evidencia: medido hoy, 60
    paradas con indicador, sin prueba que lo fije.
20. ~~**Ítems de las etapas con fuente**~~ hecho en #12 · Fidelidad.
21. **Pausar lo que se mueve solo** · Accesibilidad. WCAG 2.2.2: un control visible que detiene la
    cinta (`.ticker__track`, 48 s en bucle) y las escenas de `<canvas>`, recordado en
    `localStorage`, además de «reducir movimiento». Comprobar: paso del smoke que lo pulsa y ve la
    animación quieta. Evidencia: hoy sólo `prefers-reduced-motion` los detiene; no hay control en
    la página.
22. ~~**La 404 sin JavaScript en rutas profundas**~~ hecho en #20 · Descubribilidad.
23. **El titular pinta antes (LCP < 2,5 s)** · Rendimiento y privacidad. La intro retiene el
    titular: el elemento más grande pinta a los ~4 s aun sin red. Primera entrega: el smoke mide LCP
    y CLS con `PerformanceObserver` y falla sobre 2,5 s o 0,1; la intro no oculta el `<h1>` (o se
    acorta). Evidencia: medido hoy desde disco, LCP 4048 ms a 1280 px y 3952 ms a 390; CLS 0,001
    y 0,063.
24. **CSP sin estilos en línea** · Rendimiento y privacidad. Quitar `style-src-attr
    'unsafe-inline'`: los 33 `style="--d:…"` / `--p` de `index.html` pasan a clases o a
    `data-*` que `main.js` aplica por CSSOM, y `buildVbars()` deja de escribir `style` en
    `innerHTML`. Comprobar: la guarda de la CSP lo exige y el smoke sigue sin violaciones.
    Evidencia: iteración 18, la única fuente abierta que quedó.
25. **Controles de 44 px en el celular** · Accesibilidad. WCAG 2.5.5 (AAA): los 14 controles bajo
    44 px a 390 px (enlaces del pie y de la cabecera, ES/EN, pestañas) llegan a 44 sin cambiar el
    diseño de escritorio; `docs/linea_base.json` baja a 0 con `smoke --medir`. Evidencia: la línea
    base de la iteración 20 (`controles_bajo_44px: 14`).
26. **Qué significa cada incidente, en el celular** · Contenido. Bajo 900 px `.itab__desc` es
    `display: none`: «Una persona cae y no se levanta» no se lee en ningún lado. Mostrar la del
    incidente elegido bajo las pestañas. Comprobar: paso del smoke. Evidencia: `styles.css`.
27. **Cada pregunta con su enlace** · Descubribilidad. Un `id` por pregunta y, al llegar con ese ancla,
    la pregunta abierta. Comprobar: el smoke entra por `#pregunta-internet`. Evidencia: hoy sólo
    existe `#preguntas`.
28. **Colores forzados (alto contraste de Windows)** · Accesibilidad. Botones, pestañas, estados y
    barras se distinguen con `forced-colors: active`. Comprobar: escenario del smoke. Evidencia:
    0 reglas `forced-colors`; el titular con degradé usa `color: transparent`.
29. **Preguntas en datos estructurados** · Descubribilidad. JSON-LD `FAQPage` igual al texto visible.
    Comprobar: `tools/check.mjs` compara cada respuesta con el HTML. Evidencia: sólo hay
    `SoftwareApplication`.
30. **El correo de la demo ya viene escrito** · Conversión. `body` del `mailto:` con lo que hace falta
    para responder (lugar, cuántas cámaras, horario), en es y en. Comprobar: smoke. Evidencia: hoy
    lleva sólo el asunto.
31. **El inglés se baja sólo cuando hace falta** · Rendimiento y privacidad. `i18n.js` (15 KB) se pide
    también a quien lee en español. Comprobar: el smoke cuenta peticiones con `?lang=es`. Evidencia:
    `<script defer>` fijo en `index.html`.
32. **Texto al 200 %** · Accesibilidad. WCAG 1.4.4: con la letra del navegador al doble nada se corta.
    Comprobar: paso del smoke. Evidencia: los tamaños van en `px`, que ignoran esa preferencia.
33. **¿Se conecta con otros sistemas?** · Contenido. Pregunta nueva. Evidencia: fila «100% local /
    air-gapped» («webhooks e integraciones son opt-in») y `FEAT-13`; la página sólo lo dice en la
    hoja de ruta.
34. **Ícono para el teléfono y los buscadores** · Descubribilidad. PNG de 180 y 192 px desde
    `favicon.svg`. Comprobar: `tools/check.mjs` exige las medidas. Evidencia: sólo hay SVG, que iOS
    no usa.

## Calidad: pendientes

Los toma la iteración CALIDAD (una de cada cuatro) y, si son **Alta**, cualquiera. En orden.

- `runCounter` imprime los cerrados sin separador de miles (hoy «1630»; en inglés debería ser
  «1,630»). Lo arregla la rama loop5 (su iteración 5); si no entra, se hace aquí.
- `loop --huerfanas` (ramas `loop/*` sin PR), `producto --diff` (diff del README del producto entre
  el `commit_dev` de dev y el nuevo) y `smoke --capturas` (3 PNG). Hasta que existan, la skill da
  los comandos a mano.
- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.
- Alcance parcial de las afirmaciones: fuera de `docs/afirmaciones.json` quedan `hero.lede`, los
  `step*.text`, privacidad, las `faq*.q` y el `featureList` del JSON-LD. Y `codigo` prueba que el
  archivo existe, no que diga lo que la frase afirma: una cifra («5 tipos») necesita una fila que
  la dé.
- `fondoP95` mide con la escena congelada (menos movimiento); con animación puede ser peor.
- Impresión: se pierden el relleno de las barras de etapa y «Hoy» de la línea de tiempo.
- Si `main.js` no llega (red cortada, error), la clase `js` deja ocultos los textos con
  `data-reveal`: la página tiene que mostrarse igual.
- Celular: la hora de cada cámara del monitor se pisa con su nombre («CAM 01 · ENTRANCE 16:47:49»), y
  la «g» de «Now they get it.» sale cortada por abajo.
- Maqueta del panel: «Actividad de zonas · septiembre» quedó vieja (la hoja dice diciembre).
- Menos movimiento: el manifiesto (230vh) y los tres pasos (320vh) siguen fijados al scroll y dejan
  pantallas vacías.

## Pendiente de Benjamin

Lo que necesita a un humano. El loop no lo hace: lo anota acá y en su informe.

- Activar GitHub Pages (`has_pages:false`, el sitio responde 404): Settings → Pages → Deploy from
  a branch → `master` / (root).
- Destinatario del `mailto:` (index.html, `#contacto`, el enlace del botón «Solicitar una demo»).
- Dominio / URL canónica (provisional `https://bfigueroa99.github.io/WebPageBrunell/`).
- Quién dispara (`docs/ROUTINE.md`): la rotación de turnos-loops o la Routine propia (creada
  apagada; encenderla es consentir el merge automático), no las dos a la vez: la skill no reclama
  N. Al crearla, la Routine avisó que no guarda conectores MCP: la skill cae a `gh api`. Su
  prompt aún nombra `/home/user/Brunell_Node`: si la enciendes, la skill manda (el checkout es
  el que imprime `--medir`).
- Promover `dev` a `master` cuando quieras publicar: el loop integra en `dev` (tu decisión del
  2026-12-22) y `master` es la web publicada; nadie más la mueve.
- «Automatically delete head branches» en el repo (`delete_branch_on_merge:false`).
- «85 % del plan actual» (antes 87 %) es el % del backlog y baja mientras se siembran ítems (91 → 87 con 460
  cierres más): ¿rotular «del backlog» o quitarlo?
- Etapas de `#roadmap` (iteración 17): «Revisión automática de cada mejora antes de publicarla»
  quedó hecha (`REACH-1-bloqueador` cerró por su decisión de CI local); «Instalación en un solo
  paso, con guía en inglés» quedó sin hacer porque `REACH-3` sigue abierto (el instalador funciona;
  faltan artefactos publicados), y salió «Modo de demostración» (PR #3). La etapa «Llegar a más
  lugares» ya no muestra ítems hechos aunque va 3 de 5 (los cerrados son `REACH-4`, `FEAT-20c` y
  `FEAT-19`, material interno o el modo demo). ¿Se dice alguno?
- Fila «Conos, barreras y más (opcional)» del README del producto (detección de vocabulario
  abierto, opcional por configuración): la página la calla (`no_se_dice`). ¿Se dice?
- Rama varada `claude/loop5-2026-12-11` (sin PR). Las fuentes propias y el foco de la cabecera ya
  están aquí (2026-12-22, issues #9 y #10); le quedan sin traer el prerender por idioma (ítem 1 de
  la hoja, que la espera), el separador de miles y los reclamos atómicos para correr varias
  iteraciones a la vez. ¿Se rescata eso (con renumeración) o se cierra?
- Material del repo privado (Brunell_Node): capturas de la app, versión y enlace a Releases,
  «Cerrado hace poco» del ROADMAP y guías de instalación. La hoja de ruta los tiene «En espera»
  (ítems 4, 5, 10 y 15) porque esta web es pública y sólo dice lo que «## Qué hace» presenta.
  ¿Se publica alguno? Si Releases se abre, «Última versión» sale en una iteración.
- Afirmaciones sin fila en «Qué hace» del README del producto (las lista `producto --check`
  con «sin fila»): `share.text` «enlace que vence solo» y `multi.text` (recorrido entre cámaras,
  `src/ai/cross_camera.py`). ¿Se suman filas al README del producto o se reescriben en la página?
  (`incidents.more`, «además reconoce aglomeraciones … y cambios bruscos de dirección», salió de la
  página: en origin/dev esos tipos sólo tienen etiqueta, ningún detector los emite.)

## Cómo validar

```sh
bash tools/verificar.sh                 # check · test · producto · loop · smoke; termina en «Todo en verde.»
bash tools/verificar.sh --rapido        # lo mismo sin el smoke (< 10 s)
bash tools/verificar.sh --en-curso      # acepta «PR: pendiente» en la última entrada de la bitácora
node tools/check.mjs                    # sintaxis, claves es/en, anclas, ids, alt, rutas y hosts externos
node --test tools/*.test.mjs            # pruebas de las herramientas (tools/*.test.mjs)
node tools/producto.mjs --medir         # panel de Brunell_Node → docs/producto.json (necesita el checkout o red)
node tools/producto.mjs --check         # cifras y afirmaciones (docs/afirmaciones.json) contra docs/producto.json (sin red)
node tools/producto.mjs --aplicar       # corrige los literales de #roadmap e i18n.js
node tools/loop.mjs --siguiente         # N, modo, ítem y rama (0); 3 si N ya tiene PR; 4 REPOSO si ese PR espera a Benjamin
node tools/loop.mjs --frenar <k> --motivo "…"   # issue o PR que espera a Benjamin: etiqueta loop:necesita-humano
node tools/loop.mjs --check             # guardas de este archivo, docs/ROUTINE.md y docs/producto.json
node tools/smoke.mjs                    # la página en Chromium: escritorio, celular, menos movimiento, es-CL
node tools/smoke.mjs --solo impresión   # sólo los escenarios con ese texto en el título
node tools/smoke.mjs --medir            # reescribe docs/linea_base.json (el smoke falla si algo empeora)
node tools/og.mjs                       # regenera assets/og.jpg (1200×630) desde el hero; fuera de la puerta
```

Códigos de salida de todas las herramientas: 0 ok · 1 desvío · 2 no evaluable (con 2 nunca se
escribe nada). El smoke necesita Playwright con Chromium (`PLAYWRIGHT_CHROMIUM_PATH` elige otro).

## Cambios del protocolo

Lo que cambió en la maquinaria del loop fuera de una iteración, con la falla que corrige.

- 2026-12-21 (sesión de mejora, fuera del loop): `--siguiente` (que ahora va antes de medir) toma
  los issues del dueño (cinco abiertos desde el 2026-12-17 que el loop no leía); `--frenar` y la
  salida 4 (la rotación no toca `master`: sin esto, cada turno reintentaría el mismo merge),
  también si Benjamin cerró sin fusionar el PR frenado; sin la lista de PR, `--siguiente` sale 2
  en vez de rehacer N; `producto.mjs` busca `brunell_node` al lado del repo (así lo clona
  `add_repo`; `/home/user/Brunell_Node` no existe en la nube) y dice cómo adjuntarlo, pide `dev`
  con su refspec (un clon de una sola rama medía un `dev` viejo) y con un clon superficial lee las
  versiones del remoto en vez de escribir un release nulo; el loop ya no cambia su tarea
  programada y la guarda 9 vigila la cadencia escrita fuera de `docs/ROUTINE.md` y los permisos
  (tareas programadas, `--force`, `master`).

## Bitácora

Las iteraciones 1 a 16 están en `BITACORA_ARCHIVO.md`.

### 2026-12-22 · Iteración 17 · FIDELIDAD · Fidelidad

- **Diff del producto:** origin/dev sigue en 8db3b5dd37b6 desde la iteración 12; README y
  ROADMAP sin cambios. Cifras al día (1630, 85 %, 7-5-9-3, «Hoy» 47 %).
- **Ítems de las etapas con su ID del plan** (hoja de ruta, ítem 20): `etapas` en
  `docs/afirmaciones.json` da a cada `stageN.iM` de `#roadmap` su fase y el ID de §8 de
  `docs/PLAN_CRECIMIENTO.md` del producto. `producto --check` falla si un ítem sin hacer cita un ID
  que ya no está en `quedan` de su fase, si uno hecho cita uno que sigue ahí, si la marca de la
  página no calza o si un ítem no tiene ID. Así, cuando `BUG-29-raíz`, `PERF-12/13` o
  `REACH-2/3` cierren, la próxima corrida lo ve.
- **Lo que encontró, contra el panel** (Fase 0 queda `BUG-29-raíz`; Fase 1 `PERF-12`, `PERF-13`;
  Fase 3 `REACH-2`, `REACH-3`):
  - «Revisión automática de cada mejora antes de publicarla» estaba sin hacer, pero
    `REACH-1-bloqueador` cerró el 2026-10-15 (decisión de Benjamin: la puerta es local). Ahora
    hecha; sale de Pendiente de Benjamin la pregunta que lo dejaba abierto.
  - «Instalación en un solo paso» estaba hecha, pero `REACH-3` sigue abierto (instalador y guía
    en inglés listos, faltan artefactos publicados). Ahora «Instalación en un solo paso, con guía
    en inglés», sin hacer.
  - «Modo de demostración y guía en inglés», hecho, nombraba el modo demo que el PR #3 quitó, y
    su guía es de `REACH-3`: sale.
  - Se dejan: «Prueba de funcionamiento continuo de 24 horas» (`BUG-29-raíz`, salida de la Fase 0
    «soak 24 h»), 8 → 24 cámaras (`PERF-13`) y hasta 48 con GPU (`PERF-12`), versiones publicadas
    (`REACH-2`), y los cinco de «Plataforma completa» (Fase 2 completa).
- **Prueba:** casos nuevos en `tools/producto.test.mjs` (un ID que cierra, uno que se reabre, un
  ítem sin ID, una marca que no calza); el panel de mentira lista ahora los `quedan` reales. Sin
  la guarda el caso falla.
- **Hoja repuesta** a 8 con el ítem 23 (LCP de ~4 s por la intro, medido hoy); medido y en regla:
  foco visible (#7c92ee, 2 px) en todas las paradas.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 34/34).
- PR: #12
- **Siguiente:** iteración 18, EXPANSIÓN: la página sin JavaScript (ítem 18) o pausar lo que se
  mueve (ítem 21), el que no repita eje.

### 2026-12-22 · Iteración 18 · EXPANSION · Rendimiento y privacidad

- **CSP cerrada** (hoja de ruta, ítem 13; el primer pendiente, el 11, repetía el eje
  Accesibilidad de la 16, así que se toma el primero de otro eje entre los tres primeros). No
  espera a las fuentes autoalojadas (ítem 2, en loop5): la política permite Google Fonts, que es
  hoy el único host externo, y se cierra más el día que entren.
  - `index.html`: `default-src 'self'`; `script-src 'self'` más el hash del script de idioma del
    `<head>`; estilos propios y de Google Fonts; fuentes de `fonts.gstatic.com`; imágenes propias y
    `data:` (el grano); `connect-src`, `object-src`, `base-uri` y `form-action` cerrados.
  - `404.html`: `default-src 'none'`, y sus dos scripts y su `<style>` por hash.
  - Queda abierto `style-src-attr 'unsafe-inline'`: la página usa `style="--d:…"` en 33 lugares y
    `main.js` arma barras con `style`; cerrarlo pide moverlos a clases.
- **Guarda nueva en `tools/check.mjs`:** cada página tiene la CSP antes de su primer recurso,
  `script-src` sin `'unsafe-inline'`, `'unsafe-eval'`, `*` ni esquemas sueltos, cada `<script>` y
  `<style>` en línea figura por su hash (la falla dice el hash nuevo) y los hosts nombrados son
  sólo los de `HOSTS_PERMITIDOS`. Caso nuevo en `tools/check.test.mjs` (falta, va tarde, hash
  viejo, `'unsafe-inline'`, host ajeno); sin la guarda falla. README: cómo actualizar un hash.
- **Paso nuevo del smoke:** inyecta un `<script>` en línea y exige que no corra y que dispare una
  violación de `script-src`; sin la meta, falla con «el script inyectado corrió». Como el smoke
  ya falla ante cualquier error de consola, toda violación de la CSP rompe la puerta.
- El smoke y `tools/og.mjs` inyectaban CSS con `addStyleTag` (un `<style>`, que la CSP ahora
  bloquea): pasan a hojas construibles (`adoptedStyleSheets`), que la CSP no cubre.
- **Hoja repuesta** a 8 con el ítem 24 (cerrar `style-src-attr`).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 35/35).
- PR: #12
- **Siguiente:** iteración 19, CALIDAD: QA activa y los pendientes de Calidad.

### 2026-12-22 · Iteración 19 · CALIDAD · Idiomas

- **Pendientes saltados con motivo:** la cabecera que se oculta con el selector (issue #9) y el
  separador de miles están en loop5; `i18n-pending` de 3 s sale de la lista: se decidió dejarlo
  (iteración 15), es la red contra una página en blanco si `i18n.js` no carga.
- **«Sin traducir» pasa de AVISO a FALLA** (pendiente de Calidad): `tools/check.mjs` tiene
  `IGUALES_A_PROPOSITO` con las seis claves que se escriben igual en es y en y su motivo
  («Dashboards», «Roadmap», «Dashboard» ×2, el horario «22:00 – 06:00» y «Monitor»). Cualquier
  otra clave con el mismo texto en los dos idiomas falla y dice dónde anotarla; una excepción que
  ya no hace falta, también. Antes, una traducción olvidada salía como un AVISO más entre seis y
  la puerta seguía verde.
- **Prueba:** caso nuevo en `tools/check.test.mjs` (fig1 con el texto español en inglés; «Monitor»
  traducido deja la excepción sobrando); sin el cambio falla.
- **Routine:** `get_trigger` (sólo lectura) de `trig_01RY3ekYUyVDvTt4SbWpZRao`: el prompt calza
  con `docs/ROUTINE.md`, cron `31 */6 * * *`, apagada. No se toca (la rotación está en pausa y
  esta corrida es a mano).
- **QA activa en Chromium** (esta corrida): contraste de todo el texto, 320 px y texto espaciado,
  sin JavaScript (0 de 71 textos ocultos), foco visible en 60 paradas, encabezados en orden, CLS
  0,001 / 0,063; el LCP de ~4 s quedó como ítem 23. El «Saltar al contenido» que se ve en una
  captura de elemento a 390 px es un artefacto de la captura (el enlace está a −60 px).
- **Bitácora rotada** otra vez (guarda 8: 41 077 bytes): las iteraciones 8 a 11 pasan a
  `BITACORA_ARCHIVO.md`.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 36/36).
- PR: #12
- **Siguiente:** iteración 20, EXPANSIÓN: la página sin JavaScript (ítem 18) o el LCP (ítem 23),
  el que no repita eje.

### 2026-12-22 · Iteración 20 · EXPANSION · Accesibilidad

- **Línea base con trinquete** (hoja de ruta, ítem 11; la expansión anterior fue de Rendimiento y
  el 11 es el primero de otro eje): el último escenario del smoke mide la página en el celular
  (390 px, es, menos movimiento) y la compara con `docs/linea_base.json`. Falla si algo empeora:
  peticiones propias, controles bajo 44 px, textos bajo contraste, imágenes sin `alt` (sin
  margen), CLS (+0,02) y bytes propios (+10 %, porque el contenido crece a propósito). Si algo
  mejora, avisa que se fije con `node tools/smoke.mjs --medir`, que reescribe el archivo.
- **Medido hoy:** 202 294 bytes en 6 peticiones, 14 controles bajo 44 px, 0 textos bajo contraste,
  0 imágenes sin `alt`, CLS 0. Tres corridas seguidas dan los mismos bytes (la primera versión
  sumaba antes de que llegaran los cuerpos y daba 96 KB o 112 KB).
- **Prueba:** sobre una copia con una imagen sin `alt` y un botón de 30 px, el paso falla con
  «peticiones 7 (base 6) · controles_bajo_44px 15 (base 14) · imagenes_sin_alt 1 (base 0)».
- **Hoja repuesta** a 8 con el ítem 25 (los 14 controles bajo 44 px, que la línea base hace
  visibles).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 21, FIDELIDAD: diff del producto y revisión de las afirmaciones; si
  el producto no cambió, la próxima mejora de más valor con evidencia.

### 2026-12-22 · Iteración 21 · FIDELIDAD · Fidelidad

- **Diff del producto:** `--medir` otra vez: origin/dev sigue en 8db3b5dd37b6 (0 commits desde la
  iteración 12). Cifras, etapas y filas al día.
- **Revisión frase por frase** de las 22 afirmaciones contra el texto de su fila y, donde la fila
  no alcanza, contra el código de origin/dev (la lección de fig2). Se sostienen: «24 horas, 7 o 30
  días» (`static/js/modules/heatmap.js`); «qué tan rápido se mueve»
  (`src/ai/calibracion_velocidad.py`); «puede encontrarlas automáticamente»
  (`src/core/onvif_discovery.py`, `FEAT-14`); «cada día, semana o mes … PDF o CSV»
  (`src/web/routes/reports.py`: `daily`, `weekly`, `monthly` y `FORMATOS_DE_REPORTE` json, csv,
  pdf); cámara, horario y tipo de evento (`src/core/alert_rules.py`); el recorrido entre cámaras
  (`src/ai/cross_camera.py`); el enlace de clip que vence (`src/web/routes/clip_shares.py`);
  aglomeración y cambio de dirección (`src/ai/processor.py`); «administrador, operador y usuario de
  solo lectura» (fila: «Admin / operador / visor»). Ninguna cambia.
- **`codigo` en `docs/afirmaciones.json`** (pendiente de Calidad «comprueba la fila, no el
  detalle»): ocho afirmaciones citan la ruta de origin/dev que respalda lo que su fila no dice.
  `--medir` anota en `docs/producto.json` si cada ruta existe (por el árbol de git, así sirve
  también en el clon disperso) y `--check` falla si una desaparece o no se midió. Si el producto
  mueve o borra el módulo, la próxima corrida lo ve.
- **Prueba:** el producto de mentira de `tools/producto.test.mjs` crea las rutas citadas; casos
  nuevos para una ruta que desaparece y una sin medir. Sin el cambio en `producto.mjs` falla.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 36/36).
- PR: #12
- **Revisión independiente de las iteraciones 17 a 21** (otro subagente revisor, sin mis
  conclusiones; con red real abrió `/` y una 404 profunda: 0 violaciones de CSP, fuentes y
  favicon cargan): 1 bloquea, 4 importantes y 5 menores; arreglados aquí salvo los dos anotados.
  - **Bloquea:** «Además reconoce aglomeraciones, movimientos rápidos y cambios bruscos de
    dirección» (`incidents.more`) no se sostiene: en origin/dev `crowd` y `direction_change` sólo
    tienen etiquetas (`src/core/push_dispatch.py`, `src/utils/review_items.py`, reportes) y
    `processor.py` fija `direction_changes: 0`; ningún detector los emite. Esta bitácora decía
    «se sostienen» por el nombre del archivo, no por leerlo. La frase sale de la página (es y en,
    y su CSS). «Movimientos rápidos» ya lo dice la pestaña de movimiento súbito.
  - **Etapas con el ID equivocado:** «Dashboards, reportes e incidentes con clip» citaba `FEAT-23`
    (i18n) y ahora la fila «Reportes»; «Recuperación automática si algo se detiene» citaba `BUG-1`
    y ahora `src/core/watchdog.py` (existe en origin/dev); «Prueba de 24 horas» citaba
    `BUG-29-raíz`, pero es el criterio de salida de la Fase 0 («soak 24 h»): ahora `criterio`,
    que vale mientras la fase no esté completa y después pide decidir. `--medir` guarda los IDs de
    cada fase (de `progreso_fase` del panel) y `--check` exige que cada `id` sea de su fase: un
    `XYZ-1` ya no pasa. Casos nuevos en `tools/producto.test.mjs`.
  - **CSP, falsos negativos:** la guarda mira ahora todas las directivas `script-src*` (también
    `-attr`), falla con manejadores en línea (`onclick=`) y `javascript:`, con `*`, `https:`,
    `http:` o `*.host` en cualquier directiva, con dos metas y con cualquier recurso (`<link>`,
    `<img>`…) antes de la meta; el cierre `</script` se busca sin distinguir mayúsculas. Casos
    nuevos en `tools/check.test.mjs`.
  - **Línea base que no era trinquete:** `smoke --medir` se niega a escribir un valor peor que el
    de la base (bytes incluidos) salvo con `--forzar`, que se justifica en la bitácora. Re-medida
    tras quitar la frase: 201 906 bytes.
  - **Menores arreglados:** los `aria-label` traducidos por `data-i18n-attr` también se comparan
    (un «Principal» sin traducir falla); la falla de una excepción sobrante apunta a su línea;
    `producto.json` ya no dice `"--now": "58 % a mano"`.
  - **Anotados, no arreglados:** `stage2.i3` cuenta como hecho un cierre por decisión
    (`REACH-1-bloqueador`, sin CI real) y «3 de 5» de «Llegar a más lugares» cuenta `FEAT-20c`
    (el modo demo): los dos ya están en Pendiente de Benjamin.
- **Siguiente:** fin de la segunda vuelta (iteraciones 12 a 21). La próxima del loop numera desde
  lo que se fusione en master. En la hoja quedan, con evidencia: LCP de ~4 s (23), controles de
  44 px en el celular (25), pausar la cinta y las escenas (21), sin JavaScript (18), teclado
  (19), la 404 en rutas profundas (22) y la CSP sin estilos en línea (24).

### 2026-12-23 · Iteración 22 · EXPANSION · Accesibilidad

- **La página sin JavaScript** (hoja, ítem 18). La hoja decía «0 de 71 textos ocultos»: no era cierto. Con
  scripts apagados, a 390 px, había 68 textos sin ver: los pasos 2 y 3 de «Cómo funciona», la
  descripción de los cuatro incidentes y tres vistas de la maqueta; además, botones que no hacían nada.
- **Arreglo:** reglas `html:not(.js)` en `sections.css`. Lo fijado al scroll vuelve al flujo, pasos e
  incidentes se leen enteros, y salen las escenas vacías, la maqueta con pestañas, el idioma y el menú.
- **Prueba:** escenario nuevo del smoke con `javaScriptEnabled: false`; sin las reglas falla con los 68.
- **Portugués** (ítem 14) pasa a «En espera»: el producto sólo habla es y en, y el loop lo elegía
  siempre primero. El #6 queda frenado (falta el correo de destino).
- **Hoja repuesta** a 15 con evidencia, y cinco pendientes nuevos en Calidad.
- **Cifras:** 85 → 89 %, 1630 → 1740 cerrados (origin/dev 686deb06156c).
- Skill de turno: `technical-seo` (rastreo e indexación: qué recibe quien no ejecuta scripts).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #18
- **Siguiente:** iteración 23, CALIDAD: el smoke con los escenarios a la vez.

### 2026-12-23 · Iteración 23 · CALIDAD · Calidad

- **Smoke en paralelo:** cada escenario se registra con `escenario(título, fn)` y corre en su propio
  contexto, hasta uno por núcleo y máximo cuatro. El informe sale entero y en orden, no mezclado.
  De 51 a 21 s con cuatro núcleos; los 44 pasos son los mismos.
- **`--solo <texto>`** corre sólo los escenarios con ese texto en el título. Uno que no existe sale 2 y
  dice cuáles hay, sin abrir el navegador. La puerta los corre todos.
- **Prueba:** `tools/smoke.test.mjs`, con un sitio roto: el fallo sale bajo su título y la salida es 1.
- Skill de turno: `plain-language` (los mensajes del corredor dicen qué falta y qué hay).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #19
- **Siguiente:** iteración 24, EXPANSIÓN: primer pendiente de la hoja de otro eje.

### 2026-12-23 · Iteración 24 · EXPANSION · Descubribilidad

- **Inicio sin JavaScript:** en `/WebPageBrunell/a/b/` la marca y «Volver al inicio» llevaban a otra ruta
  inexistente, porque su `href` era `./`. Ahora llevan la ruta de `og:url`, y `check.mjs` exige que sean la
  misma: si cambia el dominio, la 404 no se queda atrás.
- **Dos idiomas:** sin JavaScript sólo se leía en español y el selector ES/EN no hacía nada. Van los dos
  textos y el selector no aparece.
- **Prueba:** el smoke sirve la página como GitHub Pages (host `github.io` y carpeta del repo, resueltos
  al servidor local) y sigue los dos enlaces, con y sin JavaScript. Con el `href` de antes, falla.
- Skill de turno: `accessibility` (ningún control sin función: el selector de idioma se esconde si no hay JavaScript).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #20
- **Siguiente:** iteración 25, FIDELIDAD: el diff narrativo del producto y «Aglomeración» en el panel de muestra.

### 2026-12-23 · Iteración 25 · FIDELIDAD · Fidelidad

- **«Aglomeración» fuera** del panel de muestra y de los reportes, en los dos idiomas: ningún detector la
  emite ya (`static/js/modules/incidents.js`: sólo queda en filas viejas). El reporte de comportamiento
  nombra ahora los tres tipos con sus palabras: merodeos, movimientos súbitos y posibles caídas.
- **Regla nueva:** `--medir` guarda `tipos_evento` (`TIPOS_EVENTO_VALIDOS` del producto) y `--check` falla
  si un incidente de la página no tiene su tipo en `docs/afirmaciones.json` o el producto dejó de emitirlo.
- **Diff del producto** 8db3b5dd37b6..686deb06156c en README y ROADMAP: nada que cambie una frase de la página.
- Skill de turno: `design-critique` (mirar el panel de incidentes sin la cuarta barra: se lee igual).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: pendiente
- **Siguiente:** iteración 26, EXPANSIÓN: primer pendiente de la hoja de otro eje.
