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
37. ~~**Dibuja tu propia zona**~~ hecho en #56 · Contenido.
38. ~~**Las escenas gastan sólo lo que se ve**~~ hecho en #54 · Rendimiento y privacidad.
39. ~~**La demo a mano a mitad de camino**~~ hecho en #58 · Conversión.
40. ~~**¿Cada persona elige qué avisos recibe?**~~ hecho en #60 · Contenido.
41. ~~**La vista previa del enlace en inglés**~~ hecho en #62 · Idiomas.
42. ~~**Los reportes que faltan**~~ hecho en #64 · Contenido.
43. ~~**Encontrar un momento sin mirar horas**~~ hecho en #68 · Contenido.
44. ~~**¿Y si una cámara falla o la tapan?**~~ hecho en #72 · Contenido.
45. ~~**La demo a la vista con el celular acostado**~~ hecho en #66 · Conversión.
47. ~~**Las secciones de abajo no cuestan al cargar**~~ hecho en #70 · Rendimiento y privacidad.
48. ~~**Una copia en otro equipo**~~ hecho en #76 · Contenido.
49. ~~**De cada sección a su pregunta**~~ hecho en #74 · Descubribilidad.
50. **Copiar el enlace de una respuesta** · Conversión. Un botón en cada pregunta abierta que copia su dirección,
    con aviso para lector de pantalla y en el idioma visible. Comprobar: smoke.
51. **La página cuando el equipo prefiere más contraste** · Accesibilidad. `prefers-contrast: more`: bordes y textos
    secundarios más claros, sin tocar el resto. Comprobar: contraste ≥ 7:1 en el smoke.
52. **Quién miró qué** · Contenido. La app registra los accesos a personas y búsquedas (`auditar_acceso`); la página
    habla de permisos y no del registro. Evidencia: `src/web/routes/search.py` (`SEC-152`).

53. **Grabar cuando tú quieras** · Contenido. Pregunta nueva: un botón graba un clip a pedido, con los segundos
    anteriores al clic, y se borra con el mismo plazo. Evidencia: `record-now` en `src/web/routes/analytics.py`
    y `cameras.clip.hint` (`MARKET-79`).
54. **Las preguntas, por tema** · Accesibilidad. Con más de doce preguntas, la lista se recorre a ciegas: agruparlas
    con un título por tema, sin cambiar sus enlaces. Comprobar: índice de títulos y anclas en el smoke.
55. **Varias cámaras graban juntas** · Contenido. Si una detecta algo, las de su grupo guardan el mismo momento
    desde su ángulo. Evidencia: `clips_de_grupo` en `src/core/clip_recorder.py` (`MARKET-92`).
56. **La búsqueda que se repite** · Contenido. En la tarjeta de búsqueda: guardarla y repetirla con un clic.
    Evidencia: `MARKET-90`, «búsquedas guardadas por usuario».
57. **Tapar a las personas** · Contenido. Pregunta de privacidad: cada cámara puede pixelar a las personas en el video
    en vivo. Evidencia: `cameras.analysis.pixelatePeople` y `cameras.analysis.pixelateNeedsAi` en `static/js/i18n.js`.
58. **Entrar con doble factor** · Contenido. En «¿Quién puede ver las cámaras?»: código de seis dígitos o passkey además de
    la contraseña. Evidencia: `auth.totp.title` y `login.passkey.button` en `static/js/i18n.js`.
59. **Las cámaras en una pared de monitores** · Contenido. El modo pared llena la pantalla y rota entre grupos cada 30 s.
    Evidencia: `cameras.wall.enterHint` (`FEAT-414`).
60. **Las escenas esperan su turno al cargar** · Rendimiento y privacidad. `scene.js` pesa 54 KB y se evalúa antes del
    primer respiro del celular. Comprobar: trabajo hasta el primer pintado con la CPU ×6, antes y después.
61. **CSS que nadie usa** · Rendimiento y privacidad. Dos hojas, 80 KB: medir con la cobertura de Chromium qué reglas no
    toca ningún estado y sacarlas. Comprobar: capturas iguales y línea base más baja.
62. **La cinta y las tarjetas con lector de pantalla** · Accesibilidad. Leer el árbol de accesibilidad entero en los dos
    idiomas y quitar lo que se lee dos veces o fuera de orden. Comprobar: el árbol esperado en el smoke.

## Calidad: pendientes

Los toma la iteración CALIDAD (una de cada cuatro) y, si son **Alta**, cualquiera. En orden.

- `tools/publicado.mjs` (commit_dev publicado contra master) cuando Pages esté activo.

## Pendiente de Benjamin

Lo que necesita a un humano. El loop no lo hace: lo anota acá y en su informe.

- Activar GitHub Pages (`has_pages:false`, el sitio responde 404): Settings → Pages → Deploy from
  a branch → `master` / (root).
- Destinatario del `mailto:` (index.html, `#contacto`, el enlace del botón «Solicitar una demo»).
- Dominio / URL canónica (provisional `https://bfigueroa99.github.io/WebPageBrunell/`).
- Quién dispara (`docs/ROUTINE.md`): la rotación de turnos-loops o la Routine propia (creada
  apagada; encenderla es consentir el merge automático), no las dos a la vez: la skill no reclama
  N. El 2026-12-24 la Routine de `docs/ROUTINE.md` ya no se encontró desde la sesión del loop (el 23 sí): puede estar
  borrada o quedar fuera de su vista. Si la quieres, revísala en la app y pégale el bloque de `docs/ROUTINE.md`: el
  prompt que guardaba decía «PR contra `master`».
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
  apariciones» en Seguimiento), así que salió de «En el horizonte» y la dice `find.text`. No tiene fila en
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
node tools/og.mjs --lang en --salida assets/og-en.jpg   # la de en/, el enlace que se comparte en inglés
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

Las iteraciones 1 a 72 están en `BITACORA_ARCHIVO.md`.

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
