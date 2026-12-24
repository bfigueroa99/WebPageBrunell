/* Pruebas de tools/producto.mjs contra un Brunell_Node de mentira: un repo git con rama dev,
   tags y un panel fijo, clonado para que exista origin/dev. `node --test tools/` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const herramienta = join(raiz, 'tools', 'producto.mjs');
const FECHA = '2026-03-05T12:00:00Z';
const PANEL = [
  '== Progreso ==',
  '',
  'Backlog: 1234/1500 ítems cerrados (82%) · 266 abiertos',
  'Prioridad alta/crítica abierta: 3',
  '',
  'Avance por fase:',
  'Fase 0 Fundaciones: 6/8 ítems (75%) · 1 histórico(s)',
  '   quedan: BUG-29-raíz, A-1',
  'Fase 1 Escala: 5/7 ítems (71%)',
  '   quedan: PERF-12, PERF-13',
  'Fase 2 Plataforma: 9/9 ítems (100%)',
  'Fase 3 Distribución: 2/5 ítems (40%)',
  '   quedan: REACH-2, REACH-3, C-3',
  '',
  'Ritmo: 12 iteraciones',
].join('\n');

// Filas de «## Qué hace» que citan o callan a propósito las afirmaciones de la página real
// (docs/afirmaciones.json).
const FILAS = ['Detección en tiempo real', 'Incidentes de comportamiento', 'Alerta de detección', 'Zonas',
  'Multi-cámara y mapa de calor', 'Reportes', 'Roles y permisos', '100% local / air-gapped', 'Bilingüe',
  'Conos, barreras y más (opcional)', 'PWA instalable', 'Modo demo'];
const README = `# Brunell\n\n## Qué hace\n\n| | |\n|---|---|\n${FILAS.map((f) => `| **${f}** | … |`).join('\n')}\n\n## Inicio rápido\n\n| **No es fila** | … |\n`;

// Los IDs de cada fase, como las líneas `progreso_fase` del panel real (--medir los guarda).
const IDS_FASES = [
  'progreso_fase "0 Fundaciones" LOOP-1 REACH-1-bloqueador REACH-1b SEC-6 BUG-1 PERF-2 BUG-29-raíz A-1',
  'progreso_fase "1 Escala" PERF-10 PERF-11 PERF-12 PERF-13 FEAT-15 LOOP-2 LOOP-3',
  'progreso_fase "2 Plataforma" SEC-9 FEAT-3-resto FEAT-12 FEAT-13 FEAT-14 FEAT-18 FEAT-23 FEAT-17 SEC-7',
  'progreso_fase "3 Distribución" REACH-2 REACH-3 REACH-4 FEAT-20c C-3',
].join('\n');
const AFIRMACIONES = JSON.parse(readFileSync(join(raiz, 'docs', 'afirmaciones.json'), 'utf8'));
const CITADAS = [...new Set([...Object.values(AFIRMACIONES.afirmaciones), ...Object.values(AFIRMACIONES.etapas)]
  .flatMap((e) => [].concat(e.codigo || [])))];

const envGit = { ...process.env, GIT_AUTHOR_DATE: FECHA, GIT_COMMITTER_DATE: FECHA, GIT_AUTHOR_NAME: 'prueba', GIT_AUTHOR_EMAIL: 'prueba@localhost', GIT_COMMITTER_NAME: 'prueba', GIT_COMMITTER_EMAIL: 'prueba@localhost' };

/** Repo `src` con rama dev, cinco archivos del panel y tags, más un clon `checkout` con origin/dev. */
function productoFalso(base) {
  const src = join(base, 'src');
  mkdirSync(join(src, 'docs'), { recursive: true });
  mkdirSync(join(src, 'scripts'));
  writeFileSync(join(src, 'README.md'), README);
  writeFileSync(join(src, 'docs', 'PRODUCT_LOOP.md'), `# loop\n${Object.values(AFIRMACIONES.horizonte).map((id) => `- [ ] **${id}** (Medio) x\n`).join('')}`);
  writeFileSync(join(src, 'docs', 'PRODUCT_LOOP_ARCHIVE.md'), '# archivo\n');
  writeFileSync(join(src, 'docs', 'ROADMAP.md'), '# roadmap\n');
  // Las rutas que citan las afirmaciones reales («codigo»), para que existan en origin/dev.
  for (const r of CITADAS) { mkdirSync(join(src, dirname(r)), { recursive: true }); writeFileSync(join(src, r), `# código\n${AFIRMACIONES.senas[r].join('\n')}\n`); }
  mkdirSync(join(src, 'static', 'js'), { recursive: true });
  const nombres = Object.entries(JSON.parse(readFileSync(join(raiz, 'docs', 'producto.json'), 'utf8')).nombres);
  writeFileSync(join(src, 'static/js/i18n.js'), [0, 1].map((i) => nombres.map(([k, v]) => `        '${k}': '${v[i]}',`).join('\n')).join('\n') + `\n${AFIRMACIONES.senas['static/js/i18n.js'].join('\n')}\n`);
  mkdirSync(join(src, 'static/js/modules'), { recursive: true });
  const { fuera, ...tarjetas } = AFIRMACIONES.reportes;
  writeFileSync(join(src, 'static/js/modules/reports.js'), `const REPORT_TYPE_ORDER = [${[...Object.values(tarjetas), ...Object.keys(fuera)].map((t) => `'${t}'`).join(', ')}];\n`);
  writeFileSync(join(src, 'static/index.html'), Object.values(AFIRMACIONES.vistas).map((v) => `<button class="tab-btn" ${v === 'admin' ? 'id="a" onclick="goToAdmin()"' : `onclick="showTab('${v}')"`} title="x">`).join('\n'));
  writeFileSync(join(src, 'src/core/alert_rules.py'), 'TIPOS_EVENTO_VALIDOS = (\n    "loitering", "sudden_movement",\n    # "crowd": ya nadie lo emite\n    "possible_fall", "altercation",\n)\n' + AFIRMACIONES.senas['src/core/alert_rules.py'].join('\n'));
  writeFileSync(join(src, 'scripts', 'loop_progress.sh'), `#!/usr/bin/env bash\n[ "$1" = --check ] || exit 1\ncat <<'EOF'\n${PANEL}\nEOF\nexit 0\n${IDS_FASES}\n`, { mode: 0o755 });
  const g = (...a) => {
    const r = spawnSync('git', ['-C', src, ...a], { encoding: 'utf8', env: envGit });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  g('init', '-q', '-b', 'dev');
  g('add', '.');
  g('commit', '-q', '-m', 'panel');
  g('tag', 'v1.2.3');
  g('tag', 'v1.10.0');
  const sha = g('rev-parse', 'HEAD');
  const checkout = join(base, 'checkout');
  const c = spawnSync('git', ['clone', '-q', src, checkout], { encoding: 'utf8', env: envGit });
  assert.equal(c.status, 0, c.stderr);
  return { checkout, sha };
}

/** Copia del sitio real (index.html, assets y docs/afirmaciones.json) para que --aplicar escriba ahí. */
function sitio(base) {
  const dir = join(base, 'sitio');
  mkdirSync(dir);
  for (const f of ['index.html', 'assets', 'docs/afirmaciones.json']) cpSync(join(raiz, f), join(dir, f), { recursive: true });
  return dir;
}

// Sin BRUNELL_NODE del entorno de quien corre las pruebas: el checkout lo eligen ellas.
const envSinProducto = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'BRUNELL_NODE'));
const correr = (dir, ...extra) => {
  const r = spawnSync(process.execPath, [herramienta, ...extra, '--raiz', dir], { encoding: 'utf8', env: envSinProducto });
  return { rc: r.status, out: r.stdout, err: r.stderr };
};

