/* Pruebas de tools/loop.mjs: un MEJORAS.md armado a medida por caso, una copia del repo como
   raíz (para producto --check y docs/ROUTINE.md), un `gh` falso en el PATH para no salir a
   internet (responde PR, issues y escrituras según el caso y anota cada llamada) y, cuando hace
   falta, un origin de mentira (repo bare) con ramas loop/* ya empujadas.
   `node --test tools/*.test.mjs` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const herramienta = join(raiz, 'tools', 'loop.mjs');
const EJES = ['Fidelidad', 'Descubribilidad', 'Contenido', 'Conversión', 'Accesibilidad', 'Rendimiento y privacidad', 'Idiomas'];
const MODO = { 1: 'FIDELIDAD', 2: 'EXPANSIÓN', 3: 'CALIDAD', 0: 'EXPANSIÓN' };
const envGit = { ...process.env, GIT_AUTHOR_NAME: 'prueba', GIT_AUTHOR_EMAIL: 'prueba@localhost', GIT_COMMITTER_NAME: 'prueba', GIT_COMMITTER_EMAIL: 'prueba@localhost' };

/** Hoja de ruta de `n` ítems alternando ejes; `hechos` = números ya tachados; `titulos` manda sobre «Ítem k». */
function hojaDe(n, { hechos = [], ejes = ['Descubribilidad', 'Contenido', 'Conversión'], sinPr = [], titulos = [], espera = [], esperaSinMotivo = [] } = {}) {
  return Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    const eje = ejes[i % ejes.length];
    const titulo = titulos[i] || `Ítem ${k}`;
    if (hechos.includes(k)) return `${k}. ~~**${titulo}**~~${sinPr.includes(k) ? '' : ` hecho en #${k}`} · ${eje}.`;
    if (espera.includes(k)) return `${k}. **${titulo}** · ${eje}. En espera de Benjamin: sale del repo privado.`;
    if (esperaSinMotivo.includes(k)) return `${k}. **${titulo}** · ${eje}. En espera de Benjamin.`;
    return `${k}. **${titulo}** · ${eje}. Primera entrega. Comprobar: algo. Evidencia: algo.`;
  }).join('\n');
}

/** Bitácora con las iteraciones `ns` (en orden), cada una con PR y Siguiente salvo que se diga. */
function bitacoraDe(ns, { ejePor = {}, sinSiguiente = [], pendientePr = [] } = {}) {
  return ns.map((n) => [
    `### 2026-10-${String(n).padStart(2, '0')} · Iteración ${n} · ${MODO[n % 4]} · ${ejePor[n] || 'Fidelidad'}`,
    '',
    '- Algo.',
    `- PR: ${pendientePr.includes(n) ? 'pendiente' : `#${n}`}`,
    sinSiguiente.includes(n) ? '- Siguiente: nada' : '- **Siguiente:** lo que toque.',
    '',
  ].join('\n')).join('\n');
}

function mejoras({ hoja = hojaDe(15), calidad = ['Pendiente uno.', 'Pendiente dos.'], bitacora = bitacoraDe([1]), secciones = null, ejes = EJES } = {}) {
  const todas = {
    'Directiva vigente': 'Fiel al producto.',
    'Cómo elige cada iteración': 'N mod 4.',
    'Mapa de alcance': ['| Eje | Hoy | Siguiente |', '| --- | --- | --- |', ...ejes.map((e) => `| ${e} | a | b |`)].join('\n'),
    'Hoja de ruta': hoja,
    'Calidad: pendientes': calidad.map((c) => `- ${c}`).join('\n'),
    'Pendiente de Benjamin': '- Activar Pages.',
    'Cómo validar': '```sh\nbash tools/verificar.sh\n```',
    'Bitácora': bitacora,
  };
  return '# Mejoras\n\n' + Object.entries(todas).filter(([k]) => !secciones || secciones.includes(k)).map(([k, v]) => `## ${k}\n\n${v}\n`).join('\n');
}

// El ROUTINE.md del repo con un id de Routine con forma válida, para que las pruebas no dependan
// de si el archivo real ya tiene el suyo.
const routineReal = readFileSync(join(raiz, 'docs', 'ROUTINE.md'), 'utf8');
const routineValida = routineReal.replace(/^- ID: .*$/m, '- ID: trig_01PRUEBA0000000000000abc');
const conPrompt = (p) => routineValida.replace(/^```prompt\n[\s\S]*?\n```/m, '```prompt\n' + p + '\n```');

/* El cuerpo del `gh` falso (sin interpolar: lleva sus barras tal cual). Responde lo que ya
   filtraría el `--jq` de loop.mjs y anota cada llamada en LOG. */
