#!/usr/bin/env node
/* Comprobación estática del sitio: sintaxis de los JS, paridad de claves entre el HTML
   (español) y assets/js/i18n.js (inglés), anclas, ids, imágenes sin alt, rutas locales
   que no existen y hosts externos fuera de la lista permitida.

     node tools/check.mjs [--raiz <dir>]

   Salida: una línea `FALLA <archivo>:<línea> <motivo>` por caso, `AVISO …` por lo que no
   falla y, al final, un resumen. Un texto igual en español y en inglés es FALLA salvo que esté en
   IGUALES_A_PROPOSITO con su motivo. Códigos de salida: 0 ok · 1 hay
   fallas · 2 no evaluable (i18n.js no evalúa).

   Por qué: applyLang cae al español en silencio si falta una clave, y nadie vigila anclas,
   ids ni hosts externos en una página que promete que nada sale a internet. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Tráfico externo admitido: ninguno desde que las fuentes son propias (assets/fonts/). Sumar un
// host acá es decidir que la página sale a internet: pasa por «Pendiente de Benjamin».
const HOSTS_PERMITIDOS = [];
const EXCLUIR_DIRS = new Set(['.git', 'tools', 'node_modules', 'docs']);
const VACIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const ETIQUETAS_CONTADAS = ['br', 'b', 'em', 'strong'];
// Claves que se escriben igual en es y en a propósito, con el motivo. Cualquier otra clave con
// el mismo texto en los dos idiomas es una traducción que falta (FALLA); una excepción que ya no
// hace falta, también.
const IGUALES_A_PROPOSITO = {
  'nav.dashboards': 'préstamo: así se llaman los paneles en la app',
  'dash.tab1': 'nombre de la vista en la app',
  'views.2': 'nombre de la vista en la app',
  'rule.when': 'un horario: 22:00 – 06:00',
  'diagram.monitor': 'la palabra es igual en los dos idiomas',
};

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const rel = (p) => relative(raiz, p).split('\\').join('/');

const fallas = [];
const avisos = [];
const falla = (archivo, lineaN, motivo) => fallas.push(`FALLA ${archivo}:${lineaN} ${motivo}`);

/* ---------- 1. Sintaxis de los JS ---------- */

const dirJs = join(raiz, 'assets', 'js');
const archivosJs = existsSync(dirJs) ? readdirSync(dirJs).filter((f) => f.endsWith('.js')).sort().map((f) => join(dirJs, f)) : [];
for (const f of archivosJs) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.log(`FALLA ${rel(f)} no pasa node --check:\n${r.stderr.trim()}`);
    process.exit(1);
  }
}

/* ---------- 2. Evaluar i18n.js ---------- */

const rutaI18n = join(dirJs, 'i18n.js');
let en;
try {
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(rutaI18n, 'utf8'), sandbox, { filename: 'i18n.js' });
  en = sandbox.window.BrunellI18n?.en;
  if (!en || typeof en !== 'object') throw new Error('no define window.BrunellI18n.en');
} catch (e) {
  console.log(`FALLA assets/js/i18n.js no evalúa: ${e.message}`);
  process.exit(2);
}
const srcI18n = readFileSync(rutaI18n, 'utf8');
const lineaClaveEn = (k) => {
  const m = new RegExp(`^\\s*'${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':`, 'm').exec(srcI18n);
  return m ? srcI18n.slice(0, m.index).split('\n').length : 0;
};

/* ---------- 3. Recorrer los HTML ---------- */

const htmls = [];
for (const e of readdirSync(raiz, { withFileTypes: true })) {
  if (e.isFile() && e.name.endsWith('.html')) htmls.push(join(raiz, e.name));
  else if (e.isDirectory() && !EXCLUIR_DIRS.has(e.name)) {
    for (const f of readdirSync(join(raiz, e.name))) if (f.endsWith('.html')) htmls.push(join(raiz, e.name, f));
  }
}
htmls.sort();

const usadas = new Map();      // clave → [{archivo, línea, es}] (es: innerHTML del español, null en atributos)
const hostsVistos = new Set();
let anclasRotas = 0;
let idsDuplicados = 0;

function parsearAttrs(s) {
  const out = {};
  const re = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(s))) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return out;
}