async function conEntorno(fn) {
  const base = mkdtempSync(join(os.tmpdir(), 'producto-test-'));
  try {
    const { checkout, sha } = productoFalso(base);
    await fn({ sitio: sitio(base), checkout, sha });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test('--medir lee el panel, origin/dev y el tag más alto, y escribe docs/producto.json', async () => {
  await conEntorno(({ sitio, checkout, sha }) => {
    const { rc, out, err } = correr(sitio, '--medir', '--brunell', checkout, '--sin-red');
    assert.equal(rc, 0, err);
    assert.match(err, /AVISO: sin red, uso origin\/dev local [0-9a-f]{12}/);
    assert.match(out, /^Backlog: 1234\/1500 ítems cerrados \(82%\) · 266 abiertos$/m);
    assert.match(out, new RegExp(`^origin/dev ${sha.slice(0, 12)} 2026-03-05 · release v1\\.10\\.0$`, 'm'));
    const j = JSON.parse(readFileSync(join(sitio, 'docs', 'producto.json'), 'utf8'));
    assert.deepEqual(j.backlog, { cerrados: 1234, total: 1500, pct: 82, abiertos: 266 });
    assert.deepEqual(j.fases['0'], { nombre: 'Fundaciones', hechos: 6, total: 8, pct: 75, quedan: ['BUG-29-raíz', 'A-1'],
      ids: ['LOOP-1', 'REACH-1-bloqueador', 'REACH-1b', 'SEC-6', 'BUG-1', 'PERF-2', 'BUG-29-raíz', 'A-1'] });
    assert.deepEqual(j.fases['1'].quedan, ['PERF-12', 'PERF-13']);
    assert.deepEqual(j.fases['2'].quedan, []);
    assert.deepEqual(j.fases['3'].quedan, ['REACH-2', 'REACH-3', 'C-3']);
    assert.equal(j.release, 'v1.10.0');
    assert.deepEqual(j.tipos_evento, ['loitering', 'sudden_movement', 'possible_fall', 'altercation']);
    assert.equal(j.commit_dev, sha.slice(0, 12));
    assert.equal(j.fecha_dev, '2026-03-05');
    assert.equal(j.origen, 'checkout');
    assert.ok(Date.now() - Date.parse(j.medido_en) < 60000);
  });
});

test('sin la línea Backlog el panel no se lee: salida 2 y nada escrito', async () => {
  await conEntorno(({ sitio, checkout }) => {
    const { rc, err } = correr(sitio, '--medir', '--brunell', checkout, '--sin-red', '--panel-cmd', "bash scripts/loop_progress.sh --check | grep -v '^Backlog'");
    assert.equal(rc, 2);
    assert.match(err, /FALLO: no pude leer el panel \(falta la línea «Backlog/);
    assert.equal(existsSync(join(sitio, 'docs', 'producto.json')), false);
  });
});

test('sin una fase, o con el panel roto, salida 2', async () => {
  await conEntorno(({ sitio, checkout }) => {
    let r = correr(sitio, '--medir', '--brunell', checkout, '--sin-red', '--panel-cmd', "bash scripts/loop_progress.sh --check | grep -v '^Fase 2'");
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: no pude leer el panel \(falta la Fase 2\)/);
    r = correr(sitio, '--medir', '--brunell', checkout, '--sin-red', '--panel-cmd', 'exit 7');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: no pude leer el panel \(el panel salió con 7/);
    assert.equal(existsSync(join(sitio, 'docs', 'producto.json')), false);
  });
});

test('sin producto ni red no se mide', async () => {
  await conEntorno(({ sitio }) => {
    const { rc, err } = correr(sitio, '--medir', '--brunell', join(sitio, 'no-existe'), '--sin-red');
    assert.equal(rc, 2);
    assert.match(err, /FALLO: no pude obtener Brunell_Node/);
  });
});

test('--check ve los desvíos, --aplicar los corrige, y repetirlo no cambia nada', async () => {
  await conEntorno(({ sitio, checkout }) => {
    assert.equal(correr(sitio, '--medir', '--brunell', checkout, '--sin-red').rc, 0);
    let r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /✗ backlog\.pct data-count: la página dice \d+ \(index\.html:\d+\), medido 82/);
    assert.match(r.out, /✗ backlog\.cerrados texto: la página dice [\d.]+ \(index\.html:\d+\), medido 1\.234/);
    assert.match(r.out, /✗ etapa data-fase=0 es: la página dice \d+ de 8 objetivos \(index\.html:\d+\), medido 6 de 8 objetivos/);
    assert.match(r.out, /✗ etapa data-fase=0 en: la página dice \d+ of 8 goals \(assets\/js\/i18n\.js:\d+\), medido 6 of 8 goals/);
    assert.match(r.out, /✗ mas-de es: la página dice [\d.]+ \(index\.html:\d+\), medido 1\.230/);
    assert.match(r.out, /✗ roadmap\.eyebrow es: la página dice Hoja de ruta · \w+ \d{4} \(index\.html:\d+\), medido Hoja de ruta · marzo 2026/);
    assert.match(r.out, /✓ etapa data-fase=2 ← Fase 2 Plataforma: 9 de 9/);
    // «Hoy»: la Fase 2 (completa) va primero en el riel; la Fase 0, segunda, en 6 de 8 → (1 + 0,75) / 4.
    assert.match(r.out, /✗ hoy --now: la página dice \d+ \(index\.html:\d+\), medido 44/);

    r = correr(sitio, '--aplicar');
    assert.equal(r.rc, 0, r.out);
    assert.match(r.out, /^aplicado: \d+ cambios$/m);
    assert.doesNotMatch(r.out, /✗/);
    const html = readFileSync(join(sitio, 'index.html'), 'utf8');
    const i18n = readFileSync(join(sitio, 'assets', 'js', 'i18n.js'), 'utf8');
    assert.match(html, /data-count="82" data-suffix="%" data-cifra="backlog\.pct">82%</);
    assert.match(html, /data-count="1234" data-cifra="backlog\.cerrados">1\.234</);
    assert.match(html, /Más de 1\.230 mejoras/);
    assert.match(i18n, /More than 1,230 improvements/);
    assert.match(html, /<i data-var="--p: 75%"><\/i><small data-i18n="stage2\.progress">6 de 8 objetivos</);
    assert.match(i18n, /'stage2\.progress': '6 of 8 goals'/);
    assert.match(html, /<i data-var="--p: 40%"><\/i><small data-i18n="stage4\.progress">2 de 5 objetivos</);
    assert.match(html, /data-i18n="roadmap\.eyebrow">Hoja de ruta · marzo 2026</);
    assert.match(html, /<div class="timeline" data-var="--now: 44%">/);
    assert.match(i18n, /'roadmap\.eyebrow': 'Roadmap · March 2026'/);
    // Lo manual no se toca.
    assert.match(html, /data-count="3" data-suffix="×">3×</);
    assert.match(html, /<article class="stage stage--now" data-fase="0"/);
    assert.match(html, /<li class="done" data-i18n="stage2\.i1"/);

    r = correr(sitio, '--aplicar');
    assert.equal(r.rc, 0);
    assert.match(r.out, /^aplicado: 0 cambios$/m);
    assert.equal(correr(sitio, '--check').rc, 0);
    assert.equal(JSON.parse(correr(sitio, '--json').out).backlog.cerrados, 1234);
  });
});

test('«Más de M» es el mayor múltiplo de 10 menor que los cerrados: 901 → 900, 900 → 890, 441 → 440', async () => {
  await conEntorno(({ sitio, checkout }) => {
    for (const [cerrados, esperado] of [[901, 900], [900, 890], [441, 440]]) {
      const r = correr(sitio, '--medir', '--brunell', checkout, '--sin-red', '--panel-cmd', `bash scripts/loop_progress.sh --check | sed 's#^Backlog: 1234/1500#Backlog: ${cerrados}/1500#'`);
      assert.equal(r.rc, 0, r.err);
      assert.equal(correr(sitio, '--aplicar').rc, 0);
      assert.match(readFileSync(join(sitio, 'index.html'), 'utf8'), new RegExp(`Más de ${esperado} mejoras`));
      assert.match(readFileSync(join(sitio, 'assets', 'js', 'i18n.js'), 'utf8'), new RegExp(`More than ${esperado} improvements`));
    }
  });
});

test('un JSON de 8 días obliga a medir de nuevo (salida 2)', async () => {
  await conEntorno(({ sitio, checkout }) => {
    assert.equal(correr(sitio, '--medir', '--brunell', checkout, '--sin-red').rc, 0);
    const ruta = join(sitio, 'docs', 'producto.json');
    const j = JSON.parse(readFileSync(ruta, 'utf8'));
    j.medido_en = new Date(Date.now() - 8 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    writeFileSync(ruta, JSON.stringify(j, null, 2) + '\n');
    const r = correr(sitio, '--check');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: corré --medir \(docs\/producto\.json medido hace 8 días\)/);
    rmSync(ruta);
    assert.equal(correr(sitio, '--check').rc, 2);
    assert.equal(correr(sitio, '--aplicar').rc, 2);
  });
});

test('--medir guarda las filas de «## Qué hace»; --check exige fuente para cada afirmación', async () => {
  await conEntorno(({ sitio, checkout }) => {
    assert.equal(correr(sitio, '--medir', '--brunell', checkout, '--sin-red').rc, 0);
    const j = JSON.parse(readFileSync(join(sitio, 'docs', 'producto.json'), 'utf8'));
    assert.deepEqual(j.que_hace, FILAS);
    assert.equal(correr(sitio, '--aplicar').rc, 0);
    let r = correr(sitio, '--check');
    assert.equal(r.rc, 0, r.out);
    assert.match(r.out, /^afirmaciones: \d+ con fila, \d+ sin fila \(Pendiente de Benjamin\)$/m);

    // La fila desaparece del README del producto.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, que_hace: FILAS.filter((f) => f !== 'Reportes') }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ afirmación faq8\.a: la fila «Reportes» ya no está en «## Qué hace» del producto$/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // El producto suma una fila que la página calla sin decidirlo; una fila callada desaparece.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, que_hace: [...FILAS.filter((f) => f !== 'Modo demo'), 'Lectura de patentes'] }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ la fila «Lectura de patentes» del producto no la dice la página ni está en no_se_dice de docs\/afirmaciones\.json$/m);
    assert.match(r.out, /^✗ no_se_dice «Modo demo» ya no es una fila de «## Qué hace»$/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // Una afirmación nueva sin fuente, y una fuente de algo que la página ya no dice.
    const html = join(sitio, 'index.html');
    const original = readFileSync(html, 'utf8');
    writeFileSync(html, original.replace('data-i18n="faq7.a"', 'data-i18n="faq99.a"'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ afirmación faq99\.a \(index\.html:\d+\) sin fuente en docs\/afirmaciones\.json$/m);
    assert.match(r.out, /^✗ afirmación faq7\.a en docs\/afirmaciones\.json ya no está en la página$/m);

    // La cinta y la lista de reportes también afirman algo.
    writeFileSync(html, original.replace('data-i18n="ticker.6"', 'data-i18n="ticker.9"').replace('data-i18n="reports.way4"', 'data-i18n="reports.way9"'));
    r = correr(sitio, '--check');
    assert.match(r.out, /^✗ afirmación ticker\.9 \(index\.html:\d+\) sin fuente/m);
    assert.match(r.out, /^✗ afirmación reports\.way9 \(index\.html:\d+\) sin fuente/m);

    // Un título nuevo también dice en qué se apoya, y no vuelve a prometer que se analiza cada imagen.
    writeFileSync(html, original.replace('data-i18n="heat.title"', 'data-i18n="calor.title"').replace('Entiende lo que pasa, en tiempo real.', 'Cada imagen, analizada al instante.'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ título calor\.title \(index\.html:\d+\) sin la afirmación que lo respalda/m);
    assert.match(r.out, /^✗ título heat\.title de docs\/afirmaciones\.json ya no está en la página$/m);
    assert.match(r.out, /promete «cada imagen»/);

    // Lo que depende de que nadie active nada se dice con su condición.
    writeFileSync(html, original.replace('ninguna imagen sale a internet sin que tú lo decidas', 'ninguna imagen viaja a la nube'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /promete «ninguna imagen viaja»/);

    // La app le cambia el nombre a algo que la página también nombra.
    writeFileSync(html, original);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, nombres: { ...j.nombres, 'incidents.eventType.altercation': ['Pelea', 'Fight'] } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ nombre tab4\.name \(es\): la página dice «Posible altercado» y la app «Pelea»$/m);
    assert.match(r.out, /^✗ nombre tab4\.name \(en\): la página dice «Possible altercation» y la app «Fight»$/m);
    // Lo mismo con un botón que una frase nombra entre comillas.
    const n2 = JSON.parse(readFileSync(join(sitio, 'docs', 'producto.json'), 'utf8'));
    n2.nombres['tracking.searchSimilarButton'] = ['Más como éste', 'Find similar'];
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(n2));
    assert.match(correr(sitio, '--check').out, /^✗ cita find\.text \(es\): no nombra «Más como éste», como se llama en la app$/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // Un plazo que nadie midió, en cualquiera de los dos idiomas.
    writeFileSync(html, original.replace('Ves todo tu recinto', 'En minutos ves todo tu recinto'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ index\.html:\d+ promete «en minutos», que el producto no mide ni respalda$/m);

    // Lo que promete la ficha para buscadores también cita su fila.
    writeFileSync(html, original.replace('"Interfaz en español y en inglés"', '"Lee patentes"'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ ficha «Lee patentes»: sin su fila en "ficha" de docs\/afirmaciones\.json$/m);
    assert.match(r.out, /^✗ ficha «Interfaz en español y en inglés» de docs\/afirmaciones\.json ya no está en el JSON-LD$/m);

    writeFileSync(html, original);
    // Lo que la página promete a futuro y el producto ya cerró.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, horizonte: { ...j.horizonte, 'MARKET-5': false } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ horizonte horizon\.1 \(index\.html:\d+\): MARKET-5 ya cerró en el producto/m);
    // Ítems de las etapas: un ID que cierra, uno que se reabre y un ítem sin ID.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, fases: { ...j.fases,
      0: { ...j.fases[0], quedan: ['A-1', 'REACH-1-bloqueador'] }, 1: { ...j.fases[1], quedan: ['PERF-12'] } } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ etapas: stage2\.i3 marcado hecho, pero REACH-1-bloqueador sigue en «quedan» de la Fase 0 \(index\.html:\d+\)$/m);
    assert.match(r.out, /^✗ etapas: stage3\.i2 sin hacer, pero PERF-13 ya no está en «quedan» de la Fase 1: marcarlo hecho o cambiar el ítem/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));
    // Un ID que no es de la fase; un criterio con la fase completa.
    const af = join(sitio, 'docs', 'afirmaciones.json');
    const afOriginal = readFileSync(af, 'utf8');
    const afj = JSON.parse(afOriginal);
    writeFileSync(af, JSON.stringify({ ...afj, etapas: { ...afj.etapas, 'stage1.i1': { fase: '2', id: 'XYZ-1', hecho: true } } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ etapas: stage1\.i1 cita XYZ-1, que no es un ID de la Fase 2/m);
    writeFileSync(af, afOriginal);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, fases: { ...j.fases, 0: { ...j.fases[0], quedan: [] } } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ etapas: stage2\.i4 sin hacer por el criterio «[^»]+», pero la Fase 0 está completa: decidir si se cumplió/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));
    writeFileSync(html, original.replace('<li data-i18n="stage4.i3">', '<li data-i18n="stage4.i3">x</li><li data-i18n="stage4.i9">'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ ítem stage4\.i9 de #roadmap \(index\.html:\d+\) sin ID en "etapas" de docs\/afirmaciones\.json$/m);
    writeFileSync(html, original.replace('<li class="done" data-i18n="stage3.i1">', '<li data-i18n="stage3.i1">'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ etapas: stage3\.i1 la página lo marca sin hacer y docs\/afirmaciones\.json hecho/m);
    writeFileSync(html, original);

    // Un incidente que el producto dejó de emitir, y uno en la página sin su tipo.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, tipos_evento: j.tipos_evento.filter((t) => t !== 'possible_fall') }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ incidente inc\.2 \(index\.html:\d+\): el producto ya no emite «possible_fall» \(src\/core\/alert_rules\.py de origin\/dev/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));
    writeFileSync(html, original.replace('<span data-i18n="inc.3">', '<span data-i18n="inc.5">Aglomeración</span><span data-i18n="inc.3">'));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ incidente inc\.5 \(index\.html:\d+\) sin su tipo en "incidentes" de docs\/afirmaciones\.json$/m);
    writeFileSync(html, original);

    // La app suma una vista: ni la lista ni el número de la página la tienen.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, vistas: [...j.vistas.filter((v) => v !== 'heatmap'), 'patentes', 'mapa'] }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ vista views\.6 \(index\.html:\d+\): la app ya no tiene «heatmap» \(static\/index\.html\)$/m);
    assert.match(r.out, /^✗ la vista «patentes» de la app no está en la página$/m);
    assert.match(r.out, /^✗ views\.label dice 11 vistas y la app tiene 12$/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // La app cambia un tipo de reporte por otro: la tarjeta sobra y el nuevo falta.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, reportes: [...j.reportes.filter((t) => t !== 'crossings'), 'patentes'] }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ reporte rtype\.9 \(index\.html:\d+\): la app ya no tiene «crossings» \(static\/js\/modules\/reports\.js\)$/m);
    assert.match(r.out, /^✗ el reporte «patentes» de la app no está en la página ni en "reportes\.fuera"/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // Una ruta citada que desaparece del producto, o que no se midió.
    assert.ok(Object.values(j.codigo).every((v) => v === true), JSON.stringify(j.codigo));
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, codigo: { ...j.codigo, 'src/core/onvif_discovery.py': false } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ afirmación faq2\.a cita src\/core\/onvif_discovery\.py, que ya no está en origin\/dev [0-9a-f]{12}$/m);
    // El archivo sigue, pero ya no hace lo que la frase dice.
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, codigo: { ...j.codigo, 'src/web/routes/clip_shares.py': 'revoked_at' } }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ afirmación share\.text cita src\/web\/routes\/clip_shares\.py, que en origin\/dev [0-9a-f]{12} ya no dice «revoked_at»: releer la frase$/m);
    // Una frase concreta que deja de citar su código.
    const fuentes = join(sitio, 'docs', 'afirmaciones.json');
    const enteras = readFileSync(fuentes, 'utf8');
    const f = JSON.parse(enteras);
    delete f.afirmaciones['faq5.a'].codigo;
    writeFileSync(fuentes, JSON.stringify(f));
    assert.match(correr(sitio, '--check').out, /^✗ afirmación faq5\.a sin "codigo" que la respalde/m);
    writeFileSync(fuentes, enteras);
    const { 'src/web/routes/reports.py': _r, ...sinReportes } = j.codigo;
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify({ ...j, codigo: sinReportes }));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^✗ afirmación faq8\.a cita src\/web\/routes\/reports\.py, sin medir: corré --medir$/m);
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(j));

    // Un producto.json de antes, sin que_hace, obliga a medir.
    const { que_hace: _, ...viejo } = j;
    writeFileSync(join(sitio, 'docs', 'producto.json'), JSON.stringify(viejo));
    r = correr(sitio, '--check');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: corré --medir \(docs\/producto\.json incompleto\)/);
  });
});

