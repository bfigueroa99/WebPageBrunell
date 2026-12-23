/* El corredor del smoke: elegir escenarios y que un fallo no se pierda entre los que corren a la vez. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SMOKE = join(dirname(fileURLToPath(import.meta.url)), 'smoke.mjs');
const smoke = (...a) => spawnSync(process.execPath, [SMOKE, ...a], { encoding: 'utf8' });

test('--solo con un título que no existe sale 2 y dice cuáles hay', () => {
  const r = smoke('--solo', 'no hay tal escenario');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Ningún escenario se llama «no hay tal escenario»\. Hay: .*impresión/);
});

test('sobre un sitio roto, cada escenario informa lo suyo bajo su título y la salida es 1', (t) => {
  const dir = mkdtempSync(join(os.tmpdir(), 'smoke-'));
  try {
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>x</title><p>sin nada');
    const r = smoke('--raiz', dir, '--solo', 'impresión');
    if (r.status === 2) return t.skip('sin Chromium');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^Escritorio 1280×800, impresión en español · [\d,]+ s\n {2}[✓✗] impresión: PDF/);
    assert.match(r.stdout, /✗ impresión: papel blanco/);
    assert.doesNotMatch(r.stdout, /Línea base/);
    assert.match(r.stdout, /fallo\(s\)\.\s*$/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--capturas sin carpeta sale 2 y no abre nada', () => {
  const r = smoke('--capturas');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^uso: /);
});
