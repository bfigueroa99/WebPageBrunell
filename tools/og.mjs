#!/usr/bin/env node
/* Imagen Open Graph: abre index.html a 1200×630 en Chromium, con las fuentes reales y la escena
   quieta («reducir movimiento»), deja sólo la marca, el titular, la bajada y la línea inferior del HUD, y
   guarda el JPEG que comparten WhatsApp, Slack, LinkedIn o X al pegar el enlace.

     node tools/og.mjs [--lang es|en] [--salida assets/og.jpg] [--raiz <dir>]
     node tools/og.mjs --iconos      # assets/icono-180.png (iPhone) e icono-192.png (buscadores y Android)

   No corre en la puerta (la imagen no es determinista: la escena tiene grano). Lo que sí vigila
   la puerta es `tools/check.mjs`: que las metas apunten a un JPEG de 1200×630 que existe.
   Salida 2 si no hay Playwright o Chromium. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] != null ? args[i + 1] : null; };
const raiz = resolve(opt('--raiz') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const lang = opt('--lang') || 'es';
const salida = resolve(raiz, opt('--salida') || 'assets/og.jpg');
const CHROMIUM_CONOCIDO = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

let playwright;
try { playwright = await import('playwright'); } catch {
  try {
    const g = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    playwright = createRequire(join(g, 'noop.js'))('playwright');
  } catch {
    console.error('Falta Playwright. Instalar: npm i -g playwright && npx playwright install chromium');
    process.exit(2);
  }
}
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || (existsSync(CHROMIUM_CONOCIDO) ? CHROMIUM_CONOCIDO : undefined);
let browser;
try { browser = await playwright.chromium.launch({ executablePath }); } catch (e) {
  console.error(`Falta Chromium: ${e.message.split('\n')[0]}`);
  process.exit(2);
}

/* Los PNG salen de favicon.svg: el SVG no lo usan iOS ni todos los buscadores. El de 180 va a sangre,
   con el gris del borde de la marca hasta las esquinas, porque iOS pinta de negro lo transparente. */
if (args.includes('--iconos')) {
  const svg = readFileSync(join(raiz, 'assets/favicon.svg'), 'utf8');
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(join(raiz, 'index.html')).href);
  for (const [lado, fondo] of [[180, '#2d2d2d'], [192, 'transparent']]) {
    await page.setViewportSize({ width: lado, height: lado });
    await page.evaluate(async ({ marca, color, px }) => {
      document.documentElement.style.background = color;
      document.body.style.cssText = 'margin:0;background:none';
      document.body.innerHTML = marca;
      document.querySelector('svg').style.cssText = `display:block;width:${px}px;height:${px}px`;
      await document.fonts.load('700 28px "Inter Tight"', 'B');
    }, { marca: svg, color: fondo, px: lado });
    const destino = join(raiz, `assets/icono-${lado}.png`);
    await page.screenshot({ path: destino, omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } });
    console.log(`${destino} · ${Math.ceil(statSync(destino).size / 1024)} KB`);
  }
  await browser.close();
  process.exit(0);
}

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await page.goto(`${pathToFileURL(join(raiz, 'index.html')).href}?lang=${lang}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => document.fonts.check('600 40px "Inter Tight"')))) {
    console.error('No cargó Inter Tight (assets/fonts/): la imagen saldría con otra letra.');
    process.exit(2);
  }
  // Fuera lo que en una tarjeta de 1200×630 se pisa o no se puede tocar.
  // Hoja construible (CSSOM): la CSP de la página bloquea un <style> inyectado.
  await page.evaluate((css) => { const h = new CSSStyleSheet(); h.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, h]; }, `
    .header, .skip-link, .scroll-cue, .hero__ctas, .hud__row--top { display: none !important; }
    .hero { min-height: 630px !important; height: 630px !important; }
    .hero__content { padding-top: 0 !important; justify-content: center !important; }
  `);
  await page.waitForTimeout(800);
  await page.screenshot({ path: salida, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  console.log(`${salida} · ${Math.round(statSync(salida).size / 1024)} KB · ${lang}`);
} finally {
  await browser.close();
}