/* ---------- Dónde está el checkout ---------- */

/** Un clon de `src` al lado del sitio, con el origin que se pida (sin red: origin/dev ya está). */
function vecino(base, nombre, origin) {
  const dir = join(base, nombre);
  for (const a of [['clone', '-q', join(base, 'src'), dir], ['-C', dir, 'remote', 'set-url', 'origin', origin]]) {
    const r = spawnSync('git', a, { encoding: 'utf8', env: envGit });
    assert.equal(r.status, 0, r.stderr);
  }
  return dir;
}

test('--medir sin --brunell encuentra el clon de al lado en minúsculas (como lo deja add_repo) y dice cuál leyó', async () => {
  await conEntorno(({ sitio, sha }) => {
    const base = dirname(sitio);
    const dir = vecino(base, 'brunell_node', 'http://local_proxy@127.0.0.1:1234/git/bfigueroa99/Brunell_Node');
    const { rc, out, err } = correr(sitio, '--medir', '--sin-red');
    assert.equal(rc, 0, err);
    assert.match(out, new RegExp(`^origin/dev ${sha.slice(0, 12)} `, 'm'));
    assert.ok(out.split('\n').includes(`producto: ${dir}`), out);
    assert.equal(JSON.parse(readFileSync(join(sitio, 'docs', 'producto.json'), 'utf8')).origen, 'checkout');
  });
});

