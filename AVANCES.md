# Bitácora de avances

Resumen para leer de corrido qué ha avanzado la página web de Brunell. El detalle de cada iteración está en `MEJORAS.md` y en `BITACORA_ARCHIVO.md`. Entrada nueva arriba. Las fechas son días de Chile.

## 2026-12-28 · Revisión general

**En qué va:** la página pasó de una primera versión a una mucho más clara, accesible y rápida en tres días de trabajo intenso, del 22 al 24 de diciembre. Casi todo ese avance está en `dev` y todavía no llega a `master`. El último cambio es del 24 de diciembre.

### Avances desde el 14 de diciembre

Ya en `master` (promoción #16, del 23 de diciembre):

- 2026-12-22: iteraciones 2 a 21 (#11, #12 y #13).
  - Mejor contraste del texto principal (issue #7) y nombres claros para los lectores de pantalla (issue #8).
  - Página de error propia, hoja para imprimir y datos para los buscadores.
  - Cada afirmación de la página queda unida a su fuente.
- 2026-12-22: `dev` pasa a ser la rama de integración (#14).
- 2026-12-23: el idioma y la demo quedan siempre a mano en el celular, y las fuentes se sirven desde la propia página (#15, cierra #9 y #10).

### En dev, todavía sin pasar a master

`dev` lleva 107 commits que `master` no tiene, sobre 35 archivos. Lo más importante:

- 2026-12-23: iteraciones 22 a 71 (#18 a #67).
  - La página se puede leer sin JavaScript (#18) y recorrer con el teclado (#22).
  - El titular se ve a los 1,5 segundos en vez de 4 (#24), y hay un botón para pausar el movimiento (#26).
  - Los controles miden al menos 44 px (#30), y el texto aguanta el doble de tamaño (#44).
  - Cada pregunta frecuente tiene su propio enlace (#34).
  - El inglés se carga solo cuando se necesita (#42), y se puede compartir un enlace directo a esa versión (#62).
- 2026-12-24: iteraciones 72 a 91 (#68 a #87).
  - Tarjeta de búsqueda (#68) y preguntas ordenadas por tema (#84).
  - Se explica qué pasa si falla una cámara (#72), la copia en otro equipo (#76) y quién miró qué (#82).
  - Se puede grabar cuando uno quiere (#86), y la versión en inglés da las mismas cifras que la de español (#85).
  - La página impresa baja de 14 a 11 hojas (#87).

### Hecho en una rama, todavía sin fusionar

- `claude/loop5-2026-12-11`, sin PR: una versión ya armada por idioma, separador de miles y afirmaciones divididas en partes. `MEJORAS.md` pregunta si rescatarla o cerrarla.

### Trabado o a la espera de una decisión

- #6: «Solicitar una demo» abre un correo sin destinatario. El 23 de diciembre el dueño decidió dejarlo así por ahora. Mientras siga así, el botón no sirve para recibir contactos.
- Pasar `dev` a `master`: lo decide el dueño.
- Dónde se publica la página: `MEJORAS.md` habla de activar GitHub Pages, pero los despliegues del repositorio muestran que Vercel ya publica cada cambio de `master`. Falta elegir uno, corregir el texto y fijar el dominio definitivo.
- La etiqueta «89 % del plan actual», las etapas y otros textos que `MEJORAS.md` deja en «Pendiente».
- Qué hacer con la rama `claude/loop5-2026-12-11`.

En esta revisión no se pudo abrir el sitio publicado, así que no se comprobó cómo se ve hoy.

### Lo que sigue

- Iteración 92, dedicada a sumar contenido.
- Temas ya anotados en `MEJORAS.md`: cámaras que graban juntas, búsqueda que se puede repetir, personas pixeladas y muro de monitores.
- Mejoras de la página: carga de la escena, estilos sin uso, conexión lenta y lector de pantalla en la cinta.
- Que el correo de la demo mencione la pregunta desde la que se llegó.

## Hitos anteriores

- 2026-12-09: ajuste de las instrucciones para trabajar en el repositorio (#5).
- 2026-10-12: parte el ciclo de mejora continua, con la iteración 1 (#4).
- 2026-10-06: se quitan el teléfono, la alarma silenciosa y la prueba sin cámara (#3).
- 2026-10-05: nace la página (#1) y toma el nombre «Brunell» (#2).
