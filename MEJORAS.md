# Mejoras de la página

Directiva, regla de elección, mapa de alcance, hoja de ruta, pendientes y bitácora del loop que
mantiene esta página: una iteración cada 6 h, en una sesión nueva y sin memoria, así que todo lo
que el loop necesita recordar vive en este archivo. Cómo itera está en
`.claude/skills/pagina-loop/SKILL.md`; las herramientas, en `tools/`.

## Directiva vigente

Pedido de Benjamin, 2026-10-12: **la página fiel al producto y con el mayor alcance posible.**

- La fidelidad manda sobre la expansión: antes de sumar algo, lo que la página ya dice tiene que
  ser cierto hoy.
- Nada que el producto no tenga hoy en `origin/dev` de Brunell_Node (checkout en
  `/home/user/Brunell_Node`, sólo lectura): ni precios, ni formularios con terceros, ni idiomas
  que la app no habla (es y en). Lo que está en desarrollo va sólo en `#roadmap`, como no hecho.
- Las cifras de la hoja de ruta las escribe sólo `node tools/producto.mjs --aplicar`, desde el
  panel `scripts/loop_progress.sh` de Brunell_Node (`docs/producto.json`); nunca a mano. A mano
  quedan «3×» (meta M1 del plan: 8 → 24 cámaras), `--now` de la línea de tiempo y la narrativa
  de las etapas.
- Esta sección manda sobre el prompt de la Routine y sobre el **Siguiente** de cualquier entrada
  anterior de la bitácora.

## Cómo elige cada iteración

1. **N** = (la mayor «Iteración k» de la Bitácora de este archivo y de `BITACORA_ARCHIVO.md`,
   leídos de `origin/master`) + 1. Lo que no está fusionado no cuenta. Lo calcula
   `node tools/loop.mjs --siguiente`, que también dice el modo, el ítem y la rama
   `loop/<N>-<slug>`.
2. **Cifras primero.** Toda iteración arranca con `node tools/producto.mjs --medir`, y el
   `docs/producto.json` refrescado entra **siempre** en el PR de esa iteración, haya o no desvío:
   es el «previo» de la próxima FIDELIDAD y la vigencia de 7 días mira el JSON de master. Si
   `node tools/producto.mjs --check` da 1, `node tools/producto.mjs --aplicar` entra también, sea
   cual sea el modo: las cifras se corrigen por evento, no por turno.
3. **Modo por `N mod 4`:**
   - **1 → FIDELIDAD.** Revisión narrativa contra el producto: diff del README y del ROADMAP de
     Brunell_Node entre el `commit_dev` de `git show origin/master:docs/producto.json` y el nuevo
     (`git -C /home/user/Brunell_Node diff <previo>..origin/dev -- README.md docs/ROADMAP.md`);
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
4. Un pendiente marcado **Alta** va antes que todo, sea cual sea el modo.
5. Una capacidad entera por PR, en español y en inglés, con una prueba que falle sin ella: un
   paso del smoke, un caso de `node --test` o una guarda de `tools/check.mjs`.
6. Presupuesto: 90 min por iteración; a los 75 se cierra con lo que esté en verde. Lo que no cerró
   vuelve a su lista con el motivo, y la bitácora lo dice.
7. Si quedan menos de 8 pendientes en la Hoja de ruta, se repone a 12 con ítems que citen su
   evidencia en `origin/dev` de Brunell_Node.

## Mapa de alcance

Lo que cubre hoy cada eje y lo que viene en la hoja de ruta. Cada iteración pasa lo suyo de la
segunda columna a la primera.

