#!/usr/bin/env node
/* Prueba de humo: sirve el sitio en 127.0.0.1, lo abre en un Chromium sin ventana y recorre
   lo que un visitante toca (intro, pestañas, preguntas, cambio de idioma, contadores, menú
   del celular), en escritorio y en celular, con y sin «reducir movimiento».

     node tools/smoke.mjs [--raiz <dir>] [--solo <texto>] [--medir [--forzar]]
     node tools/smoke.mjs --capturas <dir>

   Los escenarios corren a la vez, uno y medio por núcleo (máximo seis), y al final, sin compañía, los
   que miden tiempos. `--solo` deja los que llevan ese texto en el título, para trabajar en uno; la
   puerta los corre todos.

   `--capturas` no prueba nada: deja en <dir> la página entera en tres PNG (escritorio, celular y
   escritorio en inglés), con «reducir movimiento» para que salga todo a la vista.

   Línea base: el último escenario mide la página en el celular (bytes y peticiones propias,
   controles bajo 44 px, textos bajo contraste, imágenes sin alt, CLS) y la compara con
   docs/linea_base.json: falla si algo empeora (los bytes, si crecen más de 10 %) y avisa si
   mejoró. `--medir` reescribe el archivo con lo medido, pero se niega si algo quedó peor que la
   base (bytes incluidos) salvo con `--forzar`, que se justifica en la bitácora: así la base sólo
   se afloja a propósito.

   Falla (salida 1) ante una excepción o un error de consola, una petición a cualquier host
   que no sea el propio, un paso que no llega a su estado o una página más ancha que la pantalla
   del celular. Salida 2 si no hay Playwright
   o Chromium: dice qué falta y qué rutas probó.

   Chromium: PLAYWRIGHT_CHROMIUM_PATH, si no el conocido de /opt/pw-browsers, si no el de
   Playwright (`npm i -g playwright && npx playwright install chromium`). */
import http from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const CHROMIUM_CONOCIDO = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const solo = opt('--solo');
const capturas = opt('--capturas');
if (args.includes('--capturas') && (!capturas || capturas.startsWith('--'))) {
  console.error('uso: node tools/smoke.mjs --capturas <dir>');
  process.exit(2);
}
const t0 = Date.now();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const HOST_PAGES = 'bfigueroa99.github.io', RUTA_PAGES = '/WebPageBrunell/';

/** Servidor estático mínimo sobre la raíz del sitio. */
function serve() {
  const server = http.createServer(async (req, res) => {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    // En github.io el sitio cuelga de /<repo>/: fuera de ahí no hay nada, como en Pages.
    if (/\.github\.io(:|$)/.test(req.headers.host || '')) ruta = ruta.startsWith(RUTA_PAGES) ? ruta.slice(RUTA_PAGES.length - 1) : '/fuera-del-sitio';
    const path = normalize(ruta).replace(/^([/\\])+/, '');
    let file = join(raiz, path || 'index.html');
    if (!file.startsWith(raiz + sep) && file !== raiz) return res.writeHead(403).end();
    if (file.endsWith(sep) || file === raiz) file = join(file, 'index.html');
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch {
      // Como GitHub Pages: una ruta que no existe recibe 404.html, si lo hay.
      const pagina404 = await readFile(join(raiz, '404.html')).catch(() => null);
      if (pagina404) res.writeHead(404, { 'content-type': MIME['.html'] }).end(pagina404);
      else res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function loadPlaywright() {
  const probadas = [];
  try {
    probadas.push('import("playwright") desde el proyecto');
    return await import('playwright');
  } catch { /* no está en el proyecto: se busca la instalación global */ }
  try {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    probadas.push(join(globalRoot, 'playwright'));
    return createRequire(join(globalRoot, 'noop.js'))('playwright');
  } catch {
    console.error(`Falta Playwright (probé: ${probadas.join(', ')}). Instalar: npm i -g playwright && npx playwright install chromium`);
    process.exit(2);
  }
}

function elegirChromium() {
  const probadas = [];
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH) {
    probadas.push(`PLAYWRIGHT_CHROMIUM_PATH=${process.env.PLAYWRIGHT_CHROMIUM_PATH}`);
    if (existsSync(process.env.PLAYWRIGHT_CHROMIUM_PATH)) return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH, probadas };
    console.error(`Falta Chromium: no existe ${process.env.PLAYWRIGHT_CHROMIUM_PATH} (probé: ${probadas.join(', ')})`);
    process.exit(2);
  }
  probadas.push(CHROMIUM_CONOCIDO);
  if (existsSync(CHROMIUM_CONOCIDO)) return { executablePath: CHROMIUM_CONOCIDO, probadas };
  probadas.push('el Chromium de Playwright');
  return { executablePath: undefined, probadas };
}

let base, browser;   // se llenan al correr, abajo: sin escenarios que correr no se abre nada
let fallos = 0;
const escenarios = [];
/** Un escenario abre sus pestañas con el `abrir` que recibe: así su informe no se mezcla con otro. */
const escenario = (titulo, fn) => escenarios.push({ titulo, fn });
/** Uno que mide tiempos con la CPU frenada corre sin compañía, cuando los demás terminaron. */
const escenarioAparte = (titulo, fn) => escenarios.push({ titulo, fn, aparte: true });

/** Pestaña que anota todo error y corta cualquier salida a internet. */
async function abrir(contextOptions = {}, anotar = console.log) {
  const context = await browser.newContext({ reducedMotion: 'no-preference', ...contextOptions });
  const page = await context.newPage();
  /** Lo que un [data-count] tiene que mostrar al terminar, con los miles de cada idioma. */
  await page.addInitScript(() => { window.cifraFinal = (el) => Number(el.dataset.count).toLocaleString(document.documentElement.lang === 'en' ? 'en-US' : 'es-CL', { useGrouping: 'always' }) + (el.dataset.suffix || ''); });
  page.setDefaultTimeout(10000);
  page.errors = [];
  page.anotar = anotar;
  page.on('pageerror', (e) => page.errors.push(`excepción: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(`consola: ${m.text()}`));
  await page.route('**/*', (r) => {
    const url = r.request().url();
    let host = '';
    try { host = new URL(url).hostname; } catch { /* sin host */ }
    if (host === '127.0.0.1' || host === HOST_PAGES) return r.continue();   // HOST_PAGES va al servidor local
    page.errors.push(`la página pidió ${url}`);
    return r.abort();
  });
  return page;
}

async function step(page, name, fn) {
  const before = page.errors.length;
  const errs = [];
  try {
    await fn();
  } catch (e) {
    errs.push(e.message.split('\n')[0]);
  }
  errs.unshift(...page.errors.slice(before));
  if (errs.length) { fallos++; page.anotar(`  ✗ ${name}: ${errs.join(' | ')}`); }
  else page.anotar(`  ✓ ${name}`);
}

const esperaIntro = async (page) => {
  await page.waitForFunction(() => document.documentElement.classList.contains('intro-done'), null, { timeout: 6000 });
  await page.waitForSelector('.intro', { state: 'detached', timeout: 3000 });
};
// En la emulación de celular, innerWidth crece con el contenido; clientWidth es el ancho real de la pantalla.
const desborde = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const contadoresListos = (page, sel = '[data-count]') => page.waitForFunction(
  (s) => Array.from(document.querySelectorAll(s)).every((el) => el.textContent === window.cifraFinal(el)),
  sel, { timeout: 5000 });
/** Contraste WCAG más bajo entre los elementos de `sel` (o `null` si no hay): mezcla el color del
    texto con el primer fondo opaco hacia arriba, o con el de body. */
const contrasteMinimo = (page, sel) => page.evaluate((s) => {
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
  const fondo = (el) => {
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c.a === 1) return c; }
    return rgba(getComputedStyle(document.body).backgroundColor);
  };
  const ratios = Array.from(document.querySelectorAll(s)).map((el) => {
    const f = rgba(getComputedStyle(el).color), b = fondo(el.parentElement);
    const mezcla = { r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a) };
    const [l1, l2] = [lum(mezcla), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  });
  return ratios.length ? Math.min(...ratios) : null;
}, sel);
/** Textos visibles de `#contenido` bajo el contraste de WCAG 1.4.3 (4,5:1; 3:1 si es grande: ≥ 24 px,
    o ≥ 18,66 px en negrita). Cuenta la opacidad de los ancestros y compone las capas de fondo hacia
    arriba hasta una opaca: un degradé aporta cada uno de sus colores y se mide el peor caso. Salta
    lo que está en aria-hidden, el texto pintado con degradé (`background-clip: text`) y lo que
    tiene una imagen detrás (escenas): eso lo miden `fondoP95` y el paso del titular. */
const textosBajoContraste = (page, minimos = [4.5, 3]) => page.evaluate(([normal, grande]) => {
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
  const sobre = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  /** Colores posibles detrás de `el` (o null si hay una imagen): capas hasta la primera opaca. */
  const fondos = (el) => {
    const capas = [];
    let base = null;
    for (let e = el; e && !base; e = e.parentElement) {
      const s = getComputedStyle(e);
      const color = rgba(e === document.documentElement ? 'rgb(0,0,0)' : s.backgroundColor);
      if (s.backgroundImage.includes('url(')) return null;
      if (s.backgroundImage !== 'none' && !(e === el && /text/.test(s.backgroundClip + s.webkitBackgroundClip))) {
        const stops = (s.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(rgba);
        if (stops.length) capas.push(stops);
      }
      if (color.a === 1) base = color;
      else if (color.a > 0) capas.push([color]);
      if (e === document.body && !base) base = color.a === 1 ? color : rgba('rgb(0,0,0)');
    }
    let cands = [base];
    for (const capa of capas.reverse()) {
      const sig = new Map();
      for (const c of cands) for (const st of capa) { const x = sobre(st, c); sig.set(`${Math.round(x.r)},${Math.round(x.g)},${Math.round(x.b)}`, x); }
      cands = [...sig.values()].slice(0, 64);
    }
    return cands;
  };
  const malos = [];
  const vistos = new Set();
  const w = document.createTreeWalker(document.querySelector('#contenido'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const el = w.currentNode.parentElement;
    if (!w.currentNode.textContent.trim() || vistos.has(el)) continue;
    vistos.add(el);
    const s = getComputedStyle(el);
    if (el.closest('[aria-hidden="true"]') || s.visibility === 'hidden' || !el.getClientRects().length) continue;
    if (/text/.test(s.backgroundClip + s.webkitBackgroundClip)) continue;
    let op = 1;
    for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.05) continue;
    const bgs = fondos(el);
    if (!bgs) continue;
    const f = rgba(s.color);
    const r = Math.min(...bgs.map((bg) => {
      const [l1, l2] = [lum(sobre({ ...f, a: f.a * op }, bg)), lum(bg)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    }));
    const px = parseFloat(s.fontSize);
    const minimo = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? grande : normal;
    if (r < minimo) malos.push(`«${w.currentNode.textContent.trim().slice(0, 30)}» ${r.toFixed(2)}:1 a ${px} px (mín. ${minimo})`);
  }
  return malos;
}, minimos);
/** Textos cortados: un elemento con texto propio que no cabe y se recorta, en su propia caja
    (overflow hidden/clip o «…») o en la de un ancestro con overflow hidden/clip que lo deja
    asomar sólo en parte. No cuenta lo plegado a propósito (alto o ancho 0, como las pestañas de
    incidentes cerradas), `.sr-only` ni lo que está en aria-hidden (la cinta que se desplaza). */
const textosCortados = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#contenido *, .header *, .footer *')).flatMap((el) => {
  if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) return [];
  if (el.closest('[aria-hidden="true"], .sr-only') || !el.getClientRects().length || !el.clientHeight || !el.clientWidth) return [];
  const s = getComputedStyle(el);
  if (s.visibility === 'hidden') return [];
  const recorta = (o) => o === 'hidden' || o === 'clip';
  const texto = `«${el.textContent.trim().slice(0, 28)}»`;
  const x = el.scrollWidth > el.clientWidth + 1 && (recorta(s.overflowX) || s.textOverflow === 'ellipsis');
  const y = el.scrollHeight > el.clientHeight + 1 && recorta(s.overflowY);
  if (x || y) return [`${texto} ${el.scrollWidth}×${el.scrollHeight} en ${el.clientWidth}×${el.clientHeight}`];
  const r = el.getBoundingClientRect();
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const sa = getComputedStyle(a);
    if (!recorta(sa.overflowX) && !recorta(sa.overflowY)) continue;
    const c = a.getBoundingClientRect();
    if (!c.width || !c.height) return [];
    const fueraX = recorta(sa.overflowX) && (r.left < c.left - 1 || r.right > c.right + 1);
    const fueraY = recorta(sa.overflowY) && (r.top < c.top - 1 || r.bottom > c.bottom + 1);
    if (fueraX || fueraY) return [`${texto} queda fuera de .${String(a.className).split(' ')[0]} (${Math.round(r.width)}×${Math.round(r.height)} en ${Math.round(c.width)}×${Math.round(c.height)})`];
  }
  return [];
}));
/** Baja la página de a una pantalla para que se revele todo lo que tiene data-reveal y vuelve a
    la posición de antes (la cabecera se oculta al bajar y los pasos siguientes la usan). */
async function recorrer(page) {
  const antes = await page.evaluate(async () => {
    const y0 = scrollY;
    const cuadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { window.scrollTo({ top: y, behavior: 'instant' }); await cuadro(); }
    return y0;
  });
  await page.waitForTimeout(1200);
  return async () => { await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), antes); await page.waitForTimeout(600); };
}
/** Controles con aria-label cuyo nombre no empieza por su texto visible (WCAG 2.5.3, issue #8):
    quien navega por voz dice lo que ve. El texto visible ignora lo que tiene aria-hidden. */
