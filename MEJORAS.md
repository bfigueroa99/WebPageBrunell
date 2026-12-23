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
29. ~~**Ficha de datos estructurados al día**~~ hecho en #38 · Descubribilidad.
30. ~~**El correo de la demo ya viene escrito**~~ hecho en #40 · Conversión.
31. ~~**El inglés se baja sólo cuando hace falta**~~ hecho en #42 · Rendimiento y privacidad.
32. ~~**Texto al 200 %**~~ hecho en #44 · Accesibilidad.
33. ~~**¿Se conecta con otros sistemas?**~~ hecho en #46 · Contenido.
34. ~~**Ícono para el teléfono y los buscadores**~~ hecho en #48 · Descubribilidad.
35. ~~**La navegación dice dónde estás**~~ hecho en #50 · Accesibilidad.
36. ~~**¿Cuánto tiempo se guardan los videos?**~~ hecho en #52 · Contenido.
37. **Dibuja tu propia zona** · Contenido. En «Cómo funciona», una escena donde quien visita arrastra
    una zona y ve cuántas personas entran y salen. Con teclado y sin JavaScript queda la imagen fija.
    Evidencia: fila «Zonas» de «Qué hace».
38. ~~**Las escenas gastan sólo lo que se ve**~~ hecho en #54 · Rendimiento y privacidad.
39. **La demo a mano a mitad de camino** · Conversión. Tras los dashboards y tras las preguntas, el mismo
    botón de demo con una línea de contexto. Comprobar: smoke. Evidencia: en escritorio, entre la
    portada y el final sólo está el de la cabecera.
40. **¿Cada persona elige qué avisos recibe?** · Contenido. Pregunta nueva: por tipo, cámara, días y
    horas. Evidencia: `src/core/preferencias_aviso.py` (`MARKET-86`).
41. **La vista previa del enlace en inglés** · Idiomas. `og:locale:alternate` y una segunda imagen
    1200×630 en inglés para quien comparte `?lang=en`, hasta donde una página estática lo permita.
    Evidencia: `tools/og.mjs` sólo hace la española.
42. **Los reportes que faltan** · Contenido. La app ya hace resumen de turno, salud del sitio, cruces de línea
    y recorrido de camiones; la página muestra seis tipos y ninguno de esos. Evidencia:
    `reports.type.*` en `static/js/i18n.js` del producto.
43. **Encontrar un momento sin mirar horas** · Contenido. Una tarjeta para la búsqueda: por palabras, por
    parecido y por franja horaria. Evidencia: `src/web/routes/search.py` (`MARKET-1`, `MARKET-53`,
    `MARKET-89`); hoy es media frase en «Seguimiento».
44. **¿Y si una cámara falla o la tapan?** · Contenido. Pregunta nueva: avisa si se cae, si le tapan el lente
    o si la imagen se congela o se desenfoca, y propone la causa probable. Evidencia:
    `src/ai/salud_imagen.py` y `src/core/causa_camara.py`.
45. **La demo a la vista con el celular acostado** · Conversión. A 667×375 el botón de la portada queda bajo el
    pliegue. Comprobar: paso del smoke a esa medida, en los dos idiomas.
46. **La evidencia que no se borra** · Contenido. En «Comparte sin exponer» o en la pregunta de los videos: marcar
    un registro para conservarlo aunque venza el plazo. Evidencia: `legal-hold` en
    `src/web/routes/analytics.py` (`MARKET-33`).
47. **Las secciones de abajo no cuestan al cargar** · Rendimiento y privacidad. `content-visibility` en lo que está
    fuera de pantalla, sin saltos de scroll ni anclas corridas. Comprobar: CLS y anclas en el smoke.
48. **Una copia en otro equipo** · Contenido. Pregunta o ítem de Privacidad: respaldo de la evidencia a una carpeta
    de la red propia, nunca a una nube obligatoria. Evidencia: `backup_dest_path` en
    `src/core/config.py`.
49. **De cada sección a su pregunta** · Descubribilidad. Enlaces con texto propio desde incidentes, dashboards y
    capacidades a la respuesta que los amplía. Comprobar: `check` y un paso que abra la pregunta.
50. **Copiar el enlace de una respuesta** · Conversión. Un botón en cada pregunta abierta que copia su dirección,
    con aviso para lector de pantalla y en el idioma visible. Comprobar: smoke.

## Calidad: pendientes

Los toma la iteración CALIDAD (una de cada cuatro) y, si son **Alta**, cualquiera. En orden.

- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.
- Jerarquía de títulos: nadie exige un solo `h1` ni que los niveles no salten. Guarda en `check`.
- El estado de la escena de incidentes y el reloj del HUD: comprobar qué oye un lector de pantalla
  cuando cambian solos (`aria-live`, `aria-hidden`).
- Lo que se imprime en inglés: el smoke sólo revisa la impresión en español.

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
- «89 % del plan actual» (fue 87 y 85 %) es el % del backlog y baja mientras se siembran ítems (91 → 87 con 460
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
node tools/og.mjs --iconos              # regenera assets/icono-180.png e icono-192.png desde favicon.svg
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

Las iteraciones 1 a 50 están en `BITACORA_ARCHIVO.md`.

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
