/* Pruebas de tools/check.mjs: cada caso rompe una copia del sitio y espera la FALLA que
   corresponde. `node --test tools/` las corre. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const herramienta = join(raiz, 'tools', 'check.mjs');

/** Copia del sitio (index.html + assets) en un temporal; `fn` recibe la ruta y la limpia al final. */
async function conCopia(fn) {
  const dir = mkdtempSync(join(os.tmpdir(), 'check-'));
  try {
    for (const f of ['index.html', 'en', 'assets']) cpSync(join(raiz, f), join(dir, f), { recursive: true });
    await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const correr = (dir) => {
  const r = spawnSync(process.execPath, [herramienta, '--raiz', dir], { encoding: 'utf8' });
  return { rc: r.status, out: r.stdout + r.stderr };
};
const editar = (ruta, de, a) => {
  const s = readFileSync(ruta, 'utf8');
  assert.ok(s.includes(de), `la copia no contiene «${de}»`);
  writeFileSync(ruta, s.replace(de, a));
};

test('el sitio real pasa sin ningún host externo', async () => {
  await conCopia((dir) => {
    const { rc, out } = correr(dir);
    assert.equal(rc, 0, out);
    assert.match(out, /^OK · 2 html · \d+ claves usadas \+ \d+ por JS · en: \d+ · 0 huérfanas · 0 anclas rotas · 0 ids duplicados · hosts externos: 0$/m);
    assert.doesNotMatch(out, /^FALLA/m);
  });
});

test('una clave renombrada en en: sin texto en el HTML y huérfana en i18n.js', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'assets/js/i18n.js'), "'nav.faq'", "'nav.faqx'");
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA index\.html:\d+ clave nav\.faq sin texto en en/);
    assert.match(out, /FALLA assets\/js\/i18n\.js:\d+ clave en huérfana nav\.faqx/);
  });
});

test('id duplicado, img sin alt y ruta local inexistente', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'index.html'), '<main id="contenido">', '<main id="contenido"><img src="assets/nada.svg"><p id="contenido"></p>');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA index\.html:\d+ id="contenido" duplicado/);
    assert.match(out, /FALLA index\.html:\d+ <img> sin alt/);
    assert.match(out, /FALLA index\.html:\d+ src="assets\/nada\.svg" no existe/);
  });
});

test('ancla sin destino', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'index.html'), 'id="roadmap"', 'id="roadmapx"');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA index\.html:\d+ href="#roadmap" sin id="roadmap"/);
    assert.match(out, /^2 falla\(s\)\.$/m);   // el enlace del menú y el del pie
  });
});

test('el inicio de 404.html sirve sin JavaScript en una ruta profunda', async () => {
  await conCopia((dir) => {
    cpSync(join(raiz, '404.html'), join(dir, '404.html'));
    assert.equal(correr(dir).rc, 0);
    editar(join(dir, '404.html'), 'href="/WebPageBrunell/" data-inicio', 'href="./" data-inicio');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA 404\.html:\d+ el enlace al inicio es "\.\/" y sin JavaScript tiene que ser "\/WebPageBrunell\/"/);
  });
});

test('una animación en bucle que no obedece a la pausa', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'assets/css/styles.css'), 'marquee 48s linear infinite var(--mov)', 'marquee 48s linear infinite');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA assets\/css\/styles\.css:\d+ animación en bucle sin var\(--mov\)/);
  });
});

test('un script de CDN es un host externo no permitido', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'index.html'), '</head>', '<script src="https://cdn.example.com/x.js"></script></head>');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA index\.html:\d+ host externo cdn\.example\.com en <script src>/);
  });
});

test('un <br> de más en en y un valor vacío', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'assets/js/i18n.js'), "'nav.how': 'How it works'", "'nav.how': 'How<br>it works'");
    editar(join(dir, 'assets/js/i18n.js'), "'nav.privacy': 'Privacy'", "'nav.privacy': ''");
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA index\.html:\d+ clave nav\.how: 0 <br> en es y 1 en en/);
    assert.match(out, /FALLA index\.html:\d+ clave nav\.privacy: el valor en en está vacío/);
  });
});