const nombresQueNoCalzan = (page) => page.evaluate(() => {
  const norma = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return Array.from(document.querySelectorAll('a[aria-label], button[aria-label], summary[aria-label], [role="tab"][aria-label], [role="button"][aria-label]')).filter((el) => el.getClientRects().length).flatMap((el) => {
    const copia = el.cloneNode(true);
    copia.querySelectorAll('[aria-hidden="true"], .sr-only').forEach((n) => n.remove());
    const visible = norma(copia.textContent);
    const nombre = norma(el.getAttribute('aria-label'));
    return visible && nombre !== visible && !nombre.startsWith(`${visible} `)
      ? [`«${el.getAttribute('aria-label')}» no empieza por «${copia.textContent.replace(/\s+/g, ' ').trim()}»`] : [];
  });
});
/** Controles visibles de menos de `min` px de alto o de ancho: 24 con el ratón (WCAG 2.5.8, issue
    #10) y 44 con el dedo (2.5.5). */
const objetivosChicos = (page, min) => page.evaluate((min) => Array.from(document.querySelectorAll('a, button, summary, [role="tab"]'))
  .map((el) => ({ el, r: el.getBoundingClientRect() }))
  .filter(({ r }) => r.width > 0 && r.height > 0 && (r.width < min || r.height < min))
  .map(({ el, r }) => `«${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)}» ${Math.round(r.width)}×${Math.round(r.height)}`), min);
/** Agrega CSS a la página como hoja construible (CSSOM): la CSP de la página bloquea un <style>
    inyectado, no esto. Devuelve una función que la quita. */
async function ponerEstilo(page, css) {
  await page.evaluate((c) => {
    const hoja = new CSSStyleSheet();
    hoja.replaceSync(c);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, hoja];
    (window.__hojasSmoke ||= []).push(hoja);
  }, css);
  return () => page.evaluate(() => { const h = window.__hojasSmoke.pop(); document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== h); });
}
/** Luminancia del fondo real detrás de `sel` (escena + sombra): oculta el texto, fotografía su
    caja y devuelve el percentil 95 de la luminancia relativa de los píxeles. */
async function fondoP95(page, sel) {
  const caja = await page.locator(sel).boundingBox();
  const quitar = await ponerEstilo(page, `${sel} { visibility: hidden !important; }`);
  const png = await page.screenshot({ clip: caja });
  await quitar();
  return page.evaluate(async (b64) => {
    const im = new Image();
    im.src = `data:image/png;base64,${b64}`;
    await im.decode();
    const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = [];
    for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
    L.sort((a, b) => a - b);
    return L[Math.floor(0.95 * (L.length - 1))];
  }, png.toString('base64'));
}
/** Baja de a tramos hasta que `sel` llega arriba, como una persona (la cabecera se oculta). */
async function bajarHasta(page, sel) {
  await page.evaluate(async (s) => {
    const cuadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const meta = document.querySelector(s).getBoundingClientRect().top + scrollY;
    while (scrollY < meta - 1) { const y = scrollY; window.scrollTo({ top: Math.min(meta, y + 400), behavior: 'instant' }); await cuadro(); if (scrollY === y) break; }
  }, sel);
  await page.waitForTimeout(700);   // lo que dura la transición de la cabecera
}
/** ¿Se puede tocar? Visible, entero en la ventana y sin nada encima (issue #9, WCAG 2.4.11). */
const alAlcance = (page, sel) => page.evaluate((s) => Array.from(document.querySelectorAll(s)).some((el) => {
  const r = el.getBoundingClientRect();
  if (!r.width || getComputedStyle(el).visibility === 'hidden' || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > document.documentElement.clientWidth) return false;
  return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
}), sel);
const cabeceraVisible = (page) => alAlcance(page, '.header .lang [data-lang="es"]');
const centrar = (page, sel) => page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);

const escritorio = { viewport: { width: 1280, height: 800 } };
const celular = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