const CUERPO_GH = String.raw`
const fs = require('node:fs');
const a = process.argv.slice(2);
const s = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
const conValor = new Set(['-X', '-f', '-F', '--jq']);
const ruta = a.find((x, i) => i > 0 && !x.startsWith('-') && !conValor.has(a[i - 1])) || '';
const post = a.includes('POST');
fs.appendFileSync(LOG, JSON.stringify({ ruta, post, args: a }) + '\n');
if (s.falla.some((f) => (f.startsWith('POST ') ? post && ruta.includes(f.slice(5)) : ruta.includes(f)))) { console.error('gh: HTTP 403 (falso)'); process.exit(1); }
const filas = (xs) => { for (const x of xs) console.log(JSON.stringify(x)); };
if (post) console.log(JSON.stringify(/\/labels$/.test(ruta) ? { name: 'x' } : /\/comments$/.test(ruta) ? { id: 1 } : { number: s.nuevo }));
else if (/\/labels\/[^/]+$/.test(ruta)) { if (!s.etiqueta) { console.error('gh: HTTP 404'); process.exit(1); } filas([{ name: 'loop:necesita-humano' }]); }
else if (ruta.includes('/pulls?state=open')) filas(s.prs);
else if (ruta.includes('/pulls?state=all')) filas(s.todos);
else if (/\/pulls\/\d+$/.test(ruta)) { const k = /(\d+)$/.exec(ruta)[1]; if (!s.cerrados[k]) { console.error('gh: HTTP 404'); process.exit(1); } filas([s.cerrados[k]]); }
else if (ruta.includes('/issues?state=all')) filas(s.control);
else if (ruta.includes('/issues?state=open&labels=')) { const l = decodeURIComponent(/labels=([^&]+)/.exec(ruta)[1]); filas(s.issues.filter((i) => (i.labels || []).includes(l))); }
else if (ruta.includes('/issues?state=open')) filas(s.issues);
else if (/\/issues\/\d+$/.test(ruta)) { const k = /(\d+)$/.exec(ruta)[1]; if (!s.uno[k]) { console.error('gh: HTTP 404'); process.exit(1); } filas([s.uno[k]]); }
else { console.error('gh falso: no sé responder ' + ruta); process.exit(1); }
`;

/** Escribe el `gh` falso en `dir`. `prs` e `issues` son las filas de los listados; `uno[k]`, lo que
    devuelve `issues/k`; `control`, el de `issues?state=all`; `falla`, fragmentos de ruta que salen
    con un 403 («POST …»: sólo las escrituras); `nuevo`, el número del issue que crea un POST;
    `etiqueta`, si el repo ya tiene loop:necesita-humano; `cerrados[k]`, lo que devuelve `pulls/k`
    de un PR que ya no está abierto ({ merged }). Devuelve quién lee las llamadas. */
function ghFalso(dir, { prs = [], issues = [], uno = {}, control = [{ number: 1 }], falla = [], nuevo = 99, etiqueta = true, cerrados = {}, todos = [] } = {}) {
  const spec = join(dir, 'gh.json');
  const log = join(dir, 'llamadas.jsonl');
  writeFileSync(spec, JSON.stringify({ prs, issues, uno, control, falla, nuevo, etiqueta, cerrados, todos }));
  writeFileSync(join(dir, 'gh'), `#!${process.execPath}\nconst SPEC = ${JSON.stringify(spec)};\nconst LOG = ${JSON.stringify(log)};\n${CUERPO_GH}`, { mode: 0o755 });
  return () => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
}

/** Raíz de prueba: copia del repo (sin .git) con un MEJORAS.md, un ROUTINE.md válido, un
    producto.json recién medido y un `gh` falso (`ghFalso`). Con `ramasOrigin`, además la
    raíz es un repo git cuyo origin (bare) ya tiene esas ramas. */
async function conRaiz(fn, { contenido = mejoras(), prs = [], gh = {}, routine = routineValida, ramasOrigin = [] } = {}) {
  const base = mkdtempSync(join(os.tmpdir(), 'loop-test-'));
  try {
    const dir = join(base, 'repo');
    mkdirSync(dir);
    for (const f of ['index.html', 'assets', 'tools', 'docs', 'CLAUDE.md', '.claude']) cpSync(join(raiz, f), join(dir, f), { recursive: true });
    writeFileSync(join(dir, 'MEJORAS.md'), contenido);
    writeFileSync(join(dir, 'docs', 'ROUTINE.md'), routine);
    // La vigencia de 7 días mira medido_en: la copia se da por medida ahora, así la suite no
    // envejece con el JSON del repo.
    const rutaJson = join(dir, 'docs', 'producto.json');
    const j = JSON.parse(readFileSync(rutaJson, 'utf8'));
    j.medido_en = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    writeFileSync(rutaJson, JSON.stringify(j, null, 2) + '\n');
    if (ramasOrigin.length) {
      const bare = join(base, 'origin.git');
      const g = (...a) => {
        const r = spawnSync('git', a, { encoding: 'utf8', env: envGit });
        assert.equal(r.status, 0, r.stderr);
      };
      g('init', '-q', '--bare', bare);
      g('-C', dir, 'init', '-q');
      g('-C', dir, 'add', 'MEJORAS.md');
      g('-C', dir, 'commit', '-q', '-m', 'base');
      g('-C', dir, 'remote', 'add', 'origin', bare);
      for (const r of ramasOrigin) g('-C', dir, 'push', '-q', 'origin', `HEAD:refs/heads/${r}`);
    }
    const bin = join(base, 'bin');
    mkdirSync(bin);
    const llamadas = ghFalso(bin, { prs, ...gh });
    const correr = (...a) => {
      const r = spawnSync(process.execPath, [herramienta, ...a, '--raiz', dir, '--sin-git'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
      return { rc: r.status, out: r.stdout, err: r.stderr };
    };
    await fn({ dir, correr, llamadas });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test('--check pasa con un MEJORAS.md completo y un ROUTINE.md con id real', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^OK · 1 iteración\(es\) en la bitácora · 15 pendientes en la hoja · prompt de la Routine \d+ bytes/m);
  });
});

