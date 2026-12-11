#!/usr/bin/env node
/* El loop sin memoria: decide la próxima iteración a partir de MEJORAS.md y vigila que ese
   archivo, docs/ROUTINE.md y docs/producto.json no se degraden.

     node tools/loop.mjs --siguiente [--reclamar] [--archivo <ruta>] [--sin-git] [--raiz <dir>]
         Lee la bitácora de origin/master (MEJORAS.md, BITACORA_ARCHIVO.md y docs/bitacora/*.md)
         —sin remoto o con --sin-git, los archivos locales, con AVISO—, calcula N, el modo por
         N mod 4, el ítem y la rama, y pregunta a GitHub si ya hay un PR abierto para N.
         Imprime una línea `N=… modo=… eje=… item="…" motivo="…" cifras=… rama=loop/N-slug`.
         Con --reclamar (iteraciones simultáneas) además reserva N en el remoto con un reclamo
         atómico (ver «Reclamos») y agrega `corrida=… vence=…` a la línea: N y el ítem saltan
         los reclamos vigentes de otras corridas.
         Salida: 0 decidido · 2 no puede decidir · 3 ya hay PR abierto para esa iteración ·
         4 tope de corridas simultáneas (LOOP_MAX_PARALELO) o no se pudo reclamar.
     node tools/loop.mjs --candado <cifras|fusion> --corrida <id> [--minutos m]
         Toma un candado compartido por las corridas simultáneas: `cifras` (sólo su dueño mide y
         aplica docs/producto.json) y `fusion` (una sola corrida a la vez integra origin/master y
         fusiona su PR). Salida: 0 tomado (o ya era suyo) · 4 lo tiene otra corrida.
     node tools/loop.mjs --soltar --corrida <id> [--clave <clave>]
         Libera los reclamos vigentes de esa corrida (todos o uno). Nunca borra una ref.
     node tools/loop.mjs --reclamos
         Lista los reclamos del remoto: clave, estado (vigente, vencido, liberado), N, ítem y corrida.
     node tools/loop.mjs --check [--en-curso] [--archivo <ruta>] [--sin-git] [--raiz <dir>]
         Ocho guardas sobre los archivos locales; una línea `FALLA guarda n: …` por falla.
         Salida: 0 ok · 1 hay fallas · 2 no evaluable. Con --en-curso las entradas de la
         bitácora pueden decir «PR: pendiente».

   Reclamos. Cada clave (`iter/<N>`, `cifras`, `fusion`) es una ref `refs/loop-claims/<clave>` del
   remoto cuya punta es un commit vacío con los campos del reclamo. Crearla empuja un commit sin
   padre: si la ref ya existe el push no es fast-forward y el remoto lo rechaza (sin --force). Tomar
   un reclamo vencido, renovarlo o liberarlo empuja un hijo de la punta que se leyó: si otra corrida
   la movió en el medio, también se rechaza. Así reclamar es atómico sin borrar refs ni forzar.
   Variables: LOOP_REMOTO (nombre del remoto, por defecto origin; las pruebas usan un bare local),
   LOOP_MAX_PARALELO (tope de iteraciones vigentes a la vez, por defecto 3), LOOP_RECLAMO_MIN
   (vencimiento de un reclamo de iteración, por defecto 120 min: el presupuesto es de 90),
   LOOP_CORRIDA (id de la corrida; si falta se genera y se imprime). */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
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
const DIR_FRAGMENTOS = 'docs/bitacora';
const PREFIJO_RECLAMOS = 'refs/loop-claims/';
const REMOTO = process.env.LOOP_REMOTO || 'origin';
const entero = (v, def) => (/^\d+$/.test(String(v ?? '')) && +v > 0 ? +v : def);
const MAX_PARALELO = entero(process.env.LOOP_MAX_PARALELO, 3);
const MIN_RECLAMO = entero(process.env.LOOP_RECLAMO_MIN, 120);
const MIN_CANDADO = { cifras: 120, fusion: 20 };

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

const git = (...a) => spawnSync('git', ['-C', raiz, ...a], { encoding: 'utf8' });

/** Texto del archivo en <remoto>/master; null si no está ahí. Lanza si no hay remoto. */
function deMaster(rutaRel) {
  const r = git('show', `${REMOTO}/master:${rutaRel}`);
  if (r.status === 0) return r.stdout;
  if (/exists on disk, but not in|does not exist in/.test(r.stderr)) return null;
  throw new Error(r.stderr.trim().split('\n')[0]);
}
const local = (ruta) => (existsSync(ruta) ? readFileSync(ruta, 'utf8') : null);