escenario('Escritorio 1280×800, ?lang=es', async (abrir) => {
  const page = await abrir(escritorio);
  await step(page, 'escritorio es: carga sin errores', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForLoadState('load');
  });
  await step(page, 'escritorio es: la intro termina y se retira', () => esperaIntro(page));
  await step(page, 'escritorio es: el manifiesto se lee sin iluminar (≥ 4,5:1)', async () => {
    const r = await contrasteMinimo(page, '.manifesto__text .w:not(.is-lit)');
    if (r === null) throw new Error('no hay palabras apagadas en .manifesto__text');
    if (r < 4.5) throw new Error(`contraste ${r.toFixed(2)}:1`);
  });
  await step(page, 'escritorio es: el nombre accesible empieza por el texto visible', async () => {
    const malos = await nombresQueNoCalzan(page);
    if (malos.length) throw new Error(malos.join(' · '));
  });
  await step(page, 'escritorio es: ningún control mide menos de 24 px', async () => {
    const chicos = await objetivosChicos(page, 24);
    if (chicos.length) throw new Error(chicos.join(' · '));
  });
  await step(page, 'escritorio es: título e idioma', async () => {
    const title = await page.title();
    if (!title.includes('Cámaras')) throw new Error(`el título es «${title}»`);
    if (await page.locator('.header .lang [data-lang="es"][aria-pressed="true"]').count() !== 1) throw new Error('ES no está marcado como idioma activo');
  });
  await step(page, 'escritorio es: la CSP bloquea un script en línea inyectado', async () => {
    const antes = page.errors.length;
    const r = await page.evaluate(() => new Promise((ok) => {
      let violacion = null;
      document.addEventListener('securitypolicyviolation', (e) => { violacion = e.effectiveDirective; }, { once: true });
      const s = document.createElement('script');
      s.textContent = 'window.__inyectado = true';
      document.head.append(s);
      setTimeout(() => ok({ corrio: window.__inyectado === true, violacion }), 200);
    }));
    page.errors.splice(antes);   // el aviso de consola de la violación es el esperado
    if (r.corrio) throw new Error('el script inyectado corrió: la página no tiene una CSP que lo impida');
    if (!/^script-src/.test(r.violacion || '')) throw new Error(`no hubo violación de script-src (${r.violacion})`);
  });
  await step(page, 'escritorio es: toda ancla interna tiene destino', async () => {
    const rotas = await page.evaluate(() => Array.from(document.querySelectorAll('a[href^="#"]'))
      .map((a) => a.getAttribute('href')).filter((h) => h !== '#' && !document.getElementById(h.slice(1))));
    if (rotas.length) throw new Error(`sin destino: ${rotas.join(', ')}`);
  });
  await step(page, 'escritorio es: pestañas de incidentes (clic y flechas)', async () => {
    const tabs = page.locator('.itab');
    const n = await tabs.count();
    if (n < 2) throw new Error(`hay ${n} pestañas .itab`);
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      if ((await tabs.nth(i).getAttribute('aria-selected')) !== 'true') throw new Error(`la pestaña ${i + 1} no quedó seleccionada`);
    }
    await page.keyboard.press('ArrowRight');
    if ((await tabs.nth(0).getAttribute('aria-selected')) !== 'true') throw new Error('ArrowRight desde la última no vuelve a la primera');
  });
  await step(page, 'escritorio es: pestañas del panel muestran su vista', async () => {
    const tabs = page.locator('.dtab');
    const n = await tabs.count();
    if (n < 2) throw new Error(`hay ${n} pestañas .dtab`);
    // Con la máquina cargada, un toque a media bajada cae en otro sitio: primero, la página quieta.
    await tabs.first().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const y = scrollY, q = window.yAntes === y; window.yAntes = y; return q; }, null, { polling: 150, timeout: 4000 });
    await page.evaluate(() => addEventListener('click', (e) => { window.tocado = e.target.className || e.target.tagName; }, true));
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      if ((await tabs.nth(i).getAttribute('aria-selected')) !== 'true') throw new Error(`la pestaña ${i + 1} no quedó seleccionada (el toque llegó a «${await page.evaluate(() => window.tocado)}»)`);
      const id = await tabs.nth(i).getAttribute('aria-controls');
      if (!(await page.locator(`#${id}.dview.is-active`).isVisible())) throw new Error(`#${id} no está activa y visible`);
    }
  });
  await step(page, 'escritorio es: cada pregunta va bajo el título de su tema', async () => {
    const r = await page.evaluate(() => ({
      temas: [...document.querySelectorAll('.faq__grupo')].map((g) => [g.querySelector('h3').textContent.trim(), g.querySelectorAll('details').length]),
      sueltas: [...document.querySelectorAll('#preguntas details')].filter((d) => !d.closest('.faq__grupo')).length,
    }));
    if (r.temas.length < 4 || r.temas.some(([t, n]) => !t || n < 2) || r.sueltas) throw new Error(JSON.stringify(r));
  });
  await step(page, 'escritorio es: Enter abre cada pregunta', async () => {
    const resumenes = page.locator('#preguntas summary');
    const n = await resumenes.count();
    if (!n) throw new Error('no hay <summary> en #preguntas');
    for (let i = 0; i < n; i++) {
      await resumenes.nth(i).focus();
      await page.keyboard.press('Enter');
      if (!(await resumenes.nth(i).evaluate((s) => s.closest('details').open))) throw new Error(`la pregunta ${i + 1} no se abrió`);
    }
  });
  await step(page, 'escritorio es: las dos fuentes de la página son propias y cargan', async () => {
    const cargadas = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
    });
    const faltan = ['Inter Tight', 'JetBrains Mono'].filter((f) => !cargadas.includes(f));
    if (faltan.length) throw new Error(`no cargó ${faltan.join(' ni ')}: el texto sale con la del sistema`);
  });
  await step(page, 'escritorio es: la cabecera se oculta al bajar y vuelve al subir un poco', async () => {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await bajarHasta(page, '#capacidades');
    if (await cabeceraVisible(page)) throw new Error('la cabecera no se ocultó al bajar');
    await page.evaluate(() => window.scrollBy({ top: -30, behavior: 'instant' }));
    await page.waitForTimeout(700);
    if (!(await cabeceraVisible(page))) throw new Error('subir 30 px no la devuelve');
  });
  await step(page, 'escritorio es: con el teclado, la cabecera oculta vuelve al recibir el foco', async () => {
    await bajarHasta(page, '#roadmap');
    await page.locator('.skip-link').focus();
    for (let i = 0; i < 9; i++) {   // marca, cinco enlaces, ES, EN y la demo
      await page.keyboard.press('Tab');
      await page.waitForTimeout(i ? 80 : 700);
      const r = await page.evaluate(() => { const e = document.activeElement, c = e.getBoundingClientRect(); return { en: !!e.closest('.header'), arriba: c.top, texto: e.textContent.trim() }; });
      if (!r.en) throw new Error(`la parada ${i + 1} no está en la cabecera («${r.texto.slice(0, 20)}»)`);
      if (r.arriba < 0) throw new Error(`el foco está en «${r.texto}», fuera de la pantalla (${Math.round(r.arriba)} px)`);
    }
  });
  await step(page, 'escritorio es: un clic en la cabecera no la deja fija al seguir bajando', async () => {
    await page.evaluate(() => { document.activeElement.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
    await page.waitForTimeout(700);
    await page.locator('.header .lang [data-lang="es"]').click();
    await bajarHasta(page, '#capacidades');
    if (await cabeceraVisible(page)) throw new Error('el foco que dejó el ratón la mantiene a la vista');
  });
  await step(page, 'escritorio es: arriba la cabecera vuelve a verse', async () => {
    // La cabecera se esconde al bajar: sin esto el clic en el idioma cae fuera de la pantalla.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => !document.querySelector('.header').classList.contains('is-hidden'), null, { timeout: 5000 });
  });
  await step(page, 'escritorio es: cada barra tiene el ancho de su data-var', async () => {
    const mal = await page.evaluate(() => [...document.querySelectorAll('[data-var*="--p"], [data-var*="--v"], [data-var*="--now"]')].filter((e) => e.getClientRects().length).flatMap((e) => {
      const [k, v] = e.dataset.var.split(';')[0].split(':').map((s) => s.trim());
      const [caja, barra] = k === '--p' ? [e, getComputedStyle(e, '::after')] : k === '--now' ? [e.querySelector('.timeline__rail'), getComputedStyle(e.querySelector('.timeline__rail span'))] : e.matches('.hbar') ? [e.querySelector('i'), getComputedStyle(e.querySelector('i'), '::after')] : [e.parentElement, null];
      const pct = 100 * (barra ? parseFloat(barra.width) / caja.clientWidth : parseFloat(getComputedStyle(e).height) / caja.clientHeight);
      return Math.abs(pct - parseFloat(v)) > 1 ? [`${k} ${v} mide ${pct.toFixed(0)} %`] : [];
    }));
    if (mal.length) throw new Error(mal.join(' · '));
  });
  await step(page, 'escritorio es: las tarjetas de capacidades llenan cada fila, y la búsqueda ordena por parecido', async () => {
    const r = await page.evaluate(() => {
      const c = [...document.querySelectorAll('.bento > .card')].map((e) => e.getBoundingClientRect()), caja = document.querySelector('.bento'), s = getComputedStyle(caja);
      const area = c.reduce((a, b) => a + (b.width + parseFloat(s.columnGap)) * (b.height + parseFloat(s.rowGap)), 0);
      const ancho = caja.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + parseFloat(s.columnGap);
      return { hueco: 1 - area / (ancho * (caja.clientHeight + parseFloat(s.rowGap))), lista: [...document.querySelectorAll('.busca__lista span')].map((e) => e.textContent) };
    });
    if (Math.abs(r.hueco) > 0.01) throw new Error(`queda un hueco del ${(r.hueco * 100).toFixed(1)} % en la grilla`);
    if (r.lista.join() !== 'La más parecida,Parecida') throw new Error(`la búsqueda muestra ${r.lista}`);
  });
  await step(page, 'escritorio es: todo el texto se lee (≥ 4,5:1, el grande ≥ 3:1)', async () => {
    const volver = await recorrer(page);
    const malos = await textosBajoContraste(page);
    await volver();
    if (malos.length) throw new Error(malos.join(' · '));
  });
  const correo = () => page.evaluate(() => {
    const a = document.querySelector('[data-i18n-body]'), u = new URL(a.href);
    const d = document.documentElement.lang === 'en' ? window.BrunellI18n.en : { 'cta.subject': 'Quiero conocer Brunell', 'cta.body': null };
    return { html: a.getAttribute('href'), asunto: u.searchParams.get('subject') === d['cta.subject'], mensaje: d['cta.body'] === null || u.searchParams.get('body') === d['cta.body'].replace(/\n/g, '\r\n'), largo: a.href.length };
  });
  const correoBien = async (l) => {
    const r = await correo();
    if (!r.asunto || !r.mensaje) throw new Error(`el correo de la demo no está en ${l}: ${r.html}`);
    if (r.largo > 1800) throw new Error(`el enlace del correo mide ${r.largo}: algunos programas lo cortan cerca de 2000`);
  };
  const correoOriginal = (/href="(mailto:[^"]+)"/.exec(readFileSync(join(raiz, 'index.html'), 'utf8')) || [])[1]?.replaceAll('&amp;', '&');
  await step(page, 'escritorio es: el correo de la demo ya viene escrito, igual sin JavaScript', async () => {
    await correoBien('español');
    if (decodeURIComponent((await correo()).html) !== decodeURIComponent(correoOriginal)) throw new Error('el mensaje en español no es el de index.html');
  });
  await step(page, 'escritorio es: el inglés no se baja hasta que alguien lo elige', async () => {
    if (await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('i18n.js')))) throw new Error('i18n.js se pidió con la página en español');
  });
  await step(page, 'escritorio es: cambio a inglés', async () => {
    await page.locator('.header .lang [data-lang="en"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 5000 });
    const r = await page.evaluate(() => ({
      title: document.title,
      esperado: window.BrunellI18n?.en['meta.title'],
      url: location.href,
      guardado: (() => { try { return localStorage.getItem('bn-lang'); } catch { return null; } })(),
      href: document.querySelector('[data-i18n-subject]')?.getAttribute('href') || '',
    }));
    if (r.title !== r.esperado) throw new Error(`el título es «${r.title}», no «${r.esperado}»`);
    if (!r.url.includes('lang=en')) throw new Error(`la URL no lleva lang=en: ${r.url}`);
    if (r.guardado !== 'en') throw new Error(`localStorage bn-lang = ${r.guardado}`);
    if (!r.href.includes('I%E2%80%99d%20like')) throw new Error(`el asunto del correo no se tradujo: ${r.href}`);
    await correoBien('inglés');
  });
  await step(page, 'escritorio en: el nombre accesible empieza por el texto visible', async () => {
    const malos = await nombresQueNoCalzan(page);
    if (malos.length) throw new Error(malos.join(' · '));
  });
  await step(page, 'escritorio es: los contadores llegan a su valor', async () => {
    await centrar(page, '.figures');
    await contadoresListos(page, '.figures [data-count]');
    await centrar(page, '#roadmap .roadmap__summary');
    await contadoresListos(page);
  });
  await step(page, 'escritorio: los miles se escriben como en cada idioma, también al cambiarlo', async () => {
    for (const [lang, re] of [['en', /^\d,\d{3}$/], ['es', /^\d\.\d{3}$/]]) {
      await page.evaluate((l) => document.querySelector(`.lang [data-lang="${l}"]`).click(), lang);
      await page.waitForFunction((l) => document.documentElement.lang === l, lang, { timeout: 5000 });
      const v = (await page.locator('[data-cifra="backlog.cerrados"][data-count]').textContent()).trim();
      if (!re.test(v)) throw new Error(`en ${lang} dice «${v}»`);
    }
  });
  await step(page, 'la navegación marca la sección a la vista, y sólo esa', async () => {
    const ids = await page.locator('.nav a').evaluateAll((as) => as.map((a) => a.hash.slice(1)));
    const enOrden = await page.evaluate((l) => l.every((id, i) => !i || document.getElementById(l[i - 1]).compareDocumentPosition(document.getElementById(id)) & Node.DOCUMENT_POSITION_FOLLOWING), ids);
    if (!enOrden) throw new Error('los enlaces no van en el orden de la página');
    for (const id of [...ids, 'inicio', 'privacidad']) {
      // Vuelve a ponerse en la sección en cada vuelta: un desplazamiento suave de un paso anterior puede seguir en curso.
      await page.waitForFunction(([s, e]) => {
        const r = document.getElementById(s).getBoundingClientRect();
        const falta = Math.max(-scrollY, r.top + Math.min(200, r.height / 2) - innerHeight * 0.4);
        if (Math.abs(falta) > 2) { window.scrollBy({ top: falta, behavior: 'instant' }); return false; }
        return [...document.querySelectorAll('.nav a[aria-current]')].map((a) => a.hash.slice(1)).join() === e;
      }, [id, ids.includes(id) ? id : ''], { timeout: 4000, polling: 100 })
        .catch(async () => { throw new Error(`en #${id} marca «${await page.locator('.nav a[aria-current]').allTextContents()}»`); });
    }
  });
  await step(page, 'la demo está a mano tras los dashboards y tras las preguntas, y lleva al contacto', async () => {
    const n = await page.locator('.invita .btn').count();
    if (n !== 2) throw new Error(`hay ${n} invitaciones, no 2`);
    for (const id of ['dashboards', 'preguntas']) {
      await page.evaluate(() => { history.replaceState(null, '', location.pathname + location.search); });
      const boton = page.locator(`#${id} .invita .btn`);
      await boton.scrollIntoViewIfNeeded();
      await boton.click();
      await page.waitForFunction(() => { const r = document.querySelector('#contacto').getBoundingClientRect(); return location.hash === '#contacto' && r.top < innerHeight / 2 && r.bottom > 0; }, null, { timeout: 6000 })
        .catch(() => { throw new Error(`el botón de #${id} no llega al contacto`); });
    }
  });
  await step(page, 'el enlace /en/ abre la página en inglés', async () => {
    await page.goto(`${base}/en/`);
    await page.waitForFunction(() => location.search === '?lang=en' && document.documentElement.lang === 'en', null, { timeout: 6000 });
  });
  await page.context().close();
});

escenario('Celular 390×844, ?lang=en', async (abrir) => {
  const page = await abrir(celular);
  await step(page, 'celular en: carga sin errores', async () => {
    await page.goto(`${base}/?lang=en`);
    await page.waitForLoadState('load');
    await esperaIntro(page);
  });
  await step(page, 'celular en: cada incidente dice qué significa, y elegirlo no mueve la página', async () => {
    await page.evaluate(() => { const c = document.querySelector('.incidents__screen').getBoundingClientRect(); window.scrollBy({ top: c.top - 80, behavior: 'instant' }); });
    await page.waitForTimeout(300);
    const antes = await page.evaluate(() => scrollY);
    for (const [k, texto] of [['fall', 'ends up on the floor'], ['fight', 'physical confrontation'], ['loiter', 'stays too long']]) {
      await page.evaluate((s) => document.querySelector(`.itab[data-scenario="${s}"]`).click(), k);
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const p = document.querySelector('#incident-desc'), t = document.querySelector('.itab.is-active').getBoundingClientRect();
        return { texto: p.innerText, alto: p.getBoundingClientRect().height, y: scrollY, tab: t.left >= 0 && t.right <= innerWidth };
      });
      if (!r.texto.includes(texto) || !r.alto) throw new Error(`${k} dice «${r.texto}»`);
      if (r.y !== antes) throw new Error(`elegir ${k} movió la página ${r.y - antes} px`);
      if (!r.tab) throw new Error(`la pestaña ${k} quedó cortada`);
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(600);
  });
  await step(page, 'celular en: el menú abre con el botón y cierra con Escape', async () => {
    const toggle = page.locator('.menu-toggle');
    await toggle.click();
    await page.waitForFunction(() => document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true', null, { timeout: 3000 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'false', null, { timeout: 3000 });
  });
  await step(page, 'celular en: al bajar, el idioma y la demo siguen al alcance', async () => {
    await page.evaluate(() => document.activeElement.blur());   // el Escape de antes dejó el foco de teclado en el menú
    for (const sel of ['#como-funciona', '#dashboards', '#capacidades', '#preguntas']) {
      await bajarHasta(page, sel);
      if (await cabeceraVisible(page)) throw new Error(`en ${sel} la cabecera no se ocultó`);
      for (const [que, s] of [['ES', '[data-lang="es"]'], ['EN', '[data-lang="en"]'], ['la demo', 'a[href="#contacto"]']]) {
        if (!(await alAlcance(page, s))) throw new Error(`en ${sel} no se puede tocar ${que}`);
      }
    }
    const chicos = await page.evaluate(() => Array.from(document.querySelectorAll('.accesos a, .accesos button')).map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length);
    if (chicos) throw new Error(`${chicos} de los accesos miden menos de 44 px`);
  });
  await step(page, 'celular en: el idioma se cambia a media página sin volver arriba', async () => {
    for (const lang of ['es', 'en']) {
      await page.locator(`.accesos [data-lang="${lang}"]`).tap();
      await page.waitForFunction((l) => document.documentElement.lang === l && !document.documentElement.classList.contains('lang-fade'), lang, { timeout: 5000 });
      await page.waitForTimeout(700);
      const r = await page.evaluate(() => { const b = document.querySelector('#preguntas').getBoundingClientRect(); return { aLaVista: b.top < innerHeight && b.bottom > 0, marcados: document.querySelectorAll(`.lang [data-lang="${document.documentElement.lang}"][aria-pressed="true"]`).length }; });
      if (!r.aLaVista) throw new Error(`al pasar a ${lang}, «Preguntas» salió de la pantalla`);
      if (r.marcados !== 2) throw new Error(`${r.marcados} de los 2 selectores marcan ${lang}`);
      await page.evaluate(() => window.scrollBy({ top: 60, behavior: 'instant' }));   // si el texto se acortó, la cabecera volvió
      await page.waitForTimeout(700);
    }
  });
  await step(page, 'celular en: al subir vuelve la cabecera y los accesos se retiran', async () => {
    await page.evaluate(() => window.scrollBy({ top: -30, behavior: 'instant' }));
    await page.waitForTimeout(700);
    if (!(await cabeceraVisible(page))) throw new Error('subir 30 px no devuelve la cabecera');
    if (await alAlcance(page, '.accesos *')) throw new Error('los accesos siguen a la vista junto a la cabecera');
  });
  await step(page, 'celular en: el acceso a la demo lleva al contacto y ahí deja de repetirse', async () => {
    await page.evaluate(() => window.scrollBy({ top: 60, behavior: 'instant' }));
    await page.waitForTimeout(700);
    await page.locator('.accesos a[href="#contacto"]').tap();
    await page.waitForFunction(() => { const r = document.querySelector('#contacto .btn').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }, null, { timeout: 5000 });
    await page.waitForTimeout(900);
    if (await alAlcance(page, '.accesos a')) throw new Error('quedan dos botones de demo a la vista');
    if (!(await alAlcance(page, '[data-lang="es"]'))) throw new Error('en el contacto no se puede cambiar de idioma');
  });
  await step(page, 'celular en: al final de la página vuelve la cabecera y nada tapa el pie', async () => {
    await bajarHasta(page, '.footer__legal');
    if (!(await cabeceraVisible(page))) throw new Error('al final no hay cabecera');
    if (await alAlcance(page, '.accesos *')) throw new Error('los accesos tapan el pie');
  });
  await step(page, 'celular en', async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1500);   // las secciones se revelan al entrar en pantalla
    const d = await desborde(page);
    if (d > 0) throw new Error(`desborda ${d} px`);
  });
  await step(page, 'celular en: todo el texto se lee (≥ 4,5:1, el grande ≥ 3:1)', async () => {
    const volver = await recorrer(page);
    const malos = await textosBajoContraste(page);
    await volver();
    if (malos.length) throw new Error(malos.join(' · '));
  });
  await page.context().close();
});

