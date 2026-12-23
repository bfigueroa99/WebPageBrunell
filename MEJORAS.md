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
25. ~~**Controles de 44 px en el celular**~~ hecho en #30 · Accesibilidad.
26. ~~**Qué significa cada incidente, en el celular**~~ hecho en #32 · Contenido.
27. ~~**Cada pregunta con su enlace**~~ hecho en #34 · Descubribilidad.
28. ~~**Colores forzados (alto contraste de Windows)**~~ hecho en #36 · Accesibilidad.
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
35. **La navegación dice dónde estás** · Accesibilidad. El enlace de la sección a la vista lleva
    `aria-current` y se distingue, en la cabecera y en el menú del celular. Comprobar: paso del
    smoke que recorre las cinco secciones. Evidencia: hoy ningún enlace cambia al bajar.
36. **¿Cuánto tiempo se guardan los videos?** · Contenido. Pregunta nueva: 30 días de fábrica y un tope
    de disco, los dos ajustables. Evidencia: `clip_retention_days` y `enforce_clip_disk_cap` en
    `src/core/config.py`.
37. **Dibuja tu propia zona** · Contenido. En «Cómo funciona», una escena donde quien visita arrastra
    una zona y ve cuántas personas entran y salen. Con teclado y sin JavaScript queda la imagen fija.
    Evidencia: fila «Zonas» de «Qué hace».
38. **Las escenas gastan sólo lo que se ve** · Rendimiento y privacidad. Medir el costo por cuadro en un
    teléfono lento (CPU ×6) y bajar resolución o cadencia si pasa de 8 ms; con «Ahorro de datos» o
    poca batería, una imagen quieta. Comprobar: medición en el smoke.
39. **La demo a mano a mitad de camino** · Conversión. Tras los dashboards y tras las preguntas, el mismo
    botón de demo con una línea de contexto. Comprobar: smoke. Evidencia: en escritorio, entre la
    portada y el final sólo está el de la cabecera.
40. **¿Cada persona elige qué avisos recibe?** · Contenido. Pregunta nueva: por tipo, cámara, días y
    horas. Evidencia: `src/core/preferencias_aviso.py` (`MARKET-86`).
41. **La vista previa del enlace en inglés** · Idiomas. `og:locale:alternate` y una segunda imagen
    1200×630 en inglés para quien comparte `?lang=en`, hasta donde una página estática lo permita.
    Evidencia: `tools/og.mjs` sólo hace la española.

## Calidad: pendientes

Los toma la iteración CALIDAD (una de cada cuatro) y, si son **Alta**, cualquiera. En orden.

- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.
- `fondoP95` mide con la escena congelada (menos movimiento); con animación puede ser peor.
- Impresión: se pierden el relleno de las barras de etapa y «Hoy» de la línea de tiempo.
- Celular: la hora de cada cámara del monitor se pisa con su nombre («CAM 01 · ENTRANCE 16:47:49»).
- Maqueta del panel: «Actividad de zonas · septiembre» quedó vieja (la hoja dice diciembre).
- Menos movimiento: el manifiesto (230vh) y los tres pasos (320vh) siguen fijados al scroll y dejan
  pantallas vacías.
- Las 11 vistas y las formas de reporte parecen botones (píldora con borde) y no hacen nada: darles
  forma de etiqueta, o que las que están en la maqueta abran su pestaña.
- Alcance de las afirmaciones: `codigo` prueba que el archivo existe, no que diga lo que la frase
  afirma; y los títulos de sección no citan fuente.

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
- Horizonte (iteración 37): la búsqueda con tus propias palabras ya existe (`MARKET-1`, cuadro «Buscar
  apariciones» en Seguimiento), así que salió de «En el horizonte» y la dice `track.text`. No tiene fila en
  «Qué hace» del README del producto. ¿La sumas ahí?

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

Las iteraciones 1 a 32 están en `BITACORA_ARCHIVO.md`.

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