test('un clon de al lado que no es Brunell_Node no se usa; sin checkout, el FALLO dice cómo adjuntarlo', async () => {
  await conEntorno(({ sitio }) => {
    const base = dirname(sitio);
    vecino(base, 'brunell_node', 'https://github.com/otro/Brunell_Node_fork');
    const { rc, err } = correr(sitio, '--medir', '--sin-red');
    assert.equal(rc, 2);
    assert.match(err, /^AVISO: .*brunell_node no es un clon de Brunell_Node \(origin: https:\/\/github\.com\/otro\/Brunell_Node_fork\): no lo uso$/m);
    assert.match(err, /FALLO: no pude obtener Brunell_Node \(sin red y sin checkout en .*Brunell_Node ni .*brunell_node; en la nube: add_repo bfigueroa99\/Brunell_Node \(lectura\) y repetir con --brunell <ruta del clon>\)/);
    assert.equal(existsSync(join(sitio, 'docs', 'producto.json')), false);
  });
});

test('un checkout superficial sin tags lee las versiones del remoto y avisa; sin ninguna versión, no escribe un release nulo', async () => {
  await conEntorno(({ sitio, sha }) => {
    const base = dirname(sitio);
    const corto = join(base, 'corto');
    const c = spawnSync('git', ['clone', '-q', '--depth', '1', '--no-tags', '-b', 'dev', `file://${join(base, 'src')}`, corto], { encoding: 'utf8', env: envGit });
    assert.equal(c.status, 0, c.stderr);
    assert.equal(spawnSync('git', ['-C', corto, 'tag', '--list'], { encoding: 'utf8' }).stdout.trim(), '');
    let r = correr(sitio, '--medir', '--brunell', corto);
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, new RegExp(`^origin/dev ${sha.slice(0, 12)} 2026-03-05 · release v1\\.10\\.0$`, 'm'));
    assert.match(r.err, /^AVISO: .*corto es un clon superficial: el diff de FIDELIDAD necesita antes git -C .*corto fetch --unshallow origin \+refs\/heads\/dev:refs\/remotes\/origin\/dev$/m);
    rmSync(join(sitio, 'docs', 'producto.json'));
    // Sin red no hay a quién preguntar: FALLO y nada escrito.
    r = correr(sitio, '--medir', '--brunell', corto, '--sin-red');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: no pude leer las versiones v\* de Brunell_Node/);
    assert.equal(existsSync(join(sitio, 'docs', 'producto.json')), false);
  });
});