escenario('Celular 390×844, ?lang=es, menos movimiento', async (abrir) => {
  const page = await abrir({ ...celular, reducedMotion: 'reduce' });
  await step(page, 'celular es (menos movimiento): sin intro y con todo en su sitio', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForLoadState('load');
    const r = await page.evaluate(() => ({
      intro: document.querySelectorAll('.intro').length,
      done: document.documentElement.classList.contains('intro-done'),
      pendientes: Array.from(document.querySelectorAll('[data-count]')).filter((el) => el.textContent !== window.cifraFinal(el)).map((el) => el.textContent),
    }));
    if (r.intro) throw new Error('la intro sigue en el DOM');
    if (!r.done) throw new Error('html no tiene intro-done al cargar');
    if (r.pendientes.length) throw new Error(`contadores sin su valor final: ${r.pendientes.join(', ')}`);
  });
  await step(page, 'celular es (menos movimiento): los tres pasos a la vista y ninguna pantalla vacía', async () => {
    const r = await page.evaluate(() => ({
      pasos: [...document.querySelectorAll('.step')].filter((e) => getComputedStyle(e).opacity === '1' && getComputedStyle(e).position === 'static').length,
      altos: ['.manifesto', '.story__track'].map((s) => document.querySelector(s).offsetHeight - document.querySelector(s).firstElementChild.offsetHeight),
      fijos: ['.manifesto__sticky', '.story__sticky'].filter((s) => getComputedStyle(document.querySelector(s)).position === 'sticky'),
      paso: document.querySelector('.story__stage').dataset.stage,
    }));
    if (r.pasos !== 3 || r.altos.some((a) => a > 2) || r.fijos.length || r.paso !== '2') throw new Error(JSON.stringify(r));
  });
  await step(page, 'celular es (menos movimiento): ningún control mide menos de 44 px', async () => {
    const chicos = await objetivosChicos(page, 44);
    if (chicos.length) throw new Error(chicos.join(' · '));
  });
  await step(page, 'celular es (menos movimiento): el titular se lee sobre la escena', async () => {
    // Issue #10, WEB-5. El acento es texto grande con degradado: su tono más oscuro (#a888c8,
    // luminancia 0,30) tiene que quedar sobre 3:1 contra el 95 % más oscuro del fondo real.
    const L = await fondoP95(page, '.hero__title');
    const acento = (0.30 + 0.05) / (L + 0.05);
    if (acento < 3) throw new Error(`acento ${acento.toFixed(2)}:1 sobre el fondo (luminancia p95 ${L.toFixed(3)})`);
    const cortada = await page.evaluate(() => { const e = document.querySelector('.hud__row--top > span'); return e.scrollWidth > e.clientWidth; });
    if (cortada) throw new Error('la etiqueta de la cámara se corta');
  });
  await step(page, 'celular es (menos movimiento): los accesos aparecen al bajar y se van al subir', async () => {
    await bajarHasta(page, '#capacidades');
    for (const sel of ['.accesos a', '.accesos [data-lang="es"]', '.accesos [data-lang="en"]']) if (!(await alAlcance(page, sel))) throw new Error(`no se puede tocar ${sel}`);
    await page.evaluate(() => window.scrollBy({ top: -30, behavior: 'instant' }));
    await page.waitForTimeout(100);   // sin transición: es inmediato
    if (await alAlcance(page, '.accesos *')) throw new Error('siguen a la vista tras subir');
    if (!(await cabeceraVisible(page))) throw new Error('la cabecera no volvió');
  });
  await step(page, 'celular es (menos movimiento): sin desborde', async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const d = await desborde(page);
    if (d > 0) throw new Error(`desborda ${d} px`);
  });
  await page.context().close();
});

escenario('Celular 320×640, ?lang=es, reflujo y texto espaciado (WCAG 1.4.10 y 1.4.12)', async (abrir) => {
  const page = await abrir({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await step(page, '320 px: carga y no desborda', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForLoadState('load');
    await recorrer(page);
    const d = await desborde(page);
    if (d > 0) throw new Error(`desborda ${d} px`);
  });
  await step(page, '320 px: con el texto espaciado nada se corta ni desborda', async () => {
    // Los valores de WCAG 1.4.12: interlineado 1,5; párrafos 2 em; letras 0,12 em; palabras 0,16 em.
    await ponerEstilo(page, '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }');
    await recorrer(page);
    const d = await desborde(page);
    const cortados = await textosCortados(page);
    if (d > 0) cortados.unshift(`la página desborda ${d} px`);
    if (cortados.length) throw new Error(cortados.join(' · '));
  });
  await page.context().close();
});

for (const [donde, opciones] of [['celular 390×844', celular], ['escritorio 1280×800', escritorio]]) {
  escenario(`Letra del navegador al doble, ${donde} (WCAG 1.4.4)`, async (abrir) => {
    const page = await abrir({ ...opciones, reducedMotion: 'reduce' });
    for (const l of ['es', 'en']) await step(page, `letra al doble, ${donde}, ${l}: el texto crece y nada se corta ni desborda`, async () => {
      await page.goto(`${base}/?lang=${l}`);
      await page.waitForLoadState('load');
      const tam = () => page.evaluate(() => ['.hero__lede', '.faq summary', '.hero .btn'].map((s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize)));
      const antes = await tam();
      // Lo mismo que pedir letra «Muy grande» en el navegador: cambia el tamaño base, no el zoom.
      await ponerEstilo(page, 'html { font-size: 200% !important; }');
      const despues = await tam();
      if (despues.some((t, i) => t < antes[i] * 1.45)) throw new Error(`el texto no creció: ${antes} → ${despues}`);
      await recorrer(page);
      const d = await desborde(page);
      const cortados = await textosCortados(page);
      if (d > 0) cortados.unshift(`la página desborda ${d} px`);
      cortados.push(...await page.evaluate(() => [...document.querySelectorAll('.btn, .dtab, .lang button, .nav a')].filter((e) => e.getClientRects().length && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth && !e.closest('.dash__tabs'))).map((e) => `«${e.textContent.trim()}» se sale de su botón`)));
      if (cortados.length) throw new Error(cortados.join(' · '));
    });
    await page.context().close();
  });
}

for (const javaScriptEnabled of [true, false]) {
  const como = javaScriptEnabled ? 'con JavaScript' : 'sin JavaScript';
  escenario(`Enlace a una pregunta, ${como}`, async (abrir) => {
    const page = await abrir({ ...celular, javaScriptEnabled });
    await step(page, `pregunta, ${como}: el enlace llega con ella abierta y a la vista`, async () => {
      await page.goto(`${base}/?lang=en#pregunta-imagenes`);
      await page.waitForLoadState('load');
      if (javaScriptEnabled) await esperaIntro(page);
      // El salto al ancla es suave y, con la máquina cargada, tarda: se espera a que la página se quede quieta.
      for (let antes = -1, i = 0; i < 25; i++) {
        await page.waitForTimeout(250);
        const y = await page.evaluate(() => scrollY);
        if (y > 0 && y === antes) break;
        antes = y;
      }
      const r = await page.evaluate(() => {
        const d = document.querySelector('#pregunta-imagenes').closest('details'), q = d.querySelector('summary').getBoundingClientRect(), a = d.querySelector('p').getBoundingClientRect();
        const bajo = document.querySelector('.header').getBoundingClientRect().bottom;
        return { abierta: d.open, otras: document.querySelectorAll('.faq details[open]').length, visible: q.top >= bajo - 1 && a.bottom <= innerHeight, q: q.top, a: a.bottom, op: getComputedStyle(d).opacity };
      });
      if (!r.abierta || r.otras !== 1) throw new Error(`abierta ${r.abierta}, abiertas ${r.otras}`);
      if (!r.visible || r.op < 0.98) throw new Error(`la pregunta va de ${Math.round(r.q)} a ${Math.round(r.a)} px, opacidad ${r.op}`);
    });
    if (javaScriptEnabled) {
      await step(page, 'pregunta: la dirección sigue a la que se abre y se limpia al cerrarla', async () => {
        const avisos = page.locator('.faq details:has(#pregunta-avisos) summary');
        await avisos.click();
        await page.waitForFunction(() => location.hash === '#pregunta-avisos', null, { timeout: 2000 });
        await avisos.click();
        await page.waitForFunction(() => !location.hash && location.search === '?lang=en', null, { timeout: 2000 });
      });
    }
    await page.context().close();
  });
}

escenario('Celular 390×844, en inglés pero sin i18n.js', async (abrir) => {
  const page = await abrir(celular);
  await step(page, 'cambio de idea: tocar EN y luego ES mientras baja el inglés deja la página en español', async () => {
    let soltar;
    const espera = new Promise((ok) => { soltar = ok; });
    await page.route('**/i18n.js', async (r) => { await espera; await r.continue(); }, { times: 1 });
    await page.goto(`${base}/?lang=es`);
    await esperaIntro(page);
    await page.locator('.header .lang [data-lang="en"]').click();
    await page.locator('.header .lang [data-lang="es"]').click();
    soltar();
    await page.waitForFunction(() => window.BrunellI18n, null, { timeout: 4000 });
    await page.waitForTimeout(500);
    const l = await page.evaluate(() => document.documentElement.lang);
    if (l !== 'es') throw new Error(`quedó en ${l}`);
  });
  await step(page, 'sin i18n.js: queda en español, a la vista, y se puede volver a pedir el inglés', async () => {
    let cortado = true;
    await page.route('**/i18n.js', (r) => (cortado ? r.abort() : r.continue()));
    await page.goto(`${base}/?lang=en`);
    await page.waitForFunction(() => document.documentElement.lang === 'es' && !document.documentElement.classList.contains('i18n-pending'), null, { timeout: 4000 });
    if (!(await page.locator('#cta-title').textContent()).includes('Mira')) throw new Error('el texto no quedó en español');
    await esperaIntro(page);
    cortado = false;
    await page.locator('.header .lang [data-lang="en"]').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en' && document.querySelector('#cta-title').textContent.includes('See'), null, { timeout: 4000 });
    for (let i = page.errors.length - 1; i >= 0; i--) if (/ERR_FAILED/.test(page.errors[i])) page.errors.splice(i, 1);
  });
  await page.context().close();
});

