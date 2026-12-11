/* Pruebas de los contadores de assets/js/main.js sin navegador: se toma la sección
   «Contadores» del archivo tal cual y se corre en un vm con un DOM mínimo de mentira. Así una
   cifra de cuatro dígitos (1600 cerrados desde el 2026-12-11) no vuelve a salir sin separador.
   `node --test tools/*.test.mjs` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fuente = readFileSync(join(raiz, 'assets', 'js', 'main.js'), 'utf8');
const ini = fuente.indexOf('/* ---------- Contadores ---------- */');
const fin = fuente.indexOf('const countIO', ini);
assert.ok(ini >= 0 && fin > ini, 'main.js perdió la sección «Contadores» o su countIO');
const seccion = fuente.slice(ini, fin);

/** Corre la sección con `lang` y `reduce` dados; devuelve las funciones y el estado. */
function cargar({ lang = 'es', reduce = true } = {}) {
  let ahora = 0;
  const elementos = [];
  const ctx = {
    lang, reduce, langHooks: [], elementos,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    performance: { now: () => ahora },
    // Cada cuadro avanza 100 ms, hasta que el contador deja de pedir cuadros.
    requestAnimationFrame: (fn) => { ahora += 100; fn(ahora); },
    $$: (sel) => (sel === '[data-count][data-listo]' ? elementos.filter((e) => e.dataset.listo) : elementos),
  };
  vm.runInNewContext(`${seccion}\nthis.runCounter = runCounter;`, ctx);
  const el = (count, suffix) => { const e = { dataset: { count: String(count), ...(suffix ? { suffix } : {}) }, textContent: '' }; elementos.push(e); return e; };
  return { ctx, el };
}

test('runCounter con menos movimiento: 1600 → «1.600» en es y «1,600» en en; el sufijo se conserva', () => {
  for (const [lang, esperado] of [['es', '1.600'], ['en', '1,600']]) {
    const { ctx, el } = cargar({ lang });
    const e = el(1600);
    ctx.runCounter(e);
    assert.equal(e.textContent, esperado);
  }
  const { ctx, el } = cargar();
  const pct = el(87, '%');
  ctx.runCounter(pct);
  assert.equal(pct.textContent, '87%');
  const tres = el(3, '×');
  ctx.runCounter(tres);
  assert.equal(tres.textContent, '3×');
});

test('runCounter animado termina en el valor con separador y, al cambiar de idioma, cambia de separador', () => {
  const { ctx, el } = cargar({ reduce: false });
  const e = el(1600);
  ctx.runCounter(e);
  assert.equal(e.textContent, '1.600');
  assert.equal(e.dataset.listo, '1');
  ctx.lang = 'en';
  for (const h of ctx.langHooks) h('en');
  assert.equal(e.textContent, '1,600');
});
