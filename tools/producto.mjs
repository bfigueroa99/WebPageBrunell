#!/usr/bin/env node
/* Cifras de la hoja de ruta tomadas del producto, no de la prosa.

     node tools/producto.mjs --medir [--brunell <dir>] [--sin-red] [--panel-cmd <cmd>]
         Lee origin/dev de Brunell_Node (el checkout, o un clon disperso si no hay),
         corre su panel `scripts/loop_progress.sh --check` sobre una copia exportada
         con `git archive` y escribe docs/producto.json. Nunca escribe en el checkout.
         El checkout: --brunell, BRUNELL_NODE o, al lado de este repo, Brunell_Node o
         brunell_node (así lo clona add_repo en la nube) cuyo origin sea Brunell_Node.
         Imprime cuál leyó (`producto: …`): la revisión de FIDELIDAD usa ese.
     node tools/producto.mjs --check        (por defecto; sin red)
         Compara docs/producto.json con los literales de index.html y assets/js/i18n.js,
         y cada afirmación de docs/afirmaciones.json con las filas de «## Qué hace» del README
         del producto (que --medir guarda en `que_hace`).
     node tools/producto.mjs --aplicar
         Reescribe sólo esos literales y vuelve a comprobar. Idempotente.
     node tools/producto.mjs --json
         Imprime docs/producto.json (para el cuerpo del PR).
     node tools/producto.mjs --diff [--marcar]
         Lo que cambió en README.md y docs/ROADMAP.md del producto desde la última revisión de
         FIDELIDAD (`revisado_hasta` en docs/afirmaciones.json; el commit_dev de producto.json no
         sirve, porque cada iteración lo refresca). Con --marcar, además anota origin/dev como
         revisado: es lo último de una FIDELIDAD.
     --raiz <dir>   otra copia del sitio (pruebas)

   Códigos de salida: 0 ok · 1 desvío · 2 no evaluable (con 2 nunca se escribe nada).
   A mano quedan sólo «3×» (meta M1 del plan, 8→24 cámaras), `--now` de la línea de
   tiempo, las clases `stage--*` y qué ítems llevan `li.done`. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const RUTA_JSON = join(raiz, 'docs', 'producto.json');
const RUTA_HTML = join(raiz, 'index.html');
const RUTA_I18N = join(raiz, 'assets', 'js', 'i18n.js');
const RUTA_AFIRMACIONES = join(raiz, 'docs', 'afirmaciones.json');

const REPO_PRODUCTO = 'https://github.com/bfigueroa99/Brunell_Node';
// El checkout se busca al lado de este repo (en la nube, /home/user/): con el nombre del repo o en
// minúsculas, que es como lo deja add_repo. Sólo vale si su origin es Brunell_Node.
const REFSPEC_DEV = '+refs/heads/dev:refs/remotes/origin/dev';
const NOMBRES_CHECKOUT = ['Brunell_Node', 'brunell_node'];
const ORIGIN_PRODUCTO = /[/:]bfigueroa99\/Brunell_Node(?:\.git)?\/?$/i;
const COMO_ADJUNTAR = 'en la nube: add_repo bfigueroa99/Brunell_Node (lectura) y repetir con --brunell <ruta del clon>';
// El panel sólo lee los dos PRODUCT_LOOP; README y ROADMAP sirven a la revisión de fidelidad.
const ARCHIVOS_PANEL = ['docs/PRODUCT_LOOP.md', 'docs/PRODUCT_LOOP_ARCHIVE.md', 'docs/ROADMAP.md', 'README.md', 'scripts/loop_progress.sh'];
const FASES_ESPERADAS = ['0', '1', '2', '3'];
const DIAS_VIGENCIA = 7;
const MESES = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const MANUAL = { 'rsum.3': '3× = meta M1 del plan (8→24 cámaras)', 'li.done': 'narrativa; cada ítem cita su ID, fila, código o criterio en docs/afirmaciones.json (etapas)' };

const fallo = (msg) => { console.error(`FALLO: ${msg}`); process.exit(2); };
const aviso = (msg) => console.error(`AVISO: ${msg}`);
const git = (dir, ...a) => spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const linea = (texto, idx) => texto.slice(0, idx).split('\n').length;
/** Mayor múltiplo de 10 estrictamente menor que n: 901 → 900, 900 → 890, 441 → 440. */
const masDe = (n) => Math.ceil(n / 10) * 10 - 10;
const pctFase = (hechos, total) => Math.floor((100 * hechos) / total);

/* ---------- --medir ---------- */

/** Orden por versión: v2.10.0 antes que v2.9.0. */
function ultimaVersion(tags) {
  const partes = (t) => t.replace(/^v/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const lista = tags.filter((t) => /^v\d+(\.\d+)*$/.test(t));
  lista.sort((a, b) => {
    const [pa, pb] = [partes(a), partes(b)];
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pb[i] || 0) - (pa[i] || 0);
      if (d) return d;
    }
    return 0;
  });
  return lista[0] || null;
}

/** El checkout de Brunell_Node: el que se pidió (--brunell, BRUNELL_NODE) o el primero de al lado
    cuyo origin es el producto. null si no hay. */
function checkoutPedido() {
  const pedido = opt('--brunell') || process.env.BRUNELL_NODE;
  if (pedido) return existsSync(pedido) ? pedido : null;
  for (const nombre of NOMBRES_CHECKOUT) {
    const dir = join(dirname(raiz), nombre);
    if (!existsSync(dir)) continue;
    const url = git(dir, 'remote', 'get-url', 'origin');
    if (url.status === 0 && ORIGIN_PRODUCTO.test(url.stdout.trim())) return dir;
    aviso(`${dir} no es un clon de Brunell_Node (origin: ${url.stdout.trim() || 'ninguno'}): no lo uso`);
  }
  return null;
}

/** Devuelve { dir, origen } con origin/dev listo para leer; nunca toca el checkout. */
function ubicarProducto(tmp) {
  const sinRed = flag('--sin-red');
  const dir = checkoutPedido();
  if (dir) {
    if (git(dir, 'rev-parse', '--git-dir').status !== 0) fallo(`${dir} existe pero no es un repo git`);
    const local = () => git(dir, 'rev-parse', '--short=12', 'origin/dev').stdout.trim();
    // Refspec explícito: un clon de una sola rama (master, la de por defecto) o superficial no
    // actualiza origin/dev con un `fetch origin dev` a secas, y se mediría un dev viejo.
    const fetched = sinRed ? null : git(dir, 'fetch', '-q', 'origin', REFSPEC_DEV);
    if (!fetched || fetched.status !== 0) {
      const sha = local();
      if (!sha) fallo(`sin red y sin origin/dev local en ${dir}`);
      aviso(`sin red, uso origin/dev local ${sha}`);
    }
    return { dir, origen: 'checkout' };
  }
  const buscados = opt('--brunell') || process.env.BRUNELL_NODE || NOMBRES_CHECKOUT.map((n) => join(dirname(raiz), n)).join(' ni ');
  if (sinRed) fallo(`no pude obtener Brunell_Node (sin red y sin checkout en ${buscados}; ${COMO_ADJUNTAR})`);
  const clon = join(tmp, 'clon');
  const c = spawnSync('git', ['clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', '-b', 'dev', REPO_PRODUCTO, clon], { encoding: 'utf8' });
  if (c.status !== 0) fallo(`no pude obtener Brunell_Node (sin checkout en ${buscados}; el clon falló: ${(c.stderr || c.error?.message || '').trim().split('\n').pop() || `git clone salió con ${c.status}`}; ${COMO_ADJUNTAR})`);
  const s = git(clon, 'sparse-checkout', 'set', 'docs', 'scripts');
  if (s.status !== 0) fallo(`no pude obtener Brunell_Node (${s.stderr.trim()})`);
  return { dir: clon, origen: 'clon' };
}