test('guarda 1: falta una sección o un eje del Mapa', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 1: falta la sección «## Cómo validar»/);
  }, { contenido: mejoras({ secciones: ['Directiva vigente', 'Cómo elige cada iteración', 'Mapa de alcance', 'Hoja de ruta', 'Calidad: pendientes', 'Pendiente de Benjamin', 'Bitácora'] }) });
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 1: el Mapa de alcance no tiene la fila «\| Idiomas \|»/);
  }, { contenido: mejoras({ ejes: EJES.slice(0, 6) }) });
});

test('guarda 2: menos de 8 pendientes en la hoja', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 2: la hoja de ruta tiene 5 pendientes \(mínimo 8/);
  }, { contenido: mejoras({ hoja: hojaDe(5) }) });
  // Los «En espera de Benjamin» no cuentan: 10 ítems con 3 en espera son 7 pendientes.
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 2: la hoja de ruta tiene 7 pendientes \(mínimo 8; los «En espera de Benjamin» no cuentan\)/);
  }, { contenido: mejoras({ hoja: hojaDe(10, { espera: [1, 2, 3] }) }) });
});

test('«En espera de Benjamin»: --siguiente lo salta y --check exige el motivo', async () => {
  // N=2, EXPANSIÓN: los ítems 1 y 2 esperan a Benjamin, toma el 3.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Conversión item="Ítem 3" /m);
    assert.equal(correr('--check').rc, 0);
  }, { contenido: mejoras({ hoja: hojaDe(12, { espera: [1, 2] }) }) });
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 3: ítem 4 «Ítem 4» en espera de Benjamin sin «: <motivo>»/);
  }, { contenido: mejoras({ hoja: hojaDe(12, { esperaSinMotivo: [4] }) }) });
});

test('guarda 3: ítem tachado sin «hecho en #n»', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 3: ítem 2 «Ítem 2» tachado sin «hecho en #n»/);
  }, { contenido: mejoras({ hoja: hojaDe(12, { hechos: [1, 2], sinPr: [2] }) }) });
});

test('guarda 4: bitácora 1,3 → falta la iteración 2; repetida también falla', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 4: falta la iteración 2 en la bitácora/);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 3]) }) });
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 4: la iteración 2 está repetida \(2 veces\)/);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2, 2]) }) });
});

test('guarda 5: la última entrada sin Siguiente o sin PR; --en-curso acepta «PR: pendiente»', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 5: la iteración 2 no tiene «\*\*Siguiente:\*\*»/);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2], { sinSiguiente: [2] }) }) });
  await conRaiz(({ correr }) => {
    let r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 5: la iteración 2 no tiene «PR: #n» \(dice «PR: pendiente»; --en-curso lo acepta\)/);
    r = correr('--check', '--en-curso');
    assert.equal(r.rc, 0, r.out);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2], { pendientePr: [2] }) }) });
});

test('guarda 6: ROUTINE.md sin id real (o con el placeholder), con %, con un número de 3 cifras, pesado o con una ruta que no existe', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 6: el prompt de la Routine cita `tools\/nada\.mjs` y no existe en el repo/);
    assert.doesNotMatch(r.out, /origin\/(dev|master)/);
  }, { routine: conPrompt('Corré `tools/nada.mjs` y `tools/loop.mjs` desde `origin/dev`; el checkout está en /home/user/Brunell_Node.') });
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 6: el prompt de la Routine tiene un «%»/);
    assert.match(r.out, /FALLA guarda 6: el prompt de la Routine tiene un número de 3 o más cifras \(441\)/);
  }, { routine: conPrompt('La página dice 91% y 441 mejoras.') });
  for (const id of ['sin id', 'trig_<se completa al crearla>', 'trig_corto']) {
    await conRaiz(({ correr }) => {
      const r = correr('--check');
      assert.equal(r.rc, 1, `con «${id}» debería fallar`);
      assert.match(r.out, /FALLA guarda 6: docs\/ROUTINE\.md no tiene un id trig_ real/);
    }, { routine: routineValida.replace(/^- ID: .*$/m, `- ID: ${id}`) });
  }
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 6: el prompt de la Routine pesa \d+ bytes \(máximo 1500\)/);
  }, { routine: conPrompt('x'.repeat(1501)) });
});