const esExterna = (v) => /^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('//');
const hostDe = (v) => { try { return new URL(v.startsWith('//') ? `https:${v}` : v).host; } catch { return null; } };

function revisarHost(archivo, lineaN, valor, donde) {
  if (!valor || valor.startsWith('data:') || valor.startsWith('#')) return;
  if (!esExterna(valor)) return;
  const host = hostDe(valor);
  if (!host) return;
  hostsVistos.add(host);
  if (!HOSTS_PERMITIDOS.includes(host)) falla(archivo, lineaN, `host externo ${host} en ${donde} (permitidos: ${HOSTS_PERMITIDOS.join(', ') || 'ninguno'})`);
}

function revisarLocal(archivo, lineaN, valor, baseDir, donde) {
  if (!valor || esExterna(valor) || valor.startsWith('#') || valor.startsWith('data:')) return;
  const limpio = valor.split(/[?#]/)[0];
  if (!limpio) return;
  const destino = limpio.startsWith('/') ? join(raiz, limpio) : join(baseDir, limpio);
  if (!existsSync(destino)) falla(archivo, lineaN, `${donde}="${valor}" no existe`);
}

/** JSON-LD: JSON válido de schema.org con @type, y sin datos comerciales que el producto no
    tiene publicados (precios, ofertas, notas, reseñas): la página no inventa. */
const CLAVES_LD_PROHIBIDAS = ['offers', 'price', 'priceCurrency', 'aggregateRating', 'review'];
const jsonLdPorArchivo = new Map();
const fichaPorArchivo = new Map();
function revisarJsonLd(archivo, lineaN, texto) {
  jsonLdPorArchivo.set(archivo, (jsonLdPorArchivo.get(archivo) || 0) + 1);
  let datos;
  try { datos = JSON.parse(texto); } catch (e) { return falla(archivo, lineaN, `JSON-LD que no es JSON (${e.message})`); }
  if (!/^https?:\/\/schema\.org\/?$/.test(datos['@context'] || '')) falla(archivo, lineaN, 'JSON-LD sin "@context": "https://schema.org"');
  if (!datos['@type']) falla(archivo, lineaN, 'JSON-LD sin "@type"');
  if (datos.name) fichaPorArchivo.set(archivo, { datos, linea: lineaN });
  const prohibidas = [];
  const recorrer = (v) => {
    if (Array.isArray(v)) return v.forEach(recorrer);
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (CLAVES_LD_PROHIBIDAS.includes(k)) prohibidas.push(k); recorrer(x); }
  };
  recorrer(datos);
  if (prohibidas.length) falla(archivo, lineaN, `JSON-LD con ${prohibidas.join(', ')}: el producto no publica precios ni reseñas`);
}

/* Open Graph: la tarjeta que muestran WhatsApp, Slack, LinkedIn o X al pegar el enlace. La imagen
   la genera `node tools/og.mjs`; aquí se exige que las metas existan, que la imagen cuelgue de
   og:url (los rastreadores no resuelven rutas relativas), que exista en el repo y que mida
   1200×630 sin pasar de 300 KB. */
const metasPorArchivo = new Map();   // archivo → Map(property|name → { content, linea })
const OG_ANCHO = 1200, OG_ALTO = 630, OG_MAX_KB = 300;
function medidasImagen(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { tipo: 'png', ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) };
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marca = buf[i + 1];
      if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca)) return { tipo: 'jpeg', alto: buf.readUInt16BE(i + 5), ancho: buf.readUInt16BE(i + 7) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}
/* 404.html se sirve en cualquier ruta, también /a/b/c, donde «./» no es el inicio. Su script pone la
   ruta buena, pero sin JavaScript vale la del HTML: tiene que ser la del sitio publicado (og:url). */
