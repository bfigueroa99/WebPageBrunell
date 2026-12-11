/* Pruebas de tools/prerender.mjs sobre una copia del sitio: en/index.html sale en inglés sin
   JavaScript, con rutas que existen, enlaces canonical/hreflang y sitemap; --check detecta un
   index.html o un i18n.js que cambió sin regenerar. `node --test tools/*.test.mjs` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const herramienta = join(raiz, 'tools', 'prerender.mjs');
const BASE = 'https://bfigueroa99.github.io/WebPageBrunell/';

function conCopia(fn) {
  const dir = mkdtempSync(join(os.tmpdir(), 'prerender-test-'));
  try {
    for (const f of ['index.html', 'assets', 'tools']) cpSync(join(raiz, f), join(dir, f), { recursive: true });
    const correr = (...a) => {
      const r = spawnSync(process.execPath, [herramienta, ...a, '--raiz', dir], { encoding: 'utf8' });
      return { rc: r.status, out: r.stdout, err: r.stderr };
    };
    fn({ dir, correr, leer: (r) => readFileSync(join(dir, r), 'utf8') });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const en = (() => {
  const sb = { window: {} };
  vm.runInNewContext(readFileSync(join(raiz, 'assets', 'js', 'i18n.js'), 'utf8'), sb);
  return sb.window.BrunellI18n.en;
})();

test('en/index.html: lang en, título y metas en inglés, cada data-i18n con su texto en', () => {
  conCopia(({ correr, leer }) => {
    const r = correr();
    assert.equal(r.rc, 0, r.err);
    const html = leer('en/index.html');
    assert.match(html, /<html lang="en" data-prerender="en">/);
    assert.match(html, new RegExp(`<title>${en['meta.title']}</title>`));
    assert.match(html, /<meta name="description" content="Brunell turns the cameras/);
    assert.match(html, /<meta property="og:title" content="Brunell — Cameras/);
    assert.match(html, /aria-label="Brunell, back to top"/, 'data-i18n-attr');
    assert.match(html, /href="mailto:\?subject=I%E2%80%99d%20like%20to%20learn%20more%20about%20Brunell"/, 'asunto del mailto');
    // Cada elemento con data-i18n trae exactamente el texto en (los elementos no se anidan entre sí).
    const re = /<([a-z][\w-]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>/g;
    let m, vistos = 0;
    while ((m = re.exec(html))) {
      const [, tag, clave] = m;
      if (!(clave in en)) continue;
      const desde = m.index + m[0].length;
      assert.equal(html.slice(desde, desde + en[clave].length), en[clave], `clave ${clave}`);
      assert.ok(html.startsWith(`</${tag}`, desde + en[clave].length) || /^</.test(html.slice(desde + en[clave].length)), `clave ${clave} cierra`);
      vistos++;
    }
    assert.ok(vistos > 200, `sólo ${vistos} claves`);
    assert.doesNotMatch(html, /Saltar al contenido|Tus cámaras/);
  });
});

test('rutas ../assets que existen, canonical y hreflang en las dos páginas, sitemap y robots', () => {
  conCopia(({ dir, correr, leer }) => {
    correr();
    const html = leer('en/index.html');
    for (const m of html.matchAll(/\s(?:href|src)="(\.\.\/assets\/[^"]+)"/g)) assert.ok(existsSync(join(dir, 'en', m[1])), m[1]);
    assert.doesNotMatch(html, /(?:href|src)="assets\//);
    assert.match(html, new RegExp(`<link rel="canonical" href="${BASE}en/">`));
    const es = leer('index.html');
    assert.match(es, new RegExp(`<link rel="canonical" href="${BASE}">`));
    for (const p of [html, es]) {
      assert.match(p, new RegExp(`<link rel="alternate" hreflang="es" href="${BASE}">`));
      assert.match(p, new RegExp(`<link rel="alternate" hreflang="en" href="${BASE}en/">`));
      assert.match(p, new RegExp(`<link rel="alternate" hreflang="x-default" href="${BASE}">`));
    }
    assert.match(leer('sitemap.xml'), new RegExp(`<loc>${BASE}en/</loc>`));
    assert.match(leer('robots.txt'), new RegExp(`^Sitemap: ${BASE}sitemap\\.xml$`, 'm'));
    // Idempotente: una segunda pasada no cambia nada y deja un solo bloque de enlaces.
    const r = correr();
    assert.equal(r.out, '');
    assert.equal((leer('index.html').match(/prerender:enlaces/g) || []).length, 2);
  });
});

test('--check sale 1 si index.html o i18n.js cambian sin regenerar, y 0 al día', () => {
  conCopia(({ dir, correr, leer }) => {
    let r = correr('--check');
    assert.equal(r.rc, 1, 'sin generar todavía');
    correr();
    r = correr('--check');
    assert.equal(r.rc, 0, r.out + r.err);
    writeFileSync(join(dir, 'assets', 'js', 'i18n.js'), leer('assets/js/i18n.js').replace("'skip': 'Skip to content'", "'skip': 'Skip to main content'"));
    r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /✗ en\/index\.html no coincide con lo generado/);
    correr();
    assert.match(leer('en/index.html'), />Skip to main content</);
    writeFileSync(join(dir, 'index.html'), leer('index.html').replace('Saltar al contenido', 'Ir al contenido'));
    assert.equal(correr('--check').rc, 0, 'el texto es de index.html no cambia en/');
  });
});