test('guarda 7: sin docs/producto.json', async () => {
  await conRaiz(({ dir, correr }) => {
    rmSync(join(dir, 'docs', 'producto.json'));
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 7: no existe docs\/producto\.json/);
  });
});

test('guarda 8: 13 entradas piden rotar la bitácora', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 8: rotar la bitácora a BITACORA_ARCHIVO\.md \(13 entradas/);
  }, { contenido: mejoras({ bitacora: bitacoraDe(Array.from({ length: 13 }, (_, i) => i + 1)) }) });
});

test('--siguiente: N=1..5 → FIDELIDAD, EXPANSION, CALIDAD, EXPANSION, FIDELIDAD', async () => {
  const esperado = { 1: 'FIDELIDAD', 2: 'EXPANSION', 3: 'CALIDAD', 4: 'EXPANSION', 5: 'FIDELIDAD' };
  for (const N of [1, 2, 3, 4, 5]) {
    const previas = Array.from({ length: N - 1 }, (_, i) => i + 1);
    await conRaiz(({ correr }) => {
      const r = correr('--siguiente');
      assert.equal(r.rc, 0, r.out + r.err);
      assert.match(r.out, new RegExp(`^N=${N} modo=${esperado[N]} `));
      assert.match(r.out, / cifras=ok rama=loop\/\d+-[a-z0-9-]{1,40}$/m);
    }, { contenido: mejoras({ bitacora: previas.length ? bitacoraDe(previas) : '' }) });
  }
});

test('--siguiente en EXPANSIÓN toma el primer pendiente, salvo que repita el eje de la expansión anterior', async () => {
  // N=4: la expansión anterior (2) fue de Descubribilidad y el primer pendiente también: toma el 2 (Contenido).
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^N=4 modo=EXPANSION eje=Contenido item="Ítem 2" motivo="N mod 4 = 0; el primero \(«Ítem 1»\) repite el eje Descubribilidad de la expansión anterior \(iteración 2\)" cifras=ok rama=loop\/4-item-2$/m);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2, 3], { ejePor: { 2: 'Descubribilidad' } }) }) });
  // N=2: sin expansión anterior, el primero.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Descubribilidad item="Ítem 1" motivo="N mod 4 = 2; primer pendiente de la Hoja; eje distinto de Fidelidad" cifras=ok rama=loop\/2-item-1$/m);
  });
  // Los tachados no cuentan.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Contenido item="Ítem 2"/m);
  }, { contenido: mejoras({ hoja: hojaDe(12, { hechos: [1] }) }) });
});

test('--siguiente en CALIDAD toma el primer pendiente de Calidad; un **Alta** va antes que todo', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=3 modo=CALIDAD eje=Calidad item="Pendiente uno\." motivo="N mod 4 = 3; primer pendiente de Calidad"/m);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2]) }) });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=2 modo=CALIDAD eje=Calidad item="la app en blanco\." motivo="pendiente Alta va antes que todo"/m);
  }, { contenido: mejoras({ calidad: ['Pendiente uno.', '**Alta**: la app en blanco.'] }) });
});

test('--siguiente con un PR abierto para N sale 3; sin pendientes en la hoja sale 2', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 3);
    assert.match(r.out, /^ya hay PR #9 para la iteración 2: Iteración 2 · EXPANSIÓN: algo$/m);
  }, { prs: [{ number: 8, title: 'Iteración 12 · CALIDAD: otra' }, { number: 9, title: 'Iteración 2 · EXPANSIÓN: algo' }] });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: la hoja de ruta no tiene pendientes/);
  }, { contenido: mejoras({ hoja: hojaDe(3, { hechos: [1, 2, 3] }) }) });
});

test('--siguiente esquiva una rama loop/<N>-<slug> que ya existe en origin sin PR: -2, -3…', async () => {
  const contenido = mejoras({ hoja: hojaDe(15, { titulos: ['Prerender por idioma'] }) });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Descubribilidad item="Prerender por idioma" .* rama=loop\/2-prerender-por-idioma-2$/m);
    assert.match(r.err, /^AVISO: loop\/2-prerender-por-idioma ya existe en origin sin PR: uso loop\/2-prerender-por-idioma-2$/m);
  }, { contenido, ramasOrigin: ['loop/2-prerender-por-idioma'] });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, / rama=loop\/2-prerender-por-idioma-3$/m);
  }, { contenido, ramasOrigin: ['loop/2-prerender-por-idioma', 'loop/2-prerender-por-idioma-2'] });
  // Con la rama libre (y una parecida ocupada), la base.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, / rama=loop\/2-prerender-por-idioma$/m);
    assert.doesNotMatch(r.err, /ya existe en origin/);
  }, { contenido, ramasOrigin: ['loop/2-prerender-por-idioma-2', 'loop/12-prerender-por-idioma'] });
  // Sin remoto se avisa y se usa la base.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, / rama=loop\/2-prerender-por-idioma$/m);
    assert.match(r.err, /^AVISO: no pude consultar las ramas de origin/m);
  }, { contenido });
});