/** Fragmentos de bitácora (`docs/bitacora/<N>.md`, uno por iteración): así dos iteraciones
    simultáneas no editan las mismas líneas de MEJORAS.md. Devuelve [{ nombre, texto }]. */
function fragmentosLocales() {
  const dir = join(raiz, DIR_FRAGMENTOS);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /\.md$/.test(f)).sort().map((f) => ({ nombre: f, texto: readFileSync(join(dir, f), 'utf8') }));
}
function fragmentosDeMaster() {
  const r = git('ls-tree', '--name-only', `${REMOTO}/master`, `${DIR_FRAGMENTOS}/`);
  if (r.status !== 0) throw new Error(r.stderr.trim().split('\n')[0]);
  return r.stdout.split('\n').filter((f) => /\.md$/.test(f)).sort().map((f) => ({ nombre: f.split('/').pop(), texto: deMaster(f) || '' }));
}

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

/** Ítems de la hoja de ruta: `N. **Título** · Eje. …` o `N. ~~**Título**~~ hecho en #k · Eje.` */
function hoja(texto) {
  const items = [];
  for (const l of texto.split('\n')) {
    const m = /^\s*(\d+)\.\s+(~~)?\*\*(.+?)\*\*(~~)?\s*(.*)$/.exec(l);
    if (!m) continue;
    const resto = m[5];
    const hecho = /hecho en #(\d+)/.exec(resto);
    const eje = /·\s*([^.·]+?)\s*\./.exec(resto);
    items.push({ n: +m[1], titulo: m[3].replace(/`/g, ''), tachado: !!(m[2] || m[4]), pr: hecho ? +hecho[1] : null, eje: eje ? eje[1].trim() : '' });
  }
  return items;
}

/** Viñetas de primer nivel de una sección (sólo su primera línea). */
const vinetas = (texto) => texto.split('\n').filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim());

function leerTodo() {
  let mejoras, archivo, fragmentos = [], origen = `${REMOTO}/master`;
  if (sinGit) {
    mejoras = local(archivoMejoras);
    archivo = local(join(raiz, 'BITACORA_ARCHIVO.md'));
    fragmentos = fragmentosLocales();
    origen = archivoMejoras;
    aviso(`sin git: leo ${archivoMejoras}`);
  } else {
    try {
      mejoras = deMaster('MEJORAS.md');
      archivo = deMaster('BITACORA_ARCHIVO.md');
      fragmentos = fragmentosDeMaster();
      if (mejoras == null) {
        aviso('MEJORAS.md todavía no está en origin/master: la bitácora fusionada está vacía, uso el archivo local para las reglas');
        mejoras = local(archivoMejoras);
        origen = `${archivoMejoras} (sin bitácora fusionada)`;
        if (mejoras != null) mejoras = { reglas: mejoras, bitacoraVacia: true };
      }
    } catch (e) {
      aviso(`sin remoto (${e.message}): leo el archivo local`);
      mejoras = local(archivoMejoras);
      archivo = local(join(raiz, 'BITACORA_ARCHIVO.md'));
      fragmentos = fragmentosLocales();
      origen = archivoMejoras;
    }
  }
  if (mejoras == null) noEvaluable(`no pude leer MEJORAS.md (${origen})`);
  const bitacoraVacia = typeof mejoras === 'object';
  const texto = bitacoraVacia ? mejoras.reglas : mejoras;
  return { texto, archivo: archivo || '', fragmentos: fragmentos.map((f) => f.texto).join('\n'), bitacoraVacia, origen };
}

/* ---------- Reclamos (iteraciones simultáneas) ---------- */

const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const isoEn = (min) => new Date(Date.now() + min * 60000).toISOString().replace(/\.\d{3}Z$/, 'Z');
const nuevaCorrida = () => `${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}-${randomBytes(3).toString('hex')}`;

/** Campos `clave=valor` del mensaje de un reclamo. */
function campos(msg) {
  const c = {};
  for (const l of msg.split('\n')) {
    const m = /^([a-z_]+)=(.*)$/.exec(l.trim());
    if (m) c[m[1]] = m[2];
  }
  return c;
}

/** Reclamos del remoto: [{ clave, sha, n, item, modo, eje, corrida, vence, estado, vigente }]. Lanza sin remoto. */
function leerReclamos() {
  const ls = git('ls-remote', REMOTO, `${PREFIJO_RECLAMOS}*`);
  if (ls.status !== 0) throw new Error((ls.stderr || '').trim().split('\n')[0] || 'git ls-remote falló');
  const refs = ls.stdout.split('\n').filter(Boolean).map((l) => l.split('\t')).filter(([, r]) => r && r.startsWith(PREFIJO_RECLAMOS));
  if (!refs.length) return [];
  // Trae sólo los objetos de las puntas, sin escribir refs ni FETCH_HEAD: varias corridas en
  // worktrees del mismo repo no se pisan los candados de refs.
  const faltan = refs.map(([sha]) => sha).filter((sha) => git('cat-file', '-e', `${sha}^{commit}`).status !== 0);
  if (faltan.length) {
    const f = git('fetch', '-q', '--no-write-fetch-head', '--no-tags', REMOTO, ...faltan);
    if (f.status !== 0) throw new Error((f.stderr || '').trim().split('\n')[0] || 'git fetch de reclamos falló');
  }
  return refs.map(([sha, ref]) => {
    const log = git('log', '-1', '--format=%B', sha);
    const c = campos(log.status === 0 ? log.stdout : '');
    const vence = Date.parse(c.vence || '') || 0;
    const estado = c.estado || 'activo';
    return { clave: ref.slice(PREFIJO_RECLAMOS.length), sha, n: c.n ? +c.n : null, item: c.item || '', modo: c.modo || '', eje: c.eje || '', corrida: c.corrida || '', vence, venceIso: c.vence || '?', estado, vigente: estado === 'activo' && vence > Date.now() };
  });
}

/** Empuja un reclamo: commit vacío sin padre (crear) o hijo de `padre` (tomar uno vencido, renovar,
    liberar). El remoto rechaza el push si la ref ya existe o se movió: eso es lo atómico. */
function empujar(clave, datos, padre) {
  const msg = ['reclamo del loop', `clave=${clave}`, ...Object.entries(datos).map(([k, v]) => `${k}=${String(v).replace(/\s+/g, ' ')}`)].join('\n');
  const arbol = spawnSync('git', ['-C', raiz, 'hash-object', '-t', 'tree', '-w', '--stdin'], { input: '', encoding: 'utf8' });
  if (arbol.status !== 0) throw new Error(arbol.stderr.trim());
  const env = { ...process.env, GIT_AUTHOR_NAME: 'loop', GIT_AUTHOR_EMAIL: 'loop@localhost', GIT_COMMITTER_NAME: 'loop', GIT_COMMITTER_EMAIL: 'loop@localhost' };
  const c = spawnSync('git', ['-C', raiz, 'commit-tree', arbol.stdout.trim(), ...(padre ? ['-p', padre] : []), '-m', msg], { encoding: 'utf8', env });
  if (c.status !== 0) throw new Error(c.stderr.trim());
  const p = git('push', '-q', REMOTO, `${c.stdout.trim()}:${PREFIJO_RECLAMOS}${clave}`);
  return p.status === 0;
}

function corridaPedida() {
  const c = opt('--corrida') || process.env.LOOP_CORRIDA;
  if (!c || !/^[\w.-]{3,64}$/.test(c)) noEvaluable('falta --corrida <id> (el que imprimió --siguiente --reclamar)');
  return c;
}

/* ---------- --siguiente ---------- */

/** Elige modo, ítem y eje para N. `enCurso`: reclamos vigentes de otras corridas, cuyos ítems no se repiten. */
function decidir(N, secs, bit, enCurso) {
  const tomados = new Set(enCurso.map((r) => slug(r.item)));
  const libre = (t) => !tomados.has(slug(t.replace(/`/g, '').replace(/\s+/g, ' ').trim()));
  const ultima = bit.length ? bit.reduce((a, b) => (b.n > a.n ? b : a)) : null;
  const pendientesCalidad = vinetas(secs.get('Calidad: pendientes'));

  const expansion = (motivoPrevio) => {
    const pendientes = hoja(secs.get('Hoja de ruta')).filter((i) => !i.tachado && libre(i.titulo));
    if (!pendientes.length) noEvaluable('la hoja de ruta no tiene pendientes libres: hay que reponerla');
    // La expansión anterior es la de mayor número menor que N, fusionada o en curso en paralelo.
    const previas = [...bit.filter((e) => e.modo === 'EXPANSION'), ...enCurso.filter((r) => r.modo === 'EXPANSION').map((r) => ({ n: r.n, eje: r.eje, modo: 'EXPANSION' }))]
      .filter((e) => e.n < N).sort((a, b) => b.n - a.n);
    const expansionPrevia = previas[0];
    let elegido = pendientes[0];
    const ejeAnterior = ultima ? ultima.eje : null;
    let motivo = `${motivoPrevio}; primer pendiente de la Hoja${ejeAnterior ? `; eje distinto de ${ejeAnterior}` : ''}`;
    if (expansionPrevia && elegido.eje === expansionPrevia.eje) {
      const otro = pendientes.slice(0, 3).find((i) => i.eje !== expansionPrevia.eje);
      if (otro) { elegido = otro; motivo = `${motivoPrevio}; el primero («${pendientes[0].titulo}») repite el eje ${expansionPrevia.eje} de la expansión anterior (iteración ${expansionPrevia.n})`; }
    }
    return { modo: 'EXPANSION', item: elegido.titulo, eje: elegido.eje || '?', motivo, alta: false };
  };

  const alta = pendientesCalidad.find((p) => /\*\*Alta\*\*/.test(p) && libre(p.replace(/\*\*Alta\*\*:?\s*/, '')));
  if (alta) return { modo: 'CALIDAD', item: alta.replace(/\*\*Alta\*\*:?\s*/, ''), eje: 'Calidad', motivo: 'pendiente Alta va antes que todo', alta: true };
  const modo = MODOS[N % 4];
  const ocupado = (item) => (libre(item) ? null : `N mod 4 = ${N % 4}; «${item.slice(0, 40)}» ya está en curso en otra corrida`);
  if (modo === 'FIDELIDAD') {
    const item = 'Revisión de fidelidad contra origin/dev de Brunell_Node';
    const o = ocupado(item);
    return o ? expansion(o) : { modo, item, eje: 'Fidelidad', motivo: `N mod 4 = ${N % 4}`, alta: false };
  }
  if (modo === 'CALIDAD') {
    const libres = pendientesCalidad.filter((p) => libre(p));
    if (libres.length) return { modo, item: libres[0], eje: 'Calidad', motivo: `N mod 4 = 3; ${libres[0] === pendientesCalidad[0] ? 'primer pendiente de Calidad' : 'primer pendiente de Calidad libre (los anteriores están en curso)'}`, alta: false };
    const item = 'QA activa en Chromium y comparar la Routine con docs/ROUTINE.md';
    const o = ocupado(item);
    return o ? expansion(o) : { modo, item, eje: 'Calidad', motivo: 'N mod 4 = 3; sin pendientes de Calidad', alta: false };
  }
  return expansion(`N mod 4 = ${N % 4}`);
}

function siguiente() {
  const reclamar = flag('--reclamar');
  if (reclamar && sinGit) noEvaluable('--reclamar necesita el remoto (sin --sin-git ni --archivo)');
  const { texto, archivo, fragmentos, bitacoraVacia } = leerTodo();
  const secs = secciones(texto);
  for (const s of ['Hoja de ruta', 'Calidad: pendientes', 'Bitácora']) if (!secs.has(s)) noEvaluable(`MEJORAS.md mal formado: falta «## ${s}»`);
  const bit = bitacoraVacia ? [] : [...entradas(secs.get('Bitácora')), ...entradas(archivo), ...entradas(fragmentos)];
  const fusionadas = new Set(bit.map((e) => e.n));
  const corrida = reclamar ? (process.env.LOOP_CORRIDA || nuevaCorrida()) : null;

  let N, d, vence;
  for (let intento = 1; ; intento++) {
    let reclamos = [];
    if (!sinGit) {
      try { reclamos = leerReclamos(); } catch (e) {
        if (reclamar) noEvaluable(`no pude leer los reclamos de ${REMOTO} (${e.message})`);
        aviso(`no pude leer los reclamos de ${REMOTO} (${e.message}): decido sin ellos`);
      }
    }
    const iter = reclamos.filter((r) => /^iter\/\d+$/.test(r.clave));
    const enCurso = iter.filter((r) => r.vigente && r.corrida !== corrida && !fusionadas.has(r.n));
    if (reclamar && enCurso.length >= MAX_PARALELO) {
      console.log(`tope de corridas simultáneas: ${enCurso.length} vigentes (LOOP_MAX_PARALELO=${MAX_PARALELO}): ${enCurso.map((r) => `N=${r.n} hasta ${r.venceIso}`).join(', ')}`);
      process.exit(4);
    }
    // N: el menor número sin fusionar y sin reclamo vigente, hasta uno más que el mayor conocido. Un
    // reclamo vencido o liberado sin entrada fusionada deja su N libre (la corrida murió o descartó).
    const ocupados = new Set(enCurso.map((r) => r.n));
    const tope = Math.max(0, ...fusionadas, ...iter.map((r) => r.n || 0)) + 1;
    N = 1;
    while (N < tope && (fusionadas.has(N) || ocupados.has(N))) N++;
    if (fusionadas.has(N) || ocupados.has(N)) N = tope;
    d = decidir(N, secs, bit, enCurso);
    d.item = d.item.replace(/`/g, '').replace(/\s+/g, ' ').trim();
    if (!reclamar) break;
    vence = isoEn(MIN_RECLAMO);
    const previo = iter.find((r) => r.clave === `iter/${N}`);
    let ok = false;
    try { ok = empujar(`iter/${N}`, { n: N, modo: d.modo, eje: d.eje, item: d.item, corrida, vence, estado: 'activo' }, previo ? previo.sha : null); } catch (e) { noEvaluable(`no pude reclamar iter/${N} (${e.message})`); }
    if (ok) break;
    if (intento >= 6) { console.log(`no pude reclamar una iteración tras ${intento} intentos: otras corridas ganaron cada vez`); process.exit(4); }
    aviso(`otra corrida reclamó iter/${N} en el medio: reintento (${intento})`);
    dormir(150 + Math.floor(Math.random() * 600));
  }
  const { modo, item, eje, motivo, alta } = d;

  const p = spawnSync(process.execPath, [join(raiz, 'tools', 'producto.mjs'), '--check', '--raiz', raiz], { encoding: 'utf8' });
  const cifras = p.status === 0 ? 'ok' : p.status === 1 ? 'desvío' : 'sin medir';
  if (p.status === 2) aviso(`cifras sin medir: ${(p.stderr || '').trim().split('\n').pop()}`);

  const extra = reclamar ? ` corrida=${corrida} vence=${vence}` : '';
  const gh = spawnSync('gh', ['api', `repos/${REPO}/pulls?state=open`, '--jq', '.[] | {number,title}'], { encoding: 'utf8' });
  if (gh.status !== 0) aviso(`no pude listar PRs (${(gh.stderr || gh.error?.message || '').trim().split('\n')[0] || 'gh no respondió'})`);
  else {
    for (const l of gh.stdout.split('\n').filter(Boolean)) {
      let pr;
      try { pr = JSON.parse(l); } catch { continue; }
      if (new RegExp(`Iteración\\s+${N}\\b`).test(pr.title)) {
        console.log(`ya hay PR #${pr.number} para la iteración ${N}: ${pr.title}${extra}`);
        process.exit(3);
      }
    }
  }
  const rama = ramaLibre(`loop/${N}-${slug(modo === 'FIDELIDAD' && !alta ? 'fidelidad' : item)}`);
  console.log(`N=${N} modo=${modo} eje=${eje} item="${item}" motivo="${motivo}" cifras=${cifras} rama=${rama}${extra}`);
}