const iniciosPor404 = [];
function revisarInicio404() {
  const url = metasPorArchivo.get('index.html')?.get('og:url')?.content;
  if (!url) return;   // ya lo dice revisarOpenGraph
  const ruta = new URL(url).pathname;
  for (const i of iniciosPor404) if (i.href !== ruta) falla(i.archivo, i.linea, `el enlace al inicio es "${i.href}" y sin JavaScript tiene que ser "${ruta}", la ruta de og:url`);
}
/** La ficha repite la dirección, la imagen y la descripción de las metas: si una cambia, cambian las dos. */
function revisarFicha(archivo) {
  const ficha = fichaPorArchivo.get(archivo), metas = metasPorArchivo.get(archivo) || new Map();
  if (!ficha) return;
  for (const [campo, meta] of [['url', 'og:url'], ['image', 'og:image'], ['description', 'description']]) {
    if (ficha.datos[campo] !== metas.get(meta)?.content) falla(archivo, ficha.linea, `JSON-LD: "${campo}" distinto de <meta ${meta}> (${ficha.datos[campo] || 'falta'})`);
  }
}
/** Quien navega por títulos recorre un índice: un solo h1, primero, y ningún nivel saltado. */
function revisarTitulos(archivo) {
  const html = readFileSync(join(raiz, archivo), 'utf8').replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
  let antes = 0, h1 = 0;
  for (const m of html.matchAll(/<h([1-6])\b[^>]*>/g)) {
    const nivel = Number(m[1]), linea = html.slice(0, m.index).split('\n').length;
    if (nivel === 1 && ++h1 > 1) falla(archivo, linea, 'segundo <h1>: la página tiene uno solo');
    if (nivel > antes + 1) falla(archivo, linea, antes ? `<h${nivel}> después de <h${antes}>: se salta un nivel` : `el primer título es <h${nivel}>, no <h1>`);
    antes = nivel;
  }
  if (!h1) falla(archivo, 1, 'sin <h1>');
}
/** en/ existe para que la vista previa salga en inglés: sin esa página, sus metas o su salto, el enlace no sirve. */
function revisarEnlaceIngles() {
  const archivo = join('en', 'index.html');
  if (!existsSync(join(raiz, archivo))) return falla(archivo, 1, 'falta: es el enlace que se comparte en inglés');
  revisarOpenGraph(archivo);
  const es = metasPorArchivo.get('index.html'), en = metasPorArchivo.get(archivo) || new Map();
  if (en.get('og:url')?.content !== `${es?.get('og:url')?.content}en/`) falla(archivo, en.get('og:url')?.linea || 1, `og:url tiene que ser la de index.html más «en/»`);
  if (en.get('og:image')?.content === es?.get('og:image')?.content) falla(archivo, en.get('og:image').linea, 'og:image es la española (node tools/og.mjs --lang en --salida assets/og-en.jpg)');
  if (!/<meta http-equiv="refresh" content="0; url=\.\.\/\?lang=en">/.test(readFileSync(join(raiz, archivo), 'utf8'))) falla(archivo, 1, 'no salta a ../?lang=en');
}
/** La voz de la página: tutea, no trata de usted ni vosea, y no grita. Se mira el texto visible en español. */
const FUERA_DE_VOZ = /(?<![\p{L}])(usted(?:es)?|vos|elegí|tenés|podés|querés|mirá|sabés|hacé)(?![\p{L}])|[¡!]/iu;
function revisarVoz() {
  const archivo = 'index.html', html = readFileSync(join(raiz, archivo), 'utf8');
  for (const m of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]+)/g)) {
    const malo = FUERA_DE_VOZ.exec(m[2]);
    if (malo) falla(archivo, html.slice(0, m.index).split('\n').length, `${m[1]} dice «${malo[0]}»: la página tutea y no exclama`);
  }
}
/** Techo de cada archivo, en KB (de 1000): un 10 % sobre lo que pesaba el 2026-12-23. La línea base del smoke mira el
    total y no dice cuál creció. Subir uno es una decisión: se cambia aquí y se explica en la bitácora. */