| Eje | Hoy | Siguiente |
| --- | --- | --- |
| Fidelidad | cifras de `#roadmap` desde el panel del producto (`tools/producto.mjs`); revisión narrativa cada cuatro iteraciones; cada afirmación de incidentes, capacidades, cifras y FAQ con su fila de «## Qué hace» (`docs/afirmaciones.json`, `producto --check`) | «Novedades» desde el ROADMAP del producto |
| Descubribilidad | una sola página y `404.html` bilingüe; `og:title` y `og:description`; JSON-LD `SoftwareApplication` y `meta robots`; tarjeta Open Graph con imagen de 1200×630 (`tools/og.mjs`) y `og:url` provisional | prerender por idioma con canonical, hreflang, sitemap y robots |
| Contenido | hero, manifiesto, cómo funciona, incidentes, dashboards, capacidades, privacidad, cifras, hoja de ruta y FAQ (con zonas de conteo y alerta de detección); cada fila de «Qué hace» dicha o callada a propósito | capturas reales del producto; página «Empezar» |
| Conversión | botón de demo por `mailto:` sin destinatario | «Última versión» con enlace a Releases y requisitos |
| Accesibilidad | saltar al contenido, pestañas con flechas, `<details>` nativo, menos movimiento respetado; contraste del manifiesto y del titular en el celular, nombres accesibles y objetivos ≥ 24 px medidos por el smoke; hoja de impresión | línea base medida (`smoke --medir`) |
| Rendimiento y privacidad | sin dependencias ni CDN; Google Fonts es el único host externo | fuentes autoalojadas; CSP cerrada |
| Idiomas | es en el HTML y en en `i18n.js`, paridad de claves vigilada por `tools/check.mjs` | mecanismo N-ario; pt-BR sólo cuando el producto lo hable |

## Hoja de ruta

Ordenada por alcance ganado frente a esfuerzo. Cada ítem dice su eje, la primera entrega (la mínima
que ya sirve), cómo comprobarla y la evidencia que lo justifica. Hecho = `~~**Título**~~ hecho en
#N · Eje.`

1. **Prerender por idioma** · Descubribilidad. `tools/prerender.mjs` genera `en/index.html`
   aplicando `i18n.js` al HTML (rutas `../assets/`), más `<link rel=canonical>`, `hreflang`
   es/en/x-default, `sitemap.xml` y `robots.txt`; `--check` falla si `en/index.html` no coincide
   con lo generado; URL provisional `https://bfigueroa99.github.io/WebPageBrunell/`. Comprobar: el
   smoke abre `/en/` con JS apagado y lee el título en inglés; `tools/check.mjs` recorre `en/`.
   Evidencia: hoy 0 metadatos SEO (sólo `twitter:card`); el inglés sólo existe vía JS con
   `i18n-pending` de 3 s.
2. **Fuentes autoalojadas** · Rendimiento y privacidad. woff2 de Inter Tight 300-700 y JetBrains
   Mono 400-500 (subconjunto latin) en `assets/fonts/`, `@font-face` con `font-display: swap`, sin
   `preconnect`; `HOSTS_PERMITIDOS = []`. Comprobar: smoke y check con `hosts externos: 0`.
   Evidencia: Google Fonts es hoy el único host externo de una página que vende «nada sale a
   internet».
3. ~~**Imagen Open Graph**~~ hecho en #12 · Descubribilidad.
4. **Sección «Así se ve»** · Contenido. Capturas reales
   `docs/images/readme/{dashboard,cameras,incidents,reports}.png` de Brunell_Node copiadas por
   `producto.mjs --imagenes` (sha en `producto.json`), alt bilingüe. Comprobar: `tools/check.mjs`
   (alt) y `--check` del sha. Evidencia: existen en `origin/dev` (capturas contra la app en modo
   demo).
5. **«Última versión» y requisitos** · Conversión. `release` del JSON (hoy v2.8.0) con enlace a
   GitHub Releases; Docker o nativo, GPU opcional, Jetson Orin NX. Comprobar: `producto --check`
   compara el tag. Evidencia: tags v2.4.0…v2.8.0; README «Inicio rápido»; hardware destino del plan
   (2026-10-05).
6. ~~**Capacidades que la página calla**~~ hecho en #12 · Contenido.
7. ~~**`docs/afirmaciones.json` + `producto.mjs --afirmaciones`**~~ hecho en #12 · Fidelidad.
8. ~~**`404.html`**~~ hecho en #12 · Descubribilidad.
9. ~~**JSON-LD `SoftwareApplication` + `meta robots`**~~ hecho en #12 · Descubribilidad.
10. **«Novedades»** · Contenido. Tres ítems en lenguaje simple desde «## Cerrado hace poco» de
    `docs/ROADMAP.md` del producto, redactados por FIDELIDAD. Comprobar: cada ítem cita su ID.
    Evidencia: sección existente en `origin/dev`.