escenario('Portada en ventanas bajas', async (abrir) => {
  const page = await abrir({ viewport: { width: 1280, height: 640 } });
  await page.goto(`${base}/`);
  await esperaIntro(page);
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [667, 375], [1024, 600], [1280, 640]]) {
    await step(page, `${width}×${height}, es y en: nada de la portada se encima`, async () => {
      await page.setViewportSize({ width, height });
      const choques = [];
      for (const lang of ['es', 'en']) {
        await page.evaluate((l) => { scrollTo({ top: 0, behavior: 'instant' }); document.querySelector(`.header [data-lang="${l}"]`).click(); }, lang);
        await page.waitForFunction((l) => document.documentElement.lang === l && !document.documentElement.classList.contains('lang-fade'), lang);
        choques.push(...await page.evaluate(() => {
          const caja = (s) => { const e = document.querySelector(s); return e && e.getClientRects().length ? { s, ...e.getBoundingClientRect().toJSON() } : null; };
          const pilas = ['.header', '.hud__row--top', '.hero .eyebrow', '.hero__title', '.hero__lede', '.hero__ctas', '.hero .pausa'].map(caja).filter(Boolean);
          return pilas.slice(1).flatMap((b, i) => (b.top < pilas[i].bottom - 1 ? [`${b.s} sobre ${pilas[i].s} (${Math.round(pilas[i].bottom - b.top)} px, ${document.documentElement.lang})`] : []));
        }));
      }
      if (choques.length) throw new Error(choques.join(' · '));
    });
  }
  for (const [width, height] of [[640, 360], [667, 375], [844, 390], [932, 430]]) {
    await step(page, `acostado ${width}×${height}, es y en: la demo se ve sin bajar`, async () => {
      await page.setViewportSize({ width, height });
      const malos = [];
      for (const lang of ['es', 'en']) {
        await page.evaluate((l) => { scrollTo({ top: 0, behavior: 'instant' }); document.querySelector(`.header [data-lang="${l}"]`).click(); }, lang);
        await page.waitForFunction((l) => document.documentElement.lang === l && !document.documentElement.classList.contains('lang-fade'), lang);
        malos.push(...await page.evaluate(() => {
          const caja = (s) => document.querySelector(s).getBoundingClientRect();
          const cabecera = caja('.header').bottom, demo = caja('.hero__ctas .btn--primary'), antetitulo = caja('.hero .eyebrow');
          const m = [];
          if (demo.bottom > innerHeight) m.push(`el botón termina ${Math.round(demo.bottom - innerHeight)} px bajo el pliegue`);
          if (antetitulo.top < cabecera) m.push('la cabecera tapa el texto');
          if (caja('.hero .pausa').top < demo.bottom) m.push('la pausa cae sobre el botón');
          return m.map((x) => `${document.documentElement.lang}: ${x}`);
        }));
      }
      if (malos.length) throw new Error(malos.join(' · '));
    });
  }
  await page.context().close();
});

escenario('Celular acostado, el menú', async (abrir) => {
  const page = await abrir({ ...celular, reducedMotion: 'reduce' });
  await step(page, 'menú: de pie y acostado, cada enlace se ve entero bajo la cabecera y se puede tocar', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.locator('.menu-toggle').click();
    const mal = [];
    for (const [width, height] of [[360, 640], [390, 844], [640, 360], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      mal.push(...await page.evaluate(() => [...document.querySelectorAll('.nav a')].flatMap((a) => {
        const r = a.getBoundingClientRect(), bajo = document.querySelector('.brand').getBoundingClientRect().bottom;
        const encima = document.elementFromPoint(r.left + 8, r.top + r.height / 2);
        return r.top < bajo - 1 || r.bottom > innerHeight || !a.contains(encima) || r.height < 44 ? [`${innerWidth}×${innerHeight} «${a.textContent}» de ${Math.round(r.top)} a ${Math.round(r.bottom)}`] : [];
      })));
    }
    if (mal.length) throw new Error(mal.join(' · '));
  });
  await page.context().close();
});

escenario('Celular 390×844, más contraste', async (abrir) => {
  const page = await abrir({ ...celular, reducedMotion: 'reduce', contrast: 'more' });
  await step(page, 'más contraste: el texto llega a 7:1 (4,5:1 si es grande) y los bordes a 3:1', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForFunction(() => !document.querySelector('.aplazada'), null, { timeout: 5000 });
    await recorrer(page);
    const malos = await textosBajoContraste(page, [7, 4.5]);
    const linea = await page.evaluate(() => +getComputedStyle(document.documentElement).getPropertyValue('--line').match(/[\d.]+(?=\))/)[0]);
    if (linea < 0.4) malos.push(`--line con ${linea} de opacidad`);
    if (malos.length) throw new Error(malos.join(' · '));
  });
  await page.context().close();
});

escenario('Escritorio 1280×800, colores forzados', async (abrir) => {
  const page = await abrir({ ...escritorio, reducedMotion: 'reduce', forcedColors: 'active' });
  await step(page, 'colores forzados: lo elegido, los botones y las barras se distinguen sin su fondo', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForLoadState('load');
    const mal = await page.evaluate(() => {
      const est = (s, pseudo) => getComputedStyle(document.querySelector(s), pseudo), m = [];
      for (const [si, no] of [['.dtab[aria-selected="true"]', '.dtab[aria-selected="false"]'], ['.itab[aria-selected="true"]', '.itab[aria-selected="false"]'], ['.header .lang [aria-pressed="true"]', '.header .lang [aria-pressed="false"]']]) {
        if (est(si).backgroundColor === est(no).backgroundColor || est(si).backgroundImage !== 'none') m.push(`${si} igual que ${no}`);
      }
      for (const b of document.querySelectorAll('.btn')) if (!parseFloat(getComputedStyle(b).borderTopWidth)) m.push(`botón sin borde: ${b.textContent.trim()}`);
      const lienzo = getComputedStyle(document.body).backgroundColor;
      for (const s of ['.hbar i', '.stage__progress i']) if (!parseFloat(est(s).borderTopWidth) || est(s, '::after').backgroundColor === lienzo) m.push(`${s}: no se ve cuánto lleva`);
      for (const l of document.querySelectorAll('.hero__title, .hero__title *')) if (getComputedStyle(l).forcedColorAdjust !== 'none' || getComputedStyle(l).color === 'rgba(0, 0, 0, 0)') m.push('el titular lleva una placa por línea');
      return m;
    });
    if (mal.length) throw new Error(mal.join(' · '));
  });
  await step(page, 'enumeraciones: lo que no se toca no parece un botón', async () => {
    const con = await page.evaluate(() => [...document.querySelectorAll('.views li, .reports__ways li')].filter((e) => parseFloat(getComputedStyle(e).borderTopWidth)).map((e) => e.textContent));
    if (con.length) throw new Error(con.join(' · '));
    if (await page.locator('.views li').count() !== 11) throw new Error('la lista de vistas no tiene 11');
  });
  await page.context().close();
});

// Sin main.js (una red que se corta, un error a medias) tiene que verse lo mismo que sin JavaScript.
for (const sin of ['sin JavaScript', 'sin main.js', 'main.js cortado']) {
escenario(`Celular 390×844, ${sin}`, async (abrir) => {
  // Quien no corre JS (un lector, un rastreador, un navegador endurecido) recibe la página entera.
  // page.evaluate sí corre con javaScriptEnabled: false: sólo se apagan los scripts de la página.
  const page = await abrir({ ...celular, javaScriptEnabled: sin !== 'sin JavaScript' });
  if (sin !== 'sin JavaScript') await page.route('**/main.js', async (r) => r.fulfill({
    contentType: 'text/javascript',
    body: sin === 'sin main.js' ? '' : (await (await r.fetch()).text()).replace('/* ---------- Contadores ---------- */', 'return;'),
  }));
  await step(page, `${sin}: todo el texto se ve y las cifras traen su número`, async () => {
    await page.goto(`${base}/`);
    await page.waitForLoadState('load');
    await page.waitForTimeout(3600);   // más que el plazo de `i18n-pending`
    const r = await page.evaluate(() => {
      const ocultos = [];
      const w = document.createTreeWalker(document.querySelector('#contenido'), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const el = w.currentNode.parentElement;
        const texto = w.currentNode.textContent.trim();
        // La maqueta del panel (datos de ejemplo, con pestañas), «Desliza» , el botón de pausa y el de copiar se van enteros.
        if (!texto || el.closest('[aria-hidden="true"], .incidents__screen, .prueba__escena, .prueba__controles, .prueba__ayuda, .incidents__desc, script, style, noscript, .dash, .scroll-cue, .pausa, .copiar, details:not([open]) > :not(summary)')) continue;
        const caja = el.getBoundingClientRect();
        let op = 1;
        for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
        if (!caja.width || !caja.height || op < 0.5 || getComputedStyle(el).visibility === 'hidden') ocultos.push(`${el.closest('section, [id]')?.id || ''}: «${texto.slice(0, 30)}»`);
      }
      return {
        ocultos,
        cifras: [...document.querySelectorAll('[data-count]')].filter((e) => e.textContent !== Number(e.dataset.count).toLocaleString('es-CL', { useGrouping: 'always' }) + (e.dataset.suffix || '')).map((e) => e.textContent),
        barras: [...document.querySelectorAll('.stage__progress i, .timeline__now')].filter((e) => e.getClientRects().length).length,
        idioma: [document.documentElement.lang, document.querySelector('#contacto h2').textContent.trim()].join(': '),
        tapado: [...document.querySelectorAll('.intro, .cursor')].filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0).map((e) => e.className),
        demo: document.querySelector('#contacto .btn').getBoundingClientRect().height,
        muertos: [...document.querySelectorAll('button')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).pointerEvents !== 'none').map((e) => e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim()),
      };
    });
    if (r.idioma.startsWith('es') !== r.idioma.includes('Mira')) throw new Error(`idioma: ${r.idioma}`);
    if (r.tapado.length) throw new Error(`tapa la página: ${r.tapado.join(', ')}`);
    if (r.ocultos.length) throw new Error(`${r.ocultos.length} textos ocultos: ${r.ocultos.slice(0, 40).join(' · ')}`);
    if (r.cifras.length) throw new Error(`cifras sin su número: ${r.cifras.join(', ')}`);
    if (r.barras) throw new Error(`${r.barras} barras de la hoja de ruta sin su valor`);
    if (!r.demo) throw new Error('el botón de demo no se ve');
    if (r.muertos.length) throw new Error(`controles que no hacen nada sin JavaScript: ${r.muertos.join(' · ')}`);
  });
  await page.context().close();
});
}

escenario('Celular 390×844, una ruta que no existe', async (abrir) => {
  const page = await abrir({ ...celular, locale: 'es-CL' });
  await step(page, '404: la ruta /no/existe/ muestra la página propia', async () => {
    const antes = page.errors.length;
    const r = await page.goto(`${base}/no/existe/`);
    if (r.status() !== 404) throw new Error(`estado ${r.status()}`);
    // Chromium anota en consola el 404 del propio documento: ése es el esperado, no otro.
    const del404 = page.errors.slice(antes).filter((e) => /status of 404/.test(e));
    if (del404.length === 1) page.errors.splice(page.errors.indexOf(del404[0]), 1);
    const title = await page.title();
    if (!title.includes('no encontrada')) throw new Error(`el título es «${title}»`);
    const href = await page.locator('main [data-inicio]').getAttribute('href');
    if (href !== '/?lang=es') throw new Error(`«Volver al inicio» apunta a ${href}`);
  });
  await step(page, '404: cambia a inglés y el inicio lo recuerda', async () => {
    await page.locator('.lang [data-lang="en"]').click();
    const r = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector('h1').innerText.trim(),
      href: document.querySelector('main [data-inicio]').getAttribute('href'),
      guardado: (() => { try { return localStorage.getItem('bn-lang'); } catch { return null; } })(),
    }));
    if (r.title !== 'Page not found · Brunell') throw new Error(`el título es «${r.title}»`);
    if (r.h1 !== 'This page doesn’t exist.') throw new Error(`el h1 visible es «${r.h1}»`);
    if (r.href !== '/?lang=en') throw new Error(`«Back» apunta a ${r.href}`);
    if (r.guardado !== 'en') throw new Error(`localStorage bn-lang = ${r.guardado}`);
  });
  await step(page, '404: sin desborde, controles de ≥ 44 px y nombres que calzan', async () => {
    const d = await desborde(page);
    if (d > 0) throw new Error(`desborda ${d} px`);
    const chicos = await objetivosChicos(page, 44);
    if (chicos.length) throw new Error(chicos.join(' · '));
    const malos = await nombresQueNoCalzan(page);
    if (malos.length) throw new Error(malos.join(' · '));
  });
  await page.context().close();
});

/** Lo que recibe el foco con el tabulador, en el orden del documento: de cada grupo de pestañas, la elegida. */
const enfocables = () => Array.from(document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]'))
  .filter((el) => el.tabIndex >= 0 && !el.disabled && !el.closest('[inert]') && el.checkVisibility({ visibilityProperty: true }));
