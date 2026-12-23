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
   la vigencia de 7 días mira el JSON de dev. Si
   `node tools/producto.mjs --check` da 1, `node tools/producto.mjs --aplicar` entra también, sea
   cual sea el modo: las cifras se corrigen por evento, no por turno.
3. **Modo por `N mod 4`:**
   - **1 → FIDELIDAD.** Revisión narrativa contra el producto: `node tools/producto.mjs --diff`
     (README y ROADMAP de Brunell_Node desde la última FIDELIDAD; al terminar, `--diff --marcar`);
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
19. ~~**Recorrido con teclado**~~ hecho en #22 · Accesibilidad.
20. ~~**Ítems de las etapas con fuente**~~ hecho en #12 · Fidelidad.
21. ~~**Pausar lo que se mueve solo**~~ hecho en #26 · Accesibilidad.
22. ~~**La 404 sin JavaScript en rutas profundas**~~ hecho en #20 · Descubribilidad.
23. ~~**El titular pinta antes (LCP < 2,5 s)**~~ hecho en #24 · Rendimiento y privacidad.
24. ~~**CSP sin estilos en línea**~~ hecho en #28 · Rendimiento y privacidad.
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
29. **Ficha de datos estructurados al día** · Descubribilidad. El JSON-LD `SoftwareApplication` gana
    `url`, `image` y `operatingSystem` (sólo lo que esté en el README del producto) y una guarda que
    compare `description` con la meta. Sin `FAQPage`: Google dejó de mostrarlo el 2026-05-07.
    Evidencia: `schema-markup` de skillsf99.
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

- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.
- Alcance de las afirmaciones: fuera de `docs/afirmaciones.json` quedan las `faq*.q`, los títulos y el
  `featureList` del JSON-LD. Y `codigo` prueba que el archivo existe, no que diga lo que la frase afirma.
- `fondoP95` mide con la escena congelada (menos movimiento); con animación puede ser peor.
- Impresión: se pierden el relleno de las barras de etapa y «Hoy» de la línea de tiempo.
- Si `main.js` no llega (red cortada, error), la clase `js` deja ocultos los textos con
  `data-reveal`: la página tiene que mostrarse igual.
- Celular: la hora de cada cámara del monitor se pisa con su nombre («CAM 01 · ENTRANCE 16:47:49»), y
  la «g» de «Now they get it.» sale cortada por abajo.
- Maqueta del panel: «Actividad de zonas · septiembre» quedó vieja (la hoja dice diciembre).
- Menos movimiento: el manifiesto (230vh) y los tres pasos (320vh) siguen fijados al scroll y dejan
  pantallas vacías.
- Las 11 vistas y las formas de reporte parecen botones (píldora con borde) y no hacen nada: darles
  forma de etiqueta, o que las que están en la maqueta abran su pestaña.

## Pendiente de Benjamin

Lo que necesita a un humano. El loop no lo hace: lo anota acá y en su informe.

- Activar GitHub Pages (`has_pages:false`, el sitio responde 404): Settings → Pages → Deploy from
  a branch → `master` / (root).
- Destinatario del `mailto:` (index.html, `#contacto`, el enlace del botón «Solicitar una demo»).
- Dominio / URL canónica (provisional `https://bfigueroa99.github.io/WebPageBrunell/`).
- Quién dispara (`docs/ROUTINE.md`): la rotación de turnos-loops o la Routine propia (creada
  apagada; encenderla es consentir el merge automático), no las dos a la vez: la skill no reclama
  N. Al crearla, la Routine avisó que no guarda conectores MCP: la skill cae a `gh api`. Su
  prompt guardado difiere del archivo (comparado el 2026-12-23): todavía dice «PR contra `master`»,
  de antes de tu decisión de integrar en `dev`. Antes de encenderla, pégale el bloque de `docs/ROUTINE.md`.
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
node tools/producto.mjs --diff          # README y ROADMAP del producto desde la última FIDELIDAD (--marcar la cierra)
node tools/producto.mjs --aplicar       # corrige los literales de #roadmap e i18n.js
node tools/loop.mjs --siguiente         # N, modo, ítem y rama (0); 3 si N ya tiene PR; 4 REPOSO si ese PR espera a Benjamin
node tools/loop.mjs --frenar <k> --motivo "…"   # issue o PR que espera a Benjamin: etiqueta loop:necesita-humano
node tools/loop.mjs --huerfanas         # ramas loop/* que nunca tuvieron PR (1 si hay)
node tools/loop.mjs --check             # guardas de este archivo, docs/ROUTINE.md y docs/producto.json
node tools/smoke.mjs                    # la página en Chromium: escritorio, celular, menos movimiento, es-CL
node tools/smoke.mjs --solo impresión   # sólo los escenarios con ese texto en el título
node tools/smoke.mjs --capturas <dir>   # la página entera en tres PNG, para mirarla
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

Las iteraciones 1 a 24 están en `BITACORA_ARCHIVO.md`.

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