/* ---------- --candado, --soltar, --renovar, --reclamos ---------- */

function candado() {
  const clave = opt('--candado');
  if (!['cifras', 'fusion'].includes(clave)) noEvaluable('--candado toma cifras o fusion');
  const corrida = corridaPedida();
  const min = entero(opt('--minutos'), MIN_CANDADO[clave]);
  for (let intento = 1; intento <= 3; intento++) {
    let reclamos;
    try { reclamos = leerReclamos(); } catch (e) { noEvaluable(`no pude leer los reclamos de ${REMOTO} (${e.message})`); }
    const actual = reclamos.find((r) => r.clave === clave);
    if (actual && actual.vigente && actual.corrida !== corrida) {
      console.log(`ocupado: ${clave} lo tiene la corrida ${actual.corrida} hasta ${actual.venceIso}`);
      process.exit(4);
    }
    const vence = isoEn(min);
    let ok;
    try { ok = empujar(clave, { corrida, vence, estado: 'activo' }, actual ? actual.sha : null); } catch (e) { noEvaluable(`no pude tomar ${clave} (${e.message})`); }
    if (ok) { console.log(`tomado: ${clave} corrida=${corrida} vence=${vence}`); return; }
    dormir(150 + Math.floor(Math.random() * 400));
  }
  console.log(`ocupado: otra corrida tomó ${clave} en el medio`);
  process.exit(4);
}