11. **`smoke --medir` + `docs/linea_base.json`** · Accesibilidad. Peso, img sin alt, targets
    < 44 px, contraste sobre fondo sólido, trinquete direccional. Comprobar: sale 1 si empeora.
    Evidencia: sin línea base hoy.
12. ~~**Hoja de estilos de impresión**~~ hecho en #12 · Accesibilidad.
13. **CSP cerrada** por `<meta http-equiv>` · Rendimiento y privacidad. Después del ítem 2.
    Comprobar: smoke sin errores de CSP en consola. Evidencia: no existe.
14. **Portugués (pt-BR)** · Idiomas. Sólo cuando Brunell_Node lo hable (`static/js/i18n.js` de
    `origin/dev`) o Benjamin lo pida; primero el mecanismo N-ario. Evidencia: el producto es es/en.
15. **Página «Empezar»** · Contenido. Desde `docs/00_INICIO_RAPIDO.md` y `docs/QUICKSTART_EN.md`
    del producto. Comprobar: `tools/check.mjs` la recorre. Evidencia: existen en `origin/dev`.

## Calidad: pendientes

Los toma la iteración CALIDAD (una de cada cuatro) y, si son **Alta**, cualquiera. En orden.

- La cabecera se oculta al bajar (`.header.is-hidden`) y tapa el selector de idioma: el smoke
  vuelve arriba antes de clicar; evaluar si el selector debería quedar accesible al subir 1 px.
- `i18n-pending` con timeout de 3 s: si `i18n.js` tarda, destello en español.
- `--now: 58%` de la línea de tiempo sin regla: derivarlo de las fases.
- `runCounter` imprime `1000` sin separador cuando los cerrados pasen de 999 (hoy 901).
- fig2 «7 tipos de comportamiento» sin lista canónica (README: 4 + detección;
  `TIPOS_EVENTO_VALIDOS`: 18 al 2026-12-22): lo decide FIDELIDAD.
- Comprobación «sin traducir» de `tools/check.mjs` como FALLA con excepciones (hoy 6 AVISO
  legítimos).
- `loop --huerfanas` (ramas `loop/*` sin PR), `producto --diff` (diff del README del producto entre
  el `commit_dev` de master y el nuevo) y `smoke --capturas` (3 PNG). Hasta que existan, la skill da
  los comandos a mano.
- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.
- `producto --check` comprueba que la fila citada exista, no el detalle de la frase: `track.text`
  (velocidad), `faq2.a` (búsqueda automática de cámaras) y `faq8.a` (CSV) citan filas que no lo
  dicen, aunque el código lo tiene. Alcance parcial: fuera quedan `hero.lede`, los `step*.text`,
  privacidad, las `faq*.q` y el `featureList` del JSON-LD.
- `404.html` sin JavaScript en una ruta de dos niveles vuelve a dar 404 (`./`); la rama github.io
  del cálculo de la raíz no tiene prueba.
- `fondoP95` mide con la escena congelada (menos movimiento); con animación puede ser peor.
- Impresión: se pierden el relleno de las barras de etapa y «Hoy» de la línea de tiempo.
- Rotar la bitácora a `BITACORA_ARCHIVO.md` cuando la guarda 8 de `tools/loop.mjs --check` avise.

## Pendiente de Benjamin

Lo que necesita a un humano. El loop no lo hace: lo anota acá y en su informe.

- Activar GitHub Pages (`has_pages:false`, el sitio responde 404): Settings → Pages → Deploy from
  a branch → `master` / (root).
- Destinatario del `mailto:` (index.html, `#contacto`, el enlace del botón «Solicitar una demo»).
- Dominio / URL canónica (provisional `https://bfigueroa99.github.io/WebPageBrunell/`).
- Encender la Routine `trig_01RY3ekYUyVDvTt4SbWpZRao` de `docs/ROUTINE.md` (creada apagada;
  encenderla es consentir el merge automático). Al crearla avisó que no guarda conectores MCP:
  sus sesiones pueden correr sin `mcp__github__*`; la skill cae a `gh api` y, si tampoco, deja la
  rama empujada y lo dice en el informe.
- «Automatically delete head branches» en el repo (`delete_branch_on_merge:false`).
- «87 % del plan actual» es el % del backlog y baja mientras se siembran ítems (91 → 87 con 460
  cierres más): ¿rotular «del backlog» o quitarlo?
