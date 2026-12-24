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

### 2026-12-22 · Iteración 13 · FIDELIDAD · Fidelidad

- **Diff del producto** entre b42a026d7bf8 y 8db3b5dd37b6 (69 commits): README sin cambios; el
  ROADMAP sólo suma «Cerrado hace poco» (FEAT-436, UX-156, SEC-205, BUG-1844…1846, PERF-69/70,
  SEC-253/256, DESIGN-254) y cambia la línea «Actualizado». Nada de eso es una fila de «Qué hace»:
  la página no cambia por ello. Cifras: siguen en 1630 / 85 % / 7-5-9-3.
- **fig2 «7 tipos de comportamiento que reconoce» → «5 tipos de reporte, a pedido o
  programados»** (en: «report types, on demand or scheduled»). El 7 no tenía lista en el producto
  (README: cuatro incidentes con nombre; `TIPOS_EVENTO_VALIDOS` de `src/core/alert_rules.py`: 18,
  con patentes, sonido y otros que la página no dice). El 5 sí: la fila «Reportes» enumera
  detecciones, comportamiento, zonas, tráfico y ocupación, «a demanda, programados o por correo».
  `docs/afirmaciones.json`: fig2 pasa de `sin_fila` a la fila «Reportes» (19 con fila, 3 sin fila).
  Se descartó «4 incidentes»: choca con «Además reconoce aglomeraciones…» de la misma sección.
- **Revisado y se deja igual:** cuatro pestañas de incidentes (fila «Incidentes de
  comportamiento»); fig1 100 % local; fig3 tres roles; FAQ de zonas y alerta de detección; el
  `featureList` del JSON-LD (las ocho filas siguen en el README).
- **Hoja de ruta, ítems 4, 5, 10 y 15 «En espera de Benjamin»:** dependen de material del repo
  privado (capturas, Releases, ROADMAP interno, guías) que no está en «Qué hace». La v2.15.0
  existe, pero un enlace a Releases de un repo privado da 404 a un visitante. Pregunta en
  Pendiente de Benjamin.
- **`tools/loop.mjs` entiende «En espera de Benjamin: <motivo>»:** `--siguiente` salta esos ítems
  y la guarda 2 no los cuenta como pendientes; la guarda 3 exige el motivo. Dos casos en
  `tools/loop.test.mjs` (fallan sin el cambio). Antes, la Routine habría tomado el ítem 4 en su
  próxima EXPANSIÓN.
- **Hoja repuesta** a 9 pendientes con cuatro ítems de Accesibilidad medidos hoy en Chromium
  (16 contraste de todo el texto, 17 reflujo y espaciado, 18 sin JavaScript, 19 teclado).
- **Bitácora rotada** (guarda 8: 13 entradas): las iteraciones 1 a 7 pasan a
  `BITACORA_ARCHIVO.md`; sale de Calidad el pendiente que lo pedía.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde (test 34/34).
- PR: #12
- **Siguiente:** iteración 14, EXPANSIÓN: contraste de todo el texto (ítem 16, Accesibilidad;
  los ítems 1 y 2 están en loop5, 11 es del mismo eje).

### 2026-12-22 · Iteración 14 · EXPANSION · Accesibilidad

- **Contraste de todo el texto en pantalla** (hoja de ruta, ítem 16; el 1 y el 2 están en loop5,
  el 11 es del mismo eje pero el 16 trae una falla medida): `textosBajoContraste()` del smoke
  recorre cada texto visible de `#contenido`, suma la opacidad de los ancestros, lo mezcla con el
  primer fondo opaco y exige 4,5:1 (3:1 si es grande, WCAG 1.4.3). Salta lo que está en
  `aria-hidden` y lo que tiene una imagen o un degradé detrás (escenas, botones), que ya miden
  `fondoP95` y el paso del titular. Dos pasos: escritorio en español (antes de cambiar de idioma)
  y celular en inglés, después de `recorrer()`, que baja la página dentro del navegador cuadro a
  cuadro para revelar las secciones y vuelve a donde estaba.
- **Arreglo:** «Simulación ilustrativa» (`.incidents__note`, 10 px) pasa de opacidad .45 (4,12:1)
  a .55. Era el único texto bajo el mínimo; en el celular la nota no se muestra.