/** --soltar (estado=liberado) y --renovar (vence de nuevo): hijos de la punta, nunca un borrado. */
function cambiarPropios(estado) {
  const corrida = corridaPedida();
  const solo = opt('--clave');
  let reclamos;
  try { reclamos = leerReclamos(); } catch (e) { noEvaluable(`no pude leer los reclamos de ${REMOTO} (${e.message})`); }
  const propios = reclamos.filter((r) => r.corrida === corrida && r.estado === 'activo' && (!solo || r.clave === solo));
  if (!propios.length) { console.log(`nada que ${estado === 'liberado' ? 'soltar' : 'renovar'}: la corrida ${corrida} no tiene reclamos activos${solo ? ` en ${solo}` : ''}`); return; }
  let fallas = 0;
  for (const r of propios) {
    const min = r.clave.startsWith('iter/') ? MIN_RECLAMO : MIN_CANDADO[r.clave] || MIN_RECLAMO;
    const datos = r.clave.startsWith('iter/') ? { n: r.n, modo: r.modo, eje: r.eje, item: r.item } : {};
    const vence = estado === 'liberado' ? new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') : isoEn(min);
    let ok = false;
    try { ok = empujar(r.clave, { ...datos, corrida, vence, estado }, r.sha); } catch (e) { aviso(e.message); }
    if (ok) console.log(`${estado === 'liberado' ? 'soltado' : 'renovado'}: ${r.clave}${estado === 'activo' ? ` vence=${vence}` : ''}`);
    else { fallas++; console.log(`no pude ${estado === 'liberado' ? 'soltar' : 'renovar'} ${r.clave}: otra corrida lo tomó (estaba vencido)`); }
  }
  if (fallas) process.exit(1);
}

