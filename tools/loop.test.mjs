/* Pruebas de tools/loop.mjs: un MEJORAS.md armado a medida por caso, una copia del repo como
   raíz (para producto --check y docs/ROUTINE.md), un `gh` falso en el PATH para no salir a
   internet y, cuando hace falta, un origin de mentira (repo bare) con ramas loop/* ya empujadas.
   `node --test tools/*.test.mjs` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const herramienta = join(raiz, 'tools', 'loop.mjs');
const EJES = ['Fidelidad', 'Descubribilidad', 'Contenido', 'Conversión', 'Accesibilidad', 'Rendimiento y privacidad', 'Idiomas'];
const MODO = { 1: 'FIDELIDAD', 2: 'EXPANSIÓN', 3: 'CALIDAD', 0: 'EXPANSIÓN' };
const envGit = { ...process.env, GIT_AUTHOR_NAME: 'prueba', GIT_AUTHOR_EMAIL: 'prueba@localhost', GIT_COMMITTER_NAME: 'prueba', GIT_COMMITTER_EMAIL: 'prueba@localhost' };

/** Hoja de ruta de `n` ítems alternando ejes; `hechos` = números ya tachados; `titulos` manda sobre «Ítem k». */
function hojaDe(n, { hechos = [], ejes = ['Descubribilidad', 'Contenido', 'Conversión'], sinPr = [], titulos = [] } = {}) {
  return Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    const eje = ejes[i % ejes.length];
    const titulo = titulos[i] || `Ítem ${k}`;
    if (hechos.includes(k)) return `${k}. ~~**${titulo}**~~${sinPr.includes(k) ? '' : ` hecho en #${k}`} · ${eje}.`;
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

/** Raíz de prueba: copia del repo (sin .git) con un MEJORAS.md, un ROUTINE.md válido, un
    producto.json recién medido y un `gh` falso que lista `prs`. Con `ramasOrigin`, además la
    raíz es un repo git cuyo origin (bare) ya tiene esas ramas. */
async function conRaiz(fn, { contenido = mejoras(), prs = [], routine = routineValida, ramasOrigin = [] } = {}) {
  const base = mkdtempSync(join(os.tmpdir(), 'loop-test-'));
  try {
    const dir = join(base, 'repo');
    mkdirSync(dir);
    for (const f of ['index.html', 'assets', 'tools', 'docs', 'CLAUDE.md', '.claude']) cpSync(join(raiz, f), join(dir, f), { recursive: true });
    // Los fragmentos reales de la bitácora no entran: cada caso arma la suya.
    rmSync(join(dir, 'docs', 'bitacora'), { recursive: true, force: true });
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
    writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncat <<'EOF'\n${prs.map((p) => JSON.stringify(p)).join('\n')}\nEOF\n`, { mode: 0o755 });
    const correr = (...a) => {
      const r = spawnSync(process.execPath, [herramienta, ...a, '--raiz', dir, '--sin-git'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
      return { rc: r.status, out: r.stdout, err: r.stderr };
    };
    await fn({ dir, correr });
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
    assert.match(r.out, /FALLA guarda 2: la hoja de ruta tiene 5 pendientes \(mínimo 8\)/);
  }, { contenido: mejoras({ hoja: hojaDe(5) }) });
});

test('guarda 3: ítem tachado sin «hecho en #n»', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 3: ítem 2 «Ítem 2» tachado sin «hecho en #n»/);
  }, { contenido: mejoras({ hoja: hojaDe(12, { hechos: [1, 2], sinPr: [2] }) }) });
});

test('guarda 4: bitácora 1,3 → avisa el hueco de la 2 (corrida en curso) sin fallar; repetida sí falla', async () => {
  await conRaiz(({ correr }) => {
    const r = correr('--check');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.err, /AVISO: guarda 4: falta\(n\) la\(s\) iteración\(es\) 2 en la bitácora/);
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
    assert.doesNotMatch(r.out, /origin\/master/);
  }, { routine: conPrompt('Corré `tools/nada.mjs` y `tools/loop.mjs` desde `origin/master`; el checkout está en /home/user/Brunell_Node.') });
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

/* ---------- Iteraciones simultáneas: reclamos contra un remoto de mentira ---------- */

/** Raíz de prueba hecha repo git, con todo commiteado en master y un origin bare local con ese
    master ya traído. Nunca toca el origin real: LOOP_REMOTO apunta a `falso`. `correr` es
    síncrono; `lanzar` arranca el proceso y devuelve una promesa (para correr varios a la vez). */
async function conRemoto(fn, { contenido = mejoras(), prs = [], fragmentos = {} } = {}) {
  await conRaiz(async ({ dir }) => {
    const base = dirname(dir);
    const bare = join(base, 'falso.git');
    const g = (...a) => {
      const r = spawnSync('git', a, { encoding: 'utf8', env: envGit });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout;
    };
    for (const [n, texto] of Object.entries(fragmentos)) {
      mkdirSync(join(dir, 'docs', 'bitacora'), { recursive: true });
      writeFileSync(join(dir, 'docs', 'bitacora', `${n}.md`), texto);
    }
    g('init', '-q', '--bare', bare);
    g('-C', dir, 'init', '-q', '-b', 'master');
    g('-C', dir, 'add', '-A');
    g('-C', dir, 'commit', '-q', '-m', 'base');
    g('-C', dir, 'remote', 'add', 'falso', bare);
    g('-C', dir, 'push', '-q', 'falso', 'master');
    g('-C', dir, 'fetch', '-q', 'falso');
    const bin = join(base, 'bin');
    writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncat <<'EOF2'\n${prs.map((p) => JSON.stringify(p)).join('\n')}\nEOF2\n`, { mode: 0o755 });
    const env = (extra) => ({ ...process.env, PATH: `${bin}:${process.env.PATH}`, LOOP_REMOTO: 'falso', ...extra });
    const correr = (a, extra = {}) => {
      const r = spawnSync(process.execPath, [herramienta, ...a, '--raiz', dir], { encoding: 'utf8', env: env(extra) });
      return { rc: r.status, out: r.stdout, err: r.stderr };
    };
    const lanzar = (a, extra = {}) => new Promise((ok) => {
      const p = spawn(process.execPath, [herramienta, ...a, '--raiz', dir], { env: env(extra) });
      let out = '', err = '';
      p.stdout.on('data', (d) => { out += d; });
      p.stderr.on('data', (d) => { err += d; });
      p.on('close', (rc) => ok({ rc, out, err }));
    });
    const reclamoA_mano = (clave, campos) => {
      const arbol = spawnSync('git', ['-C', dir, 'hash-object', '-t', 'tree', '-w', '--stdin'], { input: '', encoding: 'utf8' }).stdout.trim();
      const msg = ['reclamo del loop', `clave=${clave}`, ...Object.entries(campos).map(([k, v]) => `${k}=${v}`)].join('\n');
      const c = g('-C', dir, 'commit-tree', arbol, '-m', msg).trim();
      g('-C', dir, 'push', '-q', 'falso', `${c}:refs/loop-claims/${clave}`);
    };
    const historia = (clave) => g('--git-dir', bare, 'log', '--format=%s', `refs/loop-claims/${clave}`).trim().split('\n').length;
    await fn({ dir, bare, correr, lanzar, reclamoA_mano, historia });
  }, { contenido, prs });
}

