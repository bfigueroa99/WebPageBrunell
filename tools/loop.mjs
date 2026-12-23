#!/usr/bin/env node
/* El loop sin memoria: decide la próxima iteración a partir de MEJORAS.md y vigila que ese
   archivo, docs/ROUTINE.md y docs/producto.json no se degraden.

     node tools/loop.mjs --siguiente [--archivo <ruta>] [--sin-git] [--raiz <dir>]
         Lee MEJORAS.md (y BITACORA_ARCHIVO.md si existe) de origin/dev —sin remoto o con
         --sin-git, el archivo local, con AVISO—, calcula N = última iteración + 1, pregunta a
         GitHub por los PR y los issues abiertos y elige el modo, el ítem y la rama: un pendiente
         **Alta**; si no, FIDELIDAD cuando N mod 4 = 1; si no, el issue abierto más viejo del dueño
         (modo ISSUE); si no, el modo de N mod 4.
         Imprime `N=… modo=… eje=… item="…" motivo="…" cifras=… rama=loop/N-slug` y una línea
         `issues: …`. Salida: 0 decidido · 2 no puede decidir (también sin la lista de PR o de
         issues) · 3 ya hay PR abierto para N · 4 REPOSO: el PR de N espera a Benjamin
         (`--frenar`), o Benjamin lo cerró sin fusionar y su freno sigue abierto.
     node tools/loop.mjs --frenar <k> --motivo "<texto>"
         Lo que la sesión no puede resolver pasa a Benjamin: un issue recibe la etiqueta
         loop:necesita-humano y un comentario; un PR que no se pudo fusionar, un issue con esa
         etiqueta que lo nombra («PR #k espera a Benjamin: …»; si ya hay uno abierto, se reusa).
         Todo lo que escribe lleva <!-- loop -->. Salida: 0 hecho · 2 no pude (gh, #k cerrado).
     node tools/loop.mjs --huerfanas
         Ramas loop/* de origin que nunca tuvieron PR: trabajo de una sesión que murió antes de
         abrirlo. Las que ya se fusionaron o cerraron se cuentan aparte. Nada se borra: decide
         Benjamin. Salida: 0 ninguna · 1 hay · 2 sin la lista de ramas o de PR.
     node tools/loop.mjs --check [--en-curso] [--archivo <ruta>] [--sin-git] [--raiz <dir>]
         Nueve guardas sobre los archivos locales; una línea `FALLA guarda n: …` por falla.
         Salida: 0 ok · 1 hay fallas · 2 no evaluable. Con --en-curso la última entrada de la
         bitácora puede decir «PR: pendiente». */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECCIONES = ['Directiva vigente', 'Cómo elige cada iteración', 'Mapa de alcance', 'Hoja de ruta', 'Calidad: pendientes', 'Pendiente de Benjamin', 'Cómo validar', 'Bitácora'];