- **Prueba:** sin el arreglo, el paso falla con «Simulación ilustrativa» 4.12:1 a 10 px.
  El smoke pasa de 22 a 24 s (la primera versión, que bajaba con un `evaluate` por pantalla,
  tardaba 50 s).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 15, CALIDAD: el primer pendiente de «Calidad: pendientes» (la cabecera
  que se oculta con el selector de idioma, issue #9) salvo que lo cubra loop5; si no, el siguiente.

### 2026-12-22 · Iteración 15 · CALIDAD · Fidelidad

- **Pendientes de Calidad saltados con motivo:** el 1.º (la cabecera oculta se lleva el selector
  de idioma, issue #9) y el «separador de miles» ya los trae la rama varada
  `claude/loop5-2026-12-11` (iteraciones 3 y 5 de esa rama); rehacerlos aquí chocaría al fusionar.
  El 2.º (`i18n-pending` de 3 s) queda: es la red que evita una página en blanco si `i18n.js` no
  carga, y el destello sólo ocurre en una conexión de más de 3 s.
- **«Hoy» con regla** (3.er pendiente): `--now` de la línea de tiempo lo escribe ahora
  `producto.mjs --aplicar`: las etapas se reparten el riel por partes iguales en el orden del HTML
  y «Hoy» cae en la primera que no está completa, en la proporción de sus objetivos (100 % si
  están todas). Hoy: Plataforma 9/9 y Estabilidad 7/8 → (1 + 7/8) / 4 = 47 % (antes 58 %, a mano,
  pasada la mitad de «Más cámaras por equipo»). `--check` lo compara como las demás cifras.
- **Prueba:** el caso de desvíos de `tools/producto.test.mjs` espera «✗ hoy --now … medido 44»
  con el producto de mentira (Fase 0 en 6/8) y `--now: 44%` después de `--aplicar`; sin la regla
  falla. Directiva, README e `index.html` ya no dicen que `--now` va a mano.
- **Hallazgo para la próxima FIDELIDAD:** «Modo de demostración y guía en inglés» (`stage4.i2`,
  marcado hecho en «Llegar a más lugares») nombra el modo demo que el PR #3 quitó a propósito;
  los ítems de las etapas no están en `docs/afirmaciones.json`.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Siguiente:** iteración 16, EXPANSIÓN: reflujo a 320 px y texto espaciado (ítem 17).

### 2026-12-22 · Iteración 16 · EXPANSION · Accesibilidad

- **Reflujo a 320 px y texto espaciado** (hoja de ruta, ítem 17; WCAG 1.4.10 y 1.4.12): escenario
  nuevo del smoke, celular de 320×640 en español con menos movimiento. Dos pasos: la página
  recorrida entera no desborda; y con los valores de 1.4.12 inyectados (interlineado 1,5, párrafos
  2 em, letras 0,12 em, palabras 0,16 em) sigue sin desbordar y ningún texto se corta.
  `textosCortados()` busca elementos con texto propio que no caben y lo recortan (overflow
  hidden/clip o «…»); no cuenta lo plegado a propósito (alto o ancho 0, como las pestañas de
  incidentes cerradas) ni `.sr-only`.
- **Medido antes, en es y en en, a 320 y 1280 px:** nada cortado ni desbordado; la página ya
  cumplía. Lo nuevo es la guarda.
- **Prueba:** sobre una copia con `.hero__lede` en una línea con «…» y un pie de 380 px a 320,
  los dos pasos fallan («desborda 60 px» y «Brunell convierte las cámara» 1851×26 en 292×26).
  El smoke pasa de 24 a 29 s.
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #12
- **Hoja repuesta** (guarda 2: quedaban 7) con el 20 (ítems de las etapas con fuente) y el 21
  (pausar la cinta y las escenas, WCAG 2.2.2), los dos con evidencia medida: 9 pendientes. No se
  llega a 12 porque no hay más con evidencia; medido y ya en regla: orden de encabezados, foco
  visible, `lang` de ES/EN, escenas que paran fuera de pantalla, cinta quieta con menos
  movimiento.
- **Revisión independiente de las iteraciones 12 a 16** (un subagente revisor con la vara de
  `engineering-code-review`, sin mis conclusiones): 1 bloquea, 2 importantes y 5 menores; todos
  arreglados aquí.
  - **Bloquea, fig2:** «5 tipos de reporte» (iteración 13) era falso: el producto ofrece 10
    (`_GENERADORES_DE_REPORTE` de `src/web/routes/reports.py`: nueve más `custom`); la fila
    «Reportes» nombra cinco, pero no da la cifra. Ahora fig2 es «2 idiomas en la app, se cambia
    sin recargar» (fila «Bilingüe»: «UI en español e inglés, sin recargar»), una cifra que la
    fila sí dice. Lección: una cifra necesita una fila que la dé, no una que enumere.
  - **Importante, contraste:** `textosBajoContraste` saltaba todo texto con un degradé en algún
    ancestro (157 de 187 a 1280 px). Ahora compone las capas de fondo hasta una opaca y mide el
    peor color de cada degradé; salta sólo imágenes y el texto pintado con degradé. Mide 168
    textos en escritorio y 185 en el celular, 0 saltados. Encontró las etiquetas de los KPI de la
    maqueta (blanco al 92 % sobre `--brand-btn`, 4,19:1): opacidad 1.
  - **Importante, regla de elección:** las iteraciones 14 y 16 saltaron los ítems 1 y 2 porque
    están en loop5, pero la herramienta no lo sabía y la Routine los habría rehecho. Ahora son
    «En espera de Benjamin» con ese motivo, y la rama varada es una pregunta en Pendiente de
    Benjamin. Para no bajar de 8 pendientes, la 404 sin JavaScript en rutas profundas pasa de
    Calidad a la hoja (ítem 22).
  - **Menores:** `textosCortados` mira también el recorte de los ancestros (un pie de 60 px con
    `overflow: hidden` ahora falla); `--now` falla si una etapa no tiene fase en el JSON en vez de
    cambiar el divisor; la guarda Open Graph comprueba que el tipo calce con la extensión, ignora
    `?v=` y falla con metas repetidas, con casos nuevos (twitter ≠ og, medida en la meta, > 300 KB,
    `?v=2`); fuera `og:locale:alternate` (sin JS no hay inglés en esa URL); líneas viejas de
    MEJORAS.md al día. Queda como regla documentada que «Hoy» mira la primera etapa sin
    completar aunque la Fase 1 también esté en curso.
- **Siguiente:** iteración 17, FIDELIDAD: los ítems de las etapas de `#roadmap` contra el producto
  («Modo de demostración y guía en inglés», marcado hecho, nombra lo que el PR #3 quitó).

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
- PR: #21
- **Siguiente:** iteración 26, EXPANSIÓN: primer pendiente de la hoja de otro eje.

### 2026-12-23 · Iteración 26 · EXPANSION · Accesibilidad

- **Dos escenarios nuevos** (escritorio es y celular en): `Tab` recorre la página entera y cada control
  tiene que recibir el foco en orden, a la vista, sin nada encima y con su anillo completo; al final el
  foco sale de la página (sin trampas). Después sigue cada enlace interno y mira que el título de la
  sección quede bajo la cabecera.
- **Encontró dos cortes:** en el celular, las pestañas de incidentes y del panel recortaban el anillo por
  arriba y por abajo; en escritorio, un control al borde inferior lo dejaba fuera de la pantalla.
  Arreglados con 6 px de aire en las dos cintas y `scroll-padding` abajo.
- Skill de turno: `broken-links` (cada enlace interno se sigue y se mira dónde deja la pantalla).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #22
- **Siguiente:** iteración 27, CALIDAD: primer pendiente de la lista.

### 2026-12-23 · Iteración 27 · CALIDAD · Calidad

- **Miles:** «1741» pasa a «1.741» en español y «1,741» en inglés, en el contador y en «Más de 1.740».
  `runCounter` lo escribe según el idioma y lo rehace al cambiarlo; `producto.mjs --aplicar` y `--check`
  usan el mismo formato.
- **Impresión:** quien imprimía sin haber bajado sacaba «0 %» y «0» en las cifras. `beforeprint` las pone
  en su valor.
- **Pruebas:** el smoke cambia de idioma y mira el separador, e imprime sin bajar; las dos fallan sin el
  cambio.
- Skill de turno: `on-page-seo` (encabezados, título y descripción revisados: sin saltos de nivel ni nada que corregir).
- Validado: `bash tools/verificar.sh --en-curso` → Todo en verde.
- PR: #23
- **Siguiente:** iteración 28, EXPANSIÓN: primer pendiente de la hoja de otro eje.

### 2026-12-23 · Iteración 28 · EXPANSION · Rendimiento y privacidad

- **Intro corta:** de 2,1 a 0,9 s, y el titular ya está en su sitio cuando sube la cortina, en vez de
  empezar a moverse después. LCP de 4048 y 3952 ms a menos de 200; el titular queda a la vista a los
  1,5 s (antes 2,8). CLS 0.
- **Sin destello:** la intro se decide en el script del `<head>`; antes se veía un cuadro de la página y
  recién después la cubría. La cortina la corre el CSS, así que se retira aunque `main.js` no llegue.
- **Prueba:** el smoke mide LCP, CLS y cuándo la cortina deja ver el titular (el LCP no mira si algo lo
  tapa), en escritorio y celular, y carga sin `main.js`. Los cuatro pasos fallan con lo de antes.
- Skill de turno: `ux-copy` (la intro decía «nodo», que un visitante no conoce: ahora «Encendiendo el equipo»).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #24
- **Siguiente:** iteración 29, FIDELIDAD: diff del producto desde 3423da07449c.

### 2026-12-23 · Iteración 29 · FIDELIDAD · Fidelidad

- **Once vistas:** la app sumó «Zonas» (fotos y video por zona) y la página decía diez, «todas en vivo»,
  que no vale para reportes ni administración. Ahora: «11 vistas en una sola app», con «Zonas».
- **El clip:** el paso 3 lo prometía también para un altercado, y `clip_recorder.py` sólo graba los
  incidentes de merodeo, movimiento súbito, posible caída y detección. Corregido en es y en.
- **Regla nueva:** `--medir` guarda las pestañas de la app y `--check` compara la lista y el número.
- **Más frases con fuente:** 19 claves nuevas en `docs/afirmaciones.json` (portada, pasos, panel,
  reportes y privacidad), todas con su fila.
- **Diff del producto** 686deb06156c..3423da07449c: `SEC-260`, nada que cambie una frase.
- Skill de turno: `accessibility-engineering` (las píldoras que parecen botones y no lo son: anotadas en Calidad).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #25
- **Siguiente:** iteración 30, EXPANSIÓN: primer pendiente de la hoja de otro eje.

### 2026-12-23 · Iteración 30 · EXPANSION · Accesibilidad

- **«Pausar animaciones»** en la portada y en el pie, en es y en (WCAG 2.2.2): detiene la cinta y los demás
  bucles del CSS, las escenas, el reloj y el pase automático de incidentes y del panel. Se recuerda en
  `localStorage` y no aparece con «reducir movimiento» ni sin JavaScript.
- **En el celular** toma el lugar de «Procesado local · sin nube», que la portada ya dice arriba.
- **Pruebas:** el smoke compara las escenas, los bucles y el reloj antes y después de pausar, al volver a
  entrar y al reanudar; `check.mjs` exige `var(--mov)` en toda animación `infinite`.
- Skill de turno: `make-interfaces-feel-better` (44 px de alto, transición sólo del color y el triángulo corrido 1 px a ojo).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #26
- **Siguiente:** iteración 31, CALIDAD: primer pendiente de la lista.

### 2026-12-23 · Iteración 31 · CALIDAD · Calidad

- `loop --huerfanas`: ramas `loop/*` de origin que nunca tuvieron PR (hoy, 0 de 9).
- `producto --diff`: README y ROADMAP del producto desde la última FIDELIDAD. El punto de partida es
  `revisado_hasta` en `docs/afirmaciones.json`: el `commit_dev` de antes se refrescaba en cada
  iteración y se habría saltado lo que cambió entre dos FIDELIDAD. `--marcar` la cierra.
- `smoke --capturas <dir>`: la página entera en tres PNG (escritorio, celular, inglés).
- Skill de turno: `controles-tapados` (la sonda, con la intro ya ida, no encontró ningún control tapado en 1440, 768, 390 ni 320 px).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #27
- **Siguiente:** 32 EXPANSIÓN, primer pendiente de la Hoja.

### 2026-12-23 · Iteración 32 · EXPANSION · Rendimiento y privacidad

- **`style-src 'self'`**, sin `unsafe-inline`: los 30 `style="--p: …"` pasaron a `data-var`, que `main.js`
  aplica por CSSOM, también en las barras que dibuja.
- **Sin JavaScript** las barras y «Hoy» se ocultan: el texto de al lado da la cifra.
- **Pruebas:** `check.mjs` falla con `unsafe-inline` en `style-src*` o con un atributo `style=`; el smoke
  mide que cada barra tenga el ancho de su dato.
- Skill de turno: `schema-markup` (el FAQPage de la hoja no rinde desde mayo; el ítem 29 pasa a completar la ficha que ya existe).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #28
- **Siguiente:** 33 FIDELIDAD, con `producto --diff`.

### 2026-12-23 · Iteración 33 · FIDELIDAD · Fidelidad

- `producto --diff`: sin cambios en README ni ROADMAP desde la iteración 29. Se leyeron las frases en
  absoluto («ninguna», «solo», «nunca») contra el código de origin/dev y cuatro decían de más:
- **`faq3.a` y `privacy.check2`:** el correo de incidentes, que cada usuario activa, adjunta la foto con las
  demás personas tapadas (`src/core/incident_email.py`). Se dice, y «de fábrica» en la lista.
- **`manifesto.text`:** «te habla solo cuando de verdad importa» contradecía a `faq10.a` (de entrada avisa
  de cada detección). Ahora «te avisa cuando algo importa».
- **`tab3.desc`:** `evaluar_caida` mira que alguien de pie quede tendido, no que no se levante.
- **`rtype.6d`:** «en una sola página» no tiene respaldo; ahora «de un vistazo».
- `hero.lede` («ninguna imagen viaja a la nube») se queda: el producto no usa nube y `privacy.lede` acota.
- Skill de turno: `brand-voice` (el perfil de la página es frase corta y mecanismo antes que adjetivo; «solo cuando de verdad importa» era justo lo contrario).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #29
- **Siguiente:** 34 EXPANSIÓN, primer pendiente de la Hoja.

### 2026-12-23 · Iteración 34 · EXPANSION · Accesibilidad

- **Hasta 900 px de ancho** la marca, ES/EN, las pestañas del panel y los enlaces del pie miden 44 px o más
  (WCAG 2.5.5). La píldora del idioma pierde su aire interior y la cabecera no crece. También en el 404.
- `docs/linea_base.json`: `controles_bajo_44px` baja de 14 a 0, y el smoke exige 44 en el celular (320 y 768
  px medidos aparte: ninguno corto). En escritorio sigue en 24.
- **Hallazgo:** en 320×640 la portada no cabe; pasa al primer lugar de Calidad.
- Skill de turno: `accessibility` (tamaño del objetivo, foco y nombre de cada control; lo que quedaba corto era sólo el tamaño).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #30
- **Siguiente:** 35 CALIDAD: la portada en teléfonos bajos.

### 2026-12-23 · Iteración 35 · CALIDAD · Calidad

- **La portada crece** en vez de meterse bajo la cabecera y el rótulo de la cámara. Pasaba en iPhone SE,
  360×640 y también en un portátil de 640 px de alto. En teléfonos bajos el rótulo se esconde.
- **«Now they get it.»** ya no sale con la «g» cortada: el recorte era de una animación que ya no existe.
- **Prueba:** paso nuevo del smoke en seis tamaños y dos idiomas; con el CSS anterior fallan cinco.
- **Línea base** fijada con `--forzar`: 14 controles chicos pasan a 0 (la 34 no alcanzó a escribirlo); los
  bytes suben 2 % por lo sumado entre la 22 y la 34.
- Skill de turno: `frontend-design` (mirar la portada como lo primero que se ve, en cada tamaño: así apareció que en 1280×640 también chocaba).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #31
- **Siguiente:** 36 EXPANSIÓN, primer pendiente de la Hoja.

### 2026-12-23 · Iteración 36 · EXPANSION · Contenido

- **Bajo las pestañas** se lee qué es el incidente elegido, en los dos idiomas; hasta ahora sólo en escritorio.
  Es además la descripción de la escena para el lector de pantalla (`aria-describedby`).
- **Error corregido:** el pase automático usaba `scrollIntoView`, y si las pestañas ya habían quedado arriba
  se llevaba la página de vuelta mientras alguien miraba la escena. Ahora se desplaza sólo la fila.
- **Prueba:** el smoke elige tres incidentes y comprueba texto, pestaña entera y que la página no se mueva.
- Skill de turno: `click-path-audit` (seguir lo que hace cada pestaña mostró que `scrollIntoView` también movía la página).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #32
- **Siguiente:** 37 FIDELIDAD, con `producto --diff`.

### 2026-12-23 · Iteración 37 · FIDELIDAD · Fidelidad

- `producto --diff`: sin cambios desde la iteración 33. Se revisó «En el horizonte», que ninguna guarda miraba,
  contra el backlog de origin/dev (`docs/PRODUCT_LOOP.md` y la tabla de mercado del plan).
- **«Búsqueda con tus propias palabras» ya existe** (`MARKET-1`, `src/web/routes/search.py`, cuadro en la
  vista Seguimiento). Salió del horizonte y la tarjeta «Cuánto se queda cada uno» la dice, con su ejemplo.
- Siguen abiertos y se quedan: patentes (`MARKET-5`), video más fluido (`MARKET-26`), sonido (`MARKET-9`),
  fuego y humo (`MARKET-63`) y color de vehículos (`MARKET-59`): les falta calibrar con casos reales.
- **Guarda nueva:** `--medir` anota si cada ítem sigue abierto y `--check` falla cuando uno cierra.
- Skill de turno: `content-translation` (se adapta el ejemplo, no se traduce palabra por palabra: «person in a red jacket», con las comillas de cada idioma).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #33
- **Siguiente:** 38 EXPANSIÓN, primer pendiente de la Hoja.

### 2026-12-23 · Iteración 38 · EXPANSION · Descubribilidad

- **Las ocho preguntas tienen ancla** (`#pregunta-internet`, `#pregunta-imagenes`…): quien recibe el enlace
  llega con esa pregunta abierta y a la vista, también sin JavaScript.
- **La dirección sigue a la pregunta que se abre**, para copiarla, y se limpia al cerrarla.
- **Prueba:** el smoke entra por `#pregunta-imagenes` con y sin JavaScript, y abre y cierra otra.
- Skill de turno: `accessibility-engineering` (HTML nativo antes que ARIA: el ancla en la respuesta hace que el navegador abra el `<details>` por su cuenta).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #34
- **Siguiente:** 39 CALIDAD, primer pendiente de la lista.

### 2026-12-23 · Iteración 39 · CALIDAD · Calidad

- **Si `main.js` no llega o se corta a medias, la página se muestra entera.** Antes, los textos que
  aparecen al bajar quedaban invisibles para siempre. El script del `<head>` mira al terminar la carga si
  `main.js` llegó al final (`data-listo`) y, si no, la deja como sin JavaScript, con `lang` correcto.
- **La ficha para buscadores cita sus fuentes:** cada línea de `featureList` nombra su fila de «Qué hace»
  en `docs/afirmaciones.json` (`ficha`) y `producto.mjs --check` falla si falta, sobra o la fila cae.
- **Prueba:** el escenario «sin JavaScript» corre ahora también sin `main.js` y con `main.js` cortado; y
  la prueba de `producto` cambia una línea de la ficha.
- `tools/publicado.mjs` sigue primero en la lista y no se toma: Pages todavía no está activo.
- Skill de turno: `design-critique` (el estado de falla también es un diseño: sin `main.js` la jerarquía queda la misma, sin huecos).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #35
- **Siguiente:** 40 EXPANSIÓN.

### 2026-12-23 · Iteración 40 · EXPANSION · Accesibilidad

- **Con el alto contraste de Windows ya se distingue todo.** La pestaña y el idioma elegidos usan el color
  de selección del sistema; los botones, un borde; las barras, su marco y cuánto llevan; la etapa hecha,
  su punto lleno. Antes nada de eso se veía, porque iba sólo en el fondo.
- **El titular se lee entero:** el sistema pone una placa tras cada línea y una tapaba los rabos de la
  anterior. Sin escena detrás, tampoco la necesita.
- **Prueba:** escenario nuevo con `forcedColors: 'active'`; con el CSS anterior falla en todo lo de arriba.
- Skill de turno: `broken-links` (revisó anclas y rutas citadas también en los `.md` del repo).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #36
- **Siguiente:** 41 FIDELIDAD.

### 2026-12-23 · Iteración 41 · FIDELIDAD · Fidelidad

- `producto --diff`: sin cambios en README ni ROADMAP desde la 37. Se contrastó con el código cada texto
  largo de la página: búsqueda con palabras y color (`search.py`), 24 h/7/30 días del mapa de calor, pico y
  promedio de ocupación, turnos, enlaces que vencen y se anulan. Todo está.
- **Se quita «En minutos ves todo tu recinto»** (es y en): ningún documento del producto mide cuánto toma
  instalarlo, y «Instalación en un solo paso» sigue sin hacer en la propia hoja de ruta.
- **Guarda nueva:** `no_se_promete` en `docs/afirmaciones.json` lista plazos, garantías y sellos sin
  respaldo; `producto --check` falla si uno aparece en cualquiera de los dos idiomas.
- «En el horizonte» sigue bien: patentes, sonido, fuego y color están a medio hacer (falta calibrarlos).
- Skill de turno: `on-page-seo` (revisó título, descripción y jerarquía de encabezados: sin saltos de nivel).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #37
- **Siguiente:** 42 EXPANSIÓN.

### 2026-12-23 · Iteración 42 · EXPANSION · Descubribilidad

- **El JSON-LD gana `url` e `image`**, los mismos de la tarjeta para compartir.
- **Sin `operatingSystem`:** el README del producto habla de Docker o Python, no de sistemas operativos, y la
  página no lo inventa.
- **Guarda:** `check` falla si la ficha y las metas difieren en dirección, imagen o descripción. Cuando
  Benjamin elija el dominio, el cambio no puede quedar a medias. Prueba en `check.test.mjs`.
- Skill de turno: `plain-language` (los nombres de `featureList` ya son los del README; se dejan los términos técnicos porque ahí se buscan).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #38
- **Siguiente:** 43 CALIDAD.

### 2026-12-23 · Iteración 43 · CALIDAD · Calidad

- **Quien pide menos movimiento ya no cruza pantallas vacías.** El manifiesto y los tres pasos dejan de
  quedar fijados al scroll: se leen enteros y seguidos, con el monitor en su estado final. En el celular la
  sección baja de unas cuatro pantallas a menos de dos.
- **Monitor en el celular:** la fecha de cada cámara baja al pie y ya no pisa su nombre.
- **Papel:** las barras de etapa se imprimen con lo que llevan. «Hoy» no se imprime: el estado de cada etapa
  ya lo dice su etiqueta.
- **Maqueta:** el reporte dice «último mes», que no envejece, en vez de «septiembre».
- Routine comparada con `docs/ROUTINE.md`: sigue apagada y con el prompt viejo, ya anotado para Benjamin.
- **Prueba:** un paso nuevo del smoke para los tres pasos y otro control en la impresión.
- Skill de turno: `accessibility` (menos movimiento no es la misma página congelada: el contenido que dependía del scroll se muestra entero).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #39
- **Siguiente:** 44 EXPANSIÓN.

### 2026-12-23 · Iteración 44 · EXPANSION · Conversión

- **«Solicitar una demo» abre un correo con el mensaje listo**, en español o en inglés según la página: sólo
  falta completar qué lugar es, cuántas cámaras hay y cuándo conversar. Sin JavaScript sale en español.
- El destinatario sigue vacío a la espera de Benjamin (issue #6): el mensaje no lo toca.
- **Prueba:** el smoke compara asunto y mensaje en los dos idiomas, que el texto de `index.html` sea el de
  `i18n.js` y que el enlace no pase de 1800 caracteres.
- Skill de turno: `make-interfaces-feel-better` (quitar trabajo a quien toca el botón vale más que otro efecto).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #40
- **Siguiente:** 45 FIDELIDAD.

### 2026-12-23 · Iteración 45 · FIDELIDAD · Fidelidad

- `producto --diff`: sin cambios en README ni ROADMAP desde la 41.
- **Cierra el pendiente «`codigo` prueba que el archivo existe, no que diga lo que la frase afirma».** Cada ruta
  citada lleva ahora sus señas en `docs/afirmaciones.json` (24 h, 7 y 30 días en el mapa de calor;
  `revoked_at` en los enlaces; semanal, mensual, PDF y CSV en los reportes…). `--medir` las busca en
  `origin/dev` y `--check` falla con la que se pierda y dice qué frase releer. Las 13 rutas las cumplen.
- **Prueba:** el producto de mentira pierde `revoked_at` y la frase del enlace que se anula queda en rojo.
- Skill de turno: `controles-tapados` (misma idea que la sonda: medir lo que de verdad hay, no que el archivo o el botón existan).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #41
- **Siguiente:** 46 EXPANSIÓN.

### 2026-12-23 · Iteración 46 · EXPANSION · Rendimiento y privacidad

- **Quien lee en español ya no baja `i18n.js`:** una petición y 16 KB menos. En inglés, el script del `<head>`
  lo pide apenas se sabe el idioma; y si alguien cambia a inglés a media página, se baja en ese momento.
- **Si no llega, la página queda en español** y `lang` lo dice; tocar «EN» lo vuelve a intentar.
- El asunto y el mensaje del correo en español salen del propio HTML, sin copia en `i18n.js`.
- **Prueba:** el smoke mira que en español no se pida, y un escenario nuevo corta `i18n.js` y lo repone. La
  línea base baja a lo medido.
- Skill de turno: `schema-markup` (la ficha sigue en español con `inLanguage` de los dos: el cambio no la toca).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #42
- **Siguiente:** 47 CALIDAD.

### 2026-12-23 · Iteración 47 · CALIDAD · Calidad

- **Las 11 vistas y las formas de reporte son listas, no píldoras.** Parecían botones y no hacían nada; ahora se
  leen como una enumeración, y un lector de pantalla anuncia cuántas hay.
- **El contraste del titular se mide con la escena en marcha,** en cinco momentos y con el peor de ellos, en
  escritorio y celular. Antes sólo se medía con la escena quieta.
- Cifras del producto al día: 1.753 de 1.955 (89 %).
- Routine: igual que en la 43. Se suman tres pendientes a la lista.
- **Prueba:** dos pasos nuevos del smoke.
- Skill de turno: `ux-copy` (las formas también son texto: un borde de píldora dice «tócame»).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #43
- **Siguiente:** 48 EXPANSIÓN.

### 2026-12-23 · Iteración 48 · EXPANSION · Accesibilidad

- **Quien agranda la letra en su navegador ahora la ve grande aquí.** Los tamaños de lectura pasan de `px` a
  `rem`; antes la página ignoraba esa preferencia. Los titulares, que ya son grandes, quedan igual.
- La cabecera, de alto fijo, crece hasta donde cabe para no cortarse.
- A tamaño normal nada cambia de medida.
- **Prueba:** dos escenarios nuevos (celular y escritorio, es y en) con la letra al doble: el texto crece, nada
  se corta, ningún botón se desborda. Con el CSS anterior fallan por no crecer.
- Skill de turno: `accessibility-engineering` (medido con el tamaño base al doble, no con zoom, que es lo que cambia quien pide letra grande).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #44
- **Siguiente:** 49 FIDELIDAD.

### 2026-12-23 · Iteración 49 · FIDELIDAD · Fidelidad

- `producto --diff`: 21 commits (seguridad, zonas y cámaras cifradas); nada que la página diga distinto.
- **«Altercado» pasa a «Posible altercado»**, que es como lo llama la app en los dos idiomas: es una señal para
  mirar, no una certeza. Cambian la pestaña, su descripción, el tercer paso, la escena y la ficha.
- **Guarda nueva:** 17 nombres que la página comparte con la app (incidentes, reportes, vistas) se comparan, en
  es y en, con `static/js/i18n.js` de `origin/dev` (`nombres` en `docs/afirmaciones.json`). Los que la página
  cambia a propósito («Mapa de calor» por «Calor») están anotados ahí.
- La app ya tiene 11 tipos de reporte y la página muestra 6, sin decir que son todos: va a la hoja de ruta.
- Skill de turno: `frontend-design` (el texto también es diseño: una cosa se llama igual en la página y en el producto).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #45
- **Siguiente:** 50 EXPANSIÓN.

### 2026-12-23 · Iteración 50 · EXPANSION · Contenido

- **Pregunta nueva, es y en:** avisa a otros programas (webhooks), publica para automatizaciones (MQTT) y recibe
  eventos de un control de acceso, un sensor o una alarma. Cada parte cita su archivo y sus señas. No nombra la
  central receptora (`FEAT-395`), que sigue abierta en el producto.
- **Corrige un cambio de idioma que se deshacía** (de la 46): tocar EN y enseguida ES, con el inglés todavía
  bajando, terminaba en inglés. Ahora manda el último toque.
- **Prueba:** el smoke retiene `i18n.js`, toca los dos botones y lo suelta.
- Skill de turno: `click-path-audit` (seguir cada toque hasta su estado final encontró el cambio de idioma que se deshacía).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #46
- **Siguiente:** 51 CALIDAD.

### 2026-12-23 · Iteración 51 · CALIDAD · Calidad

- **`tools/publicado.mjs` se saltó:** Pages sigue apagado. Se tomó el INP, que nadie medía.
- **Lo que apareció:** con la CPU ×4, tocar «Reportes» en la maqueta tardaba 224 ms. La traza mostró una escena
  dibujándose 1,6 s de cada 7 sin verse: el margen de 150 px la mantenía viva al salir de pantalla. Sin margen, la
  mediana de las vistas bajó de 185 a unos 150 ms.
- **Pruebas:** INP por debajo de 200 ms en siete toques, la mejor de tres vueltas; y ninguna escena dibuja con la
  página 60 px más abajo (con el margen viejo, falla).
- Skill de turno: `technical-seo` (su tope de INP, 200 ms, es el de la medición nueva; en laboratorio es una aproximación, no el dato de campo).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #47
- **Siguiente:** 52 EXPANSIÓN.

### 2026-12-23 · Iteración 52 · EXPANSION · Descubribilidad

- **Dos PNG desde `favicon.svg`:** 180 px para «Añadir a pantalla de inicio» del iPhone, a sangre porque iOS
  pinta de negro lo transparente, y 192 px (múltiplo de 48) para buscadores y Android. La pestaña sigue con el SVG.
- **Se generan solos:** `node tools/og.mjs --iconos`, con la letra del sitio.
- **Guarda:** `check` exige los dos con sus medidas; prueba en `check.test.mjs`. Sin manifiesto: la página no es
  una aplicación instalable.
- Skill de turno: `brand-voice` (la marca se saca de lo que ya existe, `favicon.svg`, sin dibujar otra).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #48
- **Siguiente:** 53 FIDELIDAD.

### 2026-12-23 · Iteración 53 · FIDELIDAD · Fidelidad

- **Producto sin commits nuevos** desde la 49 (`e1d7f97b6a23`): se releyeron los títulos, que nadie contrastaba.
- **«Cada imagen, analizada al instante» no era cierto:** Brunell salta cuadros si no hay movimiento, si el equipo
  va cargado o si nadie mira esa cámara (`motion_gate_enabled`, `frame_skip`, `viewer_idle_frame_skip`). Ahora
  dice «Entiende lo que pasa, en tiempo real», como el README.
- **Guarda:** `producto --check` pide para cada título la afirmación que lo respalda (`titulos`) y rechaza «cada
  imagen» y «every frame». Cierra el pendiente de Calidad sobre los títulos sin fuente.
- Skill de turno: `accessibility` (los niveles h2 y h3 de cada sección siguen en orden tras el cambio).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #49
- **Siguiente:** 54 EXPANSIÓN.

### 2026-12-23 · Iteración 54 · EXPANSION · Accesibilidad

- **El enlace de la sección a la vista lleva `aria-current`** y su raya queda puesta: en la cabecera, en el menú del
  celular y con colores forzados. En las secciones sin enlace no se marca ninguno.
- **El menú sigue el orden de la página:** Incidentes va antes que Dashboards, arriba y en el pie; antes la marca
  habría saltado hacia atrás.
- **Prueba:** el smoke recorre las cinco secciones y dos sin enlace, y exige el orden.
- Skill de turno: `design-critique` (su pregunta por la consistencia mostró que el menú no seguía el orden de la página).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #50
- **Siguiente:** 55 CALIDAD.

### 2026-12-23 · Iteración 55 · CALIDAD · Calidad

- **`tools/publicado.mjs` se saltó** (Pages apagado) y se tomó la lentitud de `node --test`.
- **La causa no era el producto falso de las pruebas:** `--medir` lanzaba dos git por cada ruta que citan las
  afirmaciones, unos 80 procesos. Ahora un solo `git cat-file --batch` las lee todas (`leerVarios`).
- **Medido:** `--medir` de 3,9 a 2,1 s, `producto.test.mjs` de 26 a 10 s, con el mismo resultado byte a byte.
- La medición de INP pasa de tres vueltas a dos: sigue valiendo la mejor y ahorra unos 5 s de smoke.
- Skill de turno: `broken-links` (su regla de leer cada destino una vez es la del cambio: un solo git para todas las rutas citadas).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #51
- **Siguiente:** 56 EXPANSIÓN.

### 2026-12-23 · Iteración 56 · EXPANSION · Contenido

- **Pregunta nueva, es y en,** junto a la de las imágenes: 30 días de fábrica, un tope de disco que borra primero lo
  más antiguo, y los dos ajustables.
- **Dice también lo que no hace:** la grabación continua viene apagada y se activa por cámara
  (`continuous_recording_enabled`). Quien compara con un grabador de siempre lo da por hecho.
- **Fuente vigilada:** la seña es `clip_retention_days: int = 30`; si el producto cambia el plazo, `--check` lo dice.
- Skill de turno: `on-page-seo` (la respuesta parte por el dato que se busca, los 30 días, en la primera frase).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #52
- **Siguiente:** 57 FIDELIDAD.

### 2026-12-23 · Iteración 57 · FIDELIDAD · Fidelidad

- **Producto sin commits nuevos** (`e1d7f97b6a23`): se leyó la página entera en pares, es y en, contra sí misma.
- **La portada se contradecía con las preguntas:** decía «ninguna imagen viaja a la nube», y «¿Dónde quedan
  guardadas las imágenes?» cuenta que el correo de un incidente lleva su foto si lo activas. Ahora la portada, la
  descripción y el JSON-LD dicen «sin que tú lo decidas», como la fila del README («por defecto»).
- **Imagen para compartir** regenerada con la frase nueva (`node tools/og.mjs`).
- **Guarda:** `no_se_promete` rechaza la frase absoluta en los dos idiomas.
- **Fuego y humo** siguen bien en «En el horizonte»: el producto los detecta, pero le falta calibrarlos con fuego real
  (`MARKET-63`, abierto).
- Skill de turno: `content-translation` (se leyeron las frases en pares, español e inglés, para ver si dicen lo mismo y si se contradicen entre sí).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #53
- **Siguiente:** 58 EXPANSIÓN.

### 2026-12-23 · Iteración 58 · EXPANSION · Rendimiento y privacidad

- **Calidad según el equipo:** si dibujar un cuadro cuesta más de 8 ms de media, las escenas bajan a 1× y, si no
  alcanza, a 15 cuadros por segundo. No vuelven a subir. (Lo que no se ve ya no se dibuja desde la 51.)
- **Medido con la CPU ×6:** la portada cuesta 6 ms por cuadro y «Cómo funciona», con cuatro
  cámaras, 8,4: es la única que pasa del tope y ahí baja.
  Con la CPU normal, 1 a 1,6 ms y no baja nada.
- **«Ahorro de datos» parte quieta,** con el botón de siempre para ponerla en marcha y recordarlo. La batería no se
  consulta: sólo Chromium la expone y sirve para seguir a la gente.
- **Prueba:** el smoke usa un reloj de mentira, porque el de una máquina compartida mide a los vecinos.
- Skill de turno: `accessibility-engineering` (el ahorro de datos usa el botón de pausa que ya existe, así la persona siempre puede cambiarlo).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #54
- **Siguiente:** 59 CALIDAD.

### 2026-12-23 · Iteración 59 · CALIDAD · Calidad

- **`tools/publicado.mjs` se saltó** (Pages apagado). Se midió cada texto a seis anchos en los dos idiomas.
- **El inglés no era el problema:** ningún texto suyo se sale. Lo que se cortaba, en los dos, eran las filas de la
  maqueta por debajo de 390 px: «312 entradas · 298 sali…». Ahora bajan de línea.
- **Guarda:** cuatro escenarios del smoke (320 y 1280 px, es y en) miran las cuatro vistas de la maqueta: nada
  cortado, nada fuera de su botón y ningún botón en dos líneas. Con el CSS anterior fallan los dos de 320.
- Tres pendientes nuevos de Calidad.
- Skill de turno: `make-interfaces-feel-better` (su regla del ajuste de línea (`text-wrap: pretty`) resuelve las filas de la maqueta).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #55
- **Siguiente:** 60 EXPANSIÓN.

### 2026-12-23 · Iteración 60 · EXPANSION · Contenido

- **Una prueba en vivo al final de «Cómo funciona»:** quien visita elige una zona y ve cuántas personas de la
  escena entran, salen y quedan dentro. Es lo que hace la fila «Zonas» del producto, sobre una escena de ejemplo
  que se rotula así.
- **Tres maneras:** arrastrar con el mouse, tocar con el dedo (arrastrar sigue siendo bajar por la página) o dos
  controles deslizantes, que son los que usan el teclado y el lector de pantalla.
- **Sin JavaScript** queda el texto y desaparecen la escena y los controles.
- **Prueba:** el smoke hace las tres en escritorio y celular, y espera que alguien entre y salga.
- Skill de turno: `controles-tapados` (los dos controles quedan libres de la barra flotante del celular: miden 44 px y hay margen debajo).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #56
- **Siguiente:** 61 FIDELIDAD.

### 2026-12-23 · Iteración 61 · FIDELIDAD · Fidelidad

- **Producto sin commits nuevos** (`e1d7f97b6a23`). Se contrastó lo que la página dibuja o marca, no sólo lo que
  dice: el JSON-LD, la maqueta y la zona nueva de la 60.
- **El JSON-LD decía «visor»** (la palabra del README) y la página «Usuario», que es la de la app. Ahora coinciden y
  `check` lo exige.
- **Confirmado sin cambios:** el enlace de un clip vence a los 60 minutos (`SHARE_EXPIRES_MINUTES`), las zonas de
  conteo miden entradas, salidas y ocupación (`src/ai/counter.py`), y los números de la maqueta cuadran entre sí.
- Skill de turno: `schema-markup` (su regla de que el marcado diga lo mismo que la página visible encontró el rol con otro nombre).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #57
- **Siguiente:** 62 EXPANSIÓN.

### 2026-12-23 · Iteración 62 · EXPANSION · Conversión

- **Dos invitaciones con el mismo botón de la portada:** tras los dashboards («Estos datos son de ejemplo. En una demo
  ves los de tus propias cámaras») y tras las preguntas («¿Tu pregunta no está aquí? La vemos juntos en una demo»).
- **Cada una responde a lo que se acaba de ver;** ninguna promete plazos ni precios.
- **Llevan a `#contacto`,** no a otro `mailto:`: el destinatario sigue pendiente de Benjamin (#6) y vive en un solo
  lugar.
- **Prueba:** el smoke toca los dos botones y espera llegar al contacto.
- Skill de turno: `plain-language` (cada línea dice qué gana quien pide la demo, en una frase corta y sin urgencia inventada).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #58
- **Siguiente:** 63 CALIDAD.

### 2026-12-23 · Iteración 63 · CALIDAD · Calidad

- **`tools/publicado.mjs` se saltó** (Pages apagado). Se tomaron los dos pendientes de lectores de pantalla.
- **Apareció un error:** al llegar con el teclado a una pestaña de incidentes o de la maqueta, el pase automático
  seguía y a los pocos segundos le quitaba la selección. Ahora se detiene al recibir el foco.
- **Lo que cambia solo no se anuncia:** el reloj, la cuenta de la portada y el estado de la escena están en
  `aria-hidden` y no hay ningún `aria-live`. Está bien así.
- **Guardas:** `check` exige un solo `h1` y ningún nivel saltado; el smoke espera un pase completo con el foco puesto.
- La invitación de las preguntas (62) ya no repite la línea que cierra la lista.
- Skill de turno: `accessibility` (WCAG 2.4.6, 1.3.1 y 3.2.1: títulos en orden y ningún cambio de contexto por tener el foco).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #59
- **Siguiente:** 64 EXPANSIÓN.

### 2026-12-23 · Iteración 64 · EXPANSION · Contenido

- **Pregunta nueva, es y en,** después de «¿Me avisa cada vez que detecta algo?»: tipos, cámaras, días y horas por
  persona.
- **Dice los dos límites:** vale para el correo y el navegador (así lo dice la app), y hay avisos que nadie puede
  silenciar (`INSILENCIABLES`).
- **Fuente:** `src/core/preferencias_aviso.py`, con sus señas.
- Skill de turno: `click-path-audit` (seguir el camino de un aviso hasta la persona mostró que el filtro vale para correo y navegador, no para la campana).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #60
- **Siguiente:** 65 FIDELIDAD.

### 2026-12-23 · Iteración 65 · FIDELIDAD · Fidelidad

- **Producto sin commits nuevos** (`e1d7f97b6a23`): se siguió cada canal de aviso hasta la persona que lo recibe.
- **La pregunta de la 64 dejaba algo afuera:** el correo y el navegador son por suscripción
  (`IncidentEmailSubscription`), y se leía como si llegaran solos. Ahora empieza por «Cada quien activa los suyos».
- **Más vigilancia:** esa pregunta y la de las imágenes citan `src/core/incident_email.py`; si el producto dejara de
  tapar a las demás personas (`redact_boxes`), `--check` pide releer la frase.
- **Confirmado:** las filas de la maqueta (programados, por turno, por correo) existen tal cual en la app.
- Skill de turno: `technical-seo` (su lista de rastreo no pide nada nuevo: sin robots.txt no hay restricciones, y la página tiene una sola URL).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #61
- **Siguiente:** 66 EXPANSIÓN.

### 2026-12-23 · Iteración 66 · EXPANSION · Idiomas

- **El límite de una página estática:** WhatsApp, Slack o LinkedIn no ejecutan JavaScript, y `?lang=en` les muestra
  siempre la tarjeta en español.
- **Solución: `en/`,** un enlace corto con título, descripción e imagen en inglés (`assets/og-en.jpg`) que salta a
  `?lang=en`. No se indexa. No reemplaza al prerender en inglés, que sigue esperando a Benjamin (ítem 1).
- **`og:locale:alternate`** en las dos.
- **Guardas:** `check` exige la página, su imagen propia y el salto; el smoke entra por `/en/`.
- Skill de turno: `ux-copy` (el texto del enlace dice qué abre, «Open Brunell in English», por si el salto no funciona).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #62
- **Siguiente:** 67 CALIDAD.

### 2026-12-23 · Iteración 67 · CALIDAD · Calidad

- **Impresión en los dos idiomas:** el smoke corre las mismas reglas de papel (blanco, contraste, nada plegado) en
  español y en inglés. Antes sólo en español.
- **Lo que apareció al mirar controles en el papel:** la demo de «dibuja tu zona» se imprimía con su campo y sus
  botones, y las invitaciones a la demo quedaban sin botón. Ya no se imprimen; el paso falla si vuelven.
- **La prueba en navegador dice cuánto tarda cada escenario.** Con seis a la vez en vez de cuatro bajaba de 54 a 45 s,
  pero el peor toque medía 216 ms por la carga de la propia prueba. Se quedó en cuatro.
- `tools/publicado.mjs` se saltó: Pages sigue apagado.
- Skill de turno: `accessibility-engineering` (el flujo manual: lo que un lector recibe por otro medio, aquí el papel, se revisa con las mismas reglas de contraste y contenido).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #63
- **Siguiente:** 68 EXPANSION: los reportes que faltan.

### 2026-12-23 · Iteración 68 · EXPANSION · Contenido

- **La sección de reportes mostraba seis tipos y el producto hace diez.** Se suman resumen de turno, salud del sitio,
  cruces de línea y recorrido de camiones, con el nombre que les da la app en cada idioma.
- **Lo que no se dice:** las falsas alarmas del reporte de salud, porque la app sólo las cuenta si los casos de alarma
  están encendidos, y vienen apagados.
- **Señas:** `producto.mjs` avisa si el producto quita alguno de los cuatro generadores.
- **Diseño:** en el escritorio el texto acompaña a la grilla al bajar; en el celular son una lista con líneas, más corta
  que diez tarjetas.
- Skill de turno: `design-critique` (al mirar las diez en pantalla aparecieron un hueco a la izquierda y una columna muy larga en el celular; los dos se corrigieron).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #64
- **Siguiente:** 69 FIDELIDAD.

### 2026-12-23 · Iteración 69 · FIDELIDAD · Fidelidad

- **Producto sin cambios** desde `e1d7f97b6a23`: no hay afirmaciones nuevas que revisar por ese lado.
- **Corrección a la 68:** decía que la app hace diez tipos de reporte; son once. El que no se muestra es «Sistema», que
  lista el perfil del equipo y sus ajustes: le sirve a quien instala. Queda escrito con su razón.
- **Por qué pasó y cómo no vuelve:** seis reportes se quedaron cortos sin que nada avisara. `producto.mjs --medir` lee ahora
  la lista de la app y `--check` falla si suma o quita uno, igual que ya hacía con las vistas.
- **Nombres:** los cuatro reportes nuevos se comparan con los de la app en los dos idiomas. Ya
  encontró uno: en inglés la app dice «Truck journeys» y la página decía «Truck route». Corregido.
- Skill de turno: `broken-links` (los destinos locales de `index.html`, `404.html` y `en/` existen, uno por uno; sólo el enlace absoluto de la 404 depende de estar publicada).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #65
- **Siguiente:** 70 EXPANSION: encontrar un momento sin mirar horas.

### 2026-12-23 · Iteración 70 · EXPANSION · Conversión

- **Con el celular acostado** la portada mostraba sólo el titular: el botón de la demo quedaba 170 px bajo el pliegue.
  Ahora titular, frase y botones caben en la primera pantalla.
- **Cómo:** en ventanas apaisadas de hasta 480 px de alto se van los marcos de cámara (son decorado) y el titular baja de
  tamaño. El texto es el mismo.
- **Guarda:** cuatro tamaños apaisados, de 640×360 a 932×430, en los dos idiomas: el botón entero a la vista, la cabecera
  sin tapar nada y la pausa sin caer sobre el botón.
- **Hoja de ruta:** dos ítems nuevos (más contraste y registro de accesos).
- Skill de turno: `on-page-seo` (se revisó que al achicar la portada el título principal, su texto y su orden quedaran iguales para quien busca).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #66
- **Siguiente:** 71 CALIDAD.

### 2026-12-23 · Iteración 71 · CALIDAD · Calidad

- **Cada archivo tiene su techo:** `check` falla si `index.html`, una hoja de estilos o un script pasa del 10 % sobre lo que
  pesa hoy, y dice cuál y cuánto. Antes sólo se miraba el total, y un archivo podía crecer a costa de otro.
- **Probado:** con 12 KB de más en `scene.js`, la prueba nombra ese archivo y ningún otro.
- **La voz también se comprueba:** `check` nombra la frase que trate de usted, vosee o exclame. Hoy no hay ninguna.
- `tools/publicado.mjs` se saltó: Pages sigue apagado.
- Skill de turno: `brand-voice` (se sacó la voz de los textos que ya están (tutea, frases cortas, sin exclamaciones) y quedó como regla que se comprueba).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #67
- **Siguiente:** 72 EXPANSION: ¿y si una cámara falla o la tapan?

### 2026-12-24 · Iteración 72 · EXPANSION · Contenido

- **Tarjeta nueva, «Encuentra el momento sin revisar horas de video»:** qué se escribe, los filtros de cámara y franja, y
  las apariciones de la más parecida a la menos. Antes era media frase dentro de «Seguimiento», que ahora sólo habla
  de permanencia y velocidad.
- **Respaldo:** `src/web/routes/search.py` y sus filtros en la app; tres señas nuevas avisan si el producto los quita.
- **Grilla:** Accesos y Compartir pasan a tarjeta simple y la fila queda llena; el smoke mide que no haya huecos.
- Cifras al día: 91 % y 1.807 cerrados.
- Skill de turno: `accessibility` (el resultado más parecido lo dice un texto y no sólo el borde de color).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #68
- **Siguiente:** 73 FIDELIDAD.

### 2026-12-24 · Iteración 73 · FIDELIDAD · Fidelidad

- **Producto:** 139 commits desde `e1d7f97b6a23`. Se releyeron las diecisiete frases cuyo código cambió; ninguna quedó
  falsa. Lo que sí hay son capacidades nuevas: grabar un clip a pedido, búsquedas guardadas y cámaras que graban en
  grupo. Van a la hoja de ruta con su evidencia.
- **`--diff` ahora dice qué releer:** nombra las frases respaldadas por un archivo que cambió. Antes mostraba sólo el
  README y el ROADMAP, que casi no se movieron.
- **La búsqueda nombra el botón** «Ver parecidos», igual que la app. `producto --check` compara esas citas en los dos
  idiomas (también «Mis avisos»).
- Hoja repuesta a doce.
- Skill de turno: `frontend-design` (su regla de que una acción conserve el mismo nombre en todo el recorrido llevó a citar el botón de la app).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #69
- **Siguiente:** 74 EXPANSION: las secciones de abajo no cuestan al cargar.

### 2026-12-24 · Iteración 74 · EXPANSION · Rendimiento y privacidad

- **La carga ya no espera a lo que no se ve:** seis secciones quedan con `content-visibility: auto` y `main.js` las
  completa de a una en los ratos libres. En un celular con la CPU ×6, hasta el primer pintado se gastan 320 ms menos de
  trabajo (1.296 → 976, mediana de cinco cargas).
- **Dejarlo puesto para siempre rompía los enlaces:** el de una pregunta caía 980 px más abajo. Por eso se completan
  solas, y todas de una vez si se entra con un enlace o se toca uno.
- **Prueba:** cada sección reserva un alto a menos de un 20 % del real, en celular y escritorio, y un enlace del pie llega
  a su sección aunque el navegador nunca quede libre.
- Skill de turno: `modern-web-guidance` (su guía de contenido aplazado exige reservar el alto y probar los enlaces; ahí apareció la falla). `click-path-audit` no calzó: no cambia ningún recorrido.
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #70
- **Siguiente:** 75 CALIDAD: partir el recorrido de «Pausar animaciones».

### 2026-12-24 · Iteración 75 · CALIDAD · Automatización y calidad

- **El smoke espera menos sin perder pasos:** los recorridos largos parten primero, el foco en las pestañas quedó en dos
  escenarios propios y corren hasta seis a la vez. De 57 a 59 s bajó a entre 53 y 56 (tres corridas, sin fallos).
- **Medir un toque va aparte:** el escenario del INP corre al final y sin compañía, así su cifra no depende de los demás.
- **Ocho a la vez no sirve:** ahorraba otros 5 s, pero una de tres corridas falló por esperas cortas. Quedó en seis.
- Skill de turno: `technical-seo` (sus topes de LCP, CLS e INP ya son pasos del smoke y el 404 ya va `noindex`; propuso sumar la búsqueda a la ficha para buscadores, y no se hizo porque el README del producto no tiene esa fila).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #71
- **Siguiente:** 76 EXPANSION: «¿Y si una cámara falla o la tapan?».

### 2026-12-24 · Iteración 76 · EXPANSION · Contenido

- **Pregunta nueva «¿Y si una cámara deja de funcionar?»:** avisa cuando se corta y cuando vuelve, y propone la causa. El
  desenfoque, la falla del infrarrojo y el desvío van con «si lo activas», porque vienen apagados.
- **El lente tapado no se promete:** el producto lo detecta, pero hoy sólo se lo dice a la central de alarma, no a los
  avisos de la persona. Quedó escrito en `docs/afirmaciones.json`.
- La hoja decía «la evidencia que no se borra», y no hay botón para eso: se cambió por el paquete para la autoridad.
- Skill de turno: `make-interfaces-feel-better` (las respuestas ahora cortan líneas con `text-wrap: pretty`, sin una palabra sola al final).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #72
- **Siguiente:** 77 FIDELIDAD: releer lo que cambió en el producto.

### 2026-12-24 · Iteración 77 · FIDELIDAD · Fidelidad

- **Producto:** sigue en `1672e116cfa8`, sin commits desde la 73. Se usó la vuelta para releer lo que ninguna guarda
  miraba: veinte frases citaban sólo una fila del README, no el código.
- **Todas resultaron ciertas,** y diecisiete citan ahora su código (los tres niveles de acceso, el cambio de idioma, el
  conteo, la alerta de detección, el correo apagado de fábrica). Si el producto cambia eso, `--diff` y `--check` lo dicen.
- **Guarda nueva:** una frase concreta sin código citado hace fallar `producto --check`. Tres que sólo presentan su
  sección lo declaran.
- Skill de turno: `accessibility-engineering` (axe-core 4.13 en celular y escritorio, en los dos idiomas y con todas las preguntas abiertas: cero violaciones; el contraste sobre degradados lo mide el smoke).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #73
- **Siguiente:** 78 EXPANSION: «Una copia en otro equipo».

### 2026-12-24 · Iteración 78 · EXPANSION · Descubribilidad

- **De cada sección a su pregunta:** Incidentes, la zona que se dibuja, Reportes y Privacidad enlazan a la respuesta que
  los amplía. El texto del enlace es la pregunta misma (la misma clave de `i18n.js`), así que no puede decir otra cosa.
- **Prueba:** en celular y en escritorio se toca cada enlace y la pregunta queda abierta, entera y bajo la cabecera.
- En papel no salen, porque ahí las respuestas ya van impresas.
- Skill de turno: `broken-links` (pide revisar los enlaces a un ancla que no existe: `check` ya lo hacía, y se sumó que el ancla abra la pregunta que el texto promete).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #74
- **Siguiente:** 79 CALIDAD: recorrido activo en Chromium.

### 2026-12-24 · Iteración 79 · CALIDAD · Accesibilidad y textos

- **QA activa:** la página entera en escritorio (inglés) y celular (español), sin desbordes ni huecos. `publicado.mjs`
  se salta: Pages sigue apagado.
- **El menú en español decía «Roadmap»** y la sección se llama «Hoja de ruta»: ahora se llaman igual. Salió de las
  excepciones de `check`, así que si vuelve a quedar igual que en inglés, falla.
- **Inglés más natural:** «unless you decide so» pasó a «unless you say so» en la portada, Privacidad y `/en/`.
- **Huérfanas:** 57 ramas `loop/*`, todas con su PR cerrado. **Routine:** no se encontró desde esta sesión; anotado.
- Skill de turno: `content-translation` (no mezclar idiomas y traducir el sentido, no palabra por palabra: de ahí salieron los dos cambios).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #75
- **Siguiente:** 80 EXPANSION: «Si la autoridad pide un video».

### 2026-12-24 · Iteración 80 · EXPANSION · Contenido

- **Pregunta nueva «¿Y si se rompe el equipo donde está Brunell?»:** copia cada hora los clips y las fotos de los
  incidentes a una carpeta de la red y comprueba cada copia. Dice que la carpeta se elige al instalar: sin ella no hay copia.
- **Se descartó «Si la autoridad pide un video»:** el paquete firmado sólo sale si el pedido nombra patentes, y la página
  muestra la lectura de patentes en el horizonte. Vuelve cuando la presente como hecha.
- Skill de turno: `on-page-seo` (la pregunta va con las palabras de quien busca y no con «respaldo 3-2-1», y la respuesta abre con lo que se quiere saber).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #76
- **Siguiente:** 81 FIDELIDAD: releer lo que cambió en el producto.

### 2026-12-24 · Iteración 81 · FIDELIDAD · Fidelidad

- **Producto:** sigue en `1672e116cfa8`. Se comparó lo que nadie miraba: los rótulos del panel de muestra contra los de la app.
- **Dieciocho rótulos más quedan vigilados** en los dos idiomas (pestañas del panel, contadores, roles, estados,
  «Exportar CSV», «Incidentes recientes»): coinciden todos, y si la app cambia uno, `producto --check` lo dice.
- **Distintos a propósito, sin guarda:** «Mapa de calor» y «Multicámara» en inglés, que la app abrevia. El enlace de
  la tarjeta Compartir vence en 60 minutos, que es el valor de fábrica (`DEFAULT_EXPIRES_MINUTES`).
- Skill de turno: `accessibility` (pide que lo mismo se llame igual en todas partes, WCAG 3.2.4: por eso se compararon los rótulos con la app).
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #77
- **Siguiente:** 82 EXPANSION: «Copiar el enlace de una respuesta».

### 2026-12-24 · Iteración 82 · EXPANSION · Conversión

- **Copiar el enlace de una respuesta:** al abrir una pregunta aparece el botón. Copia su dirección y lo avisa en el
  idioma visible, también para el lector de pantalla (`role="status"`).
- **Un solo botón que cambia de lugar,** no trece. Sin JavaScript, o si el navegador no deja copiar, no aparece; en papel tampoco.
- Skill de turno: `controles-tapados` (el botón nuevo no lo tapa nada en tres tamaños; encontró la cortina de entrada sobre el foco del teclado, que pasa a Calidad). `motion-foundations` no calzó: es para React.
- Validado: `bash tools/verificar.sh` → Todo en verde.
- PR: #78
- **Siguiente:** 83 CALIDAD: la cortina de entrada y el teclado.