const campo = (out, k) => (new RegExp(`\\b${k}=("[^"]*"|\\S+)`).exec(out) || [])[1];

test('--siguiente --reclamar: tres corridas a la vez sacan N, ítem y rama distintos; la cuarta topa con LOOP_MAX_PARALELO', async () => {
  await conRemoto(async ({ correr, lanzar }) => {
    const rs = await Promise.all([1, 2, 3].map(() => lanzar(['--siguiente', '--reclamar'])));
    for (const r of rs) assert.equal(r.rc, 0, r.out + r.err);
    const ns = rs.map((r) => +campo(r.out, 'N')).sort();
    assert.deepEqual(ns, [2, 3, 4]);
    assert.equal(new Set(rs.map((r) => campo(r.out, 'item'))).size, 3, rs.map((r) => r.out).join(''));
    assert.equal(new Set(rs.map((r) => campo(r.out, 'rama'))).size, 3);
    assert.equal(new Set(rs.map((r) => campo(r.out, 'corrida'))).size, 3);
    // N=2 y N=4 son EXPANSIÓN: la 4 no repite el ítem ni el eje de la 2, que está en curso.
    const n2 = rs.find((r) => campo(r.out, 'N') === '2'), n4 = rs.find((r) => campo(r.out, 'N') === '4');
    assert.match(n2.out, /modo=EXPANSION eje=Descubribilidad item="Ítem 1"/);
    assert.match(n4.out, /modo=EXPANSION eje=Contenido item="Ítem 2"/);
    const cuarta = correr(['--siguiente', '--reclamar']);
    assert.equal(cuarta.rc, 4, cuarta.out + cuarta.err);
    assert.match(cuarta.out, /^tope de corridas simultáneas: 3 vigentes \(LOOP_MAX_PARALELO=3\)/m);
    const con4 = correr(['--siguiente', '--reclamar'], { LOOP_MAX_PARALELO: '4' });
    assert.equal(con4.rc, 0, con4.err);
    assert.match(con4.out, /^N=5 modo=FIDELIDAD /m);
    const lista = correr(['--reclamos']);
    assert.equal(lista.rc, 0);
    assert.equal((lista.out.match(/ · vigente · /g) || []).length, 4, lista.out);
  });
});