function listarReclamos() {
  let reclamos;
  try { reclamos = leerReclamos(); } catch (e) { noEvaluable(`no pude leer los reclamos de ${REMOTO} (${e.message})`); }
  if (!reclamos.length) { console.log(`sin reclamos en ${REMOTO}`); return; }
  for (const r of reclamos.sort((a, b) => a.clave.localeCompare(b.clave, 'es', { numeric: true }))) {
    const estado = r.estado === 'liberado' ? 'liberado' : r.vigente ? 'vigente' : 'vencido';
    console.log(`${r.clave} · ${estado} · corrida=${r.corrida} · vence=${r.venceIso}${r.n ? ` · N=${r.n} · ${r.modo} · ${r.item}` : ''}`);
  }
}

/** La rama es determinista: si una sesión anterior la empujó y murió antes del PR, el push de la
    siguiente sería rechazado y, sin force ni delete, el loop quedaría trabado. Se toma la primera
    libre en origin (`-2`, `-3`…). Sin remoto, se avisa y se usa la base. */
function ramaLibre(base) {
  const existe = (r) => {
    const q = git('ls-remote', '--heads', REMOTO, r);
    if (q.status !== 0) throw new Error((q.stderr || q.error?.message || '').trim().split('\n')[0] || 'git ls-remote falló');
    return q.stdout.trim().length > 0;
  };
  try {
    if (!existe(base)) return base;
    let k = 2;
    while (existe(`${base}-${k}`)) k++;
    aviso(`${base} ya existe en ${REMOTO} sin PR: uso ${base}-${k}`);
    return `${base}-${k}`;
  } catch (e) {
    aviso(`no pude consultar las ramas de ${REMOTO} (${e.message}): uso ${base}`);
    return base;
  }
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
  const pendientes = items.filter((i) => !i.tachado);
  if (pendientes.length < MIN_PENDIENTES) falla(2, `la hoja de ruta tiene ${pendientes.length} pendientes (mínimo ${MIN_PENDIENTES}): reponer`);
  for (const i of items) if (i.tachado && i.pr == null) falla(3, `ítem ${i.n} «${i.titulo}» tachado sin «hecho en #n»`);

  // 4 y 5. bitácora: MEJORAS.md, BITACORA_ARCHIVO.md y un fragmento por iteración en docs/bitacora/.
  const fragmentos = fragmentosLocales();
  for (const f of fragmentos) {
    const es = entradas(f.texto);
    const n = /^(\d+)\.md$/.exec(f.nombre);
    if (!n) falla(4, `${DIR_FRAGMENTOS}/${f.nombre}: el nombre tiene que ser <N>.md`);
    else if (es.length !== 1) falla(4, `${DIR_FRAGMENTOS}/${f.nombre}: tiene ${es.length} entradas (va una sola, la de la iteración ${n[1]})`);
    else if (es[0].n !== +n[1]) falla(4, `${DIR_FRAGMENTOS}/${f.nombre}: dice «Iteración ${es[0].n}» y el archivo es de la ${n[1]}`);
  }
  const bit = [...entradas(secs.get('Bitácora') || ''), ...entradas(archivoBit), ...fragmentos.flatMap((f) => entradas(f.texto))];
  const nums = bit.map((e) => e.n).sort((a, b) => a - b);
  const max = nums.length ? nums[nums.length - 1] : 0;
  const huecos = [];
  for (let k = 1; k <= max; k++) {
    const veces = nums.filter((n) => n === k).length;
    // Con iteraciones simultáneas la k+1 puede fusionarse antes que la k: un hueco es una corrida en
    // curso (o abandonada, y la próxima que reclame reusa su número). Se avisa; repetir sí falla.
    if (veces === 0) huecos.push(k);
    if (veces > 1) falla(4, `la iteración ${k} está repetida (${veces} veces)`);
  }
  if (huecos.length) aviso(`guarda 4: falta(n) la(s) iteración(es) ${huecos.join(', ')} en la bitácora (en curso en otra corrida o abandonada; \`node tools/loop.mjs --reclamos\` dice cuál)`);
  if (!bit.length) falla(5, 'la bitácora no tiene entradas');
  for (const e of [...bit].sort((a, b) => a.n - b.n)) {
    if (!/\*\*Siguiente:\*\*/.test(e.cuerpo)) falla(5, `la iteración ${e.n} no tiene «**Siguiente:**»`);
    if (!/PR: #\d+/.test(e.cuerpo)) {
      if (enCurso && /PR: pendiente/.test(e.cuerpo)) { /* todavía no hay número */ }
      else falla(5, `la iteración ${e.n} no tiene «PR: #n»${/PR: pendiente/.test(e.cuerpo) ? ' (dice «PR: pendiente»; --en-curso lo acepta)' : ''}`);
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
        // Sólo lo que parece un archivo relativo del repo (`tools/x.mjs`, `CLAUDE.md`); `origin/master` o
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

  for (const f of fallas) console.log(f);
  if (fallas.length) { console.log(`${fallas.length} falla(s).`); process.exit(1); }
  console.log(`OK · ${bit.length} iteración(es) en la bitácora · ${pendientes.length} pendientes en la hoja · prompt de la Routine ${bytesPrompt} bytes · MEJORAS.md ${bytes} bytes`);
}

const MODOS_CLI = ['--siguiente', '--check', '--candado', '--soltar', '--renovar', '--reclamos'];
const modos = args.filter((a) => MODOS_CLI.includes(a));
const validos = [...MODOS_CLI, '--en-curso', '--archivo', '--sin-git', '--raiz', '--reclamar', '--corrida', '--clave', '--minutos'];
if (modos.length !== 1 || args.some((a) => a.startsWith('--') && !validos.includes(a))) {
  console.error('uso: node tools/loop.mjs (--siguiente [--reclamar] | --check [--en-curso] | --candado <cifras|fusion> --corrida <id> [--minutos m] | --soltar --corrida <id> [--clave k] | --renovar --corrida <id> | --reclamos) [--archivo <ruta>] [--sin-git] [--raiz <dir>]');
  process.exit(2);
}
({ '--siguiente': siguiente, '--check': check, '--candado': candado, '--soltar': () => cambiarPropios('liberado'), '--renovar': () => cambiarPropios('activo'), '--reclamos': listarReclamos })[modos[0]]();