for (const [como, opciones, lang] of [['escritorio es', escritorio, 'es'], ['celular en', celular, 'en']]) {
  escenario(`Teclado, ${como}`, async (abrir) => {
    const page = await abrir({ ...opciones, reducedMotion: 'reduce' });
    await page.goto(`${base}/?lang=${lang}`);
    await page.waitForLoadState('load');
    await step(page, `teclado ${como}: Tab pasa por cada control, a la vista y con su indicador`, async () => {
      const total = await page.evaluate(`(${enfocables})().map((el, i) => el.dataset.parada = i).length`);
      const malas = [], vistas = [];
      for (let i = 0; i <= total; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(async () => {
          const cuadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          await cuadro();
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          for (let y = -1, n = 0; y !== scrollY && n < 60; n++) { y = scrollY; await cuadro(); }   // el desplazamiento suave
          const c = el.getBoundingClientRect(), s = getComputedStyle(el);
          const x = Math.min(Math.max(c.left + c.width / 2, 1), document.documentElement.clientWidth - 1);
          const encima = document.elementFromPoint(x, Math.min(Math.max(c.top + c.height / 2, 1), innerHeight - 1));
          const problemas = [];
          if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 2) problemas.push('sin indicador de foco');
          const m = parseFloat(s.outlineWidth) + Math.max(0, parseFloat(s.outlineOffset)) - 1;   // el anillo, con 1 px de holgura
          const corte = (a) => {   // el ancestro que recorta el anillo
            for (let p = a.parentElement; p && p !== document.body; p = p.parentElement) {
              const o = getComputedStyle(p), b = p.getBoundingClientRect();
              if ((/hidden|clip|auto|scroll/.test(o.overflowX) && (c.left - m < b.left || c.right + m > b.right)) || (/hidden|clip|auto|scroll/.test(o.overflowY) && (c.top - m < b.top || c.bottom + m > b.bottom))) return p;
            }
            return null;
          };
          const recorta = corte(el);
          if (recorta) problemas.push(`con el indicador cortado por .${String(recorta.className).split(' ')[0]}`);
          if (c.top - m < 0 || c.left - m < 0 || c.right + m > document.documentElement.clientWidth || c.bottom + m > innerHeight) problemas.push(`fuera de la pantalla (${Math.round(c.left)} a ${Math.round(c.right)}, ${Math.round(c.top)} a ${Math.round(c.bottom)})`);
          else if (!encima || !(el.contains(encima) || encima.contains(el))) problemas.push(`tapado por .${String(encima?.className).split(' ')[0]}`);
          return { parada: el.dataset.parada, texto: (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim().slice(0, 28), problemas };
        });
        if (!r) break;   // salió por el final: no hay trampa
        vistas.push(+r.parada);
        if (r.problemas.length) malas.push(`«${r.texto}» ${r.problemas.join(' y ')}`);
      }
      if (malas.length) throw new Error(malas.join(' · '));
      if (vistas.length !== total || vistas.some((v, i) => v !== i)) throw new Error(`esperaba ${total} paradas en orden y hubo ${vistas.length}: ${vistas.join(',')}`);
    });
    await step(page, `teclado ${como}: cada enlace interno deja su sección a la vista`, async () => {
      const anclas = await page.evaluate(() => [...new Set(Array.from(document.querySelectorAll('a[href^="#"]')).map((a) => a.getAttribute('href')))].filter((h) => h !== '#'));
      const malas = [];
      for (const h of anclas) {
        await page.evaluate((s) => { const a = document.querySelector(`a[href="${s}"]`); a.focus({ preventScroll: true }); a.click(); }, h);
        await page.waitForTimeout(250);
        const r = await page.evaluate((id) => {
          const el = document.getElementById(id), t = el.matches('main') ? el : el.querySelector('h1, h2') || el;
          const c = t.getBoundingClientRect(), cab = document.querySelector('.header').getBoundingClientRect();
          return { top: Math.round(c.top), alto: innerHeight, cabecera: Math.round(cab.bottom) };
        }, h.slice(1));
        if (h !== '#contenido' && (r.top < r.cabecera || r.top > r.alto - 40)) malas.push(`${h}: el título queda en ${r.top} px (cabecera hasta ${r.cabecera}, pantalla de ${r.alto})`);
      }
      if (malas.length) throw new Error(malas.join(' · '));
    });
    await page.context().close();
  });
}

for (const javaScriptEnabled of [true, false]) {
  const como = javaScriptEnabled ? 'con JavaScript' : 'sin JavaScript';
  escenario(`404 en una ruta profunda de GitHub Pages, ${como}`, async (abrir) => {
    const page = await abrir({ ...celular, javaScriptEnabled, locale: 'es-CL' });
    await step(page, `404 en Pages, ${como}: los dos enlaces llevan al inicio del sitio`, async () => {
      const pages = `http://${HOST_PAGES}:${new URL(base).port}${RUTA_PAGES}`;
      for (const sel of ['main [data-inicio]', '.brand']) {
        const antes = page.errors.length;
        const r = await page.goto(`${pages}a/b/`);
        page.errors.splice(antes);   // el 404 del propio documento, que es el esperado
        if (r.status() !== 404) throw new Error(`estado ${r.status()}`);
        // Con JavaScript, un idioma y su selector; sin él, los dos idiomas y ningún botón muerto.
        const ve = await Promise.all(['.lang', 'h1 [lang="es"]', 'h1 [lang="en"]'].map((s) => page.locator(s).isVisible()));
        if (ve.join() !== (javaScriptEnabled ? 'true,true,false' : 'false,true,true')) throw new Error(`selector, es y en visibles: ${ve}`);
        await page.locator(sel).click();
        await page.waitForLoadState('load');
        const llego = new URL(page.url());
        if (llego.pathname !== RUTA_PAGES || !(await page.locator('#inicio').count())) throw new Error(`${sel} lleva a ${llego.pathname}`);
      }
    });
    await page.context().close();
  });
}

escenario('Pausar animaciones (WCAG 2.2.2), escritorio', async (abrir) => {
  const page = await abrir(escritorio);
  /** Lo que se mueve solo: bucles del CSS sin pausar y escenas cuyo dibujo cambia en 400 ms. */
  const seMueve = () => page.evaluate(async () => {
    const foto = () => Array.from(document.querySelectorAll('canvas[data-scene]')).map((c) => c.toDataURL('image/jpeg', 0.5));
    const hora = () => document.querySelector('[data-clock]').textContent;
    const antes = foto(), h = hora();
    await new Promise((ok) => setTimeout(ok, 1200));
    const despues = foto();
    return [
      ...document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).map((a) => a.animationName),
      ...antes.flatMap((f, i) => (f === despues[i] ? [] : [`escena ${i + 1}`])),
      ...(h === hora() ? [] : ['reloj']),
    ];
  });
  await page.goto(`${base}/?lang=es`);
  await esperaIntro(page);
  await step(page, 'pausa: el botón detiene los bucles, las escenas y el reloj', async () => {
    const antes = await seMueve();
    for (const x of ['marquee', 'escena 1', 'reloj']) if (!antes.includes(x)) throw new Error(`antes de pausar no se mueve ${x}: la prueba no mira nada (${antes})`);
    await page.locator('.hero [data-pausa]').click();
    const r = await seMueve();
    if (r.length) throw new Error(`sigue en movimiento: ${r.join(', ')}`);
    const marcados = await page.locator('[data-pausa][aria-pressed="true"]').count();
    if (marcados !== 2) throw new Error(`${marcados} de los 2 botones dicen que está en pausa`);
  });
  await step(page, 'pausa: sigue en pausa al bajar y al volver a entrar', async () => {
    await page.reload();
    await page.waitForLoadState('load');
    await page.evaluate(() => document.querySelector('#incidentes').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(300);
    const r = await seMueve();
    if (r.length) throw new Error(`en movimiento: ${r.join(', ')}`);
  });
  await step(page, 'pausa: el botón del pie las pone en marcha otra vez', async () => {
    await page.locator('.footer [data-pausa]').click();
    await page.evaluate(() => document.querySelector('#incidentes').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(300);
    const r = await seMueve();
    if (!r.includes('marquee') || !r.some((x) => x.startsWith('escena'))) throw new Error(`no volvió a moverse (${r})`);
  });
  await page.context().close();
});

for (const [fila, caja] of [['.dtab', '.dash__window'], ['.itab', '.incidents__screen']]) escenario(`Foco en una pestaña ${fila}`, async (abrir) => {
  const page = await abrir(escritorio);
  await step(page, `con el foco en una pestaña ${fila}, el pase automático no le quita la selección`, async () => {
    await page.goto(`${base}/?lang=es`);
    await esperaIntro(page);
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), caja);
    const texto = await page.evaluate((s) => { const t = document.querySelector(`${s}[aria-selected="true"]`); t.focus({ preventScroll: true }); return t.textContent; }, fila);
    await page.waitForTimeout(fila === '.dtab' ? 7000 : 13000);
    const r = await page.evaluate(() => ({ texto: document.activeElement.textContent, sel: document.activeElement.getAttribute('aria-selected') }));
    if (r.texto !== texto || r.sel !== 'true') throw new Error(`${fila}: quien tiene el foco en «${texto.trim().slice(0, 30)}» la pierde`);
  });
  await page.context().close();
});

for (const [como, opciones] of [['escritorio', escritorio], ['celular', celular]]) {
  escenario(`Carga con la intro, ${como}`, async (abrir) => {
    const page = await abrir(opciones);
    await page.addInitScript(() => {
      window.medida = { lcp: 0, cls: 0, titular: 0, destello: false };
      const ver = (type, fn) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true });
      ver('largest-contentful-paint', (e) => { window.medida.lcp = e.startTime; });
      ver('layout-shift', (e) => { if (!e.hadRecentInput) window.medida.cls += e.value; });
      // El LCP no mira si algo tapa el texto: esto anota cuándo la cortina deja ver el titular, y si se
      // vio un cuadro antes de que la intro lo cubriera.
      const mirar = (t) => {
        const h = document.querySelector('h1'), caja = h && h.getBoundingClientRect();
        if (caja && caja.height && document.styleSheets.length) {
          const cortina = document.querySelector('.intro');
          const tapado = cortina && getComputedStyle(cortina).display !== 'none' && caja.top + caja.height / 2 < cortina.getBoundingClientRect().height * (1 - (parseFloat((getComputedStyle(cortina).clipPath.match(/inset\(0px 0px ([\d.]+)%/) || [])[1]) || 0) / 100);
          if (tapado) window.medida.cubierto = true;
          else if (!window.medida.cubierto) window.medida.destello = true;
          else { window.medida.titular = t; return; }
        }
        requestAnimationFrame(mirar);
      };
      requestAnimationFrame(mirar);
    });
    await step(page, `carga ${como}: el titular se ve antes de 2,5 s (LCP y cortina) y nada se mueve (CLS < 0,1)`, async () => {
      await page.goto(`${base}/?lang=es`);
      await esperaIntro(page);
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => window.medida);
      const datos = `LCP ${Math.round(m.lcp)} ms, titular a la vista a los ${Math.round(m.titular)} ms, CLS ${m.cls.toFixed(3)}`;
      if (m.destello) throw new Error(`la página se ve un cuadro antes de que la intro la cubra (${datos})`);
      if (!m.lcp || !m.titular || m.lcp > 2500 || m.titular > 2500 || m.cls >= 0.1) throw new Error(datos);
      page.anotar(`    ${datos}`);
    });
    await step(page, `carga ${como}: con la escena en marcha el titular se sigue leyendo`, async () => {
      // La luz y las personas se mueven detrás: se mide en varios momentos y vale el peor.
      let peor = 0;
      for (let i = 0; i < 5; i++) { peor = Math.max(peor, await fondoP95(page, '.hero__title')); await page.waitForTimeout(350); }
      const acento = (0.30 + 0.05) / (peor + 0.05);
      page.anotar(`    acento ${acento.toFixed(2)}:1 en el peor de 5 momentos`);
      if (acento < 3) throw new Error(`acento ${acento.toFixed(2)}:1 (luminancia p95 ${peor.toFixed(3)})`);
    });
    await step(page, `carga ${como}: Tab retira la cortina y el foco queda a la vista`, async () => {
      await page.evaluate(() => sessionStorage.clear());
      await page.reload({ waitUntil: 'domcontentloaded' });
      if (!(await page.locator('.intro').count())) throw new Error('la cortina ya se había ido: no se pudo probar');
      await page.keyboard.press('Tab');
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const c = document.activeElement.getBoundingClientRect(), e = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
        return { foco: document.activeElement.className, tapa: document.activeElement.contains(e) ? '' : e?.className };
      });
      if (!r.foco || r.tapa) throw new Error(`foco en «${r.foco}», lo tapa «${r.tapa}»`);
    });
    await step(page, `carga ${como}: sin main.js la intro se retira igual`, async () => {
      await page.route('**/main.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await page.waitForFunction(() => { const c = getComputedStyle(document.querySelector('.intro')); return c.visibility === 'hidden' || c.display === 'none'; }, null, { timeout: 4000 });
    });
    await page.context().close();
  });
}