- Etapa «Estabilidad» (Fase 0 en 7/8, sólo queda `BUG-29-raíz`): ¿«Revisión automática de cada
  mejora antes de publicarla» se marca hecha ahora que la puerta es la suite local, o se reescribe?
- Fila «Conos, barreras y más (opcional)» del README del producto (detección de vocabulario
  abierto, opcional por configuración): la página la calla (`no_se_dice`). ¿Se dice?
- Afirmaciones sin fila en «Qué hace» del README del producto (las lista `producto --check`
  con «sin fila»): fig2 «7 tipos», `share.text` «enlace que vence solo», `multi.text` (recorrido
  entre cámaras, `src/ai/cross_camera.py`) e `incidents.more` (aglomeración y cambio de dirección).
  ¿Se suman filas al README del producto o se reescriben en la página?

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
node tools/loop.mjs --siguiente         # N, modo, ítem y rama de la próxima iteración
node tools/loop.mjs --check             # guardas de este archivo, docs/ROUTINE.md y docs/producto.json
node tools/smoke.mjs                    # la página en Chromium: escritorio, celular, menos movimiento, es-CL
node tools/og.mjs                       # regenera assets/og.jpg (1200×630) desde el hero; fuera de la puerta
```

Códigos de salida de todas las herramientas: 0 ok · 1 desvío · 2 no evaluable (con 2 nunca se
escribe nada). El smoke necesita Playwright con Chromium (`PLAYWRIGHT_CHROMIUM_PATH` elige otro).

## Bitácora

### 2026-10-12 · Iteración 1 · FIDELIDAD · Fidelidad

- **Bootstrap del loop:** `tools/producto.mjs`, `tools/check.mjs`, `tools/smoke.mjs`,
  `tools/loop.mjs`, `tools/verificar.sh` y sus pruebas `node --test`; este archivo; `CLAUDE.md`,
  `.claude/settings.json` y la skill `pagina-loop`; `docs/ROUTINE.md` con el prompt y el id de la
  Routine, creada apagada. Esta iteración corrió en la rama `ccr-665785e4-ya854h` que el harness asignó a la
  sesión; desde la 2, `loop/<N>-<slug>`.
- **Cifras sincronizadas** con `scripts/loop_progress.sh` de Brunell_Node (origin/dev
  9d5b8986a63c): 91 % → 87 %, 441 → 901, «Más de 440» → «Más de 900». La prosa de
  `docs/ROADMAP.md` estaba vieja; la fuente es el panel. Las cuatro etapas (9/9, 5/8, 5/7, 3/5) ya
  coincidían.
- **Se deja igual:** 3× (meta M1 del plan, 8 → 24 cámaras); narrativa de las etapas; «Lectura de
  patentes» en el horizonte (MARKET-5 sigue abierto); «Versiones oficiales publicadas» sin marcar
  (REACH-2 sigue abierto).
- Validado: `bash tools/verificar.sh` (check, test, producto --check, loop --check, smoke con 4
  escenarios).
- PR: #4
- **Siguiente:** iteración 2, EXPANSIÓN, ítem 1 (prerender por idioma, Descubribilidad).

### 2026-12-22 · Iteración 2 · FIDELIDAD · Fidelidad

Corrida a mano de diez iteraciones pedida por Benjamin (2026-12-22), en una sola rama
`claude/diez-iteraciones-2026-12-22` y un solo PR en borrador que no se fusiona. La rama varada
`claude/loop5-2026-12-11` ya trae prerender, fuentes autoalojadas, cabecera con foco y separador de
miles (sus iteraciones 2 a 5, sin PR): esta corrida no los rehace y numera desde master.

- **Cifras por evento** (`docs/producto.json` tenía 70 días): `--medir` contra el clon de
  `add_repo` (`BRUNELL_NODE=/home/user/brunell_node`), origin/dev b42a026d7bf8 · v2.15.0;
  `--aplicar`: 87 % → 85 %, 901 → 1621, «Más de 900» → «Más de 1620», Fase 0 5/8 → 7/8 (62 → 87),
  «octubre» → «diciembre 2026». Fases 1-3 (5/7, 9/9, 3/5) ya coincidían.
- **Revisado contra el producto** (README «## Qué hace» y código de origin/dev), se deja igual:
  cuatro incidentes (merodeo, movimiento súbito, posible caída, altercado: fila «Incidentes de
  comportamiento»); mapa de calor 24 h / 7 / 30 días (`static/js/modules/heatmap.js`, opciones 24,
  168 y 720 h); multicámara con recorrido (`src/ai/cross_camera.py`, `CrossCameraTracker`); tres
  roles (fila «Roles y permisos»); 100 % local (fila «100% local»); bilingüe (fila «Bilingüe»).
- **Horizonte sin cambios:** «Lectura de patentes» sigue abierto (`MARKET-5`, falta calibrar con
  patentes reales); sonido y fuego/humo existen como detectores pero no tienen fila en «Qué hace».
- **Dudoso, a Pendiente de Benjamin:** con Fase 0 en 7/8 sólo queda `BUG-29-raíz`, pero la página
  marca sin hacer «Revisión automática de cada mejora antes de publicarla» (el CI pasó a local por
  decisión suya, `REACH-1-bloqueador` cerrado) y «Prueba de funcionamiento continuo de 24 horas»
  (el soak sigue sin medir).
- **Prueba arreglada:** el caso «--check ve los desvíos» de `tools/producto.test.mjs` fijaba «la
  página dice 5 de 8» de la página real y caía al aplicar las cifras; ahora acepta `\d+ de 8`,
  como ya hacían las otras líneas del mismo caso.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (check, test 30/30, producto,
  loop, smoke 16 pasos).
- PR: #12
- **Siguiente:** iteración 3, issue #7 (contraste del manifiesto, WCAG 1.4.3).

### 2026-12-22 · Iteración 3 · CALIDAD · Accesibilidad

- **Issue #7 (WEB-2, WCAG 1.4.3):** las palabras del manifiesto sin iluminar pasan de
  `rgba(238,241,239,.14)` (1,47:1 sobre `--bg`) a `.55` (5,5:1). El brillo al bajar sigue como
  énfasis; quien llega por ancla, imprime o baja rápido ya lee el párrafo.
- **Prueba:** paso del smoke «el manifiesto se lee sin iluminar (≥ 4,5:1)» con
  `contrasteMinimo()` (mezcla el color con el primer fondo opaco). Sin el cambio falla con
  «contraste 1.47:1».
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde; captura a 1440 px del
  manifiesto a medio iluminar.
- PR: #12
- **Siguiente:** iteración 4, issue #8 (nombre accesible de la marca y de ES/EN, WCAG 2.5.3).

### 2026-12-22 · Iteración 4 · CALIDAD · Accesibilidad

- **Issue #8 (WEB-3, WCAG 2.5.3):** el nombre accesible de cada control empieza por lo que se ve.
  Marca: «Brunell – ir al inicio» / «Brunell – back to top», con la «B» del logo en
  `aria-hidden`; idioma: «ES – Español» y «EN – English»; la flecha «Desliza» pierde su
  `aria-label` («Seguir bajando») y se nombra por su texto (clave `scroll.aria` fuera de i18n.js).
- **Prueba:** paso del smoke «el nombre accesible empieza por el texto visible», en es y en en,
  sobre los controles con `aria-label` (no los landmarks). Sin el cambio falla con las cuatro:
  marca, ES, EN y «Desliza».
- **Revisión aparte:** axe-core 4.10.3 (instalado en el scratchpad, fuera del repo) a 1440 y 390 px,
  en es y en en: 0 violaciones; antes, `label-content-name-mismatch` en `.brand` y `.scroll-cue`.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 5, objetivos táctiles de la cabecera y el pie (issue #10, WEB-6).

### 2026-12-22 · Iteración 5 · CALIDAD · Accesibilidad

- **Issue #10, casilla WEB-6 (WCAG 2.5.8):** los enlaces de la cabecera y del pie medían 22 px de
  alto (12 de 35 controles a 1440 px, 7 de 34 a 390). Ahora `display: inline-block; padding: 8px 0`
  (38 px), el subrayado del hover sube a `bottom: 2px` y el pie pierde su `row-gap` de 8 px para no
  crecer de más. La flecha vertical «Desliza» medía 17 px de ancho: `min-width: 36px`.
- **Prueba:** pasos del smoke «ningún control mide menos de 24 px» a 1280 px y en el celular. Sin
  el cambio fallan con la lista de enlaces y «Desliza» 17×129.
- Medido después: 0 controles bajo 24 px a 1440 y a 390 (antes 12 y 7); capturas del hero a
  1440 px y del pie a 390 px sin cambios de diseño.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 6, EXPANSIÓN: `404.html` (hoja de ruta, ítem 8; los ítems 1 y 2 están
  en la rama varada `claude/loop5-2026-12-11`).

### 2026-12-22 · Iteración 6 · EXPANSION · Descubribilidad

- **`404.html`** (hoja de ruta, ítem 8; los ítems 1 y 2 ya están en la rama varada
  `claude/loop5-2026-12-11`, así que no se rehacen): bilingüe con el selector ES/EN y la misma
  regla de idioma que `index.html` (`?lang=`, `bn-lang`, navegador); paleta y marca de la página,
  `noindex`. Como Pages la sirve en cualquier ruta (también `/a/b/c`), no carga nada por ruta
  relativa: estilos e ícono en línea, sin Google Fonts, y «Volver al inicio» calcula la raíz
  (`/<repo>/` en github.io, `/` en otro host) con `./` como respaldo sin JavaScript.
- **Prueba:** el servidor del smoke responde como Pages (404 con `404.html`) y tres pasos abren
  `/no/existe/` en el celular: título y enlace al inicio, cambio a inglés que recuerda el idioma,
  sin desborde, controles ≥ 24 px y nombres accesibles que calzan. Sin el archivo fallan.
  `tools/check.mjs` ya la recorre (2 html).
- Revisión aparte: axe-core 4.10.3 en `/no/existe/` a 1440 y 390 px, 0 violaciones; capturas en
  es (390 px) y en (1440 px).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 7, meta description y JSON-LD (hoja de ruta, ítem 9).

### 2026-12-22 · Iteración 7 · EXPANSION · Descubribilidad

- **JSON-LD `SoftwareApplication` y `meta robots`** (hoja de ruta, ítem 9) en `index.html`:
  nombre, categoría `SecurityApplication`, la descripción de la página, `inLanguage` es/en y ocho
  `featureList`, una por fila de «## Qué hace» del README de Brunell_Node (detección en tiempo real
  sobre RTSP, incidentes, zonas, multicámara y mapa de calor, reportes, roles, 100 % local,
  bilingüe). Sin versión (cambia cada semana), sin sistema operativo (el README no lo dice) y sin
  precio, ofertas ni reseñas.
- **Guarda nueva en `tools/check.mjs`:** cada `application/ld+json` es JSON de schema.org con
  `@type`, sin `offers`/`price`/`priceCurrency`/`aggregateRating`/`review` (la página no inventa
  datos comerciales), e `index.html` tiene uno. Caso nuevo en `tools/check.test.mjs` (falta, no
  es JSON, sin `@type`, con precio); falló antes de agregar el bloque.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 31/31).
- PR: #12
- **Siguiente:** iteración 8, «Última versión» y requisitos (hoja de ruta, ítem 5), si la fuente
  alcanza; si no, capacidades que la página calla (ítem 6).

### 2026-12-22 · Iteración 8 · FIDELIDAD · Fidelidad

- **Afirmaciones con fuente** (hoja de ruta, ítem 7, hecho dentro de `--check` en vez de un modo
  aparte, así entra en la puerta): `--medir` guarda en `docs/producto.json` (`que_hace`) los
  títulos de la tabla «## Qué hace» del README del producto (hoy 12 filas); `docs/afirmaciones.json`
  asigna a cada afirmación de `#incidentes`, `#capacidades`, `#preguntas` y `.figures` (claves
  `*.desc`, `*.text`, `*.a`, `*.more`, `figN`) su fila o un `sin_fila` con el motivo. `--check`
  falla si una afirmación de la página no tiene entrada, si una entrada ya no está en la página o
  si su fila desapareció del producto; un JSON sin `que_hace` pide medir (2).