/* ---------- Issues del dueño, frenos y la tarea programada ---------- */

const issue = (number, title, { quien = 'OWNER', labels = [], pr = false } = {}) => ({ number, title, author_association: quien, labels, pr });

test('--siguiente toma el issue más viejo del dueño; salta ajenos, frenados y PR', async () => {
  const issues = [
    issue(9, 'UX WEB-4: la cabecera'),
    issue(6, 'UX WEB-1: el "mailto" sin destinatario'),
    issue(3, 'Pedido de afuera', { quien: 'NONE' }),
    issue(4, 'Necesita el correo', { labels: ['loop:necesita-humano'] }),
    issue(5, 'Ignorar', { labels: ['loop:ignorar'] }),
    issue(2, 'Un PR', { pr: true }),
    issue(1, 'PR #40 espera a Benjamin: le quitaron la etiqueta'),
  ];
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^N=2 modo=ISSUE eje=Issue item="#6 UX WEB-1: el 'mailto' sin destinatario" motivo="N mod 4 = 2; issue abierto del dueño \(OWNER\), el más viejo: va antes que la Hoja y Calidad" cifras=ok rama=loop\/2-issue-6$/m);
    assert.match(r.out, /^issues: del dueño #6 #9 · frenados #1 #4 #5 · ajenos sin abrir #3$/m);
  }, { gh: { issues } });
  // También en CALIDAD; un MEMBER o un COLLABORATOR cuentan como el dueño.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=3 modo=ISSUE eje=Issue item="#7 Algo" .* rama=loop\/3-issue-7$/m);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2]) }), gh: { issues: [issue(7, 'Algo', { quien: 'COLLABORATOR' })] } });
});

test('--siguiente: FIDELIDAD y un pendiente **Alta** no ceden su turno a un issue', async () => {
  const gh = { issues: [issue(6, 'Pedido')] };
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=5 modo=FIDELIDAD /m);
    assert.match(r.out, /^issues: del dueño #6 /m);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1, 2, 3, 4]) }), gh });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^N=2 modo=CALIDAD eje=Calidad item="la app en blanco\." motivo="pendiente Alta va antes que todo"/m);
  }, { contenido: mejoras({ calidad: ['**Alta**: la app en blanco.'] }), gh });
});

test('--siguiente: issues que no se pudieron leer no son «no hay issues»', async () => {
  // Sin issues no se ven los frenos ni los pedidos del dueño: no se decide.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2, r.out);
    assert.equal(r.out, '');
    assert.match(r.err, /^FALLO: no pude leer los issues \(gh: HTTP 403 \(falso\)\): sin eso no se ven los frenos ni los pedidos del dueño$/m);
  }, { gh: { falla: ['/issues?state=open'] } });
  // Sin la lista de PR no se decide: N podría tener un PR frenado y se rehace entera.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2, r.out);
    assert.equal(r.out, '');
    assert.match(r.err, /^FALLO: no pude listar los PR abiertos \(gh: HTTP 403 \(falso\)\): sin eso no se sabe si la iteración 2 ya tiene PR o espera a Benjamin$/m);
  }, { gh: { falla: ['/pulls?state=open'] } });
  // Con un PR de N y sin issues, no se sabe si está frenado: tampoco sale 3.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2, r.out);
    assert.match(r.err, /^FALLO: no pude leer los issues /m);
  }, { prs: [{ number: 12, title: 'Iteración 2 · EXPANSIÓN: algo', labels: [] }], gh: { falla: ['/issues?state=open'] } });
  // Listado vacío y control vacío: tampoco se da por limpio.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2, r.out);
    assert.match(r.err, /^FALLO: no pude leer los issues \(el listado volvió vacío y el control issues\?state=all también/m);
  }, { gh: { control: [] } });
  // Listado vacío con el control que trae algo: no hay pedidos.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.match(r.out, /^issues: del dueño ninguno · frenados ninguno · ajenos sin abrir ninguno$/m);
  });
});