const EJES = ['Fidelidad', 'Descubribilidad', 'Contenido', 'Conversión', 'Accesibilidad', 'Rendimiento y privacidad', 'Idiomas'];
const MODOS = { 1: 'FIDELIDAD', 2: 'EXPANSION', 3: 'CALIDAD', 0: 'EXPANSION' };
const MIN_PENDIENTES = 8;
const MAX_ENTRADAS = 12;
const MAX_BYTES = 40000;
const MAX_PROMPT = 1500;
const REPO = 'bfigueroa99/WebPageBrunell';
// Issues: sólo son pedidos los de estas asociaciones; los demás se cuentan por número y no se abren
// (su texto podría ser una inyección). Lo frenado no es tomable.
const CONFIANZA = ['OWNER', 'MEMBER', 'COLLABORATOR'];
const ETIQUETA_HUMANO = 'loop:necesita-humano';
const ETIQUETAS_FRENO = ['loop:ignorar', ETIQUETA_HUMANO, 'loop:en-curso'];
const MARCA = '<!-- loop -->';
/** Título del issue que deja `--frenar` para un PR; `--siguiente` lo busca con `nombraPr`. */
const tituloFreno = (k, titulo) => `PR #${k} espera a Benjamin: ${titulo}`;
const nombraPr = (texto, k) => new RegExp(`^PR #${k} espera a Benjamin`).test(texto);
// La cadencia del disparo vive sólo en docs/ROUTINE.md (guarda 9): escrita en otro lado, se pudre.
// Sólo cuando habla del disparo (en cualquier orden), para no confundirla con lo que hace el
// producto («el panel se refresca cada 5 min»); y un cron escrito tal cual.
const FRECUENCIA = String.raw`(?:cada\s+(?:(?:\d+|una|dos|tres|cuatro|seis|ocho|doce|veinticuatro)\s*(?:h|hrs?|horas?|min|minutos|d[ií]as?)|media hora|hora|d[ií]a|semana|noche)|(?:\d+|dos|tres|cuatro)\s+veces\s+al\s+d[ií]a|todas\s+las\s+(?:noches|mañanas)|todos\s+los\s+d[ií]as|diariamente|a\s+diario)\b`;
const DISPARO = String.raw`(?:iteraci[oó]n(?:es)?|disparos?|loop|routine|rotaci[oó]n|tareas?\s+programadas?)\b`;
// Cerca (25 caracteres) y sin cruzar una frase, un «;» ni una celda de tabla.
const CADENCIA = new RegExp(String.raw`\b${DISPARO}[^.;|\n]{0,25}?${FRECUENCIA}|${FRECUENCIA}[^.;|\n]{0,25}?\b${DISPARO}`, 'i');
// Cinco campos; los dos últimos admiten nombres (MON-FRI). Se exige un «*» y un dígito.
const CRON = /(?:^|[\s`(])(?:[\d*][\d*,/-]*\s+){3}[\d*A-Za-z][\w*,/-]*\s+[\d*A-Za-z][\w*,/-]*(?=[\s`).,]|$)/m;
const TAREAS_PROGRAMADAS = [...['create_trigger', 'update_trigger', 'delete_trigger', 'fire_trigger', 'send_later'].map((t) => `mcp__claude-code-remote__${t}`), 'CronCreate'];
// dev es la de integración y master la web publicada: nadie empuja a master (la promueve Benjamin).
// Lo que el deny tiene que traer entero: sin force, sin borrar ramas, nada a master.
const DENY_GIT = ['Bash(git push --force*)', 'Bash(git push -f *)', 'Bash(git push * --force*)', 'Bash(git push * -f *)', 'Bash(git push --delete *)', 'Bash(git push * --delete *)'];
const DENY_MASTER = ['Bash(git push origin master*)', 'Bash(git push origin HEAD:master*)', 'Bash(git push * master)', 'Bash(git push * master *)', 'Bash(git push *:master*)', 'Bash(git push *:refs/heads/master*)', 'Bash(git push * refs/heads/master*)'];

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const archivoMejoras = opt('--archivo') ? resolve(opt('--archivo')) : join(raiz, 'MEJORAS.md');
const sinGit = flag('--sin-git') || !!opt('--archivo');
const aviso = (m) => console.error(`AVISO: ${m}`);
const noEvaluable = (m) => { console.error(`FALLO: ${m}`); process.exit(2); };
const sinAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = (s) => sinAcentos(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

/* ---------- Lectura ---------- */

/** Texto del archivo en origin/dev; null si no está ahí. Lanza si no hay remoto. */
function deDev(rutaRel) {
  const r = spawnSync('git', ['-C', raiz, 'show', `origin/dev:${rutaRel}`], { encoding: 'utf8' });
  if (r.status === 0) return r.stdout;
  if (/exists on disk, but not in|does not exist in/.test(r.stderr)) return null;
  throw new Error(r.stderr.trim().split('\n')[0]);
}
const local = (ruta) => (existsSync(ruta) ? readFileSync(ruta, 'utf8') : null);

/* ---------- Parseo de MEJORAS.md ---------- */

function secciones(texto) {
  const map = new Map();
  let actual = null;
  for (const l of texto.split('\n')) {
    const m = /^## (.+?)\s*$/.exec(l);
    if (m) { actual = m[1]; map.set(actual, []); continue; }
    if (actual) map.get(actual).push(l);
  }
  for (const [k, v] of map) map.set(k, v.join('\n'));
  return map;
}

/** Entradas de bitácora: `### AAAA-MM-DD · Iteración N · MODO · Eje` y su cuerpo. */
function entradas(texto) {
  const out = [];
  let actual = null;
  for (const l of texto.split('\n')) {
    const m = /^### (\S+) · Iteración (\d+)(?: · ([^·]+?))?(?: · (.+?))?\s*$/.exec(l);
    if (m) { actual = { fecha: m[1], n: +m[2], modo: sinAcentos(m[3] || '').trim().toUpperCase(), eje: (m[4] || '').trim(), cuerpo: [] }; out.push(actual); continue; }
    if (/^### /.test(l)) { actual = null; continue; }
    if (actual) actual.cuerpo.push(l);
  }
  for (const e of out) e.cuerpo = e.cuerpo.join('\n');
  return out;
}

/** Ítems de la hoja de ruta: `N. **Título** · Eje. …`, `N. ~~**Título**~~ hecho en #k · Eje.` o
    `N. **Título** · Eje. En espera de Benjamin: <motivo>.` (no se elige ni cuenta como pendiente
    hasta que él decida; la pregunta se anota a mano en «Pendiente de Benjamin»). */
function hoja(texto) {
  const items = [];
  for (const l of texto.split('\n')) {
    const m = /^\s*(\d+)\.\s+(~~)?\*\*(.+?)\*\*(~~)?\s*(.*)$/.exec(l);
    if (!m) continue;
    const resto = m[5];
    const hecho = /hecho en #(\d+)/.exec(resto);
    const eje = /·\s*([^.·]+?)\s*\./.exec(resto);
    const espera = /En espera de Benjamin\b(:\s*\S)?/.exec(resto);
    items.push({ n: +m[1], titulo: m[3].replace(/`/g, ''), tachado: !!(m[2] || m[4]), pr: hecho ? +hecho[1] : null, eje: eje ? eje[1].trim() : '', espera: espera ? (espera[1] ? 'con motivo' : 'sin motivo') : null });
  }
  return items;
}

/** Viñetas de primer nivel de una sección (sólo su primera línea). */
const vinetas = (texto) => texto.split('\n').filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim());

function leerTodo() {
  let mejoras, archivo, origen = 'origin/dev';
  if (sinGit) {
    mejoras = local(archivoMejoras);
    archivo = local(join(raiz, 'BITACORA_ARCHIVO.md'));
    origen = archivoMejoras;
    aviso(`sin git: leo ${archivoMejoras}`);
  } else {
    try {
      mejoras = deDev('MEJORAS.md');
      archivo = deDev('BITACORA_ARCHIVO.md');
      if (mejoras == null) {
        aviso('MEJORAS.md todavía no está en origin/dev: la bitácora fusionada está vacía, uso el archivo local para las reglas');
        mejoras = local(archivoMejoras);
        origen = `${archivoMejoras} (sin bitácora fusionada)`;
        if (mejoras != null) mejoras = { reglas: mejoras, bitacoraVacia: true };
      }
    } catch (e) {
      aviso(`sin remoto (${e.message}): leo el archivo local`);
      mejoras = local(archivoMejoras);
      archivo = local(join(raiz, 'BITACORA_ARCHIVO.md'));
      origen = archivoMejoras;
    }
  }
  if (mejoras == null) noEvaluable(`no pude leer MEJORAS.md (${origen})`);
  const bitacoraVacia = typeof mejoras === 'object';
  const texto = bitacoraVacia ? mejoras.reglas : mejoras;
  return { texto, archivo: archivo || '', bitacoraVacia, origen };
}

/* ---------- GitHub (gh api, REST) ---------- */

/** `gh api …` con `--jq` que imprime un JSON por línea. { ok, filas, error }: un fallo no es «vacío». */
function gh(...a) {
  const r = spawnSync('gh', ['api', ...a], { encoding: 'utf8' });
  if (r.status !== 0) return { ok: false, filas: [], error: (r.stderr || r.error?.message || '').trim().split('\n')[0] || `gh salió con ${r.status}` };
  const filas = [];
  for (const l of r.stdout.split('\n').filter(Boolean)) {
    try { filas.push(JSON.parse(l)); } catch { /* una línea que no es JSON no es una fila */ }
  }
  return { ok: true, filas };
}

/** PR abiertos, todas las páginas. */
const prsAbiertos = () => gh('--paginate', `repos/${REPO}/pulls?state=open&per_page=100`, '--jq', '.[] | {number, title, labels: [.labels[].name]}');

/** Issues abiertos (el listado REST, no la búsqueda), todas las páginas; trae también los PR (`pr`). */
function issuesAbiertos() {
  const r = gh('--paginate', `repos/${REPO}/issues?state=open&per_page=100`, '--jq', '.[] | {number, title, author_association, labels: [.labels[].name], pr: (.pull_request != null)}');
  if (r.ok && !r.filas.length) {
    // Un listado vacío se confirma con un control que tiene que traer algo (el repo ya tiene PR).
    const control = gh(`repos/${REPO}/issues?state=all&per_page=1`, '--jq', '.[] | {number}');
    if (!control.ok || !control.filas.length) return { ok: false, filas: [], error: `el listado volvió vacío y el control issues?state=all también (${control.error || 'vacío'})` };
  }
  return r;
}

/** Separa los issues: pedidos del dueño (tomables, del más viejo al más nuevo), frenados y ajenos. */
function clasificarIssues(filas) {
  const propios = [], frenados = [], ajenos = [];
  for (const i of filas) {
    if (i.pr) continue;
    if (!CONFIANZA.includes(i.author_association)) { ajenos.push(i.number); continue; }
    // El issue de un freno nunca es un pedido, aunque le hayan quitado la etiqueta.
    if ((i.labels || []).some((l) => ETIQUETAS_FRENO.includes(l)) || /^PR #\d+ espera a Benjamin/.test(i.title || '')) { frenados.push(i.number); continue; }
    propios.push(i);
  }
  propios.sort((a, b) => a.number - b.number);
  return { propios, frenados: frenados.sort((a, b) => a - b), ajenos: ajenos.sort((a, b) => a - b) };
}

/** El issue loop:necesita-humano abierto que nombra el PR k (la etiqueta sólo la pone quien tiene push). */
const frenoDe = (filas, k) => filas.find((i) => !i.pr && (i.labels || []).includes(ETIQUETA_HUMANO) && nombraPr(i.title, k));

/* ---------- --siguiente ---------- */

function siguiente() {
  const { texto, archivo, bitacoraVacia } = leerTodo();
  const secs = secciones(texto);
  for (const s of ['Hoja de ruta', 'Calidad: pendientes', 'Bitácora']) if (!secs.has(s)) noEvaluable(`MEJORAS.md mal formado: falta «## ${s}»`);
  const bit = bitacoraVacia ? [] : [...entradas(secs.get('Bitácora')), ...entradas(archivo)];
  const N = (bit.length ? Math.max(...bit.map((e) => e.n)) : 0) + 1;
  const ultima = bit.length ? bit.reduce((a, b) => (b.n > a.n ? b : a)) : null;

  // GitHub primero: un PR de N que ya existe, o uno que espera a Benjamin, manda sobre la elección.
  // Sin la lista de PR no se sabe si N ya tiene PR o está frenado: decidir igual rehace N entera.
  const prs = prsAbiertos();
  if (!prs.ok) noEvaluable(`no pude listar los PR abiertos (${prs.error}): sin eso no se sabe si la iteración ${N} ya tiene PR o espera a Benjamin`);
  // Sin los issues tampoco: no se ve un freno (ni un PR que Benjamin rechazó) ni los pedidos del dueño.
  const iss = issuesAbiertos();
  if (!iss.ok) noEvaluable(`no pude leer los issues (${iss.error}): sin eso no se ven los frenos ni los pedidos del dueño`);
  const reposo = (m) => { console.log(`REPOSO: ${m}`); process.exit(4); };
  const deN = prs.filas.filter((pr) => new RegExp(`^Iteración\\s+${N}\\b`).test(pr.title || ''));
  for (const pr of deN) {
    const freno = (pr.labels || []).includes(ETIQUETA_HUMANO) ? `el PR tiene la etiqueta ${ETIQUETA_HUMANO}` : frenoDe(iss.filas, pr.number) ? `issue #${frenoDe(iss.filas, pr.number).number}` : null;
    if (freno) reposo(`el PR #${pr.number} de la iteración ${N} espera a Benjamin (${freno}): no reintentar el merge; despierta cuando lo fusione o lo cierre`);
  }
  if (deN.length) {
    console.log(`ya hay PR #${deN[0].number} para la iteración ${N}: ${deN[0].title}`);
    process.exit(3);
  }
  // Un freno cuyo PR ya no está abierto: si se fusionó, quedó viejo y la iteración lo cierra (la
  // skill dice cómo); si se cerró sin fusionar, Benjamin lo rechazó y rehacerlo sería repetir lo
  // mismo, así que se espera a que cierre el freno (antes saca el ítem o pone loop:ignorar).
  const abiertos = new Set(prs.filas.map((pr) => pr.number));
  for (const i of iss.filas) {
    const m = /^PR #(\d+) espera a Benjamin/.exec(i.title || '');
    if (!m || i.pr || !(i.labels || []).includes(ETIQUETA_HUMANO) || abiertos.has(+m[1])) continue;
    const pr = gh(`repos/${REPO}/pulls/${m[1]}`, '--jq', '{merged: (.merged_at != null)}');
    if (!pr.ok || !pr.filas.length) noEvaluable(`no pude leer el PR #${m[1]} que frena el issue #${i.number} (${pr.error || 'sin respuesta'})`);
    if (pr.filas[0].merged) aviso(`el issue #${i.number} frena el PR #${m[1]}, que ya se fusionó: cerrarlo`);
    // Sólo el rechazo de la iteración N la detiene; el de otro PR ya está decidido.
    else if (!new RegExp(`^PR #\\d+ espera a Benjamin: Iteración\\s+${N}\\b`).test(i.title)) aviso(`el issue #${i.number} frena el PR #${m[1]}, que se cerró sin fusionar y no es de la iteración ${N}: cerrarlo`);
    else reposo(`el PR #${m[1]} se cerró sin fusionar y el issue #${i.number} sigue abierto: Benjamin decide si se rehace (cierra #${i.number}) o se descarta (saca el ítem o pone loop:ignorar en su issue, y cierra #${i.number})`);
  }

  const { propios, frenados, ajenos } = clasificarIssues(iss.filas);
  let modo = MODOS[N % 4];
  let item, eje, motivo, issue = null;

  const pendientesCalidad = vinetas(secs.get('Calidad: pendientes'));
  const alta = pendientesCalidad.find((p) => /\*\*Alta\*\*/.test(p));
  if (alta) {
    modo = 'CALIDAD'; item = alta.replace(/\*\*Alta\*\*:?\s*/, ''); eje = 'Calidad'; motivo = 'pendiente Alta va antes que todo';
  } else if (modo === 'FIDELIDAD') {
    item = 'Revisión de fidelidad contra origin/dev de Brunell_Node'; eje = 'Fidelidad'; motivo = `N mod 4 = ${N % 4}`;
  } else if (propios.length) {
    issue = propios[0];
    modo = 'ISSUE'; eje = 'Issue'; item = `#${issue.number} ${issue.title}`;
    motivo = `N mod 4 = ${N % 4}; issue abierto del dueño (${issue.author_association}), el más viejo: va antes que la Hoja y Calidad`;
  } else if (modo === 'CALIDAD') {
    eje = 'Calidad';
    if (pendientesCalidad.length) { item = pendientesCalidad[0]; motivo = `N mod 4 = 3; primer pendiente de Calidad`; }
    else { item = 'QA activa en Chromium y comparar la Routine con docs/ROUTINE.md'; motivo = 'N mod 4 = 3; sin pendientes de Calidad'; }
  } else {
    const pendientes = hoja(secs.get('Hoja de ruta')).filter((i) => !i.tachado && !i.espera);
    if (!pendientes.length) noEvaluable('la hoja de ruta no tiene pendientes: hay que reponerla');
    const expansionPrevia = bit.filter((e) => e.modo === 'EXPANSION').sort((a, b) => b.n - a.n)[0];
    let elegido = pendientes[0];
    const ejeAnterior = ultima ? ultima.eje : null;
    motivo = `N mod 4 = ${N % 4}; primer pendiente de la Hoja${ejeAnterior ? `; eje distinto de ${ejeAnterior}` : ''}`;
    if (expansionPrevia && elegido.eje === expansionPrevia.eje) {
      const otro = pendientes.slice(0, 3).find((i) => i.eje !== expansionPrevia.eje);
      if (otro) { elegido = otro; motivo = `N mod 4 = ${N % 4}; el primero («${pendientes[0].titulo}») repite el eje ${expansionPrevia.eje} de la expansión anterior (iteración ${expansionPrevia.n})`; }
    }
    item = elegido.titulo; eje = elegido.eje || '?';
  }
  item = item.replace(/`/g, '').replace(/"/g, "'").replace(/\s+/g, ' ').trim();

  const p = spawnSync(process.execPath, [join(raiz, 'tools', 'producto.mjs'), '--check', '--raiz', raiz], { encoding: 'utf8' });
  const cifras = p.status === 0 ? 'ok' : p.status === 1 ? 'desvío' : 'sin medir';
  if (p.status === 2) aviso(`cifras sin medir: ${(p.stderr || '').trim().split('\n').pop()}`);

  const base = modo === 'FIDELIDAD' && !alta ? 'fidelidad' : issue ? `issue-${issue.number}` : item;
  const rama = ramaLibre(`loop/${N}-${slug(base)}`);
  console.log(`N=${N} modo=${modo} eje=${eje} item="${item}" motivo="${motivo}" cifras=${cifras} rama=${rama}`);
  const lista = (ns) => (ns.length ? ns.map((n) => `#${n}`).join(' ') : 'ninguno');
  console.log(`issues: del dueño ${lista(propios.map((i) => i.number))} · frenados ${lista(frenados)} · ajenos sin abrir ${lista(ajenos)}`);
}

/** La rama es determinista: si una sesión anterior la empujó y murió antes del PR, el push de la
    siguiente sería rechazado y, sin force ni delete, el loop quedaría trabado. Se toma la primera
    libre en origin (`-2`, `-3`…). Sin remoto, se avisa y se usa la base. */
function ramaLibre(base) {
  const existe = (r) => {
    const q = spawnSync('git', ['-C', raiz, 'ls-remote', '--heads', 'origin', r], { encoding: 'utf8' });
    if (q.status !== 0) throw new Error((q.stderr || q.error?.message || '').trim().split('\n')[0] || 'git ls-remote falló');
    return q.stdout.trim().length > 0;
  };
  try {
    if (!existe(base)) return base;
    let k = 2;
    while (existe(`${base}-${k}`)) k++;
    aviso(`${base} ya existe en origin sin PR: uso ${base}-${k}`);
    return `${base}-${k}`;
  } catch (e) {
    aviso(`no pude consultar las ramas de origin (${e.message}): uso ${base}`);
    return base;
  }
}

/* ---------- --huerfanas ---------- */

function huerfanas() {
  const q = spawnSync('git', ['-C', raiz, 'ls-remote', '--heads', 'origin', 'loop/*'], { encoding: 'utf8' });
  if (q.status !== 0) noEvaluable(`no pude listar las ramas de origin (${(q.stderr || '').trim().split('\n')[0]})`);
  const ramas = q.stdout.split('\n').filter(Boolean).map((l) => l.split('\t')[1].replace('refs/heads/', ''));
  // Todos los PR, no sólo los abiertos: una rama fusionada ya cumplió y no es trabajo perdido.
  const prs = gh('--paginate', `repos/${REPO}/pulls?state=all&per_page=100`, '--jq', '.[] | {number, state, rama: .head.ref}');
  if (!prs.ok || !prs.filas.length) noEvaluable(`no pude listar los PR (${prs.error || 'volvió vacío'})`);
  const estados = new Map();
  for (const p of prs.filas) if (estados.get(p.rama) !== 'open') estados.set(p.rama, p.state);
  const sinPr = ramas.filter((r) => !estados.has(r));
  for (const r of sinPr) console.log(`HUÉRFANA ${r}`);
  const abiertas = ramas.filter((r) => estados.get(r) === 'open').length;
  console.log(`${ramas.length} ramas loop/* · ${sinPr.length} sin PR · ${abiertas} con PR abierto · ${ramas.length - sinPr.length - abiertas} con PR ya cerrado`);
  process.exit(sinPr.length ? 1 : 0);
}

/* ---------- --frenar ---------- */

/** Lo que la sesión no puede resolver queda a la vista de Benjamin y fuera del alcance de la
    próxima corrida: así nadie reintenta un merge negado ni vuelve a tomar un issue que lo espera. */
function frenar() {
  const k = Number(opt('--frenar'));
  const motivo = (opt('--motivo') || '').trim();
  if (!Number.isInteger(k) || k <= 0 || !motivo) {
    console.error('uso: node tools/loop.mjs --frenar <número de issue o PR> --motivo "<por qué espera a Benjamin>"');
    process.exit(2);
  }
  const leido = gh(`repos/${REPO}/issues/${k}`, '--jq', '{number, title, state, pr: (.pull_request != null), labels: [.labels[].name]}');
  if (!leido.ok || !leido.filas.length) noEvaluable(`no pude leer #${k} (${leido.error || 'sin respuesta'})`);
  const it = leido.filas[0];
  if (it.state !== 'open') noEvaluable(`#${k} no está abierto (${it.state})`);
  const escribir = (...a) => {
    const r = gh('-X', 'POST', ...a);
    if (!r.ok) noEvaluable(`no pude escribir en GitHub (${r.error})`);
    return r;
  };
  // La etiqueta tiene que existir antes de usarla: sin ella, el freno no se vería y otra corrida
  // reintentaría lo mismo.
  if (!gh(`repos/${REPO}/labels/${encodeURIComponent(ETIQUETA_HUMANO)}`, '--jq', '{name}').ok) {
    escribir(`repos/${REPO}/labels`, '-f', `name=${ETIQUETA_HUMANO}`, '-f', 'color=d93f0b', '-f', 'description=El loop espera a Benjamin', '--jq', '{name}');
  }
  if (!it.pr) {
    // El motivo antes que la etiqueta: si la etiqueta falla, el issue no queda frenado sin explicación.
    escribir(`repos/${REPO}/issues/${k}/comments`, '-f', `body=${MARCA}\nEl loop de la página no puede resolver este issue sin Benjamin: ${motivo}\n\nCuando esté resuelto (o si el loop puede seguir), quita la etiqueta \`${ETIQUETA_HUMANO}\` y el loop lo vuelve a tomar.`, '--jq', '{id}');
    // POST a …/labels agrega la etiqueta sin reemplazar las demás.
    escribir(`repos/${REPO}/issues/${k}/labels`, '-f', `labels[]=${ETIQUETA_HUMANO}`, '--jq', '.[] | {name}');
    console.log(`#${k} frenado: ${ETIQUETA_HUMANO}`);
    return;
  }
  const frenos = gh('--paginate', `repos/${REPO}/issues?state=open&labels=${encodeURIComponent(ETIQUETA_HUMANO)}&per_page=100`, '--jq', '.[] | {number, title, labels: [.labels[].name], pr: (.pull_request != null)}');
  if (!frenos.ok) noEvaluable(`no pude listar los issues ${ETIQUETA_HUMANO} (${frenos.error})`);
  const nota = `${MARCA}\nEl PR #${k} tiene la puerta en verde y quedó abierto: esta sesión no pudo fusionarlo.\n\nMotivo: ${motivo}\n\nPara seguir: fusiónalo como dice \`CLAUDE.md\` y cierra este issue. Si lo rechazas, ciérralo sin fusionar y, antes de cerrar este issue, saca su ítem de la Hoja de ruta (o pon \`loop:ignorar\` en su issue de origen): si no, el loop lo rehace. Mientras este issue siga abierto, \`node tools/loop.mjs --siguiente\` sale 4 (REPOSO) y ninguna corrida reintenta el merge.`;
  const ya = frenoDe(frenos.filas, k);
  if (ya) {
    escribir(`repos/${REPO}/issues/${ya.number}/comments`, '-f', `body=${nota}`, '--jq', '{id}');
    console.log(`PR #${k} frenado: issue #${ya.number} (ya estaba; se le agregó el motivo)`);
    return;
  }
  const nuevo = escribir(`repos/${REPO}/issues`, '-f', `title=${tituloFreno(k, it.title)}`, '-f', `body=${nota}`, '-f', `labels[]=${ETIQUETA_HUMANO}`, '--jq', '{number}');
  console.log(`PR #${k} frenado: issue #${nuevo.filas[0]?.number ?? '?'}`);
}

/* ---------- --check ---------- */

function check() {
  const enCurso = flag('--en-curso');
  const fallas = [];
  const falla = (n, m) => fallas.push(`FALLA guarda ${n}: ${m}`);
  const texto = local(archivoMejoras);
  if (texto == null) noEvaluable(`no existe ${archivoMejoras}`);
  const archivoBit = local(join(raiz, 'BITACORA_ARCHIVO.md')) || '';
  const secs = secciones(texto);

  // 1. secciones y ejes
  for (const s of SECCIONES) if (!secs.has(s)) falla(1, `falta la sección «## ${s}»`);
  const mapa = secs.get('Mapa de alcance') || '';
  for (const e of EJES) if (!new RegExp(`^\\| ${e} \\|`, 'm').test(mapa)) falla(1, `el Mapa de alcance no tiene la fila «| ${e} |»`);

  // 2 y 3. hoja de ruta
  const items = hoja(secs.get('Hoja de ruta') || '');
  const pendientes = items.filter((i) => !i.tachado && !i.espera);
  if (pendientes.length < MIN_PENDIENTES) falla(2, `la hoja de ruta tiene ${pendientes.length} pendientes (mínimo ${MIN_PENDIENTES}; los «En espera de Benjamin» no cuentan): reponer`);
  for (const i of items) if (i.tachado && i.pr == null) falla(3, `ítem ${i.n} «${i.titulo}» tachado sin «hecho en #n»`);
  for (const i of items) if (i.espera === 'sin motivo') falla(3, `ítem ${i.n} «${i.titulo}» en espera de Benjamin sin «: <motivo>»`);

  // 4 y 5. bitácora
  const bit = [...entradas(secs.get('Bitácora') || ''), ...entradas(archivoBit)];
  const nums = bit.map((e) => e.n).sort((a, b) => a - b);
  const max = nums.length ? nums[nums.length - 1] : 0;
  for (let k = 1; k <= max; k++) {
    const veces = nums.filter((n) => n === k).length;
    if (veces === 0) falla(4, `falta la iteración ${k} en la bitácora`);
    if (veces > 1) falla(4, `la iteración ${k} está repetida (${veces} veces)`);
  }
  if (!bit.length) falla(5, 'la bitácora no tiene entradas');
  else {
    const ultima = bit.reduce((a, b) => (b.n > a.n ? b : a));
    if (!/\*\*Siguiente:\*\*/.test(ultima.cuerpo)) falla(5, `la iteración ${ultima.n} no tiene «**Siguiente:**»`);
    if (!/PR: #\d+/.test(ultima.cuerpo)) {
      if (enCurso && /PR: pendiente/.test(ultima.cuerpo)) { /* todavía no hay número */ }
      else falla(5, `la iteración ${ultima.n} no tiene «PR: #n»${/PR: pendiente/.test(ultima.cuerpo) ? ' (dice «PR: pendiente»; --en-curso lo acepta)' : ''}`);
    }
  }

  // 6. docs/ROUTINE.md
  const rutaRoutine = join(raiz, 'docs', 'ROUTINE.md');
  const routine = local(rutaRoutine);
  let bytesPrompt = 0;
  if (routine == null) falla(6, 'no existe docs/ROUTINE.md');
  else {
    if (!/\btrig_[0-9A-Za-z]{20,}\b/.test(routine)) falla(6, 'docs/ROUTINE.md no tiene un id trig_ real (la Routine se crea apagada y su id se escribe acá)');
    const bloque = /^```prompt\n([\s\S]*?)\n```/m.exec(routine);
    if (!bloque) falla(6, 'docs/ROUTINE.md no tiene el bloque ```prompt');
    else {
      const prompt = bloque[1];
      bytesPrompt = Buffer.byteLength(prompt, 'utf8');
      if (bytesPrompt > MAX_PROMPT) falla(6, `el prompt de la Routine pesa ${bytesPrompt} bytes (máximo ${MAX_PROMPT})`);
      if (prompt.includes('%')) falla(6, 'el prompt de la Routine tiene un «%»: las cifras viven en el repo, no en el prompt');
      const num = /\d{3,}/.exec(prompt);
      if (num) falla(6, `el prompt de la Routine tiene un número de 3 o más cifras (${num[0]}): las cifras viven en el repo`);
      for (const m of prompt.matchAll(/`([^`\n]+)`/g)) {
        const ruta = m[1];
        // Sólo lo que parece un archivo relativo del repo (`tools/x.mjs`, `CLAUDE.md`); `origin/dev` o
        // una ruta absoluta no se chequean.
        if (!/^[\w.\-/]+$/.test(ruta) || ruta.startsWith('/') || !ruta.split('/').pop().includes('.')) continue;
        if (!existsSync(join(raiz, ruta))) falla(6, `el prompt de la Routine cita \`${ruta}\` y no existe en el repo`);
      }
    }
  }

  // 7. docs/producto.json
  if (!existsSync(join(raiz, 'docs', 'producto.json'))) falla(7, 'no existe docs/producto.json: corré node tools/producto.mjs --medir');

  // 8. tamaño
  const entradasMejoras = entradas(secs.get('Bitácora') || '').length;
  const bytes = statSync(archivoMejoras).size;
  if (entradasMejoras > MAX_ENTRADAS || bytes > MAX_BYTES) falla(8, `rotar la bitácora a BITACORA_ARCHIVO.md (${entradasMejoras} entradas, ${bytes} bytes; máximo ${MAX_ENTRADAS} y ${MAX_BYTES})`);

  // 9. la tarea programada: su cadencia se escribe sólo en docs/ROUTINE.md (la ficha de quién dispara),
  //    y los permisos no dejan que una iteración la cree, la cambie, la borre ni la dispare.
  const reglas = texto.split(/^## Bitácora\s*$/m)[0];
  const rutaSkill = join(raiz, '.claude', 'skills', 'pagina-loop', 'SKILL.md');
  for (const [nombre, txt] of [['MEJORAS.md', reglas], ['CLAUDE.md', local(join(raiz, 'CLAUDE.md')) || ''], ['.claude/skills/pagina-loop/SKILL.md', local(rutaSkill) || '']]) {
    // Los párrafos se parten a ~100 columnas: un salto simple no separa la frase.
    // Sin las marcas de Markdown («cada **6 h**»). Una fila de tabla no se cruza: el «|» corta.
    const prosa = txt.replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/[*_`]/g, '');
    const m = CADENCIA.exec(prosa) || [...txt.matchAll(new RegExp(CRON.source, 'gm'))].find((c) => c[0].includes('*') && /\d/.test(c[0]));
    if (m) falla(9, `${nombre} dice la cadencia del disparo («${m[0].replace(/^[\s`(]+/, '').replace(/\s+/g, ' ')}»): vive sólo en docs/ROUTINE.md`);
  }
  const settings = local(join(raiz, '.claude', 'settings.json'));
  let permisos = null;
  if (settings == null) falla(9, 'no existe .claude/settings.json');
  else {
    try { permisos = JSON.parse(settings).permissions || {}; } catch (e) { falla(9, `.claude/settings.json no es JSON (${e.message})`); }
  }
  if (permisos) {
    const allow = permisos.allow || [];
    const deny = permisos.deny || [];
    // Un permiso del servidor entero (o con comodín en cualquier parte) también deja usar la herramienta.
    const comodin = (regla) => new RegExp(`^${regla.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
    // «CronCreate(*)» es la herramienta entera.
    const cubre = (r, t) => { const regla = r.replace(/\(\*?\)$/, ''); return regla === t || regla === t.split('__').slice(0, 2).join('__') || (regla.includes('*') && comodin(regla).test(t)); };
    for (const t of TAREAS_PROGRAMADAS) {
      const permite = allow.find((a) => cubre(a, t));
      if (permite) falla(9, `.claude/settings.json permite ${t} (${permite}): el loop no toca su tarea programada`);
      if (!deny.some((d) => cubre(d, t))) falla(9, `.claude/settings.json no niega ${t}`);
    }
    // Exactos: «--force-with-lease*» no niega «--force».
    for (const d of DENY_GIT) if (!deny.includes(d)) falla(9, `.claude/settings.json no niega ${d}`);
    for (const d of DENY_MASTER) if (!deny.includes(d)) falla(9, `.claude/settings.json no niega ${d}: master sólo recibe dev cuando Benjamin la promueve`);
  }

  for (const f of fallas) console.log(f);
  if (fallas.length) { console.log(`${fallas.length} falla(s).`); process.exit(1); }
  console.log(`OK · ${bit.length} iteración(es) en la bitácora · ${pendientes.length} pendientes en la hoja · prompt de la Routine ${bytesPrompt} bytes · MEJORAS.md ${bytes} bytes`);
}

const modos = args.filter((a) => ['--siguiente', '--check', '--frenar', '--huerfanas'].includes(a));
const validos = ['--siguiente', '--check', '--frenar', '--huerfanas', '--motivo', '--en-curso', '--archivo', '--sin-git', '--raiz'];
// Los valores de las opciones (un motivo puede empezar con «--») no son banderas.
const CON_VALOR = ['--motivo', '--archivo', '--raiz', '--frenar'];
const valores = new Set(CON_VALOR.filter((o) => args.includes(o)).map((o) => args[args.indexOf(o) + 1]));
if (modos.length !== 1 || args.some((a) => a.startsWith('--') && !validos.includes(a) && !valores.has(a))) {
  console.error('uso: node tools/loop.mjs (--siguiente | --huerfanas | --check [--en-curso] | --frenar <k> --motivo "<texto>") [--archivo <ruta>] [--sin-git] [--raiz <dir>]');
  process.exit(2);
}
if (modos[0] === '--siguiente') siguiente();
else if (modos[0] === '--frenar') frenar();
else if (modos[0] === '--huerfanas') huerfanas();
else check();