- Hoy: 16 con fila y 4 sin fila (fig2, `share.text`, `multi.text`, `incidents.more`), a Pendiente
  de Benjamin.
- **Ítem 6 corregido:** el modo demo y la PWA salen de él; el PR #3 de Benjamin los quitó a
  propósito («Brunell necesita cámaras para funcionar»; «todas las menciones al celular»).
- **Prueba:** caso nuevo en `tools/producto.test.mjs` (fila que desaparece, afirmación sin fuente,
  fuente huérfana, JSON viejo); el producto de mentira trae ahora una tabla «## Qué hace». Sin el
  cambio en `producto.mjs` el caso falla.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 32/32).
- PR: #12
- **Siguiente:** iteración 9, capacidades que la página calla (ítem 6): zonas de conteo y alerta
  de detección, con su fila en `docs/afirmaciones.json`.

### 2026-12-22 · Iteración 9 · EXPANSION · Contenido

- **Capacidades que la página calla** (hoja de ruta, ítem 6, sin modo demo ni PWA): dos preguntas
  nuevas en la FAQ, en es y en en. «¿Puede contar cuánta gente entra o se queda en un lugar?» cita
  la fila «Zonas» (zonas de conteo: ocupación, permanencia, entradas y salidas; zonas de detección
  por tipo de objeto, dibujadas sobre la imagen). «¿Me avisa cada vez que detecta algo?» cita
  «Alerta de detección» (encendida por defecto, incidente con imagen, se apaga por cámara o se
  limita con una regla de horario y confianza mínima).