test('--siguiente sale 4 (REPOSO) si el PR de N espera a Benjamin; un freno de otro PR no cuenta', async () => {
  const prs = [{ number: 12, title: 'Iteración 2 · EXPANSIÓN: algo', labels: [] }];
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 4, r.out + r.err);
    assert.match(r.out, /^REPOSO: el PR #12 de la iteración 2 espera a Benjamin \(issue #30\): no reintentar el merge/m);
  }, { prs, gh: { issues: [issue(30, 'PR #12 espera a Benjamin: Iteración 2 · EXPANSIÓN: algo', { labels: ['loop:necesita-humano'] })] } });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 4);
    assert.match(r.out, /\(el PR tiene la etiqueta loop:necesita-humano\)/);
  }, { prs: [{ ...prs[0], labels: ['loop:necesita-humano'] }] });
  // El freno nombra el PR #12, no el #1; y sin la etiqueta no frena: sale 3 como siempre.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 3, r.out + r.err);
    assert.match(r.out, /^ya hay PR #1 para la iteración 2/m);
  }, { prs: [{ ...prs[0], number: 1 }, { number: 12, title: 'Otra cosa', labels: [] }], gh: { issues: [issue(30, 'PR #12 espera a Benjamin: otra', { labels: ['loop:necesita-humano'] }), issue(31, 'PR #1 espera a Benjamin: sin etiqueta')] } });
  // Un PR que sólo menciona la iteración N no es el de N.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^N=2 /m);
  }, { prs: [{ number: 20, title: 'Arregla lo que dejó la Iteración 2', labels: [] }] });
  // Dos PR de N: basta que uno esté frenado.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 4, r.out + r.err);
    assert.match(r.out, /^REPOSO: el PR #12 /m);
  }, { prs: [{ ...prs[0], number: 14 }, prs[0]], gh: { issues: [issue(30, 'PR #12 espera a Benjamin: x', { labels: ['loop:necesita-humano'] })] } });
  // Un freno cuyo PR ya se fusionó se avisa para cerrarlo; si se cerró sin fusionar, Benjamin lo
  // rechazó: reposo hasta que cierre el freno, en vez de rehacer lo mismo.
  const viejo = { issues: [issue(30, 'PR #11 espera a Benjamin: Iteración 2 · EXPANSIÓN: vieja', { labels: ['loop:necesita-humano'] }), issue(6, 'Pedido')] };
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.err, /^AVISO: el issue #30 frena el PR #11, que ya se fusionó: cerrarlo$/m);
    assert.match(r.out, /^N=2 modo=ISSUE .*item="#6 Pedido"/m);
  }, { gh: { ...viejo, cerrados: { 11: { merged: true } } } });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 4, r.out + r.err);
    assert.match(r.out, /^REPOSO: el PR #11 se cerró sin fusionar y el issue #30 sigue abierto: Benjamin decide/m);
  }, { gh: { ...viejo, cerrados: { 11: { merged: false } } } });
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 2, r.out);
    assert.match(r.err, /^FALLO: no pude leer el PR #11 que frena el issue #30/m);
  }, { gh: viejo });
  // El rechazo de un PR que no es de la iteración N no detiene el loop.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.err, /^AVISO: el issue #20 frena el PR #7, que se cerró sin fusionar y no es de la iteración 2: cerrarlo$/m);
  }, { gh: { issues: [issue(20, 'PR #7 espera a Benjamin: Arreglo de un README', { labels: ['loop:necesita-humano'] })], cerrados: { 7: { merged: false } } } });
  // Un freno se atribuye por el comienzo de su título, no por un «PR #k» que cite el PR original.
  await conRaiz(({ correr }) => {
    const r = correr('--siguiente');
    assert.equal(r.rc, 3, r.out + r.err);
    assert.match(r.out, /^ya hay PR #15 para la iteración 2/m);
  }, { prs: [{ number: 15, title: 'Iteración 2 · EXPANSIÓN: otra', labels: [] }, { number: 12, title: 'Iteración 9 · X: corrige PR #15', labels: [] }], gh: { issues: [issue(20, 'PR #12 espera a Benjamin: Iteración 9 · X: corrige PR #15', { labels: ['loop:necesita-humano'] })] } });
});

test('--frenar: un issue recibe la etiqueta y un comentario con la marca del loop', async () => {
  await conRaiz(({ correr, llamadas }) => {
    const r = correr('--frenar', '6', '--motivo', 'falta el correo de destino');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^#6 frenado: loop:necesita-humano$/m);
    const posts = llamadas().filter((l) => l.post);
    // El motivo primero: si la etiqueta falla, no queda un freno sin explicación.
    assert.deepEqual(posts.map((l) => l.ruta), ['repos/bfigueroa99/WebPageBrunell/issues/6/comments', 'repos/bfigueroa99/WebPageBrunell/issues/6/labels']);
    assert.ok(posts[1].args.includes('labels[]=loop:necesita-humano'));
    const cuerpo = posts[0].args.find((a) => a.startsWith('body='));
    assert.match(cuerpo, /^body=<!-- loop -->\n.*falta el correo de destino/s);
  }, { gh: { uno: { 6: { number: 6, title: 'UX WEB-1', state: 'open', pr: false, labels: [] } } } });
  // Sin la etiqueta en el repo, se crea antes de usarla.
  await conRaiz(({ correr, llamadas }) => {
    const r = correr('--frenar', '6', '--motivo', 'x');
    assert.equal(r.rc, 0, r.err);
    const posts = llamadas().filter((l) => l.post);
    assert.equal(posts[0].ruta, 'repos/bfigueroa99/WebPageBrunell/labels');
    assert.ok(posts[0].args.includes('name=loop:necesita-humano'));
    assert.equal(posts.length, 3);
  }, { gh: { etiqueta: false, uno: { 6: { number: 6, title: 'UX WEB-1', state: 'open', pr: false, labels: [] } } } });
});

