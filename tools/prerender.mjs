#!/usr/bin/env node
/* Prerender por idioma: la página en inglés como HTML estático, para buscadores y para quien
   llega sin JavaScript (hoy el inglés sólo existe vía i18n.js, con `i18n-pending` de 3 s).

     node tools/prerender.mjs [--raiz <dir>]
         Aplica assets/js/i18n.js (en) a index.html y escribe en/index.html (rutas ../assets/,
         <html lang="en" data-prerender="en">), los enlaces canonical y hreflang es/en/x-default
         en las dos páginas (bloque `prerender:enlaces` del <head>), sitemap.xml y robots.txt.
     node tools/prerender.mjs --check [--raiz <dir>]
         No escribe: sale 1 si algún archivo no coincide con lo que se generaría.

   Salida: 0 ok · 1 desvío (--check) · 2 no evaluable (i18n.js no evalúa o falta index.html).
   La URL es la provisional de GitHub Pages hasta que Benjamin decida el dominio (Pendiente de
   Benjamin en MEJORAS.md): cambiarla es cambiar URL_BASE y volver a correr la herramienta. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const URL_BASE = 'https://bfigueroa99.github.io/WebPageBrunell/';
const VACIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const MARCA_INI = '<!-- prerender:enlaces (lo escribe tools/prerender.mjs) -->';
const MARCA_FIN = '<!-- /prerender:enlaces -->';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const fallo = (m) => { console.error(`FALLO: ${m}`); process.exit(2); };
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function cargarEn() {
  const sandbox = { window: {} };
  try {
    vm.runInNewContext(readFileSync(join(raiz, 'assets', 'js', 'i18n.js'), 'utf8'), sandbox, { filename: 'i18n.js' });
  } catch (e) { fallo(`assets/js/i18n.js no evalúa: ${e.message}`); }
  const en = sandbox.window.BrunellI18n?.en;
  if (!en || typeof en !== 'object') fallo('assets/js/i18n.js no define window.BrunellI18n.en');
  return en;
}

/** Bloque de enlaces del <head>: canonical propio y las tres alternativas. */
function enlaces(canonical) {
  return [
    MARCA_INI,
    `  <link rel="canonical" href="${canonical}">`,
    `  <link rel="alternate" hreflang="es" href="${URL_BASE}">`,
    `  <link rel="alternate" hreflang="en" href="${URL_BASE}en/">`,
    `  <link rel="alternate" hreflang="x-default" href="${URL_BASE}">`,
    `  ${MARCA_FIN}`,
  ].join('\n');
}

/** Pone (o reemplaza) el bloque de enlaces justo después del <meta name="twitter:card">. */
function conEnlaces(html, canonical) {
  const bloque = enlaces(canonical);
  const ini = html.indexOf(MARCA_INI);
  if (ini >= 0) {
    const fin = html.indexOf(MARCA_FIN, ini);
    if (fin < 0) fallo('index.html tiene el inicio del bloque prerender:enlaces sin su cierre');
    return html.slice(0, ini) + bloque + html.slice(fin + MARCA_FIN.length);
  }
  const ancla = /^([ \t]*)<meta name="twitter:card"[^>]*>\n/m.exec(html);
  if (!ancla) fallo('no encuentro <meta name="twitter:card"> en index.html para colgar los enlaces');
  const fin = ancla.index + ancla[0].length;
  return html.slice(0, fin) + ancla[1] + bloque + '\n' + html.slice(fin);
}

/** Cambia el valor de un atributo dentro de una etiqueta de apertura. */
function conAttr(etiqueta, nombre, valor) {
  const re = new RegExp(`(\\s${nombre}\\s*=\\s*)("[^"]*"|'[^']*')`, 'i');
  if (!re.test(etiqueta)) return etiqueta;
  return etiqueta.replace(re, `$1"${escAttr(valor)}"`);
}