test('un host externo en url() del CSS', async () => {
  await conCopia((dir) => {
    writeFileSync(join(dir, 'assets/css/styles.css'), readFileSync(join(dir, 'assets/css/styles.css'), 'utf8') + '\n.x{background:url(https://cdn.example.com/f.png)}\n');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA assets\/css\/styles\.css:\d+ host externo cdn\.example\.com en url\(\)/);
  });
});

test('i18n.js que no evalúa es no evaluable (2)', async () => {
  await conCopia((dir) => {
    writeFileSync(join(dir, 'assets/js/i18n.js'), 'window.BrunellI18n = { en: (function () { throw new Error("roto"); })() };\n');
    const { rc, out } = correr(dir);
    assert.equal(rc, 2);
    assert.match(out, /FALLA assets\/js\/i18n\.js no evalúa: roto/);
  });
});

test('un JS con error de sintaxis falla antes de todo', async () => {
  await conCopia((dir) => {
    writeFileSync(join(dir, 'assets/js/main.js'), 'function (\n');
    const { rc, out } = correr(dir);
    assert.equal(rc, 1);
    assert.match(out, /FALLA assets\/js\/main\.js no pasa node --check/);
  });
});

test('JSON-LD: falta, no es JSON, sin @type o con precio', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    const bloque = /<script type="application\/ld\+json">[\s\S]*?<\/script>/;
    assert.match(original, bloque);

    writeFileSync(ruta, original.replace(bloque, ''));
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:1 sin <script type="application\/ld\+json">/m);

    writeFileSync(ruta, original.replace(bloque, '<script type="application/ld+json">{"@context": "https://schema.org",}</script>'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD que no es JSON/m);

    writeFileSync(ruta, original.replace(bloque, '<script type="application/ld+json">{"@context": "https://schema.org", "name": "Brunell"}</script>'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD sin "@type"/m);

    writeFileSync(ruta, original.replace(bloque, '<script type="application/ld+json">{"@context": "https://schema.org", "@type": "SoftwareApplication", "offers": {"@type": "Offer", "price": "0"}}</script>'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD con offers, price: el producto no publica precios ni reseñas/m);

    // La ficha y las metas dicen lo mismo: dirección, imagen y descripción.
    writeFileSync(ruta, original.replace('<meta name="description" content="Brunell', '<meta name="description" content="Hoy Brunell').replace(/ +"url": .*\n/, ''));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD: "description" distinto de <meta description>/m);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD: "url" distinto de <meta og:url> \(falta\)/m);
  });
});

test('Open Graph: falta la imagen, ruta relativa, otra medida o un archivo que no está', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    const url = 'https://bfigueroa99.github.io/WebPageBrunell/assets/og.jpg';
    assert.ok(original.includes(`<meta name="twitter:image" content="${url}">`));

    writeFileSync(ruta, original.replace(`<meta name="twitter:image" content="${url}">`, ''));
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:1 Open Graph incompleto: falta twitter:image/m);

    writeFileSync(ruta, original.replaceAll(url, 'assets/og.jpg'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ og:image="assets\/og\.jpg" no cuelga de og:url/m);

    writeFileSync(ruta, original.replace(`<meta name="twitter:image" content="${url}">`, `<meta name="twitter:image" content="${url}?v=2">`));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ twitter:image distinta de og:image/m);

    writeFileSync(ruta, original.replace('<meta property="og:image:width" content="1200">', '<meta property="og:image:width" content="1201">'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ og:image:width\/height deben ser 1200\/630/m);

    writeFileSync(ruta, original.replace('<meta property="og:image:width" content="1200">', '<meta property="og:image:width" content="1200">\n  <meta property="og:image:width" content="1200">'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ <meta property="og:image:width"> repetida/m);

    // Con ?v=2 la imagen se busca sin la consulta: pasa.
    writeFileSync(ruta, original.replaceAll(url, `${url}?v=2`));
    r = correr(dir);
    assert.equal(r.rc, 0, r.out);

    writeFileSync(ruta, original);
    const jpg = readFileSync(join(dir, 'assets', 'og.jpg'));
    writeFileSync(join(dir, 'assets', 'og.jpg'), Buffer.concat([jpg, Buffer.alloc(300 * 1024)]));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ assets\/og\.jpg pesa \d+ KB \(máximo 300\)/m);

    // Un PNG de 1×1 con nombre .jpg: otra medida y otro tipo.
    writeFileSync(join(dir, 'assets', 'og.jpg'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ assets\/og\.jpg mide 1×1, no 1200×630/m);
    assert.match(r.out, /^FALLA index\.html:\d+ assets\/og\.jpg es PNG con extensión \.jpg/m);

    rmSync(join(dir, 'assets', 'og.jpg'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ og:image apunta a assets\/og\.jpg, que no existe/m);
  });
});