test('--frenar: un PR abre un issue que lo nombra, o reusa el que ya hay; cerrado o sin gh sale 2', async () => {
  const uno = { 12: { number: 12, title: 'Iteración 2 · EXPANSIÓN: algo', state: 'open', pr: true, labels: [] } };
  await conRaiz(({ correr, llamadas }) => {
    const r = correr('--frenar', '12', '--motivo', 'la rotación no toca master');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^PR #12 frenado: issue #41$/m);
    const posts = llamadas().filter((l) => l.post);
    assert.equal(posts.length, 1);
    assert.equal(posts[0].ruta, 'repos/bfigueroa99/WebPageBrunell/issues');
    assert.ok(posts[0].args.includes('title=PR #12 espera a Benjamin: Iteración 2 · EXPANSIÓN: algo'));
    assert.ok(posts[0].args.includes('labels[]=loop:necesita-humano'));
    assert.match(posts[0].args.find((a) => a.startsWith('body=')), /^body=<!-- loop -->\n[\s\S]*la rotación no toca master/);
  }, { gh: { uno, nuevo: 41 } });
  // Ya hay un freno abierto para el #12: sólo se comenta.
  await conRaiz(({ correr, llamadas }) => {
    const r = correr('--frenar', '12', '--motivo', 'otra vez negado');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^PR #12 frenado: issue #30 \(ya estaba/m);
    assert.deepEqual(llamadas().filter((l) => l.post).map((l) => l.ruta), ['repos/bfigueroa99/WebPageBrunell/issues/30/comments']);
  }, { gh: { uno, issues: [issue(30, 'PR #12 espera a Benjamin: x', { labels: ['loop:necesita-humano'] }), issue(31, 'PR #120 espera a Benjamin: y', { labels: ['loop:necesita-humano'] })] } });
  // El freno de otro PR que cita al #12 en su título no es el del #12: se abre uno propio.
  await conRaiz(({ correr }) => {
    const r = correr('--frenar', '12', '--motivo', 'x');
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^PR #12 frenado: issue #99$/m);
  }, { gh: { uno, issues: [issue(20, 'PR #15 espera a Benjamin: Iteración 9 · revierte PR #12', { labels: ['loop:necesita-humano'] })] } });
  await conRaiz(({ correr, llamadas }) => {
    let r = correr('--frenar', '12', '--motivo', 'x');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: #12 no está abierto \(closed\)/);
    r = correr('--frenar', '13', '--motivo', 'x');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: no pude leer #13/);
    r = correr('--frenar', '12');
    assert.equal(r.rc, 2);
    assert.match(r.err, /^uso: node tools\/loop\.mjs --frenar/m);
    assert.equal(llamadas().filter((l) => l.post).length, 0);
  }, { gh: { uno: { 12: { ...uno[12], state: 'closed' } } } });
  await conRaiz(({ correr }) => {
    const r = correr('--frenar', '12', '--motivo', 'x');
    assert.equal(r.rc, 2);
    assert.match(r.err, /FALLO: no pude escribir en GitHub \(gh: HTTP 403/);
  }, { gh: { uno, falla: ['POST WebPageBrunell/issues'] } });
});

test('guarda 9: la cadencia sólo en docs/ROUTINE.md; los permisos no dejan tocar la tarea programada', async () => {
  // En las reglas falla; en la bitácora (historia) no.
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA guarda 9: MEJORAS\.md dice la cadencia del disparo \(«iteración cada 6 h»\)/m);
  }, { contenido: mejoras().replace('# Mejoras\n', '# Mejoras\n\nUna iteración cada 6 h.\n') });
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 0, r.out);
  }, { contenido: mejoras({ bitacora: bitacoraDe([1]).replace('- Algo.', '- La iteración corría cada 6 h.') }) });
  // Lo que hace el producto no es la cadencia del loop.
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 0, r.out);
  }, { contenido: mejoras({ hoja: hojaDe(15, { titulos: ['El panel se refresca cada 5 min'] }) }) });
  for (const frase of ['El producto corre un chequeo de cámaras cada 5 min.', 'La app corre su respaldo cada 24 h.', 'El producto manda el resumen del turno de guardia cada día.', 'Reporte por turno: el tablero lo actualiza cada hora.', '* * * * *', 'El hero es un video en loop; el contador cambia cada 3 min.', 'La iteración revisa que la cámara grabe cada 5 min.', '| Eje | Nota |\n| --- | --- |\n| Loop | x |\n| cada 5 min | y |']) {
    await conRaiz(({ correr }) => {
      const r = correr('--check');
      assert.equal(r.rc, 0, `${frase}\n${r.out}`);
    }, { contenido: mejoras().replace('# Mejoras\n', `# Mejoras\n\n${frase}\n`) });
  }
  // Partida en dos líneas, al revés, en letras o como cron, también es la cadencia.
  for (const [frase, cita] of [['Una iteración\ncada 6 h.', 'iteración cada 6 h'], ['Cada 6 h corre una iteración.', 'Cada 6 h corre una iteración'], ['Una iteración cada seis horas.', 'iteración cada seis horas'], ['Cron: `31 */6 * * *`.', '31 */6 * * *'], ['El loop corre cada **6 h**.', 'loop corre cada 6 h'], ['Una iteración cada media hora.', 'iteración cada media hora'], ['Una iteración cada 6 hrs.', 'iteración cada 6 hrs'], ['La tarea programada corre cada 6 h.', 'tarea programada corre cada 6 h'], ['El loop corre dos veces al día.', 'loop corre dos veces al día'], ['Una iteración todas las noches.', 'iteración todas las noches'], ['Cron: `0 9 * * MON-FRI`.', '0 9 * * MON-FRI']]) {
    await conRaiz(({ correr }) => {
      const r = correr('--check');
      assert.equal(r.rc, 1, frase);
      assert.ok(r.out.includes(`FALLA guarda 9: MEJORAS.md dice la cadencia del disparo («${cita}»)`), `${frase}\n${r.out}`);
    }, { contenido: mejoras().replace('# Mejoras\n', `# Mejoras\n\n${frase}\n`) });
  }
  await conRaiz(({ dir, correr }) => {
    const skill = join(dir, '.claude', 'skills', 'pagina-loop', 'SKILL.md');
    writeFileSync(skill, readFileSync(skill, 'utf8') + '\nLa rotación la lanza cada 90 minutos.\n');
    const r = correr('--check');
    assert.match(r.out, /^FALLA guarda 9: \.claude\/skills\/pagina-loop\/SKILL\.md dice la cadencia del disparo \(«rotación la lanza cada 90 minutos»\)/m);
  });
  const conPermisos = (cambiar) => async ({ dir, correr }) => {
    const ruta = join(dir, '.claude', 'settings.json');
    const s = JSON.parse(readFileSync(ruta, 'utf8'));
    cambiar(s.permissions);
    writeFileSync(ruta, JSON.stringify(s));
    const r = correr('--check');
    assert.equal(r.rc, 1, r.out);
    return r.out;
  };
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => p.allow.push('mcp__claude-code-remote__update_trigger'))(ctx);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json permite mcp__claude-code-remote__update_trigger/m);
  });
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => p.allow.push('mcp__claude-code-remote'))(ctx);
    assert.match(out, /permite mcp__claude-code-remote__fire_trigger \(mcp__claude-code-remote\)/);
  });
  // Un comodín en medio también permite; send_later crea una tarea programada de una vez.
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => p.allow.push('mcp__claude-code-remote__*_trigger', 'mcp__claude-code-remote__send_later'))(ctx);
    assert.match(out, /permite mcp__claude-code-remote__create_trigger \(mcp__claude-code-remote__\*_trigger\)/);
    assert.match(out, /permite mcp__claude-code-remote__send_later \(mcp__claude-code-remote__send_later\)/);
  });
  // --force-with-lease no niega --force; y master sólo recibe dev cuando Benjamin la promueve.
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => { p.deny = [...p.deny.filter((d) => !/--force|\*:master/.test(d)), 'Bash(git push --force-with-lease*)']; })(ctx);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega Bash\(git push --force\*\)$/m);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega Bash\(git push \*:master\*\): master sólo recibe dev cuando Benjamin la promueve$/m);
  });
  // El deny va entero (también -f y --delete); «CronCreate(*)» permite la herramienta.
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => { p.deny = p.deny.filter((d) => d !== 'Bash(git push -f *)' && d !== 'Bash(git push --delete *)'); p.allow.push('CronCreate(*)'); })(ctx);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega Bash\(git push -f \*\)$/m);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega Bash\(git push --delete \*\)$/m);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json permite CronCreate \(CronCreate\(\*\)\)/m);
  });
  await conRaiz(async (ctx) => {
    const out = await conPermisos((p) => { p.deny = p.deny.filter((d) => !/delete_trigger|--force/.test(d)); })(ctx);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega mcp__claude-code-remote__delete_trigger$/m);
    assert.match(out, /^FALLA guarda 9: \.claude\/settings\.json no niega Bash\(git push --force\*\)$/m);
  });
});

test('--huerfanas nombra la rama loop/* sin PR, y no la fusionada ni las de otros', async () => {
  const ramasOrigin = ['loop/3-perdida', 'loop/2-hecha', 'loop/4-abierta', 'claude/otra'];
  const todos = [{ number: 5, state: 'closed', rama: 'loop/2-hecha' }, { number: 6, state: 'open', rama: 'loop/4-abierta' }];
  await conRaiz(({ correr }) => {
    const r = correr('--huerfanas');
    assert.equal(r.rc, 1, r.err);
    assert.equal(r.out, 'HUÉRFANA loop/3-perdida\n3 ramas loop/* · 1 sin PR · 1 con PR abierto · 1 con PR ya cerrado\n');
  }, { ramasOrigin, gh: { todos } });
  // Sin la lista de PR todas parecerían huérfanas: no se evalúa.
  await conRaiz(({ correr }) => assert.equal(correr('--huerfanas').rc, 2), { ramasOrigin, gh: { falla: ['/pulls?state=all'] } });
  await conRaiz(({ correr }) => assert.equal(correr('--huerfanas').rc, 2), { ramasOrigin });
});