/** index.html (español) → en/index.html. */
export function traducir(html, en) {
  const cambios = [];            // { ini, fin, texto } sobre el html original, sin solaparse
  const pila = [];
  const sinComentarios = html.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length));
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let m;
  while ((m = re.exec(sinComentarios))) {
    const [todo, cierra, crudo, attrs] = m;
    const nombre = crudo.toLowerCase();
    if (cierra) {
      const idx = pila.map((p) => p.nombre).lastIndexOf(nombre);
      if (idx < 0) continue;
      for (const p of pila.splice(idx)) if (p.clave && en[p.clave] != null) cambios.push({ ini: p.fin, fin: m.index, texto: en[p.clave], contenido: true });
      continue;
    }
    let etiqueta = todo;
    const attr = (n) => (new RegExp(`\\s${n}\\s*=\\s*"([^"]*)"`, 'i').exec(attrs) || [])[1];
    if (nombre === 'html') etiqueta = conAttr(etiqueta, 'lang', 'en').replace(/>$/, ' data-prerender="en">');
    const pares = attr('data-i18n-attr');
    if (pares) for (const par of pares.split(';')) {
      const [a, k] = par.split(':').map((s) => s.trim());
      if (a && k && en[k] != null) etiqueta = conAttr(etiqueta, a, en[k]);
    }
    const asunto = attr('data-i18n-subject');
    if (asunto && en[asunto] != null) etiqueta = etiqueta.replace(/([?&]subject=)[^&"]*/, `$1${encodeURIComponent(en[asunto])}`);
    if (nombre === 'meta') {
      const metas = { 'name="description"': 'meta.desc', 'property="og:title"': 'meta.ogTitle', 'property="og:description"': 'meta.ogDesc' };
      for (const [sel, k] of Object.entries(metas)) if (etiqueta.includes(sel) && en[k] != null) etiqueta = conAttr(etiqueta, 'content', en[k]);
    }
    // Rutas locales: la página vive un nivel más abajo.
    etiqueta = etiqueta.replace(/(\s(?:href|src)\s*=\s*")assets\//g, '$1../assets/');
    if (etiqueta !== todo) cambios.push({ ini: m.index, fin: m.index + todo.length, texto: etiqueta });

    if (nombre === 'title' && en['meta.title'] != null) pila.push({ nombre, clave: 'meta.title', fin: m.index + todo.length });
    else if (nombre === 'script' || nombre === 'style') {
      const fin = sinComentarios.indexOf(`</${nombre}`, re.lastIndex);
      if (fin >= 0) re.lastIndex = fin;
      pila.push({ nombre, clave: null, fin: 0 });
    } else if (!VACIOS.has(nombre) && !attrs.trimEnd().endsWith('/')) pila.push({ nombre, clave: attr('data-i18n') || null, fin: m.index + todo.length });
  }
  // Un elemento traducido entero reemplaza a sus hijos: lo de adentro no se toca dos veces.
  const contenidos = cambios.filter((c) => c.contenido);
  const finales = cambios.filter((c) => !contenidos.some((p) => p !== c && p.ini <= c.ini && c.fin <= p.fin));
  finales.sort((a, b) => b.ini - a.ini);
  let out = html;
  for (const c of finales) out = out.slice(0, c.ini) + c.texto + out.slice(c.fin);
  return out;
}

function sitemap() {
  const url = (loc) => [
    '  <url>',
    `    <loc>${loc}</loc>`,
    `    <xhtml:link rel="alternate" hreflang="es" href="${URL_BASE}"/>`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${URL_BASE}en/"/>`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${URL_BASE}"/>`,
    '  </url>',
  ].join('\n');
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', url(URL_BASE), url(`${URL_BASE}en/`), '</urlset>', ''].join('\n');
}

const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${URL_BASE}sitemap.xml\n`;

/** Todo lo que genera la herramienta: ruta relativa → contenido. */
export function generar(raizSitio = raiz) {
  const rutaHtml = join(raizSitio, 'index.html');
  if (!existsSync(rutaHtml)) fallo(`no existe ${rutaHtml}`);
  const en = cargarEn();
  const es = conEnlaces(readFileSync(rutaHtml, 'utf8'), URL_BASE);
  const ingles = conEnlaces(traducir(es, en), `${URL_BASE}en/`);
  return { 'index.html': es, 'en/index.html': ingles, 'sitemap.xml': sitemap(), 'robots.txt': robots() };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const validos = ['--check', '--raiz'];
  if (args.some((a) => a.startsWith('--') && !validos.includes(a))) { console.error('uso: node tools/prerender.mjs [--check] [--raiz <dir>]'); process.exit(2); }
  const archivos = generar();
  if (args.includes('--check')) {
    const distintos = Object.entries(archivos).filter(([ruta, texto]) => {
      const p = join(raiz, ruta);
      return !existsSync(p) || readFileSync(p, 'utf8') !== texto;
    }).map(([ruta]) => ruta);
    if (distintos.length) {
      for (const d of distintos) console.log(`✗ ${d} no coincide con lo generado`);
      console.log('corré node tools/prerender.mjs');
      process.exit(1);
    }
    console.log(`✓ prerender al día: ${Object.keys(archivos).join(', ')}`);
  } else {
    for (const [ruta, texto] of Object.entries(archivos)) {
      const p = join(raiz, ruta);
      mkdirSync(dirname(p), { recursive: true });
      if (!existsSync(p) || readFileSync(p, 'utf8') !== texto) { writeFileSync(p, texto); console.log(`escrito ${ruta}`); }
    }
  }
}