test('títulos: un nivel saltado, un segundo h1', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    writeFileSync(ruta, original.replace('<h3 data-i18n="step1.title">', '<h4 data-i18n="step1.title">').replace('<h2 id="cta-title"', '<h1 id="cta-title"'));
    const r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ <h4> después de <h2>: se salta un nivel/m);
    assert.match(r.out, /^FALLA index\.html:\d+ segundo <h1>/m);
  });
});

test('el enlace en inglés: imagen española, sin salto o sin la página', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'en', 'index.html');
    const original = readFileSync(ruta, 'utf8');
    writeFileSync(ruta, original.replaceAll('og-en.jpg', 'og.jpg').replace('0; url=../?lang=en', '0; url=../'));
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA en\/index\.html:\d+ og:image es la española/m);
    assert.match(r.out, /^FALLA en\/index\.html:1 no salta a/m);
    rmSync(ruta);
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA en\/index\.html:1 falta/m);
  });
});

test('una frase que vosea, trata de usted o exclama se nombra', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    for (const [malo, dicho] of [['Elegí la cámara', 'Elegí'], ['Usted decide', 'Usted'], ['¡Míralo ya!', '¡']]) {
      writeFileSync(ruta, original.replace(/(data-i18n="rules\.text"[^>]*>)[^<]+/, `$1${malo}`));
      const r = correr(dir);
      assert.equal(r.rc, 1);
      assert.match(r.out, new RegExp(`^FALLA index\\.html:\\d+ rules\\.text dice «${dicho}»`, 'm'));
    }
  });
});

test('un archivo que pasa su techo se nombra con su peso', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'assets', 'js', 'scene.js');
    writeFileSync(ruta, `${readFileSync(ruta, 'utf8')}\n/* ${'x'.repeat(12000)} */\n`);
    const r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA assets\/js\/scene\.js:1 pesa [\d.]+ KB y su techo es \d+ KB/m);
    assert.doesNotMatch(r.out, /main\.js:1 pesa/);
  });
});

test('la ficha nombra los roles como la página', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    writeFileSync(ruta, readFileSync(ruta, 'utf8').replace('operador y usuario de solo lectura"', 'operador y visor"'));
    const r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ JSON-LD: .* no nombra el rol «Usuario» de roles\.viewer/m);
  });
});

test('íconos: falta el del teléfono, otra medida', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    writeFileSync(ruta, original.replace(/ *<link rel="apple-touch-icon".*\n/, ''));
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /falta <link rel="apple-touch-icon"> con un PNG de 180 px/);
    writeFileSync(ruta, original.replace('href="assets/icono-192.png"', 'href="assets/icono-180.png"'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /icono-180\.png tiene que ser un PNG de 192×192 .*mide 180×180/);
  });
});