/** Parsea la salida del panel: Backlog, Fase N y la línea «quedan:» que sigue a cada fase. */
function parsearPanel(salida) {
  const lineas = salida.split('\n');
  const res = { backlog: null, fases: {}, lineasPanel: [] };
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    const b = /^Backlog: (\d+)\/(\d+) ítems cerrados \((\d+)%\) · (\d+) abiertos/.exec(l);
    if (b) {
      res.backlog = { cerrados: +b[1], total: +b[2], pct: +b[3], abiertos: +b[4] };
      res.lineasPanel.push(l);
      continue;
    }
    const f = /^Fase (\d+) ([^:]+): (\d+)\/(\d+) ítems \((\d+)%\)/.exec(l);
    if (f) {
      const q = /^\s*quedan: (.+)$/.exec(lineas[i + 1] || '');
      res.fases[f[1]] = { nombre: f[2].trim(), hechos: +f[3], total: +f[4], pct: +f[5], quedan: q ? q[1].split(',').map((s) => s.trim()).filter(Boolean) : [] };
      res.lineasPanel.push(l);
      if (q) res.lineasPanel.push(lineas[i + 1]);
    }
  }
  return res;
}

const compacto = (v) => Array.isArray(v) ? `[${v.map(compacto).join(', ')}]`
  : v && typeof v === 'object' ? (Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${compacto(x)}`).join(', ')} }` : '{}')
    : JSON.stringify(v);

function formatearJson(j) {
  return [
    '{',
    `  "medido_en": ${JSON.stringify(j.medido_en)},`,
    `  "commit_dev": ${JSON.stringify(j.commit_dev)},`,
    `  "fecha_dev": ${JSON.stringify(j.fecha_dev)},`,
    `  "origen": ${JSON.stringify(j.origen)},`,
    `  "backlog": ${compacto(j.backlog)},`,
    '  "fases": {',
    ...Object.entries(j.fases).map(([k, f], i, arr) => `    ${JSON.stringify(k)}: ${compacto(f)}${i < arr.length - 1 ? ',' : ''}`),
    '  },',
    `  "release": ${JSON.stringify(j.release)},`,
    '  "que_hace": [',
    ...j.que_hace.map((f, i, arr) => `    ${JSON.stringify(f)}${i < arr.length - 1 ? ',' : ''}`),
    '  ],',
    `  "codigo": ${compacto(j.codigo || {})},`,
    `  "vistas": ${compacto(j.vistas || [])},`,
    `  "reportes": ${compacto(j.reportes || [])},`,
    `  "horizonte": ${compacto(j.horizonte || {})},`,
    `  "nombres": ${compacto(j.nombres || {})},`,
    `  "tipos_evento": ${compacto(j.tipos_evento || [])},`,
    `  "manual": ${compacto(j.manual)}`,
    '}',
    '',
  ].join('\n');
}