const TECHOS_KB = { 'index.html': 67, 'assets/css/styles.css': 56, 'assets/css/sections.css': 32, 'assets/js/main.js': 33, 'assets/js/scene.js': 54, 'assets/js/i18n.js': 21 };
function revisarPesos() {
  for (const [f, kb] of Object.entries(TECHOS_KB)) {
    const ruta = join(raiz, f);
    if (!existsSync(ruta)) continue;
    const bytes = readFileSync(ruta).length;
    if (bytes > kb * 1000) falla(f, 1, `pesa ${(bytes / 1000).toFixed(1)} KB y su techo es ${kb} KB (TECHOS_KB en tools/check.mjs)`);
  }
}
/** Los tres roles se llaman igual en la ficha que en la tarjeta de Accesos: quien llega por un buscador no lee otro nombre. */
function revisarRoles(archivo) {
  const ficha = fichaPorArchivo.get(archivo);
  const linea = (ficha?.datos.featureList || []).find((f) => /^Roles /.test(f));
  if (!linea) return;
  const html = readFileSync(join(raiz, archivo), 'utf8');
  for (const [, clave, nombre] of html.matchAll(/data-i18n="(roles\.(?:admin|operator|viewer))">([^<]+)</g)) {
    if (!linea.toLowerCase().includes(nombre.toLowerCase())) falla(archivo, ficha.linea, `JSON-LD: «${linea}» no nombra el rol «${nombre}» de ${clave}`);
  }
}
function revisarOpenGraph(archivo) {
  const metas = metasPorArchivo.get(archivo) || new Map();
  const de = (k) => metas.get(k);
  const exigidas = ['og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:image'];
  const faltan = exigidas.filter((k) => !de(k)?.content);
  if (faltan.length) return falla(archivo, 1, `Open Graph incompleto: falta ${faltan.join(', ')} (la imagen la genera node tools/og.mjs)`);
  const url = de('og:url'), img = de('og:image');
  if (!/^https:\/\/[^/]+\/(.*\/)?$/.test(url.content)) return falla(archivo, url.linea, `og:url="${url.content}" no es una URL https que termina en /`);
  // en/ es un enlace corto dentro del sitio: su imagen cuelga de la raíz, como la de index.html.
  const sitio = archivo === join('en', 'index.html') ? url.content.replace(/en\/$/, '') : url.content;
  if (!img.content.startsWith(sitio)) return falla(archivo, img.linea, `og:image="${img.content}" no cuelga de og:url (${sitio}): los rastreadores no resuelven rutas relativas`);
  if (de('twitter:image').content !== img.content) falla(archivo, de('twitter:image').linea, 'twitter:image distinta de og:image');
  if (de('og:image:width').content !== String(OG_ANCHO) || de('og:image:height').content !== String(OG_ALTO)) falla(archivo, de('og:image:width').linea, `og:image:width/height deben ser ${OG_ANCHO}/${OG_ALTO}`);
  const local = join(raiz, decodeURIComponent(img.content.slice(sitio.length).replace(/[?#].*$/, '')));
  if (!existsSync(local)) return falla(archivo, img.linea, `og:image apunta a ${rel(local)}, que no existe (node tools/og.mjs)`);
  const buf = readFileSync(local);
  const med = medidasImagen(buf);
  if (!med) return falla(archivo, img.linea, `${rel(local)} no es PNG ni JPEG`);
  const ext = extname(local).toLowerCase();
  if ((ext === '.png') !== (med.tipo === 'png') || (['.jpg', '.jpeg'].includes(ext)) !== (med.tipo === 'jpeg')) falla(archivo, img.linea, `${rel(local)} es ${med.tipo.toUpperCase()} con extensión ${ext}`);
  if (med.ancho !== OG_ANCHO || med.alto !== OG_ALTO) falla(archivo, img.linea, `${rel(local)} mide ${med.ancho}×${med.alto}, no ${OG_ANCHO}×${OG_ALTO}`);
  if (buf.length > OG_MAX_KB * 1024) falla(archivo, img.linea, `${rel(local)} pesa ${Math.round(buf.length / 1024)} KB (máximo ${OG_MAX_KB})`);
}

/* Íconos: iOS no usa el SVG y un buscador pide un múltiplo de 48 px. Los genera `node tools/og.mjs --iconos`. */
function revisarIconos(archivo) {
  const html = readFileSync(join(raiz, archivo), 'utf8');
  const enlaces = [...html.matchAll(/<link\s[^>]*rel="(icon|apple-touch-icon)"[^>]*>/g)].map((m) => ({
    rel: m[1], linea: html.slice(0, m.index).split('\n').length, href: /href="([^"]+)"/.exec(m[0])?.[1] || '', sizes: /sizes="([^"]+)"/.exec(m[0])?.[1] || '',
  }));
  for (const [tipo, lado] of [['icon', 192], ['apple-touch-icon', 180]]) {
    const e = enlaces.find((x) => x.rel === tipo && x.href.endsWith('.png'));
    if (!e) { falla(archivo, 1, `falta <link rel="${tipo}"> con un PNG de ${lado} px (node tools/og.mjs --iconos)`); continue; }
    const local = join(raiz, e.href);
    if (!existsSync(local)) continue;   // el enlace roto ya se avisa aparte
    const med = medidasImagen(readFileSync(local));
    if (med?.tipo !== 'png' || med.ancho !== lado || med.alto !== lado || e.sizes !== `${lado}x${lado}`) falla(archivo, e.linea, `${e.href} tiene que ser un PNG de ${lado}×${lado} con sizes="${lado}x${lado}" (mide ${med ? `${med.ancho}×${med.alto}` : 'otra cosa'})`);
  }
}

/* Política de contenido (CSP) por <meta http-equiv>: cada página la tiene antes de su primer
   recurso; script-src sin 'unsafe-inline' ni 'unsafe-eval'; cada <script> y <style> en línea
   figura por su hash sha256 (si cambia, la falla dice el hash nuevo); y los hosts que nombra son
   sólo los de HOSTS_PERMITIDOS. */
function revisarCsp(archivo, original) {
  const sinComentarios = original.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
  const metas = [...sinComentarios.matchAll(/<meta\b[^>]*http-equiv\s*=\s*["']?Content-Security-Policy["']?[^>]*>/gi)];
  if (!metas.length) return falla(archivo, 1, 'sin <meta http-equiv="Content-Security-Policy">');
  const meta = metas[0];
  const l = sinComentarios.slice(0, meta.index).split('\n').length;
  if (metas.length > 1) falla(archivo, l, `${metas.length} metas de CSP: el navegador aplica todas a la vez; dejar una`);
  const primero = /<(script|style|link|img|iframe|object|embed)\b/i.exec(sinComentarios);
  if (primero && primero.index < meta.index) falla(archivo, l, 'la CSP va después de un recurso (<script>, <style>, <link>, <img>…): no lo cubre');
  // Manejadores en línea y javascript: — la CSP los bloquea (sin 'unsafe-inline') y la página se rompe en silencio.
  for (const m of sinComentarios.matchAll(/<[a-z][\w-]*\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    for (const [k, v] of Object.entries(parsearAttrs(m[1]))) {
      if (/^on[a-z]+$/i.test(k) || (['href', 'src', 'action', 'formaction'].includes(k) && /^\s*javascript:/i.test(v || ''))) {
        falla(archivo, sinComentarios.slice(0, m.index).split('\n').length, `${/^on/i.test(k) ? `manejador en línea ${k}=` : `${k}="javascript:…"`}: la CSP lo bloquea; va en un .js`);
      }
    }
  }
  const contenido = parsearAttrs(meta[0].slice(5, -1)).content || '';
  const dir = new Map(contenido.split(';').map((d) => d.trim().split(/\s+/)).filter((p) => p[0]).map(([k, ...v]) => [k.toLowerCase(), v]));
  const de = (...ks) => { for (const k of ks) if (dir.has(k)) return dir.get(k); return null; };
  const scriptSrc = de('script-src-elem', 'script-src', 'default-src') || [];
  if (!de('script-src', 'default-src')) falla(archivo, l, 'CSP sin script-src ni default-src');
  const directivasDeScript = [...dir.keys()].filter((k) => k.startsWith('script-src'));
  if (!directivasDeScript.length) directivasDeScript.push('default-src');
  for (const k of directivasDeScript) for (const malo of ["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", 'data:', 'blob:']) {
    if ((dir.get(k) || []).includes(malo)) falla(archivo, l, `CSP con ${malo} en ${k}`);
  }
  for (const [k, v] of dir) for (const f of v) {
    if (['*', 'https:', 'http:'].includes(f) || f.startsWith('*.')) falla(archivo, l, `CSP con ${f} en ${k}: abre cualquier host`);
    else if (['data:', 'blob:'].includes(f) && !['img-src', 'font-src', 'media-src'].includes(k) && !k.startsWith('script-src')) falla(archivo, l, `CSP con ${f} en ${k}`);
  }
  // Los estilos en línea también: las variables de un elemento van en data-var (main.js las aplica).
  for (const k of [...dir.keys()].filter((d) => d.startsWith('style-src'))) {
    if (dir.get(k).includes("'unsafe-inline'")) falla(archivo, l, `CSP con 'unsafe-inline' en ${k}`);
  }
  for (const m of sinComentarios.matchAll(/<[a-z][^>]*\sstyle\s*=/gi)) {
    falla(archivo, sinComentarios.slice(0, m.index).split('\n').length, 'atributo style=: la CSP lo bloquea; una clase, o data-var para una variable');
  }
  const styleSrc = de('style-src-elem', 'style-src', 'default-src') || [];
  for (const m of sinComentarios.matchAll(/<(script|style)\b([^>]*)>/gi)) {
    const attrs = parsearAttrs(m[2]);
    if (attrs.src != null || attrs.type === 'application/ld+json') continue;
    const ini = m.index + m[0].length;
    const fin = original.toLowerCase().indexOf(`</${m[1].toLowerCase()}`, ini);
    const hash = `'sha256-${createHash('sha256').update(original.slice(ini, fin)).digest('base64')}'`;
    const lista = m[1].toLowerCase() === 'script' ? scriptSrc : styleSrc;
    if (!lista.includes(hash)) falla(archivo, sinComentarios.slice(0, m.index).split('\n').length, `<${m[1]}> en línea sin su hash en la CSP (${m[1] === 'script' ? 'script-src' : 'style-src-elem'}): ${hash}`);
  }
  for (const [k, v] of dir) for (const fuente of v) {
    if (fuente.startsWith("'") || /^[a-z]+:$/.test(fuente)) continue;
    const host = hostDe(fuente.includes('://') ? fuente : `https://${fuente}`);
    if (!HOSTS_PERMITIDOS.includes(host)) falla(archivo, l, `CSP ${k} nombra ${fuente}, que no está en HOSTS_PERMITIDOS`);
  }
}

function revisarHtml(ruta) {
  const archivo = rel(ruta);
  const baseDir = dirname(ruta);
  const original = readFileSync(ruta, 'utf8');
  revisarCsp(archivo, original);
  // Los comentarios se vacían conservando los saltos de línea, así las líneas siguen valiendo.
  const html = original.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
  const ids = new Map();
  const anclas = [];
  const pila = [];              // elementos abiertos: { nombre, i18n: {clave, línea, fin} | null }
  let pos = 0, lineaN = 1;
  const lineaEn = (idx) => { for (; pos < idx; pos++) if (html.charCodeAt(pos) === 10) lineaN++; return lineaN; };

  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let m;
  while ((m = re.exec(html))) {
    const [todo, cierra, nombreCrudo, attrsCrudos] = m;
    const nombre = nombreCrudo.toLowerCase();
    const l = lineaEn(m.index);
    if (cierra) {
      // Cierre tolerante: si el nombre no está arriba de la pila, se busca más abajo.
      const idx = pila.map((p) => p.nombre).lastIndexOf(nombre);
      if (idx < 0) continue;
      const cerrados = pila.splice(idx);
      for (const p of cerrados) {
        if (p.i18n) usadas.get(p.i18n.clave).push({ archivo, linea: p.i18n.linea, es: html.slice(p.i18n.fin, m.index).trim() });
      }
      continue;
    }
    const autoCierra = attrsCrudos.trimEnd().endsWith('/');
    const attrs = parsearAttrs(autoCierra ? attrsCrudos.trimEnd().slice(0, -1) : attrsCrudos);

    if (attrs.id != null) {
      if (ids.has(attrs.id)) { idsDuplicados++; falla(archivo, l, `id="${attrs.id}" duplicado (ya está en la línea ${ids.get(attrs.id)})`); }
      else ids.set(attrs.id, l);
    }
    if (nombre === 'a' && attrs.href?.startsWith('#') && attrs.href !== '#') anclas.push({ id: attrs.href.slice(1), linea: l });
    if (nombre === 'img' && attrs.alt == null) falla(archivo, l, '<img> sin alt');
    if (nombre === 'meta' && (attrs.property || attrs.name)) {
      if (!metasPorArchivo.has(archivo)) metasPorArchivo.set(archivo, new Map());
      const k = attrs.property || attrs.name;
      if (metasPorArchivo.get(archivo).has(k)) falla(archivo, l, `<meta ${attrs.property ? 'property' : 'name'}="${k}"> repetida (ya está en la línea ${metasPorArchivo.get(archivo).get(k).linea})`);
      else metasPorArchivo.get(archivo).set(k, { content: attrs.content ?? '', linea: l });
    }

    if (attrs.src != null) {
      if (['script', 'img', 'iframe'].includes(nombre)) revisarHost(archivo, l, attrs.src, `<${nombre} src>`);
      revisarLocal(archivo, l, attrs.src, baseDir, 'src');
    }
    if (attrs.href != null) {
      if (nombre === 'link') revisarHost(archivo, l, attrs.href, '<link href>');
      // El inicio de 404.html es la ruta publicada del sitio, no un archivo: lo mira revisarInicio404.
      if (attrs['data-inicio'] != null) iniciosPor404.push({ archivo, href: attrs.href, linea: l });
      else revisarLocal(archivo, l, attrs.href, baseDir, 'href');
    }
    if (attrs.srcset != null) {
      for (const parte of attrs.srcset.split(',')) {
        const url = parte.trim().split(/\s+/)[0];
        revisarHost(archivo, l, url, 'srcset');
        revisarLocal(archivo, l, url, baseDir, 'srcset');
      }
    }

    const claveAttr = (clave) => { if (!usadas.has(clave)) usadas.set(clave, []); };
    if (attrs['data-i18n-attr'] != null) {
      for (const par of attrs['data-i18n-attr'].split(';')) {
        const [a, k] = par.split(':').map((s) => s.trim());
        if (!a || !k) { falla(archivo, l, `data-i18n-attr mal formado: "${par.trim()}"`); continue; }
        claveAttr(k);
        // El texto español del atributo también se compara con el inglés (sin traducir = FALLA).
        usadas.get(k).push({ archivo, linea: l, es: attrs[a] ?? null });
      }
    }
    for (const parte of ['data-i18n-subject', 'data-i18n-body']) if (attrs[parte] != null) {
      claveAttr(attrs[parte]);
      usadas.get(attrs[parte]).push({ archivo, linea: l, es: null });
    }
    let i18n = null;
    if (attrs['data-i18n'] != null) {
      claveAttr(attrs['data-i18n']);
      i18n = { clave: attrs['data-i18n'], linea: l, fin: m.index + todo.length };
      if (VACIOS.has(nombre) || autoCierra) { usadas.get(i18n.clave).push({ archivo, linea: l, es: '' }); i18n = null; }
    }
    if (nombre === 'script' || nombre === 'style') {
      // El contenido es opaco: se salta hasta su cierre.
      const fin = html.indexOf(`</${nombre}`, re.lastIndex);
      if (nombre === 'script' && attrs.type === 'application/ld+json') revisarJsonLd(archivo, l, html.slice(re.lastIndex, fin < 0 ? undefined : fin));
      if (fin >= 0) re.lastIndex = fin;
      continue;
    }
    if (!VACIOS.has(nombre) && !autoCierra) pila.push({ nombre, i18n });
  }
  for (const p of pila) if (p.i18n) falla(archivo, p.i18n.linea, `<${p.nombre} data-i18n="${p.i18n.clave}"> no se cierra`);
  for (const a of anclas) if (!ids.has(a.id)) { anclasRotas++; falla(archivo, a.linea, `href="#${a.id}" sin id="${a.id}"`); }
}

for (const h of htmls) revisarHtml(h);
if (htmls.some((h) => rel(h) === 'index.html') && !jsonLdPorArchivo.get('index.html')) falla('index.html', 1, 'sin <script type="application/ld+json"> (datos estructurados)');
if (htmls.some((h) => rel(h) === 'index.html')) { revisarOpenGraph('index.html'); revisarEnlaceIngles(); revisarPesos(); revisarVoz(); revisarIconos('index.html'); }
revisarFicha('index.html');
revisarRoles('index.html');
htmls.forEach((h) => revisarTitulos(rel(h)));
revisarInicio404();

/* ---------- 3b. Hosts externos en el CSS ---------- */

const dirCss = join(raiz, 'assets', 'css');
for (const f of existsSync(dirCss) ? readdirSync(dirCss).filter((x) => x.endsWith('.css')).sort() : []) {
  const ruta = join(dirCss, f);
  const css = readFileSync(ruta, 'utf8');
  const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/g;
  let m;
  while ((m = re.exec(css))) {
    const v = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    const l = css.slice(0, m.index).split('\n').length;
    revisarHost(rel(ruta), l, v, 'url()');
    revisarLocal(rel(ruta), l, v, dirCss, 'url()');
  }
  // Una animación en bucle tiene que obedecer al botón «Pausar animaciones» (WCAG 2.2.2).
  for (const b of css.matchAll(/animation:[^;}]*\binfinite\b[^;}]*/g)) {
    if (!b[0].includes('var(--mov)')) falla(rel(ruta), css.slice(0, b.index).split('\n').length, `animación en bucle sin var(--mov): el botón de pausa no la detiene`);
  }
}

/* ---------- 4. Claves: HTML + JS contra en ---------- */

const porJs = new Set();
for (const f of archivosJs) {
  if (f === rutaI18n) continue;     // i18n.js define las claves, no las usa
  const src = readFileSync(f, 'utf8');
  const re = /['"]([\w-]+(?:\.[\w-]+)+)['"]/g;
  let m;
  while ((m = re.exec(src))) if (m[1] in en && !usadas.has(m[1])) porJs.add(m[1]);
}

const contar = (s, tag) => (s.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;
const normalizar = (s) => s.replace(/\s+/g, ' ').trim();
// Las cifras no se traducen: 1.807 en español es 1,807 en inglés, y las dos son 1807.
const cifras = (s) => (s.replace(/<[^>]*>/g, ' ').match(/\d+(?:[.,]\d{3})*/g) || []).map((n) => +n.replace(/[.,]/g, '')).sort((x, y) => x - y).join(' ');
const sinTraducir = new Set();    // una vez por clave, aunque se use en varios lugares
for (const [clave, usos] of usadas) {
  for (const u of usos) {
    if (!(clave in en)) { falla(u.archivo, u.linea, `clave ${clave} sin texto en en (assets/js/i18n.js)`); continue; }
    const valor = en[clave];
    if (typeof valor !== 'string' || !valor.trim()) { falla(u.archivo, u.linea, `clave ${clave}: el valor en en está vacío`); continue; }
    if (u.es == null) continue;
    if (cifras(u.es) !== cifras(valor)) falla(u.archivo, u.linea, `clave ${clave}: en español las cifras son «${cifras(u.es) || 'ninguna'}» y en inglés «${cifras(valor) || 'ninguna'}»`);
    for (const tag of ETIQUETAS_CONTADAS) {
      const [a, b] = [contar(u.es, tag), contar(valor, tag)];
      if (a !== b) falla(u.archivo, u.linea, `clave ${clave}: ${a} <${tag}> en es y ${b} en en`);
    }
    if (normalizar(u.es) === normalizar(valor) && !sinTraducir.has(clave)) {
      sinTraducir.add(clave);
      if (!(clave in IGUALES_A_PROPOSITO)) falla(u.archivo, u.linea, `clave ${clave} sin traducir: «${normalizar(valor)}» (si es a propósito, va en IGUALES_A_PROPOSITO de tools/check.mjs con su motivo)`);
    }
  }
}
for (const clave of Object.keys(IGUALES_A_PROPOSITO)) {
  if (!sinTraducir.has(clave)) falla('tools/check.mjs', readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').findIndex((x) => x.includes(`'${clave}':`)) + 1, `IGUALES_A_PROPOSITO tiene ${clave}, que ya no es igual en es y en (o no se usa): sacarla`);
}
let huerfanas = 0;
for (const k of Object.keys(en)) {
  if (usadas.has(k) || porJs.has(k)) continue;
  huerfanas++;
  falla('assets/js/i18n.js', lineaClaveEn(k), `clave en huérfana ${k} (ni en el HTML ni en assets/js/*.js)`);
}

/* ---------- 5. Informe ---------- */

for (const f of fallas) console.log(f);
for (const a of avisos) console.log(a);
if (fallas.length) {
  console.log(`${fallas.length} falla(s).`);
  process.exit(1);
}
console.log(`OK · ${htmls.length} html · ${usadas.size} claves usadas + ${porJs.size} por JS · en: ${Object.keys(en).length} · ${huerfanas} huérfanas · ${anclasRotas} anclas rotas · ${idsDuplicados} ids duplicados · hosts externos: ${hostsVistos.size}`);