test('CSP: falta, va tarde, script en línea sin su hash, unsafe-inline o un host no permitido', async () => {
  await conCopia((dir) => {
    const ruta = join(dir, 'index.html');
    const original = readFileSync(ruta, 'utf8');
    const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">\n/;
    const [linea, politica] = meta.exec(original);

    writeFileSync(ruta, original.replace(meta, ''));
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:1 sin <meta http-equiv="Content-Security-Policy">/m);

    writeFileSync(ruta, original.replace(meta, '').replace('</head>', `${linea}</head>`));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ la CSP va después de un recurso/m);

    writeFileSync(ruta, original.replace("d.classList.add('js');", "d.classList.add('js', 'x');"));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ <script> en línea sin su hash en la CSP \(script-src\): 'sha256-[A-Za-z0-9+/]+=*'/m);

    writeFileSync(ruta, original.replace(politica, politica.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ CSP con 'unsafe-inline' en script-src/m);

    writeFileSync(ruta, original.replace(politica, `${politica}; script-src-attr 'unsafe-inline'`));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ CSP con 'unsafe-inline' en script-src-attr/m);

    writeFileSync(ruta, original.replace(politica, `${politica}; style-src-attr 'unsafe-inline'`));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ CSP con 'unsafe-inline' en style-src-attr/m);

    writeFileSync(ruta, original.replace('data-var="--now', 'style="--now'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ atributo style=: la CSP lo bloquea/m);

    writeFileSync(ruta, original.replace(politica, politica.replace("img-src 'self' data:", "img-src 'self' data: https:")));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ CSP con https: en img-src: abre cualquier host/m);

    writeFileSync(ruta, original.replace('<main', '<a href="#contenido" onclick="alert(1)">x</a><main'));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ manejador en línea onclick=: la CSP lo bloquea/m);

    writeFileSync(ruta, original.replace(linea, linea + linea));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ 2 metas de CSP/m);

    writeFileSync(ruta, original.replace(politica, politica.replace("img-src 'self' data:", "img-src 'self' data: https://cdn.example.com")));
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ CSP img-src nombra https:\/\/cdn\.example\.com, que no está en HOSTS_PERMITIDOS/m);
  });
});

test('una cifra que cambia al traducir falla; el separador de miles, no', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'assets', 'js', 'i18n.js'), 'An incident clip is kept for 30 days', 'An incident clip is kept for 60 days');
    const r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ clave faq12\.a: en español las cifras son «30» y en inglés «60»$/m);
    assert.doesNotMatch(r.out, /clave rsum\.|clave stage2\.i1/);
  });
});

test('una clave igual en es y en sin motivo falla; una excepción que sobra, también', async () => {
  await conCopia((dir) => {
    const i18n = join(dir, 'assets', 'js', 'i18n.js');
    const original = readFileSync(i18n, 'utf8');
    editar(i18n, "'fig1': 'of the analysis happens on your own computer',", "'fig1': 'del análisis ocurre en tu propio equipo',");
    let r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ clave fig1 sin traducir: «del análisis ocurre en tu propio equipo» \(si es a propósito, va en IGUALES_A_PROPOSITO/m);

    writeFileSync(i18n, original);
    editar(i18n, "'diagram.monitor': 'Monitor',", "'diagram.monitor': 'Screen',");
    r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA tools\/check\.mjs:\d+ IGUALES_A_PROPOSITO tiene diagram\.monitor, que ya no es igual en es y en/m);
  });
});

test('un aria-label traducido por data-i18n-attr que quedó igual en inglés falla', async () => {
  await conCopia((dir) => {
    editar(join(dir, 'assets', 'js', 'i18n.js'), "'nav.aria': 'Main',", "'nav.aria': 'Principal',");
    const r = correr(dir);
    assert.equal(r.rc, 1);
    assert.match(r.out, /^FALLA index\.html:\d+ clave nav\.aria sin traducir: «Principal»/m);
  });
});