- **Guarda al revés en `producto --check`:** cada fila de «## Qué hace» la dice la página o está en
  `no_se_dice` de `docs/afirmaciones.json` con su motivo (hoy: Conos y barreras, PWA, modo demo);
  una entrada de `no_se_dice` que ya no es fila, o que la página sí cita, también falla. Antes de
  las preguntas fallaba con «la fila «Zonas» del producto no la dice la página». Así, cuando el
  producto sume una fila, la próxima iteración lo ve.
- **Prueba:** el caso de afirmaciones de `tools/producto.test.mjs` suma una fila nueva callada y
  una de `no_se_dice` que desaparece.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde; captura a 390 px en inglés con
  las dos respuestas abiertas.
- PR: #12
- **Siguiente:** iteración 10, legibilidad del titular en el celular (issue #10, WEB-5).

### 2026-12-22 · Iteración 10 · CALIDAD · Accesibilidad

- **Issue #10, casilla WEB-5:** en el celular el titular caía sobre las figuras de la escena. Medido
  con el fondo real (texto oculto, captura de su caja, percentil 95 de la luminancia): el acento
  «Ahora lo entienden.» quedaba en 2,85:1, bajo el 3:1 de texto grande. Bajo 600 px la sombra del
  hero se oscurece en el tercio del titular (0,9 → 0,78 → 0,35 hacia arriba): ahora 5,0:1, y el
  blanco 14,6:1. La etiqueta «REC · CAM 01 · ACCESO PRINCIPAL» parte en dos líneas en vez de
  cortarse con «…». Escritorio sin cambios.
- **Prueba:** paso del smoke «el titular se lee sobre la escena» con `fondoP95()` (celular, menos
  movimiento): acento ≥ 3:1 contra el fondo y la etiqueta sin cortar. Sin el cambio falla con
  «acento 2.85:1».
- Medido también con movimiento (cinco muestras a 0,7 s): 5,0 a 5,2:1. Captura a 390 px.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 11, hoja de estilos de impresión (hoja de ruta, ítem 12).

### 2026-12-22 · Iteración 11 · EXPANSION · Accesibilidad

- **Hoja de estilos de impresión** (hoja de ruta, ítem 12): antes, imprimir daba 18 hojas negras
  y un PDF de 171 MB (escenas y grano a página completa), con la cabecera y «Saltar al contenido»
  repetidos en cada hoja, hojas vacías por las secciones fijadas al scroll y la FAQ cerrada.
  Ahora `@media print` en `styles.css`: papel blanco y tinta `#111`; fuera escenas, maquetas, HUD,
  cabecera, botones y todo lo `aria-hidden`; manifiesto e historia en flujo normal (el manifiesto
  imprime su copia legible); cortes que no parten tarjetas ni preguntas. `main.js` abre las
  preguntas en `beforeprint` y las devuelve a su estado en `afterprint`. Resultado: 11 hojas A4,
  157 KB.
- **Prueba:** dos pasos del smoke: PDF A4 de ≤ 14 hojas y < 5 MB; con `media: print` y
  `beforeprint`, fondo blanco, sin cabecera ni escenas, preguntas abiertas, manifiesto impreso,
  contraste ≥ 4,5:1 en todo el texto de `#contenido`, y las preguntas vuelven a cerrarse después.
  Sin el cambio fallan con «18 hojas» y «fondo rgb(22, 22, 22)».
- Revisado a ojo: hoja de contactos de las 11 hojas y la primera a 60 ppp.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Revisión independiente** del diff de las diez (un subagente revisor, sin mis conclusiones):
  0 bloquean, 2 importantes arreglados aquí. (1) La impresión dejaba plegadas las descripciones de
  tres incidentes (`.itab__desc`): ahora se imprimen, y el paso de impresión del smoke exige
  opacidad 1 y alto en cada texto de incidentes, capacidades y FAQ (sin el arreglo falla con
  «tab2.desc, tab3.desc, tab4.desc»). (2) `rules.text` decía «Elige la zona…», pero las reglas de
  alerta no filtran por zona (`src/core/alert_rules.py`: «Zona (`zone_id`) queda fuera de v1»):
  ahora «Elige la cámara, el horario y el tipo de evento» (en: «camera»). Menores arreglados: el
  smoke cuenta las hojas por `/Count`, la regla de impresión gana a la de la intro y un
  `afirmaciones.json` sin el objeto falla con mensaje. Anotados en Calidad los demás.
- **Siguiente:** fin de la corrida de diez. La próxima iteración del loop numera desde lo que se
  fusione en master; si Benjamin rescata `claude/loop5-2026-12-11`, su numeración choca con ésta
  (las dos usan 2 a 5) y una de las dos se renumera al fusionar.

### 2026-12-22 · Iteración 12 · EXPANSION · Descubribilidad

Segunda vuelta de diez (iteraciones 12 a 21), pedida por Benjamin el 2026-12-22, en la misma rama
y el mismo PR borrador #12. Línea base sobre 80d3e7e: `bash tools/verificar.sh` → Todo en verde.

- **Cifras por evento:** `--medir` contra origin/dev 8db3b5dd37b6 · v2.15.0 (el producto cambió
  hoy): 1621 → 1630 cerrados (`--aplicar`, 2 cambios); 85 %, «Más de 1620» y las cuatro etapas
  siguen iguales. README del producto sin cambios desde b42a026d7bf8. Ojo: con un clon sin tags,
  `--medir` escribe `release: null`; hay que traer los tags (`git fetch --tags`) antes de medir.
- **Imagen Open Graph** (hoja de ruta, ítem 3; los ítems 1 y 2 siguen en la rama varada
  `claude/loop5-2026-12-11`): `tools/og.mjs` abre el hero a 1200×630 con las fuentes reales y la
  escena quieta, quita cabecera, botones y la etiqueta de cámara, y guarda `assets/og.jpg`
  (JPEG 82, 106 KB; en PNG eran 1,3 MB por el grano). Metas nuevas: `og:url` (provisional,
  `https://bfigueroa99.github.io/WebPageBrunell/`), `og:site_name`, `og:locale` es_CL con en_US
  alterno, `og:image` con ancho, alto y `alt`, y `twitter:image`.
- **Guarda nueva en `tools/check.mjs`:** `index.html` tiene las seis metas, la imagen cuelga de
  `og:url` (los rastreadores no resuelven rutas relativas), existe en el repo, es PNG o JPEG de
  1200×630 y pesa ≤ 300 KB; `twitter:image` = `og:image`. Caso nuevo en `tools/check.test.mjs`
  (meta que falta, ruta relativa, 1×1, archivo borrado); sin la guarda falla.
- La imagen no se regenera en la puerta (la escena tiene grano: no es determinista). Se mira a
  ojo al cambiar el titular o la escena.
- Skills de skillsf99 (dev, leídas por su ruta, sin copiar): `seo-audit` para las metas,
  `accessibility-review` para CALIDAD y `engineering-code-review` para el revisor.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 33/33); la imagen, revisada a ojo.
- PR: #12
- **Siguiente:** iteración 13, FIDELIDAD: los ítems de la hoja de ruta que dependen de material
  privado del producto (Releases, capturas, ROADMAP, guías) y fig2 «7 tipos».