/** Rutas del producto que citan las afirmaciones (`codigo` en docs/afirmaciones.json). */
function rutasCitadas() {
  let a = {};
  try { a = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8')).afirmaciones || {}; } catch { return []; }
  let et = {};
  try { et = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8')).etapas || {}; } catch { /* sin etapas */ }
  return [...new Set([...Object.values(a), ...Object.values(et)].flatMap((e) => [].concat(e.codigo || [])))].sort();
}
/** Los textos de esas rutas en origin/dev, con un solo git: uno por ruta era lo que hacía lenta la medición.
    La que no está queda fuera del Map. */
function leerVarios(dir, rutas) {
  const r = spawnSync('git', ['-C', dir, 'cat-file', '--batch'], { input: rutas.map((x) => `origin/dev:${x}\n`).join(''), maxBuffer: 256 * 1024 * 1024 });
  const textos = new Map();
  let i = 0;
  for (const ruta of rutas) {
    const fin = r.stdout.indexOf(10, i);
    if (fin < 0) break;
    const m = / blob (\d+)$/.exec(r.stdout.toString('utf8', i, fin));   // «<sha> blob <bytes>» o «… missing»
    i = fin + 1;
    if (!m) continue;
    textos.set(ruta, r.stdout.toString('utf8', i, i + Number(m[1])));
    i += Number(m[1]) + 1;
  }
  return textos;
}
/** Si cada ruta citada existe en origin/dev (por el árbol: sirve también en el clon disperso) y dice sus
    señas: true, false si no está, o la seña que perdió. */
function codigoCitado(dir) {
  let senas = {};
  try { senas = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8')).senas || {}; } catch { /* sin señas */ }
  const rutas = rutasCitadas();
  const textos = leerVarios(dir, rutas);
  return Object.fromEntries(rutas.map((r) => {
    const texto = textos.get(r);
    if (texto == null) return [r, false];
    return [r, (senas[r] || []).find((s) => !texto.includes(s)) ?? true];
  }));
}

/** Los tipos de incidente que el producto emite: la tupla TIPOS_EVENTO_VALIDOS, sin sus comentarios. */
const RUTA_TIPOS = 'src/core/alert_rules.py';
function tiposEvento(dir) {
  const m = /^TIPOS_EVENTO_VALIDOS = \(([\s\S]*?)^\)/m.exec(git(dir, 'show', `origin/dev:${RUTA_TIPOS}`).stdout || '');
  return m ? [...m[1].replace(/#.*$/gm, '').matchAll(/"([a-z_]+)"/g)].map((t) => t[1]) : [];
}

/** Las vistas de la app: los botones de su barra de pestañas, en orden. */
const RUTA_VISTAS = 'static/index.html';
function vistasApp(dir) {
  const html = git(dir, 'show', `origin/dev:${RUTA_VISTAS}`).stdout || '';
  return [...html.matchAll(/<button\b[^>]*\bclass="tab-btn\b[^>]*\bonclick="(?:showTab\('([a-z-]+)'\)|goToAdmin\(\))"/g)].map((m) => m[1] || 'admin');
}

/** Los tipos de reporte que la app deja elegir, en orden. */
const RUTA_REPORTES = 'static/js/modules/reports.js';
function reportesApp(dir) {
  const js = git(dir, 'show', `origin/dev:${RUTA_REPORTES}`).stdout || '';
  return [...(/REPORT_TYPE_ORDER = \[([^\]]*)\]/.exec(js)?.[1] || '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

/** Cómo llama la app, en español y en inglés, a lo que la página también nombra (`nombres`). El archivo trae
    primero el bloque español y después el inglés. */
const RUTA_NOMBRES = 'static/js/i18n.js';
function nombresApp(dir) {
  let n = {};
  try { const a = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8')); n = { ...a.nombres, ...a.citas }; } catch { /* sin nombres */ }
  const js = git(dir, 'show', `origin/dev:${RUTA_NOMBRES}`).stdout || '';
  return Object.fromEntries([...new Set(Object.values(n))].map((k) => [k, [...js.matchAll(new RegExp(`^\\s*'${k.replace(/\./g, '\\.')}': '([^']*)'`, 'gm'))].map((m) => m[1])]));
}

/** Si el ítem de cada promesa «En el horizonte» sigue abierto (`- [ ] **ID**`) en el backlog del producto. */
function horizonteAbierto(backlog) {
  let h = {};
  try { h = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8')).horizonte || {}; } catch { /* sin horizonte */ }
  const abiertos = new Set([...backlog.matchAll(/^- \[ \] \*\*([A-Z]+-\d+)\*\*/gm)].map((m) => m[1]));
  return Object.fromEntries(Object.values(h).map((id) => [id, abiertos.has(id)]));
}

/** Títulos en negrita de la tabla bajo «## Qué hace» del README: `| **Zonas** | … |` → «Zonas». */
function filasQueHace(readme) {
  const sec = /^## Qué hace\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readme);
  if (!sec) return [];
  return [...sec[1].matchAll(/^\|\s*\*\*(.+?)\*\*\s*\|/gm)].map((m) => m[1].trim());
}

function medir() {
  const tmp = mkdtempSync(join(os.tmpdir(), 'producto-'));
  // También tras un FALLO (process.exit salta el finally).
  process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
  try {
    const { dir, origen } = ubicarProducto(tmp);
    const exp = join(tmp, 'export');
    mkdirSync(exp);
    const a = spawnSync('git', ['-C', dir, 'archive', 'origin/dev', ...ARCHIVOS_PANEL], { maxBuffer: 256 * 1024 * 1024 });
    if (a.status !== 0) fallo(`no pude exportar origin/dev (${String(a.stderr).trim()})`);
    const t = spawnSync('tar', ['-x', '-C', exp], { input: a.stdout });
    if (t.status !== 0) fallo(`no pude desempaquetar la exportación (${String(t.stderr).trim()})`);

    const cmd = opt('--panel-cmd') || 'bash scripts/loop_progress.sh --check';
    const p = spawnSync('bash', ['-c', cmd], { cwd: exp, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (p.status !== 0) fallo(`no pude leer el panel (el panel salió con ${p.status ?? p.signal}: ${(p.stderr || '').trim().split('\n').pop() || 'sin detalle'})`);
    const panel = parsearPanel(p.stdout || '');
    if (!panel.backlog) fallo('no pude leer el panel (falta la línea «Backlog: a/b ítems cerrados (p%) · n abiertos»)');
    const faltan = FASES_ESPERADAS.filter((k) => !panel.fases[k]);
    if (faltan.length) fallo(`no pude leer el panel (falta la Fase ${faltan.join(', la Fase ')})`);

    // Los IDs de cada fase, de las líneas `progreso_fase "k Nombre" ID…` del panel.
    const script = readFileSync(join(exp, 'scripts', 'loop_progress.sh'), 'utf8');
    for (const m of script.matchAll(/^progreso_fase "(\d+) [^"]*"((?: [^\s]+)+)\s*$/gm)) {
      if (panel.fases[m[1]]) panel.fases[m[1]].ids = m[2].trim().split(/\s+/);
    }
    const queHace = filasQueHace(readFileSync(join(exp, 'README.md'), 'utf8'));
    if (!queHace.length) fallo('no pude leer «## Qué hace» del README del producto (ninguna fila «| **Título** | … |»)');

    const tipos = tiposEvento(dir);
    if (!tipos.length) fallo(`no pude leer TIPOS_EVENTO_VALIDOS en ${RUTA_TIPOS} de origin/dev`);

    const vistas = vistasApp(dir);
    if (!vistas.length) fallo(`no pude leer las pestañas de ${RUTA_VISTAS} de origin/dev`);
    const reportes = reportesApp(dir);
    if (!reportes.length) fallo(`no pude leer REPORT_TYPE_ORDER en ${RUTA_REPORTES} de origin/dev`);

    const log = git(dir, 'log', '-1', '--format=%H%n%cI', 'origin/dev');
    if (log.status !== 0) fallo(`no pude leer origin/dev (${log.stderr.trim()})`);
    const [sha, fecha] = log.stdout.trim().split('\n');
    const remotos = () => (flag('--sin-red') ? [] : git(dir, 'ls-remote', '--tags', 'origin', 'v*').stdout.split('\n')
      .map((l) => l.split('\t')[1] || '').filter((r) => r && !r.endsWith('^{}')).map((r) => r.replace('refs/tags/', '')));
    // El clon disperso no trae tags, y un checkout superficial (el de add_repo puede serlo) tampoco:
    // sin tags locales se preguntan al remoto, y sin ninguna versión no se escribe un release nulo.
    let tags = origen === 'checkout' ? git(dir, 'tag', '--list', 'v*').stdout.split('\n').filter((t) => t.trim()) : [];
    if (!tags.length) tags = remotos();
    if (!ultimaVersion(tags.map((s) => s.trim()))) fallo(`no pude leer las versiones v* de Brunell_Node (ni en ${dir} ni en su origin)`);
    if (origen === 'checkout' && git(dir, 'rev-parse', '--is-shallow-repository').stdout.trim() === 'true') {
      aviso(`${dir} es un clon superficial: el diff de FIDELIDAD necesita antes git -C ${dir} fetch --unshallow origin ${REFSPEC_DEV}`);
    }
    const json = {
      medido_en: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      commit_dev: sha.slice(0, 12),
      fecha_dev: fecha.slice(0, 10),
      origen,
      backlog: panel.backlog,
      fases: Object.fromEntries(FASES_ESPERADAS.map((k) => [k, panel.fases[k]])),
      release: ultimaVersion(tags.map((s) => s.trim())),
      que_hace: queHace,
      codigo: codigoCitado(dir),
      vistas,
      reportes,
      horizonte: horizonteAbierto(readFileSync(join(exp, 'docs', 'PRODUCT_LOOP.md'), 'utf8')),
      nombres: nombresApp(dir),
      tipos_evento: tipos,
      manual: MANUAL,
    };
    mkdirSync(dirname(RUTA_JSON), { recursive: true });
    writeFileSync(RUTA_JSON, formatearJson(json));
    for (const l of panel.lineasPanel) console.log(l);
    console.log(`origin/dev ${json.commit_dev} ${json.fecha_dev} · release ${json.release ?? 'ninguna'}`);
    console.log(origen === 'checkout' ? `producto: ${dir}` : `producto: clon temporal, ya borrado (para el diff de FIDELIDAD hace falta un checkout: ${COMO_ADJUNTAR})`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/* ---------- --check / --aplicar ---------- */

function leerJson() {
  if (!existsSync(RUTA_JSON)) fallo('corré --medir (no existe docs/producto.json)');
  let j;
  try { j = JSON.parse(readFileSync(RUTA_JSON, 'utf8')); } catch (e) { fallo(`corré --medir (docs/producto.json ilegible: ${e.message})`); }
  const edad = (Date.now() - Date.parse(j.medido_en)) / 86400000;
  if (!(edad <= DIAS_VIGENCIA)) fallo(`corré --medir (docs/producto.json medido hace ${Number.isFinite(edad) ? Math.floor(edad) : '?'} días)`);
  if (!j.backlog || !j.fases || FASES_ESPERADAS.some((k) => !j.fases[k]) || !Array.isArray(j.que_hace)) fallo('corré --medir (docs/producto.json incompleto)');
  return j;
}

const attr = (tag, nombre) => { const m = new RegExp(`\\b${nombre}="([^"]*)"`).exec(tag); return m ? m[1] : null; };
const conAttr = (tag, nombre, valor) => tag.replace(new RegExp(`\\b${nombre}="[^"]*"`), `${nombre}="${valor}"`);
const regexEn = (clave) => new RegExp(`('${clave.replace('.', '\\.')}':\\s*')((?:[^'\\\\]|\\\\.)*)(')`);

/** Compara (y con `aplicar`, corrige) cada literal. Devuelve las líneas del informe y los textos nuevos. */
function evaluar(j, html, i18n, aplicar) {
  const out = { lineas: [], fallas: 0, cambios: 0 };
  const ok = (msg) => out.lineas.push(`✓ ${msg}`);
  const mal = (msg) => { out.fallas++; out.lineas.push(`✗ ${msg}`); };
  const cita = (archivo, texto, idx) => `${archivo}:${linea(texto, idx)}`;

  /** Un literal: si difiere, lo anota y, con `aplicar`, devuelve el reemplazo. */
  const literal = (nombre, actual, esperado, donde, reemplazar) => {
    if (actual === esperado) { ok(`${nombre}: ${esperado}`); return false; }
    mal(`${nombre}: la página dice ${actual ?? '(nada)'} (${donde}), medido ${esperado}`);
    if (aplicar && reemplazar) { reemplazar(); out.cambios++; return true; }
    return false;
  };
  const enI18n = (clave) => { const m = regexEn(clave).exec(i18n); return m ? { m, valor: m[2], idx: m.index } : null; };
  const ponerEn = (clave, valor) => { i18n = i18n.replace(regexEn(clave), `$1${valor}$3`); };

  // Los miles, como los escribe cada idioma (y como los escribe runCounter en main.js).
  const milesEs = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const milesEn = (n) => milesEs(n).replace(/\./g, ',');

  // backlog.pct y backlog.cerrados en el resumen (.rsum__num): data-count y texto.
  for (const [cifra, esperado, texto] of [['backlog.pct', j.backlog.pct, `${j.backlog.pct}%`], ['backlog.cerrados', j.backlog.cerrados, milesEs(j.backlog.cerrados)]]) {
    const re = new RegExp(`<span\\b([^>]*\\bclass="[^"]*\\brsum__num\\b[^"]*"[^>]*\\bdata-cifra="${cifra.replace('.', '\\.')}"[^>]*)>([^<]*)</span>`);
    const m = re.exec(html);
    if (!m) { mal(`${cifra}: no hay <span class="rsum__num" data-cifra="${cifra}"> en index.html`); continue; }
    const donde = cita('index.html', html, m.index);
    const tag = `<span${m[1]}>`;
    let nuevoTag = tag, nuevoTexto = m[2];
    literal(`${cifra} data-count`, attr(tag, 'data-count'), String(esperado), donde, () => { nuevoTag = conAttr(nuevoTag, 'data-count', String(esperado)); });
    literal(`${cifra} texto`, m[2].trim(), texto, donde, () => { nuevoTexto = texto; });
    if (aplicar) html = html.slice(0, m.index) + `${nuevoTag}${nuevoTexto}</span>` + html.slice(m.index + m[0].length);
  }

  // Etapas: cada article.stage[data-fase] contra su fase del panel.
  for (const k of FASES_ESPERADAS) {
    const f = j.fases[k];
    const re = new RegExp(`<article\\b[^>]*\\bdata-fase="${k}"[^>]*>([\\s\\S]*?)</article>`);
    const m = re.exec(html);
    if (!m) { mal(`etapa data-fase=${k}: no hay <article data-fase="${k}"> en index.html (Fase ${k} ${f.nombre})`); continue; }
    const cuerpo = m[1];
    const small = /<small\b[^>]*\bdata-i18n="(stage\d+\.progress)"[^>]*>([^<]*)<\/small>/.exec(cuerpo);
    const barra = /<i data-var="--p: (\d+)%"><\/i>/.exec(cuerpo);
    if (!small || !barra) { mal(`etapa data-fase=${k}: falta <small data-i18n="stageN.progress"> o <i data-var="--p: N%">`); continue; }
    const donde = cita('index.html', html, m.index + small.index);
    const esperadoEs = `${f.hechos} de ${f.total} objetivos`;
    const esperadoEn = `${f.hechos} of ${f.total} goals`;
    const esperadoP = String(pctFase(f.hechos, f.total));
    const en = enI18n(small[1]);
    const antes = out.fallas;
    let nuevoCuerpo = cuerpo;
    literal(`etapa data-fase=${k} es`, small[2].trim(), esperadoEs, donde, () => { nuevoCuerpo = nuevoCuerpo.replace(small[0], small[0].replace(small[2], esperadoEs)); });
    literal(`etapa data-fase=${k} --p`, barra[1], esperadoP, donde, () => { nuevoCuerpo = nuevoCuerpo.replace(barra[0], `<i data-var="--p: ${esperadoP}%"></i>`); });
    if (!en) mal(`etapa data-fase=${k} en: falta '${small[1]}' en assets/js/i18n.js`);
    else literal(`etapa data-fase=${k} en`, en.valor, esperadoEn, cita('assets/js/i18n.js', i18n, en.idx), () => ponerEn(small[1], esperadoEn));
    if (out.fallas === antes) {
      // Las tres ✓ se resumen en una sola línea legible.
      out.lineas.splice(-3, 3, `✓ etapa data-fase=${k} ← Fase ${k} ${f.nombre}: ${f.hechos} de ${f.total}`);
    }
    if (aplicar && nuevoCuerpo !== cuerpo) html = html.replace(m[0], m[0].replace(cuerpo, nuevoCuerpo));
  }

  // «Más de M» / «More than M»: M es el mayor múltiplo de 10 menor que los cerrados.
  {
    const M = masDe(j.backlog.cerrados);
    const m = /<li\b[^>]*\bdata-cifra-formato="mas-de"[^>]*>([^<]*)<\/li>/.exec(html);
    if (!m) mal('mas-de: no hay <li data-cifra-formato="mas-de"> en index.html');
    else {
      const tag = m[0].slice(0, m[0].indexOf('>') + 1);
      const clave = attr(tag, 'data-i18n');
      const es = /^Más de (\d[\d.]*)/.exec(m[1].trim());
      const donde = cita('index.html', html, m.index);
      if (!es) mal(`mas-de: el texto no empieza con «Más de N» (${donde}): «${m[1].trim()}»`);
      else literal('mas-de es', es[1], milesEs(M), donde, () => { html = html.replace(m[0], m[0].replace(m[1], m[1].replace(/Más de \d[\d.]*/, `Más de ${milesEs(M)}`))); });
      const en = clave ? enI18n(clave) : null;
      const enM = en ? /^More than (\d[\d,]*)/.exec(en.valor) : null;
      if (!en) mal(`mas-de en: falta '${clave}' en assets/js/i18n.js`);
      else if (!enM) mal(`mas-de en: '${clave}' no empieza con «More than N» (assets/js/i18n.js:${linea(i18n, en.idx)}): «${en.valor}»`);
      else literal('mas-de en', enM[1], milesEn(M), cita('assets/js/i18n.js', i18n, en.idx), () => ponerEn(clave, en.valor.replace(/More than \d[\d,]*/, `More than ${milesEn(M)}`)));
    }
  }

  // «Hoy» en el riel de la línea de tiempo (--now): las etapas se reparten el riel por partes
  // iguales en el orden del HTML; «Hoy» cae en la primera que no está completa, en la proporción
  // de sus objetivos hechos (100 % si todas lo están).
  {
    const m = /<div class="timeline" data-var="--now: (\d+)%">/.exec(html);
    const orden = [...html.matchAll(/<article\b[^>]*\bclass="stage\b[^"]*"[^>]*\bdata-fase="(\d+)"/g)].map((x) => x[1]);
    const sinFase = orden.filter((k) => !j.fases[k]);
    if (!m) mal('hoy: no hay <div class="timeline" data-var="--now: N%"> en index.html');
    else if (!orden.length) mal('hoy: no hay <article class="stage" data-fase> en index.html');
    else if (sinFase.length) mal(`hoy: data-fase=${sinFase.join(', ')} sin fase en docs/producto.json (el riel se reparte entre las ${orden.length} etapas)`);
    else {
      const i = orden.findIndex((k) => j.fases[k].hechos < j.fases[k].total);
      const esperado = i < 0 ? 100 : Math.round((100 * (i + j.fases[orden[i]].hechos / j.fases[orden[i]].total)) / orden.length);
      literal('hoy --now', m[1], String(esperado), cita('index.html', html, m.index), () => { html = html.replace(m[0], `<div class="timeline" data-var="--now: ${esperado}%">`); });
    }
  }

  // Eyebrow de la hoja de ruta: mes y año de origin/dev.
  {
    const [anio, mes] = j.fecha_dev.split('-');
    const esperadoEs = `Hoja de ruta · ${MESES.es[+mes - 1]} ${anio}`;
    const esperadoEn = `Roadmap · ${MESES.en[+mes - 1]} ${anio}`;
    const m = /<p\b[^>]*\bdata-i18n="roadmap\.eyebrow"[^>]*>([^<]*)<\/p>/.exec(html);
    if (!m) mal('roadmap.eyebrow: no hay <p data-i18n="roadmap.eyebrow"> en index.html');
    else literal('roadmap.eyebrow es', m[1].trim(), esperadoEs, cita('index.html', html, m.index), () => { html = html.replace(m[0], m[0].replace(m[1], esperadoEs)); });
    const en = enI18n('roadmap.eyebrow');
    if (!en) mal("roadmap.eyebrow en: falta 'roadmap.eyebrow' en assets/js/i18n.js");
    else literal('roadmap.eyebrow en', en.valor, esperadoEn, cita('assets/js/i18n.js', i18n, en.idx), () => ponerEn('roadmap.eyebrow', esperadoEn));
  }

  return { ...out, html, i18n };
}

function leerSitio() {
  for (const r of [RUTA_HTML, RUTA_I18N]) if (!existsSync(r)) fallo(`no existe ${r}`);
  return { html: readFileSync(RUTA_HTML, 'utf8'), i18n: readFileSync(RUTA_I18N, 'utf8') };
}

/* ---------- Afirmaciones con fuente ---------- */

// Dónde viven las afirmaciones sobre lo que el producto hace, y qué claves cuentan como tales.
const SECCIONES_AFIRMACIONES = ['inicio', 'manifiesto', 'como-funciona', 'incidentes', 'dashboards', 'capacidades', 'privacidad', 'preguntas'];
// Los nombres de incidente (pestañas y panel de muestra): cada uno es un tipo que el producto emite.
const CLAVE_INCIDENTE = /^(inc\.\d+|tab\d+\.name|kpi\.loiter)$/;
const CLAVE_AFIRMACION = /(\.desc|\.text|\.lede|\.check\d+|\.a|\.more)$|^fig\d+$|^rtype\.\d+d$|^ticker\.\d+$|^reports\.way\d+$|^hud\.local$/;

/** Claves data-i18n de afirmaciones: las de esas secciones y las de las cifras (.figures). */
function clavesAfirmacion(html, titulos = false) {
  const trozos = SECCIONES_AFIRMACIONES.map((id) => {
    const i = html.indexOf(`id="${id}"`);
    return i < 0 ? '' : html.slice(i, html.indexOf('</section>', i));
  });
  for (const c of ['figures', 'ticker']) {   // las cifras y la cinta van fuera de esas secciones
    const f = html.indexOf(`class="${c}`);
    if (f >= 0) trozos.push(html.slice(f, html.indexOf('</section>', f)));
  }
  if (titulos) return new Set(trozos.flatMap((t) => [...t.matchAll(/<h[23]\b[^>]*data-i18n="([^"]+)"/g)].map((m) => m[1])));
  const claves = new Set();
  for (const t of trozos) for (const m of t.matchAll(/data-i18n="([^"]+)"/g)) if (CLAVE_AFIRMACION.test(m[1])) claves.add(m[1]);
  return claves;
}

/** Cada afirmación cita una fila de «## Qué hace» o dice por qué no la tiene. */
function evaluarAfirmaciones(j, html) {
  const lineas = [];
  let fallas = 0;
  const mal = (m) => { fallas++; lineas.push(`✗ ${m}`); };
  if (!existsSync(RUTA_AFIRMACIONES)) { mal('falta docs/afirmaciones.json'); return { lineas, fallas, conFila: 0, sinFila: 0 }; }
  let reportes, a, titulos, noSeDice, noSePromete, incidentes, vistas, horizonte, ficha, senas, nombresPagina, citas;
  try { ({ afirmaciones: a, titulos = {}, incidentes = {}, vistas = {}, reportes = {}, horizonte = {}, ficha = {}, senas = {}, nombres: nombresPagina = {}, citas = {}, no_se_promete: noSePromete = [], no_se_dice: noSeDice = {} } = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8'))); } catch (e) { mal(`docs/afirmaciones.json ilegible: ${e.message}`); return { lineas, fallas, conFila: 0, sinFila: 0 }; }
  if (!a || typeof a !== 'object') { mal('docs/afirmaciones.json sin el objeto "afirmaciones"'); return { lineas, fallas, conFila: 0, sinFila: 0 }; }
  const filas = new Set(j.que_hace);
  const enPagina = clavesAfirmacion(html);
  let conFila = 0, sinFila = 0;
  for (const clave of enPagina) if (!(clave in a)) mal(`afirmación ${clave} (index.html:${linea(html, html.indexOf(`data-i18n="${clave}"`))}) sin fuente en docs/afirmaciones.json`);
  const enTitulos = clavesAfirmacion(html, true);
  for (const k of enTitulos) {
    const donde = `título ${k} (index.html:${linea(html, html.indexOf(`data-i18n="${k}"`))})`;
    if (!titulos[k]) mal(`${donde} sin la afirmación que lo respalda en "titulos" de docs/afirmaciones.json`);
    else if (!titulos[k].startsWith('retórico: ') && !(titulos[k] in a)) mal(`${donde} se apoya en ${titulos[k]}, que ya no es una afirmación`);
  }
  for (const k of Object.keys(titulos)) if (!enTitulos.has(k)) mal(`título ${k} de docs/afirmaciones.json ya no está en la página`);
  for (const [clave, e] of Object.entries(a)) {
    if (!enPagina.has(clave)) { mal(`afirmación ${clave} en docs/afirmaciones.json ya no está en la página`); continue; }
    // Sin código citado, la frase puede quedar vieja sin que nadie se entere.
    if (!e.codigo && !e.general) mal(`afirmación ${clave} sin "codigo" que la respalde (o "general", si sólo presenta la sección)`);
    for (const r of [].concat(e.codigo || [])) {
      if (!j.codigo || !(r in j.codigo)) mal(`afirmación ${clave} cita ${r}, sin medir: corré --medir`);
      else if (!j.codigo[r]) mal(`afirmación ${clave} cita ${r}, que ya no está en origin/dev ${j.commit_dev}`);
      else if (j.codigo[r] !== true) mal(`afirmación ${clave} cita ${r}, que en origin/dev ${j.commit_dev} ya no dice «${j.codigo[r]}»: releer la frase`);
      if (!(senas[r] || []).length) mal(`afirmación ${clave} cita ${r}, sin su seña en "senas" de docs/afirmaciones.json`);
    }
    if (e.sin_fila) { sinFila++; lineas.push(`· ${clave} sin fila en «## Qué hace»: ${e.sin_fila}`); continue; }
    if (!filas.has(e.fila)) mal(`afirmación ${clave}: la fila «${e.fila}» ya no está en «## Qué hace» del producto`);
    else conFila++;
  }
  const nombres = new Set([...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]).filter((k) => CLAVE_INCIDENTE.test(k)));
  if (nombres.size && !(j.tipos_evento || []).length) mal('docs/producto.json sin tipos_evento: corré --medir');
  else for (const k of nombres) {
    const donde = `incidente ${k} (index.html:${linea(html, html.indexOf(`data-i18n="${k}"`))})`;
    if (!incidentes[k]) mal(`${donde} sin su tipo en "incidentes" de docs/afirmaciones.json`);
    else if (!j.tipos_evento.includes(incidentes[k])) mal(`${donde}: el producto ya no emite «${incidentes[k]}» (${RUTA_TIPOS} de origin/dev ${j.commit_dev})`);
  }
  for (const k of Object.keys(incidentes)) if (!nombres.has(k)) mal(`incidente ${k} en docs/afirmaciones.json ya no está en la página`);
  const enVistas = [...html.matchAll(/data-i18n="(views\.\d+)"/g)].map((m) => m[1]);
  for (const k of enVistas) if (!(j.vistas || []).includes(vistas[k])) mal(`vista ${k} (index.html:${linea(html, html.indexOf(`data-i18n="${k}"`))}): ${vistas[k] ? `la app ya no tiene «${vistas[k]}» (${RUTA_VISTAS})` : 'sin su pestaña en "vistas" de docs/afirmaciones.json'}`);
  for (const v of j.vistas || []) if (!enVistas.some((k) => vistas[k] === v)) mal(`la vista «${v}» de la app no está en la página`);
  // Cada tarjeta de reporte es un tipo de la app, y cada tipo tiene su tarjeta o la razón de no tenerla.
  const enReportes = [...html.matchAll(/data-i18n="(rtype\.\d+)"/g)].map((m) => m[1]);
  for (const k of enReportes) if (!(j.reportes || []).includes(reportes[k])) mal(`reporte ${k} (index.html:${linea(html, html.indexOf(`data-i18n="${k}"`))}): ${reportes[k] ? `la app ya no tiene «${reportes[k]}» (${RUTA_REPORTES})` : 'sin su tipo en "reportes" de docs/afirmaciones.json'}`);
  for (const t of j.reportes || []) if (!enReportes.some((k) => reportes[k] === t) && !reportes.fuera?.[t]) mal(`el reporte «${t}» de la app no está en la página ni en "reportes.fuera" de docs/afirmaciones.json`);
  const enHorizonte = [...html.matchAll(/data-i18n="(horizon\.\d+)"/g)].map((m) => m[1]);
  for (const k of enHorizonte) {
    const id = horizonte[k], donde = `horizonte ${k} (index.html:${linea(html, html.indexOf(`data-i18n="${k}"`))})`;
    if (!id) mal(`${donde} sin su ítem en "horizonte" de docs/afirmaciones.json`);
    else if (!(id in (j.horizonte || {}))) mal(`${donde}: ${id} sin medir: corré --medir`);
    else if (!j.horizonte[id]) mal(`${donde}: ${id} ya cerró en el producto, no es horizonte: presentarlo o quitarlo`);
  }
  for (const k of Object.keys(horizonte)) if (!enHorizonte.includes(k)) mal(`horizonte ${k} de docs/afirmaciones.json ya no está en la página`);
  const rotulo = /data-i18n="views\.label"[^>]*>(\d+)/.exec(html);
  if (enVistas.length && (!rotulo || +rotulo[1] !== (j.vistas || []).length)) mal(`views.label dice ${rotulo ? rotulo[1] : '(sin número)'} vistas y la app tiene ${(j.vistas || []).length}`);
  const i18nEn = existsSync(RUTA_I18N) ? readFileSync(RUTA_I18N, 'utf8') : '';
  for (const [clave, k] of Object.entries(nombresPagina)) {
    const [es, en] = (j.nombres || {})[k] || [];
    if (!es || !en) { mal(`nombre ${clave}: la app no tiene ${k} en sus dos idiomas (${RUTA_NOMBRES}), o falta --medir`); continue; }
    const aqui = [new RegExp(`data-i18n="${clave}"[^>]*>([^<]*)<`).exec(html)?.[1], new RegExp(`'${clave}': '([^']*)'`).exec(i18nEn)?.[1]];
    [es, en].forEach((app, i) => { if ((aqui[i] || '').toLowerCase() !== app.toLowerCase()) mal(`nombre ${clave} (${i ? 'en' : 'es'}): la página dice «${aqui[i] ?? ''}» y la app «${app}»`); });
  }
  // Un botón o pantalla de la app nombrado entre comillas dentro de una frase.
  for (const [clave, k] of Object.entries(citas)) {
    const [es, en] = (j.nombres || {})[k] || [];
    if (!es || !en) { mal(`cita ${clave}: la app no tiene ${k} en sus dos idiomas (${RUTA_NOMBRES}), o falta --medir`); continue; }
    const aqui = [new RegExp(`data-i18n="${clave}"[^>]*>([^<]*)<`).exec(html)?.[1], new RegExp(`'${clave}': '([^']*)'`).exec(i18nEn)?.[1]];
    [`«${es}»`, `“${en}”`].forEach((app, i) => { if (!(aqui[i] || '').includes(app)) mal(`cita ${clave} (${i ? 'en' : 'es'}): no nombra ${app}, como se llama en la app`); });
  }
  // La ficha para buscadores (featureList del JSON-LD) promete lo mismo y no lleva data-i18n.
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  const enFicha = ld ? JSON.parse(ld[1]).featureList || [] : [];
  for (const f of enFicha) if (!filas.has(ficha[f])) mal(`ficha «${f}»: ${ficha[f] ? `la fila «${ficha[f]}» ya no está en «## Qué hace» del producto` : 'sin su fila en "ficha" de docs/afirmaciones.json'}`);
  for (const f of Object.keys(ficha)) if (!enFicha.includes(f)) mal(`ficha «${f}» de docs/afirmaciones.json ya no está en el JSON-LD`);
  for (const [f, texto] of [['index.html', html], ['assets/js/i18n.js', existsSync(join(raiz, 'assets/js/i18n.js')) ? readFileSync(join(raiz, 'assets/js/i18n.js'), 'utf8') : '']]) {
    for (const p of noSePromete) { const i = texto.toLowerCase().indexOf(p); if (i >= 0) mal(`${f}:${linea(texto, i)} promete «${p}», que el producto no mide ni respalda`); }
  }
  // Al revés: lo que el producto hace y la página calla tiene que ser una decisión anotada.
  const citadas = new Set(Object.values(a).map((e) => e.fila).filter(Boolean));
  for (const f of j.que_hace) if (!citadas.has(f) && !(f in noSeDice)) mal(`la fila «${f}» del producto no la dice la página ni está en no_se_dice de docs/afirmaciones.json`);
  for (const f of Object.keys(noSeDice)) {
    if (!filas.has(f)) mal(`no_se_dice «${f}» ya no es una fila de «## Qué hace»`);
    else if (citadas.has(f)) mal(`no_se_dice «${f}», pero la página la cita`);
    else lineas.push(`· «${f}» no se dice: ${noSeDice[f]}`);
  }
  return { lineas, fallas, conFila, sinFila };
}

/** Ítems de las etapas de #roadmap: cada `stageN.iM` dice en `etapas` de docs/afirmaciones.json su
    fase y el ID del plan que lo respalda. Uno sin hacer tiene que estar en `quedan` de su fase;
    uno hecho, no. Así, cuando un ID cierra o se reabre, --check lo ve. `backlog` = la cifra de
    cerrados, que escribe --aplicar. */
function evaluarEtapas(j, html) {
  const lineas = [];
  let fallas = 0, n = 0;
  const mal = (m) => { fallas++; lineas.push(`✗ ${m}`); };
  let etapas;
  try { ({ etapas } = JSON.parse(readFileSync(RUTA_AFIRMACIONES, 'utf8'))); } catch { return { lineas, fallas, n }; }
  if (!etapas || typeof etapas !== 'object') { mal('docs/afirmaciones.json sin el objeto "etapas" (ítems de #roadmap)'); return { lineas, fallas, n }; }
  const enPagina = new Map();
  for (const art of html.matchAll(/<article\b[^>]*\bdata-fase="(\d+)"[^>]*>([\s\S]*?)<\/article>/g)) {
    for (const li of art[2].matchAll(/<li\b([^>]*)\bdata-i18n="(stage\d+\.i\d+)"/g)) {
      enPagina.set(li[2], { fase: art[1], hecho: /\bclass="[^"]*\bdone\b/.test(li[1]), idx: html.indexOf(`data-i18n="${li[2]}"`) });
    }
  }
  for (const [clave, p] of enPagina) if (!(clave in etapas)) mal(`ítem ${clave} de #roadmap (index.html:${linea(html, p.idx)}) sin ID en "etapas" de docs/afirmaciones.json`);
  for (const [clave, e] of Object.entries(etapas)) {
    const p = enPagina.get(clave);
    if (!p) { mal(`etapas: ${clave} ya no está en #roadmap`); continue; }
    const donde = `index.html:${linea(html, p.idx)}`;
    const f = j.fases[e.fase];
    if (String(e.fase) !== p.fase) { mal(`etapas: ${clave} dice Fase ${e.fase}, pero está en la etapa data-fase=${p.fase} (${donde})`); continue; }
    if (!f) { mal(`etapas: ${clave}: Fase ${e.fase} no está en docs/producto.json`); continue; }
    if (e.hecho !== p.hecho) { mal(`etapas: ${clave} la página lo marca ${p.hecho ? 'hecho' : 'sin hacer'} y docs/afirmaciones.json ${e.hecho ? 'hecho' : 'sin hacer'} (${donde})`); continue; }
    if (e.id === 'backlog') { if (!e.hecho) mal(`etapas: ${clave} (backlog) tiene que ir hecho`); else n++; continue; }
    if (e.criterio) {
      if (e.hecho) mal(`etapas: ${clave}: un «criterio» es para un ítem sin hacer`);
      else if (!f.quedan.length) mal(`etapas: ${clave} sin hacer por el criterio «${e.criterio}», pero la Fase ${e.fase} está completa: decidir si se cumplió (${donde})`);
      else n++;
      continue;
    }
    if (e.fila || e.codigo) {
      if (!e.hecho) mal(`etapas: ${clave}: «fila»/«codigo» respaldan un ítem hecho; uno sin hacer cita su ID de «quedan»`);
      else if (e.fila && !j.que_hace.includes(e.fila)) mal(`etapas: ${clave}: la fila «${e.fila}» ya no está en «## Qué hace»`);
      else if (e.codigo && typeof (j.codigo || {})[e.codigo] === 'string') mal(`etapas: ${clave} cita ${e.codigo}, que ya no dice «${j.codigo[e.codigo]}»`);
      else if (e.codigo && !(j.codigo || {})[e.codigo]) mal(`etapas: ${clave} cita ${e.codigo}, ${j.codigo && e.codigo in j.codigo ? 'que ya no está en origin/dev' : 'sin medir: corré --medir'}`);
      else n++;
      continue;
    }
    if (!Array.isArray(f.ids)) { mal(`etapas: ${clave}: docs/producto.json no tiene los IDs de la Fase ${e.fase}: corré --medir`); continue; }
    if (!f.ids.includes(e.id)) { mal(`etapas: ${clave} cita ${e.id}, que no es un ID de la Fase ${e.fase} (${f.ids.join(', ')})`); continue; }
    const abierto = f.quedan.includes(e.id);
    if (e.hecho && abierto) mal(`etapas: ${clave} marcado hecho, pero ${e.id} sigue en «quedan» de la Fase ${e.fase} (${donde})`);
    else if (!e.hecho && !abierto) mal(`etapas: ${clave} sin hacer, pero ${e.id} ya no está en «quedan» de la Fase ${e.fase}: marcarlo hecho o cambiar el ítem (${donde})`);
    else n++;
  }
  return { lineas, fallas, n };
}

function check() {
  const j = leerJson();
  const { html, i18n } = leerSitio();
  const r = evaluar(j, html, i18n, false);
  for (const l of r.lineas) console.log(l);
  console.log(`cifras: origin/dev ${j.commit_dev} (${j.fecha_dev}) · ${r.fallas ? `${r.fallas} desvío(s)` : 'la página coincide con el panel'}`);
  const af = evaluarAfirmaciones(j, html);
  for (const l of af.lineas) console.log(l);
  console.log(`afirmaciones: ${af.conFila} con fila, ${af.sinFila} sin fila (Pendiente de Benjamin)${af.fallas ? ` · ${af.fallas} desvío(s)` : ''}`);
  const et = evaluarEtapas(j, html);
  for (const l of et.lineas) console.log(l);
  console.log(`etapas: ${et.n} ítems de #roadmap con su ID del plan${et.fallas ? ` · ${et.fallas} desvío(s)` : ''}`);
  process.exit(r.fallas || af.fallas || et.fallas ? 1 : 0);
}

function aplicar() {
  const j = leerJson();
  const { html, i18n } = leerSitio();
  const r = evaluar(j, html, i18n, true);
  if (r.html !== html) writeFileSync(RUTA_HTML, r.html);
  if (r.i18n !== i18n) writeFileSync(RUTA_I18N, r.i18n);
  const despues = evaluar(j, r.html, r.i18n, false);
  for (const l of despues.lineas) console.log(l);
  console.log(`aplicado: ${r.cambios} cambios`);
  process.exit(despues.fallas ? 1 : 0);
}

/** Lo que hay que releer en una FIDELIDAD: el diff del producto desde la última. */
function diff() {
  const dir = checkoutPedido();
  if (!dir) fallo(`--diff necesita la historia de Brunell_Node (${COMO_ADJUNTAR})`);
  const texto = readFileSync(RUTA_AFIRMACIONES, 'utf8');
  const desde = JSON.parse(texto).revisado_hasta;
  if (!desde) fallo('docs/afirmaciones.json no tiene «revisado_hasta» (el commit de la última FIDELIDAD)');
  if (!flag('--sin-red') && git(dir, 'fetch', '-q', 'origin', REFSPEC_DEV).status !== 0) aviso('sin red, comparo con el origin/dev local');
  if (git(dir, 'cat-file', '-e', `${desde}^{commit}`).status !== 0) fallo(`${dir} no tiene el commit ${desde} (clon superficial: git fetch --unshallow origin)`);
  const hasta = git(dir, 'rev-parse', '--short=12', 'origin/dev').stdout.trim();
  const d = git(dir, 'diff', `${desde}..origin/dev`, '--', 'README.md', 'docs/ROADMAP.md');
  if (d.status !== 0) fallo(`git diff falló (${d.stderr.trim()})`);
  process.stdout.write(d.stdout);
  const n = git(dir, 'rev-list', '--count', `${desde}..origin/dev`).stdout.trim();
  console.log(`${desde}..${hasta}: ${n} commits, ${d.stdout ? 'con' : 'sin'} cambios en README.md y docs/ROADMAP.md`);
  // El código que respalda cada frase también cambia, aunque el README no diga nada: qué frases releer.
  const { afirmaciones = {}, etapas = {} } = JSON.parse(texto);
  const porRuta = new Map();
  for (const [clave, e] of Object.entries({ ...afirmaciones, ...etapas })) for (const r of [].concat(e.codigo || [])) porRuta.set(r, [...(porRuta.get(r) || []), clave]);
  const tocadas = porRuta.size ? git(dir, 'diff', '--name-only', `${desde}..origin/dev`, '--', ...porRuta.keys()).stdout.split('\n').filter(Boolean) : [];
  for (const r of tocadas) console.log(`releer ${porRuta.get(r).join(', ')}: cambió ${r} (git -C ${dir} diff ${desde}..origin/dev -- ${r})`);
  if (flag('--marcar')) {
    writeFileSync(RUTA_AFIRMACIONES, texto.replace(/("revisado_hasta": )"[^"]*"/, (_, a) => `${a}"${hasta}"`));
    console.log(`marcado: revisado hasta ${hasta}`);
  }
}

const modos = args.filter((a) => ['--medir', '--check', '--aplicar', '--json', '--diff'].includes(a));
if (modos.length > 1 || args.some((a) => a.startsWith('--') && !['--medir', '--check', '--aplicar', '--json', '--diff', '--marcar', '--brunell', '--sin-red', '--panel-cmd', '--raiz'].includes(a))) {
  console.error('uso: node tools/producto.mjs [--medir [--brunell <dir>] [--sin-red] [--panel-cmd <cmd>] | --check | --aplicar | --json | --diff [--marcar]] [--raiz <dir>]');
  process.exit(2);
}
if (modos[0] === '--medir') medir();
else if (modos[0] === '--aplicar') aplicar();
else if (modos[0] === '--diff') diff();
else if (modos[0] === '--json') { if (!existsSync(RUTA_JSON)) fallo('corré --medir (no existe docs/producto.json)'); process.stdout.write(readFileSync(RUTA_JSON, 'utf8')); }
else check();