test('un clon de una sola rama (master, la de por defecto) mide el dev de verdad, no uno viejo ni ninguno', async () => {
  await conEntorno(({ sitio, sha }) => {
    const base = dirname(sitio);
    const src = join(base, 'src');
    const g = (...a) => {
      const r = spawnSync('git', a, { encoding: 'utf8', env: envGit });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.trim();
    };
    g('-C', src, 'branch', 'master');
    const solo = join(base, 'solo-master');
    g('clone', '-q', '--single-branch', '-b', 'master', `file://${src}`, solo);
    // dev avanza en el origin después del clon: hay que medir ese, no el de master.
    writeFileSync(join(src, 'docs', 'ROADMAP.md'), '# roadmap 2\n');
    g('-C', src, 'commit', '-q', '-am', 'avanza dev');
    const nuevo = g('-C', src, 'rev-parse', 'HEAD');
    assert.notEqual(nuevo, sha);
    const r = correr(sitio, '--medir', '--brunell', solo);
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, new RegExp(`^origin/dev ${nuevo.slice(0, 12)} `, 'm'));
  });
});

test('--diff muestra lo que cambió en el producto desde la última FIDELIDAD y --marcar lo da por revisado', async () => {
  await conEntorno(({ sitio, checkout, sha }) => {
    const ruta = join(sitio, 'docs', 'afirmaciones.json');
    const hasta = (v) => writeFileSync(ruta, readFileSync(ruta, 'utf8').replace(/"revisado_hasta": "[^"]*"/, `"revisado_hasta": "${v}"`));
    const src = join(dirname(checkout), 'src');
    writeFileSync(join(src, 'README.md'), README + '\nUna capacidad nueva.\n');
    for (const a of [['add', '.'], ['commit', '-q', '-m', 'docs: capacidad']]) spawnSync('git', ['-C', src, ...a], { env: envGit });
    hasta('000000000000');
    assert.equal(correr(sitio, '--diff', '--brunell', checkout).rc, 2, 'un commit que no está no es «sin cambios»');
    hasta(sha.slice(0, 12));
    const r = correr(sitio, '--diff', '--marcar', '--brunell', checkout);
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^\+Una capacidad nueva\.$/m);
    assert.match(r.out, /: 1 commits, con cambios/);
    assert.doesNotMatch(r.out, /^releer /m, 'el código citado no cambió');
    assert.match(correr(sitio, '--diff', '--brunell', checkout).out, /: 0 commits, sin cambios/);
    // El README no cambia y el código que respalda una frase sí: la nombra.
    const cita = join(src, 'src/core/onvif_discovery.py');
    writeFileSync(cita, readFileSync(cita, 'utf8') + '# otra cosa\n');
    spawnSync('git', ['-C', src, 'commit', '-qam', 'fix: búsqueda'], { env: envGit });
    const c = correr(sitio, '--diff', '--brunell', checkout).out;
    assert.match(c, /: 1 commits, sin cambios/);
    assert.match(c, /^releer step1\.text, faq2\.a: cambió src\/core\/onvif_discovery\.py /m);
  });
});
