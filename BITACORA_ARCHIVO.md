# Bitácora archivada

Entradas viejas de la bitácora de `MEJORAS.md`, movidas aquí cuando la guarda 8 de
`node tools/loop.mjs --check` pide rotar (más de 12 entradas o 40 000 bytes). `tools/loop.mjs`
las lee igual para calcular N. Lo más viejo arriba.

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