for (const [como, opciones, lang] of [['celular', celular, 'en'], ['escritorio', escritorio, 'es']]) escenario(`De cada sección a su pregunta, ${como}`, async (abrir) => {
  const page = await abrir({ ...opciones, reducedMotion: 'reduce' });
  await step(page, `de cada sección a su pregunta, ${como} ${lang}: el enlace dice la pregunta, la abre y la deja a la vista`, async () => {
    await page.goto(`${base}/?lang=${lang}`);
    await page.waitForFunction((l) => document.documentElement.lang === l && !document.querySelector('.aplazada'), lang, { timeout: 5000 });
    const enlaces = page.locator('.mas a');
    const n = await enlaces.count();
    if (n < 4) throw new Error(`hay ${n} enlaces a preguntas`);
    for (let i = 0; i < n; i++) {
      const texto = (await enlaces.nth(i).textContent()).trim();
      await enlaces.nth(i).click();
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const q = document.getElementById(location.hash.slice(1)), d = q && q.closest('details');
        const bajo = document.querySelector('.header').getBoundingClientRect().bottom;
        return d && { abierta: d.open, titulo: d.querySelector('summary').textContent.trim(), arriba: Math.round(d.querySelector('summary').getBoundingClientRect().top - bajo), abajo: Math.round(innerHeight - q.getBoundingClientRect().bottom) };
      });
      if (!r || !r.abierta || r.titulo !== texto || r.arriba < -1 || r.abajo < 0) throw new Error(`«${texto}»: ${JSON.stringify(r)}`);
    }
  });
  await page.context().close();
});

escenario('Copiar el enlace de una respuesta', async (abrir) => {
  const page = await abrir({ ...celular, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  await step(page, 'copiar: el botón va a la respuesta abierta, copia su dirección y lo dice en el idioma visible', async () => {
    await page.goto(`${base}/?lang=en`);
    await page.waitForFunction(() => document.documentElement.lang === 'en' && !document.querySelector('.aplazada'), null, { timeout: 5000 });
    if (await page.locator('.copiar').isVisible()) throw new Error('se ve sin ninguna pregunta abierta');
    for (const id of ['pregunta-avisos', 'pregunta-reportes']) {
      await page.locator(`.faq details:has(#${id}) summary`).click();
      await page.locator(`#${id} .copiar button`).focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.copiar [role="status"]').textContent === 'Link copied', null, { timeout: 2000 });
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      if (copiado !== `${base}/?lang=en#${id}`) throw new Error(`copió ${copiado}`);
    }
  });
  await step(page, 'copiar: si el navegador no deja, lo dice y dónde está el enlace', async () => {
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
    await page.locator('#pregunta-reportes .copiar button').click();
    await page.waitForFunction(() => /address bar/.test(document.querySelector('.copiar [role="status"]').textContent), null, { timeout: 2000 });
  });
  await page.context().close();
});

for (const [como, opciones] of [['celular', celular], ['escritorio', escritorio]]) escenario(`Secciones aplazadas, ${como}`, async (abrir) => {
  const page = await abrir({ ...opciones, reducedMotion: 'reduce' });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    window.alCargar = [...document.querySelectorAll('.aplazada')].map((e) => ({ id: e.id, cv: getComputedStyle(e).contentVisibility, alto: e.offsetHeight }));
  }));
  await step(page, `secciones aplazadas, ${como}: la carga no las espera, su lugar es del tamaño real y se completan solas`, async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForFunction(() => !document.querySelector('.aplazada'), null, { timeout: 5000 });
    const r = await page.evaluate(() => window.alCargar.map((s) => ({ ...s, real: document.getElementById(s.id).offsetHeight })));
    if (r.length !== 6 || r.some((s) => s.cv !== 'auto')) throw new Error(`al cargar: ${JSON.stringify(r)}`);
    const lejos = r.filter((s) => Math.abs(s.alto - s.real) > s.real * 0.2).map((s) => `${s.id} reserva ${s.alto} px y mide ${s.real} (--alto en sections.css)`);
    if (lejos.length) throw new Error(lejos.join(' · '));
  });
  await step(page, `secciones aplazadas, ${como}: un enlace llega a su sección aunque se toque antes de que terminen`, async () => {
    await page.addInitScript(() => { window.requestIdleCallback = () => 0; });   // nunca hay un rato libre
    await page.goto(`${base}/?lang=es`);
    if (!(await page.locator('.aplazada').count())) throw new Error('se completaron sin un rato libre');
    await page.evaluate(() => document.querySelector('.footer a[href="#roadmap"]').click());
    await page.waitForTimeout(800);
    const top = await page.evaluate(() => document.querySelector('#roadmap').getBoundingClientRect().top);
    if (Math.abs(top) > 100) throw new Error(`#roadmap quedó a ${Math.round(top)} px`);
  });
  await page.context().close();
});

escenario('Dibujar una zona: mouse, dedo y teclado', async (abrir) => {
  for (const [nombre, opciones] of [['escritorio', { viewport: { width: 1280, height: 800 } }], ['celular', celular]]) {
    const page = await abrir(opciones);
    const zona = () => page.evaluate(() => { const z = document.querySelector('[data-scene="zona"]').__scene.o.zone; return [...z.x, ...z.z].map((v) => Math.round(v * 100) / 100).join(); });
    await step(page, `${nombre}: la zona se cambia con los controles y sobre la escena, y cuenta`, async () => {
      await page.goto(`${base}/?lang=es`);
      await esperaIntro(page);
      await page.locator('.prueba__escena').scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      let antes = await zona();
      await page.locator('[data-zona="tamano"]').focus();
      await page.keyboard.press('End');
      if ((await zona()) === antes) throw new Error('el teclado no cambia la zona');
      await page.waitForFunction(() => Number(document.querySelector('[data-cuenta="entraron"]').textContent) > 0 && Number(document.querySelector('[data-cuenta="salieron"]').textContent) > 0, null, { timeout: 15000 })
        .catch(() => { throw new Error('en 15 s nadie entra y sale'); });
      antes = await zona();
      const c = await page.locator('[data-scene="zona"]').boundingBox();
      if (nombre === 'celular') await page.touchscreen.tap(c.x + c.width * 0.75, c.y + c.height * 0.7);
      else {
        await page.mouse.move(c.x + c.width * 0.3, c.y + c.height * 0.6);
        await page.mouse.down();
        await page.mouse.move(c.x + c.width * 0.6, c.y + c.height * 0.85, { steps: 4 });
        await page.mouse.up();
      }
      if ((await zona()) === antes) throw new Error('tocar o arrastrar sobre la escena no cambia la zona');
      if ((await page.locator('[data-cuenta="entraron"]').textContent()) !== '0') throw new Error('la cuenta no parte de cero con la zona nueva');
    });
    await page.context().close();
  }
});

for (const [ancho, idioma] of [[320, 'es'], [320, 'en'], [1280, 'es'], [1280, 'en']]) {
  escenario(`Largo de los textos a ${ancho} px, en ${idioma === 'es' ? 'español' : 'inglés'}`, async (abrir) => {
    const page = await abrir({ viewport: { width: ancho, height: 800 }, reducedMotion: 'reduce' });
    await step(page, 'ningún texto se corta, se sale de su caja ni parte un botón en dos líneas', async () => {
      await page.goto(`${base}/?lang=${idioma}`);
      await esperaIntro(page);
      await page.waitForFunction((l) => document.documentElement.lang === l, idioma);
      const mal = await page.evaluate(() => {
        const mal = new Set();
        const mirar = () => {
          for (const e of document.querySelectorAll('[data-i18n]')) {
            // El teletipo corre y el manifiesto se parte palabra por palabra; las pestañas se desplazan a lo ancho.
            if (!e.checkVisibility() || e.closest('.sr-only, .ticker, .manifesto, .dash__tabs, .incidents__tabs')) continue;
            const r = document.createRange();
            r.selectNodeContents(e);
            const t = r.getBoundingClientRect();
            if (!t.width) continue;
            const k = e.dataset.i18n;
            if (t.right > innerWidth + 1 || t.left < -1) mal.add(`${k} se sale de la pantalla`);
            const boton = e.closest('.btn, button');
            if (boton) {
              const q = boton.getBoundingClientRect();
              if (t.right > q.right + 1 || t.left < q.left - 1) mal.add(`${k} se sale de su botón`);
              if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1 && boton.matches('.btn')) mal.add(`${k} parte su botón en dos líneas`);
            }
            for (let a = e; a && a !== document.body; a = a.parentElement) {
              if (getComputedStyle(a).overflowX !== 'visible' && a.scrollWidth > a.clientWidth + 1 && a.clientWidth) { mal.add(`${k} cortado por .${a.className}`); break; }
            }
          }
        };
        mirar();
        for (const v of document.querySelectorAll('.dtab')) { v.click(); mirar(); }
        return [...mal];
      });
      if (mal.length) throw new Error(mal.join(' · '));
    });
    await page.context().close();
  });
}

escenario('Escenas en un equipo lento o con ahorro de datos', async (abrir) => {
  const page = await abrir({ ...celular, deviceScaleFactor: 2 });
  const estado = () => page.evaluate(() => { const c = document.querySelector('.hero canvas'); return { nivel: BrunellScene.nivel(), razon: Math.round((c.width / c.clientWidth) * 10) / 10 }; });
  await step(page, 'si un cuadro cuesta más de 8 ms, las escenas bajan resolución y cadencia; si no, no', async () => {
    await page.goto(`${base}/?lang=es`);
    await esperaIntro(page);
    // Un reloj de mentira: con el real, la carga de esta máquina decidiría el resultado.
    await page.evaluate(() => { const real = performance.now.bind(performance); let extra = 0; window.costo = 0; performance.now = () => real() + (extra += window.costo); });
    await page.waitForTimeout(1200);
    const antes = await estado();
    if (antes.nivel === 0 && antes.razon !== 1.5) throw new Error(`parte a ${antes.razon}×, no a 1,5×`);
    await page.evaluate(() => { window.costo = 10; });
    await page.waitForFunction(() => BrunellScene.nivel() === 2, null, { timeout: 8000 });
    const { razon } = await estado();
    if (razon !== 1) throw new Error(`en el nivel 2 sigue a ${razon}×`);
  });
  await step(page, 'con «Ahorro de datos» la página parte quieta, y el botón la pone en marcha', async () => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
    await page.goto(`${base}/?lang=es`);
    await esperaIntro(page);
    const quieta = () => page.evaluate(() => document.documentElement.classList.contains('quieto'));
    if (!(await quieta())) throw new Error('las animaciones corren igual');
    await page.locator('[data-pausa]').last().click();
    if (await quieta()) throw new Error('el botón no la pone en marcha');
    await page.reload();
    await esperaIntro(page);
    if (await quieta()) throw new Error('olvida que se pidió movimiento');
  });
  await page.context().close();
});

escenarioAparte('Toques con la CPU de un teléfono (INP)', async (abrir) => {
  const page = await abrir(celular);
  await step(page, 'INP: con la CPU ×4 cada toque responde en menos de 200 ms', async () => {
    await page.addInitScript(() => {
      window.toques = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.toques.push({ ms: e.duration, en: e.target?.closest?.('button, a, summary')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 24) || e.name }); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    });
    await page.goto(`${base}/?lang=es`);
    await esperaIntro(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    // Los toques que más trabajo dan: el menú, el idioma, un incidente, una vista de la maqueta y una pregunta.
    // Dos vueltas y vale la mejor de cada uno: el reloj de una máquina compartida también mide a los vecinos.
    for (let vuelta = 0; vuelta < 2; vuelta++) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(300);
      for (const sel of ['.menu-toggle', '.menu-toggle', '.header .lang [data-lang="en"]', '.header .lang [data-lang="es"]', '.itab:nth-child(3)', '.dtab:nth-child(4)', '.faq details:nth-child(2) summary']) {
        await page.locator(sel).first().tap();
        await page.waitForTimeout(250);
      }
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const mejor = new Map();
    for (const { ms, en } of await page.evaluate(() => window.toques)) mejor.set(en, Math.min(ms, mejor.get(en) ?? Infinity));
    const t = [...mejor].map(([en, ms]) => ({ ms, en })).sort((a, b) => b.ms - a.ms);
    if (!t.length) throw new Error('no se midió ningún toque');
    page.anotar(`    peor toque: ${t[0].ms} ms («${t[0].en}»), de ${t.length} botones`);
    if (t[0].ms > 200) throw new Error(t.filter((x) => x.ms > 200).map((x) => `«${x.en}» ${x.ms} ms`).join(' · '));
  });
  await step(page, 'ninguna escena se dibuja mientras no se ve', async () => {
    const mal = await page.evaluate(async () => {
      const fuera = {};
      const original = CanvasRenderingContext2D.prototype.setTransform;
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      const fill = CanvasRenderingContext2D.prototype.fillRect;
      const mira = (f) => function (...a) {
        const r = this.canvas.getBoundingClientRect();
        if (this.canvas.isConnected && (r.bottom < -1 || r.top > innerHeight + 1)) { const k = this.canvas.dataset.scene || this.canvas.className || 'canvas'; fuera[k] = (fuera[k] || 0) + 1; }
        return f.apply(this, a);
      };
      Object.assign(CanvasRenderingContext2D.prototype, { setTransform: mira(original), clearRect: mira(clear), fillRect: mira(fill) });
      // Justo debajo de cada escena: a 60 px de salir de la pantalla, donde el margen antiguo la seguía dibujando.
      for (const c of document.querySelectorAll('canvas')) {
        const r = c.getBoundingClientRect();
        if (!r.height) continue;
        window.scrollTo({ top: r.bottom + scrollY + 60, behavior: 'instant' });
        await new Promise((ok) => setTimeout(ok, 250));
        for (const k of Object.keys(fuera)) delete fuera[k];
        await new Promise((ok) => setTimeout(ok, 250));
        if (Object.keys(fuera).length) break;
      }
      Object.assign(CanvasRenderingContext2D.prototype, { setTransform: original, clearRect: clear, fillRect: fill });
      return Object.entries(fuera).map(([k, n]) => `${k} ×${n}`);
    });
    if (mal.length) throw new Error(mal.join(' · '));
  });
  await page.context().close();
});