test('--siguiente sin --reclamar lee los reclamos vigentes y no repite su N ni su ítem', async () => {
  await conRemoto(async ({ correr }) => {
    const a = correr(['--siguiente', '--reclamar']);
    assert.match(a.out, /^N=2 modo=EXPANSION eje=Descubribilidad item="Ítem 1"/m);
    const b = correr(['--siguiente']);
    assert.equal(b.rc, 0, b.err);
    assert.match(b.out, /^N=3 modo=CALIDAD /m);
    assert.doesNotMatch(b.out, /corrida=/);
  });
});

test('un reclamo vencido deja su N libre y se retoma con un hijo de la punta (sin borrar ni forzar)', async () => {
  await conRemoto(async ({ correr, reclamoA_mano, historia }) => {
    reclamoA_mano('iter/2', { n: 2, modo: 'EXPANSION', eje: 'Descubribilidad', item: 'Ítem 1', corrida: 'muerta', vence: '2026-01-01T00:00:00Z', estado: 'activo' });
    reclamoA_mano('iter/3', { n: 3, modo: 'CALIDAD', eje: 'Calidad', item: 'Pendiente uno.', corrida: 'viva', vence: '2999-01-01T00:00:00Z', estado: 'activo' });
    const r = correr(['--siguiente', '--reclamar']);
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Descubribilidad item="Ítem 1"/m);
    assert.equal(historia('iter/2'), 2);
    const s = correr(['--siguiente', '--reclamar']);
    assert.match(s.out, /^N=4 modo=EXPANSION eje=Contenido item="Ítem 2"/m, s.out + s.err);
  }, { contenido: mejoras() });
});

