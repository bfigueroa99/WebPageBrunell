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