for (const [idioma, nombre] of [['es', 'español'], ['en', 'inglés']]) escenario(`Escritorio 1280×800, impresión en ${nombre}`, async (abrir) => {
  const page = await abrir({ ...escritorio, reducedMotion: 'reduce' });
  await step(page, 'impresión: PDF A4 de pocas hojas y liviano', async () => {
    await page.goto(`${base}/?lang=${idioma}`);
    await page.waitForLoadState('load');
    if (idioma === 'en') await page.waitForFunction(() => /^Your cameras/.test(document.querySelector('h1')?.innerText || ''), null, { timeout: 4000 });
    // Sin hoja de impresión salían 18 hojas negras y 171 MB (la escena y el grano a página completa).
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    const hojas = Math.max(0, ...[...pdf.toString('latin1').matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g)].map((m) => Number(m[1])));
    if (hojas > 12) throw new Error(`${hojas} hojas`);
    if (pdf.length > 5e6) throw new Error(`${(pdf.length / 1e6).toFixed(1)} MB`);
  });
  await step(page, 'impresión: papel blanco, tinta legible, sin cabecera ni escenas, preguntas abiertas', async () => {
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const r = await page.evaluate(() => ({
      fondo: getComputedStyle(document.body).backgroundColor,
      visibles: ['.header', '.skip-link', 'canvas', '.hud', 'input', 'button:not(.itab)', '.btn', '.prueba__cuenta', '.invita'].filter((s) => Array.from(document.querySelectorAll(s)).some((e) => e.getClientRects().length)),
      cerradas: document.querySelectorAll('#preguntas details:not([open])').length,
      // En papel no hay nada que tocar, y un rótulo no se queda solo al pie de la hoja.
      botones: [...document.querySelectorAll('.faq summary')].filter((e) => getComputedStyle(e, '::after').display !== 'none').length,
      sueltos: [...document.querySelectorAll('.eyebrow')].filter((e) => getComputedStyle(e).breakAfter !== 'avoid').length,
      barras: [...document.querySelectorAll('.stage__progress i')].filter((e) => getComputedStyle(e).backgroundColor === getComputedStyle(e, '::after').backgroundColor || getComputedStyle(e, '::after').printColorAdjust !== 'exact').length,
      manifiesto: document.querySelector('.manifesto__text .sr-only')?.getBoundingClientRect().height || 0,
      // Lo que dice el producto se imprime entero: ni transparente ni plegado.
      ocultas: Array.from(document.querySelectorAll('#incidentes [data-i18n], #capacidades [data-i18n], #preguntas [data-i18n]'))
        .filter((e) => !e.closest('[aria-hidden="true"], .dash, .card__visual, .incidents__screen, .invita, .mas, .copiar'))
        .filter((e) => getComputedStyle(e).display !== 'none' && (Number(getComputedStyle(e).opacity) < 1 || !e.getBoundingClientRect().height))
        .map((e) => e.dataset.i18n),
    }));
    if (r.fondo !== 'rgb(255, 255, 255)') throw new Error(`fondo ${r.fondo}`);
    if (r.visibles.length) throw new Error(`se imprimen ${r.visibles.join(', ')}`);
    if (r.cerradas) throw new Error(`${r.cerradas} pregunta(s) cerradas`);
    if (r.botones) throw new Error(`${r.botones} pregunta(s) imprimen su botón`);
    if (r.sueltos) throw new Error(`${r.sueltos} rótulo(s) pueden quedar solos al pie de la hoja`);
    if (r.barras) throw new Error(`${r.barras} barras de etapa sin relleno en el papel`);
    if (r.manifiesto < 20) throw new Error('el manifiesto no se imprime');
    if (r.ocultas.length) throw new Error(`no se imprimen: ${r.ocultas.join(', ')}`);
    const c = await contrasteMinimo(page, '#contenido :is(p, h1, h2, h3, li, summary)');
    if (c < 4.5) throw new Error(`contraste ${c.toFixed(2)}:1`);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({ media: 'screen' });
    if (await page.locator('#preguntas details[open]').count()) throw new Error('después de imprimir las preguntas siguen abiertas');
  });
  await page.context().close();
});

escenario('Escritorio sin ?lang, locale es-CL', async (abrir) => {
  const page = await abrir({ ...escritorio, locale: 'es-CL' });
  await step(page, 'escritorio es-CL: arranca en español', async () => {
    await page.goto(`${base}/`);
    await page.waitForLoadState('load');
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang !== 'es') throw new Error(`html[lang] = ${lang}`);
  });
  await step(page, 'escritorio es-CL: impresa sin haber bajado, las cifras salen con su número', async () => {
    const malas = await page.evaluate(() => {
      window.dispatchEvent(new Event('beforeprint'));
      const m = [...document.querySelectorAll('[data-count]')].filter((el) => el.textContent !== window.cifraFinal(el)).map((el) => el.textContent);
      window.dispatchEvent(new Event('afterprint'));
      return m;
    });
    if (malas.length) throw new Error(malas.join(', '));
  });
  await page.context().close();
});

escenario('Línea base: celular 390×844, ?lang=es, menos movimiento', async (abrir) => {
  const RUTA_BASE = join(raiz, 'docs', 'linea_base.json');
  const page = await abrir({ ...celular, reducedMotion: 'reduce' });
  const cuerpos = new Map();   // url → promesa del tamaño (una vez por recurso)
  page.on('response', (r) => {
    if (new URL(r.url()).hostname !== '127.0.0.1' || cuerpos.has(r.url())) return;
    cuerpos.set(r.url(), r.body().then((b) => b.length, () => 0));
  });
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await step(page, 'línea base: medir y comparar con docs/linea_base.json', async () => {
    await page.goto(`${base}/?lang=es`);
    await page.waitForLoadState('load');
    await page.waitForTimeout(1500);
    const cls = await page.evaluate(() => window.__cls);
    const volver = await recorrer(page);
    const tamanos = await Promise.all(cuerpos.values());
    const medido = {
      bytes: tamanos.reduce((a, b) => a + b, 0),
      peticiones: tamanos.length,
      controles_bajo_44px: (await page.evaluate(() => Array.from(document.querySelectorAll('a, button, summary, [role="tab"]'))
        .map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44)).length)),
      textos_bajo_contraste: (await textosBajoContraste(page)).length,
      imagenes_sin_alt: await page.evaluate(() => document.querySelectorAll('img:not([alt])').length),
      cls: Math.round(cls * 1000) / 1000,
    };
    await volver();
    const previa = existsSync(RUTA_BASE) ? JSON.parse(readFileSync(RUTA_BASE, 'utf8')) : null;
    if (args.includes('--medir')) {
      const peores = previa ? Object.entries(medido).filter(([k, v]) => typeof previa[k] === 'number' && v > previa[k]).map(([k, v]) => `${k} ${previa[k]} → ${v}`) : [];
      if (peores.length && !args.includes('--forzar')) throw new Error(`no reescribo docs/linea_base.json: empeora ${peores.join(', ')} (con --forzar, y el motivo en la bitácora)`);
      writeFileSync(RUTA_BASE, JSON.stringify({ medido_en: new Date().toISOString().slice(0, 10), escenario: 'celular 390×844, es, menos movimiento', ...medido }, null, 2) + '\n');
      page.anotar(`    escrito docs/linea_base.json: ${JSON.stringify(medido)}`);
      return;
    }
    if (!previa) throw new Error('falta docs/linea_base.json: node tools/smoke.mjs --medir');
    const b = previa;
    const tolerancia = { bytes: (v) => v * 1.1, cls: (v) => v + 0.02 };
    const peor = [], mejor = [];
    for (const [k, v] of Object.entries(medido)) {
      if (typeof b[k] !== 'number') { peor.push(`${k} sin valor en la línea base`); continue; }
      const tope = tolerancia[k] ? tolerancia[k](b[k]) : b[k];
      if (v > tope) peor.push(`${k} ${v} (base ${b[k]}${tolerancia[k] ? `, tope ${Math.round(tope * 1000) / 1000}` : ''})`);
      else if (v < b[k]) mejor.push(`${k} ${b[k]} → ${v}`);
    }
    if (mejor.length) page.anotar(`    AVISO mejoró (${mejor.join(', ')}): fijarlo con node tools/smoke.mjs --medir`);
    if (peor.length) throw new Error(`empeoró: ${peor.join(' · ')}`);
  });
  await page.context().close();
});

/* ---------- Correr ---------- */

// Varios a la vez, cada uno en su contexto y con su informe aparte: se imprimen enteros y en orden.
const elegidos = solo ? escenarios.filter((e) => e.titulo.toLowerCase().includes(solo.toLowerCase())) : escenarios;
if (!elegidos.length) {
  console.error(`Ningún escenario se llama «${solo}». Hay: ${escenarios.map((e) => e.titulo).join(' · ')}`);
  process.exit(2);
}
const server = await serve();
base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = await loadPlaywright();
const { executablePath, probadas } = elegirChromium();
try {
  browser = await chromium.launch({ executablePath, args: [`--host-resolver-rules=MAP ${HOST_PAGES} 127.0.0.1`] });
} catch (e) {
  console.error(`Falta Chromium: ${e.message.split('\n')[0]} (probé: ${probadas.join(', ')})`);
  server.close();
  process.exit(2);
}
if (capturas) {
  mkdirSync(capturas, { recursive: true });
  const tomas = [['escritorio', 1280, 800, 'es'], ['celular', 390, 844, 'es'], ['escritorio-en', 1280, 800, 'en']];
  let errores = 0;
  await Promise.all(tomas.map(async ([nombre, width, height, locale]) => {
    const page = await abrir({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: width < 500, hasTouch: width < 500, locale });
    await page.goto(base);
    await page.waitForFunction(() => document.documentElement.classList.contains('intro-done'));
    await recorrer(page);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(capturas, `${nombre}.png`), fullPage: true });
    errores += page.errors.length;
    console.log([join(capturas, `${nombre}.png`), ...page.errors].join('\n  ✗ '));
  }));
  await browser.close();
  server.close();
  process.exit(errores ? 1 : 0);
}
const informes = elegidos.map(() => null);
let impresos = 0;
async function turno(cola) {
  while (cola.length) {
    const k = cola.shift();
    const lineas = [elegidos[k].titulo];
    const desde = Date.now();
    const anotar = (l) => lineas.push(l);
    try {
      await elegidos[k].fn((opciones) => abrir(opciones, anotar));
    } catch (e) {
      fallos++;
      anotar(`  ✗ el escenario se cortó: ${e.message.split('\n')[0]}`);
    }
    lineas[0] += ` · ${((Date.now() - desde) / 1000).toFixed(1).replace('.', ',')} s`;
    informes[k] = lineas;
    while (informes[impresos]) console.log(informes[impresos++].join('\n'));
  }
}
// Casi todo es esperar una animación o un desplazamiento, así que caben más escenarios que núcleos. Lo que no
// lo aguanta es medir la respuesta a un toque: eso va aparte, al final.
const LARGOS = /^(Escritorio 1280×800, \?lang=es|Celular 390×844, \?lang=en|Foco|Dibujar|Portada)/;   // parten primero: al final dejarían turnos vacíos
const [juntos, aparte] = [false, true].map((a) => elegidos.flatMap((e, k) => (!!e.aparte === a ? [k] : [])));
juntos.sort((a, b) => LARGOS.test(elegidos[b].titulo) - LARGOS.test(elegidos[a].titulo));
await Promise.all(Array.from({ length: Math.min(6, Math.ceil(availableParallelism() * 1.5)) }, () => turno(juntos)));
await turno(aparte);

await browser.close();
server.close();

const segundos = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
if (fallos) {
  console.log(`\n${fallos} fallo(s).`);
  process.exit(1);
}
console.log(`\nTodo bien en ${segundos} s.`);