test('un ítem en curso en otra corrida no se repite: CALIDAD salta al siguiente pendiente; un Alta ya tomado no se repite', async () => {
  await conRemoto(async ({ correr, reclamoA_mano }) => {
    reclamoA_mano('iter/3', { n: 3, modo: 'CALIDAD', eje: 'Calidad', item: 'la app en blanco.', corrida: 'otra', vence: '2999-01-01T00:00:00Z', estado: 'activo' });
    const r = correr(['--siguiente', '--reclamar']);
    assert.match(r.out, /^N=2 modo=EXPANSION eje=Descubribilidad item="Ítem 1"/m, r.out + r.err);
  }, { contenido: mejoras({ calidad: ['Pendiente uno.', '**Alta**: la app en blanco.'] }) });
  await conRemoto(async ({ correr, reclamoA_mano }) => {
    reclamoA_mano('iter/2', { n: 2, modo: 'CALIDAD', eje: 'Calidad', item: 'Pendiente uno.', corrida: 'otra', vence: '2999-01-01T00:00:00Z', estado: 'activo' });
    const r = correr(['--siguiente', '--reclamar']);
    assert.match(r.out, /^N=3 modo=CALIDAD eje=Calidad item="Pendiente dos\." motivo="N mod 4 = 3; primer pendiente de Calidad libre/m, r.out + r.err);
  }, { contenido: mejoras() });
});

test('--candado: de tres corridas a la vez gana una; las otras salen 4 hasta que la dueña suelta', async () => {
  await conRemoto(async ({ correr, lanzar, historia }) => {
    const rs = await Promise.all(['ana', 'beto', 'caro'].map((c) => lanzar(['--candado', 'fusion', '--corrida', c])));
    assert.deepEqual(rs.map((r) => r.rc).sort(), [0, 4, 4], rs.map((r) => r.out + r.err).join('\n'));
    const duena = rs.find((r) => r.rc === 0).out.match(/corrida=(\w+)/)[1];
    const otra = ['ana', 'beto', 'caro'].find((c) => c !== duena);
    assert.equal(correr(['--candado', 'fusion', '--corrida', duena]).rc, 0, 'la dueña lo vuelve a tomar (renueva)');
    let r = correr(['--candado', 'fusion', '--corrida', otra]);
    assert.equal(r.rc, 4);
    assert.match(r.out, new RegExp(`^ocupado: fusion lo tiene la corrida ${duena} hasta `, 'm'));
    r = correr(['--soltar', '--corrida', duena]);
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^soltado: fusion$/m);
    r = correr(['--candado', 'fusion', '--corrida', otra]);
    assert.equal(r.rc, 0, r.out + r.err);
    assert.ok(historia('fusion') >= 3, 'cada cambio es un commit hijo, nunca un borrado');
  });
});

test('--soltar libera la iteración: su N queda libre si no se fusionó; --renovar corre el vencimiento', async () => {
  await conRemoto(async ({ correr }) => {
    const a = correr(['--siguiente', '--reclamar']);
    const corrida = campo(a.out, 'corrida');
    const r = correr(['--renovar', '--corrida', corrida]);
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^renovado: iter\/2 vence=/m);
    assert.match(correr(['--soltar', '--corrida', corrida]).out, /^soltado: iter\/2$/m);
    const b = correr(['--siguiente', '--reclamar']);
    assert.match(b.out, /^N=2 /m, 'descartada sin fusionar: el 2 vuelve a estar libre');
    assert.match(correr(['--reclamos']).out, /^iter\/2 · vigente · /m);
  });
});

test('la bitácora en fragmentos: docs/bitacora/<N>.md cuenta para N (de master y local) y la guarda 4 vigila su nombre', async () => {
  const frag = (n) => bitacoraDe([n]);
  await conRemoto(async ({ correr }) => {
    const r = correr(['--siguiente']);
    assert.equal(r.rc, 0, r.err);
    assert.match(r.out, /^N=4 modo=EXPANSION /m, 'lee docs/bitacora/ de falso/master');
  }, { fragmentos: { 2: frag(2), 3: frag(3) } });
  await conRaiz(({ dir, correr }) => {
    mkdirSync(join(dir, 'docs', 'bitacora'), { recursive: true });
    writeFileSync(join(dir, 'docs', 'bitacora', '2.md'), frag(2));
    let r = correr('--check');
    assert.equal(r.rc, 0, r.out + r.err);
    assert.match(r.out, /^OK · 2 iteración\(es\) en la bitácora/m);
    writeFileSync(join(dir, 'docs', 'bitacora', '3.md'), frag(4));
    writeFileSync(join(dir, 'docs', 'bitacora', 'nota.md'), frag(5));
    r = correr('--check');
    assert.equal(r.rc, 1);
    assert.match(r.out, /FALLA guarda 4: docs\/bitacora\/3\.md: dice «Iteración 4» y el archivo es de la 3/);
    assert.match(r.out, /FALLA guarda 4: docs\/bitacora\/nota\.md: el nombre tiene que ser <N>\.md/);
  });
  await conRaiz(({ dir, correr }) => {
    mkdirSync(join(dir, 'docs', 'bitacora'), { recursive: true });
    writeFileSync(join(dir, 'docs', 'bitacora', '2.md'), bitacoraDe([2], { pendientePr: [2] }));
    assert.match(correr('--check').out, /FALLA guarda 5: la iteración 2 no tiene «PR: #n»/);
    assert.equal(correr('--check', '--en-curso').rc, 0);
  });
});
