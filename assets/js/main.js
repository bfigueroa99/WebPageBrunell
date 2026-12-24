/* Brunell — interacción de la página. Sin dependencias. */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /** data-var="--p: 87%": las variables CSS de cada elemento, puestas por CSSOM. Como atributo
      style, la CSP tendría que admitir cualquier estilo en línea. */
  const ponerVars = (base) => $$('[data-var]', base).forEach((el) => el.dataset.var.split(';').forEach((par) => {
    const [k, v] = par.split(':');
    el.style.setProperty(k.trim(), v.trim());
  }));
  ponerVars();

  /* ---------- Idioma ---------- */

  // El español es el texto original del HTML; el inglés vive en i18n.js, que se baja sólo si hace falta.
  // El idioma inicial ya lo decidió el script del <head> (html[lang]).
  const ES = { 'menu.open': 'Abrir menú', 'menu.close': 'Cerrar menú' };   // lo que el HTML no trae
  const ingles = () => (window.BrunellI18n && window.BrunellI18n.en) || {};
  let lang = 'es';
  const tr = (key) => {
    const d = lang === 'en' ? ingles() : ES;
    return d[key] != null ? d[key] : null;
  };
  /** Llama a listo() con el inglés ya cargado, o a falla() si no se pudo bajar. */
  function conIngles(listo, falla) {
    if (window.BrunellI18n) { listo(); return; }
    let s = $('script[src$="i18n.js"]');
    if (!s) { s = document.createElement('script'); s.src = 'assets/js/i18n.js'; document.head.append(s); }
    s.addEventListener('load', listo, { once: true });
    s.addEventListener('error', () => { s.remove(); if (falla) falla(); }, { once: true });
  }

  // Se guarda el español antes de tocar nada, para poder volver a él.
  const i18nNodes = $$('[data-i18n]').map((el) => ({ el, key: el.dataset.i18n, es: el.innerHTML.trim() }));
  const i18nAttrs = [];
  $$('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) i18nAttrs.push({ el, attr, key, es: el.getAttribute(attr) });
    });
  });
  const metaTargets = [
    { el: $('title'), key: 'meta.title', text: true },
    { el: $('meta[name="description"]'), key: 'meta.desc' },
    { el: $('meta[property="og:title"]'), key: 'meta.ogTitle' },
    { el: $('meta[property="og:description"]'), key: 'meta.ogDesc' },
  ].filter((m) => m.el).map((m) => Object.assign(m, { es: m.text ? m.el.textContent : m.el.getAttribute('content') }));
  const correos = $$('[data-i18n-subject]').map((a) => ({ a, es: a.getAttribute('href') }));
  const langHooks = [];   // secciones con texto armado por JS se registran aquí

  function applyLang(next, remember) {
    lang = next === 'en' ? 'en' : 'es';
    root.lang = lang;
    root.dataset.listo = root.dataset.listo || '0';   // los textos ya son los de este idioma
    const en = lang === 'en' ? ingles() : null;
    const pick = (key, es) => (en && en[key] != null ? en[key] : es);
    i18nNodes.forEach((n) => { n.el.innerHTML = pick(n.key, n.es); });
    i18nAttrs.forEach((a) => a.el.setAttribute(a.attr, pick(a.key, a.es)));
    metaTargets.forEach((m) => {
      if (m.text) m.el.textContent = pick(m.key, m.es);
      else m.el.setAttribute('content', pick(m.key, m.es));
    });
    // Del correo se traducen el asunto y el mensaje: el destinatario queda como esté en el HTML.
    // Los saltos de línea de un mailto van como CRLF (RFC 6068).
    correos.forEach(({ a, es }) => {
      const pon = (href, campo, txt) => (txt ? href.replace(new RegExp(`([?&]${campo}=)[^&]*`), `$1${encodeURIComponent(txt.replace(/\n/g, '\r\n'))}`) : href);
      a.setAttribute('href', pon(pon(es, 'subject', tr(a.dataset.i18nSubject)), 'body', tr(a.dataset.i18nBody)));
    });
    $$('.lang [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    langHooks.forEach((fn) => fn(lang));
    if (window.BrunellScene) window.BrunellScene.setLang(lang);
    if (remember) {
      try { localStorage.setItem('bn-lang', lang); } catch (e) { /* sin almacenamiento */ }
      try {
        const u = new URL(location.href);
        u.searchParams.set('lang', lang);
        history.replaceState(history.state, '', u);
      } catch (e) { /* URL de solo lectura (p. ej. file://) */ }
    }
    root.classList.remove('i18n-pending');
  }

  // Cambio con un breve fundido a negro, como un corte de cámara.
  let pedido = null;   // el último idioma tocado: mientras baja el inglés se puede cambiar de idea
  function switchLang(next) {
    pedido = next;
    if (next === lang) return;
    if (next === 'en' && !window.BrunellI18n) { conIngles(() => { if (pedido === 'en') switchLang('en'); }); return; }
    if (reduce) { applyLang(next, true); return; }
    root.classList.add('lang-fade');
    setTimeout(() => {
      applyLang(next, true);
      requestAnimationFrame(() => root.classList.remove('lang-fade'));
    }, 200);
  }

  $$('.lang [data-lang]').forEach((b) => b.addEventListener('click', () => switchLang(b.dataset.lang)));
  if (root.lang === 'en') conIngles(() => applyLang('en', false), () => applyLang('es', false));
  else applyLang('es', false);

  /* ---------- Intro ---------- */

  // La cortina la corre el CSS (`introFuera`); aquí sólo se anota que terminó y se deja saltarla.
  const INTRO_MS = 900;   // el animation-delay de la cortina: corto, detrás espera el titular
  const intro = $('.intro');
  const cortina = intro && root.classList.contains('intro-run') ? intro.getAnimations().find((a) => a.animationName === 'introFuera') : null;

  function endIntro() {
    root.classList.add('intro-done');
    try { sessionStorage.setItem('bn-intro', '1'); } catch (e) { /* sin almacenamiento */ }
  }

  if (cortina) {
    cortina.finished.then(() => intro.remove(), () => intro.remove());
    setTimeout(endIntro, Math.max(0, INTRO_MS - cortina.currentTime));
    const saltar = () => { cortina.currentTime = Math.max(INTRO_MS, cortina.currentTime); endIntro(); };
    intro.addEventListener('click', saltar);
    // Quien ya está usando el teclado no enfoca enlaces detrás de la cortina.
    document.addEventListener('keydown', () => { if (!root.classList.contains('intro-done')) saltar(); intro.remove(); }, { once: true });
  } else {
    if (intro) intro.remove();
    root.classList.add('intro-done');
  }

  /* ---------- Pausar lo que se mueve solo (WCAG 2.2.2) ---------- */

  // `quieto` detiene los bucles del CSS (--mov), las escenas, los pases automáticos y el reloj. Se
  // recuerda entre visitas. Con «reducir movimiento» no hay nada que pausar y el botón no aparece.
  let quieto = false;
  function pausar(si, recordar) {
    quieto = si;
    root.classList.toggle('quieto', si);
    $$('[data-pausa]').forEach((b) => b.setAttribute('aria-pressed', String(si)));
    if (window.BrunellScene) window.BrunellScene.setPaused(si);
    if (recordar) try { localStorage.setItem('bn-quieto', si ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
  }
  $$('[data-pausa]').forEach((b) => {
    b.hidden = reduce;
    b.addEventListener('click', () => pausar(!quieto, true));
  });

  /* ---------- Escenas ---------- */

  const Scene = window.BrunellScene;
  const heroCount = $('[data-hero-count]');
  const feeds = [];
  let incidentScene = null;

  // Estado de las pestañas de incidentes: la escena llama a estos callbacks
  // apenas se crea, así que tienen que existir antes.
  const tabs = $$('.itab');
  const statusEl = $('[data-incident-status]');
  const screen = $('.incidents__screen');
  let tabIndex = 0;
  let activeBar = tabs[0] ? $('.itab__bar i', tabs[0]) : null;
  let autoplay = !reduce;
  let incidentsVisible = false;

  function setIncidentStatus(text, alert) {
    if (statusEl) statusEl.textContent = text;
    if (screen) screen.classList.toggle('is-alert', !!alert);
  }

  // «Dibuja tu propia zona»: arrastrando con el mouse, tocando con el dedo (arrastrar es bajar por la
  // página) o con dos controles que también sirven con teclado.
  function dibujarZona(c) {
    const caja = c.closest('.prueba');
    const [donde, tamano] = ['donde', 'tamano'].map((n) => $(`[data-zona="${n}"]`, caja));
    const cifras = Object.fromEntries(['dentro', 'entraron', 'salieron'].map((n) => [n, $(`[data-cuenta="${n}"]`, caja)]));
    const s = Scene.create(c, {
      layout: 'plaza', seed: 12, walkers: 9, fps: 30, maxDpr: 1.5,
      onZone: (n) => { for (const k in cifras) cifras[k].textContent = n[k]; },
    });
    const poner = () => {
      const x = donde.value / 100 * 4, m = tamano.value / 100;
      s.ponerZona([x - 0.4 - m * 2.2, x + 0.4 + m * 2.2], [Math.max(0.02, 0.42 - 0.05 - m * 0.3), 0.42 + 0.05 + m * 0.4]);
    };
    [donde, tamano].forEach((r) => r.addEventListener('input', poner));
    const punto = (e) => { const r = c.getBoundingClientRect(); return s.suelo(e.clientX - r.left, e.clientY - r.top); };
    let desde = null;
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button) return;
      desde = punto(e);
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!desde) return;
      const p = punto(e);
      if (Math.abs(p.x - desde.x) > 0.3 && Math.abs(p.z - desde.z) > 0.01) s.ponerZona([Math.min(p.x, desde.x), Math.max(p.x, desde.x)], [Math.min(p.z, desde.z), Math.max(p.z, desde.z)]);
    });
    ['pointerup', 'pointercancel'].forEach((t) => c.addEventListener(t, () => { desde = null; }));
    c.addEventListener('click', (e) => {
      if (e.pointerType !== 'touch') return;
      donde.value = Math.round(punto(e).x / 4 * 100);
      poner();
    });
    poner();
  }

  $$('canvas[data-scene]').forEach((c) => {
    const kind = c.dataset.scene;
    if (!Scene) return;
    if (kind === 'hero') {
      Scene.create(c, {
        layout: 'plaza', seed: 3, walkers: 8, cars: { z: 0.62, speed: 4.4 }, zone: true, fps: 30, maxDpr: 1.5, focusX: 0.64,
        // Recorridos cargados a la derecha: el titular vive a la izquierda.
        hot: [[0, 0.95], [9, 0.36], [7, 0.78], [3.2, 0.1], [1.6, 0.5], [13, 0.88], [4.6, 0.24], [5.4, 0.6], [-4, 0.85], [-1, 0.3]],
        onCount: (n) => { if (heroCount) heroCount.textContent = n; },
      });
    } else if (kind === 'feed') {
      const layout = c.dataset.layout || 'plaza';
      const s = Scene.create(c, {
        layout,
        seed: Number(c.dataset.seed) || 1,
        walkers: layout === 'bodega' ? 2 : 3,
        cars: layout === 'estacionamiento',
        suspect: c.dataset.suspect === 'true',
        overlays: c.dataset.overlays === 'true',
        timestamp: true, fps: 24, maxDpr: 1.5,
      });
      if (c.closest('.story')) feeds.push(s);
    } else if (kind === 'heat') {
      Scene.create(c, { layout: 'plaza', seed: 8, walkers: 10, heat: true, overlays: true, fps: 24, maxDpr: 1.5 });
    } else if (kind === 'zona') {
      dibujarZona(c);
    } else if (kind === 'incident') {
      incidentScene = Scene.create(c, {
        mode: 'incident', scenario: 'loiter', fps: 30, maxDpr: 1.75,
        onStatus: setIncidentStatus,
        onFrame: (p) => { if (activeBar) activeBar.style.transform = `scaleX(${p})`; },
        onLoop: () => { if (autoplay) selectTab((tabIndex + 1) % tabs.length, false); },
      });
    }
  });

  /* ---------- Cabecera, menú y progreso ---------- */

  const header = $('.header');
  const progress = $('.progress span');
  const toggle = $('.menu-toggle');
  let lastY = window.scrollY;

  if (toggle) {
    const menuLabel = () => {
      toggle.querySelector('.sr-only').textContent = tr(root.classList.contains('menu-open') ? 'menu.close' : 'menu.open');
    };
    menuLabel();
    langHooks.push(menuLabel);
    toggle.addEventListener('click', () => {
      const open = root.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
      menuLabel();
    });
    $$('#nav a').forEach((a) => a.addEventListener('click', () => {
      root.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      menuLabel();
    }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) { toggle.click(); toggle.focus(); }
    });
  }

  // Accesos del celular: cuando ya se ve el botón de demo del final, el suyo sobra.
  const demoFinal = $('#contacto .btn');
  const demoRapida = $('.accesos .btn');
  if (demoFinal && demoRapida) {
    new IntersectionObserver((es) => { demoRapida.hidden = es[0].isIntersecting; }).observe(demoFinal);
  }

  /* ---------- Revelado al entrar en pantalla ---------- */

  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('[data-reveal], .monitor, .timeline').forEach((el) => revealIO.observe(el));

  /* ---------- Impresión: las preguntas salen abiertas ---------- */

  let cerradasAlImprimir = [];
  window.addEventListener('beforeprint', () => {
    cerradasAlImprimir = $$('details:not([open])');
    cerradasAlImprimir.forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    cerradasAlImprimir.forEach((d) => { d.open = false; });
    cerradasAlImprimir = [];
  });

  /* ---------- Texto que se ilumina con el scroll ---------- */

  const scrub = $('[data-scrub]');
  let scrubWords = [];
  function buildScrub() {
    const text = scrub.textContent.trim().replace(/\s+/g, ' ');
    const words = text.split(' ');
    // Copia legible para lectores de pantalla; las palabras sueltas son solo visuales.
    scrub.innerHTML = `<span class="sr-only">${text}</span>` +
      words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    scrubWords = $$('.w', scrub);
  }
  if (scrub) {
    buildScrub();
    // applyLang deja el texto plano traducido: se vuelve a partir en palabras.
    langHooks.push(() => { buildScrub(); requestTick(); });
  }

  /* ---------- Historia fijada: 3 pasos ---------- */

  const track = $('.story__track');
  const steps = $$('.story .step');
  const stage = $('.story__stage');
  const stepNum = $('[data-step-num]');
  const rail = $('.story__rail span');
  let currentStep = -1;

  function setStep(i) {
    if (i === currentStep) return;
    currentStep = i;
    steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
    if (stage) stage.dataset.stage = String(i);
    if (stepNum) stepNum.textContent = String(i + 1).padStart(2, '0');
    feeds.forEach((f) => f.set({ overlays: i >= 1, alert: i >= 2 && f.o.suspect }));
  }
  setStep(reduce ? 2 : 0);   // con menos movimiento los tres pasos van a la vista y el monitor muestra el final

  /* ---------- Bucle de scroll (un solo rAF) ---------- */

  const hero = $('.hero');
  const heroMedia = $('.hero__media');
  const heroContent = $('.hero__content');
  const manifesto = $('.manifesto');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight - vh;

    if (progress) progress.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;

    if (header) {
      header.classList.toggle('is-scrolled', y > 40);
      // Arriba, al final de la página (el pie queda libre) y con el menú abierto, siempre a la vista.
      // Si la página no se movió (cambio de tamaño o de idioma), se queda como estaba.
      if (y <= vh * 0.9 || y >= docH - 4 || root.classList.contains('menu-open')) header.classList.remove('is-hidden');
      else if (y !== lastY) header.classList.toggle('is-hidden', y > lastY);
    }
    lastY = y;

    if (!reduce && hero && y < hero.offsetHeight * 1.2) {
      const p = clamp(y / hero.offsetHeight, 0, 1);
      if (heroMedia) heroMedia.style.transform = `translate3d(0, ${p * 18}vh, 0) scale(${1 + p * 0.12})`;
      if (heroContent) {
        heroContent.style.transform = `translate3d(0, ${p * -9}vh, 0)`;
        heroContent.style.opacity = String(1 - p * 1.3);
      }
    }

    if (manifesto && scrubWords.length) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((vh * 0.75 - r.top) / (r.height - vh * 0.5), 0, 1);
      const lit = p * scrubWords.length * 1.15;
      scrubWords.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    }

    if (track && !reduce) {
      const r = track.getBoundingClientRect();
      const total = r.height - vh;
      const p = clamp(-r.top / (total || 1), 0, 1);
      if (rail) rail.style.transform = `scaleX(${p})`;
      setStep(Math.min(2, Math.floor(p * 3)));
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  onScroll();

  /* ---------- La navegación dice en qué sección estás ---------- */

  if ('IntersectionObserver' in window) {
    const enlaces = new Map($$('.nav a').map((a) => [a.hash.slice(1), a]));
    // Manda la sección que cruza una línea al 40 % de la pantalla; dos secciones nunca la cruzan a la vez.
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const a = enlaces.get(e.target.id);
      if (!a) return;
      if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }), { rootMargin: '-40% 0px -59.9% 0px' });
    enlaces.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Incidentes: pestañas ---------- */

  function selectTab(i, focus) {
    tabIndex = i;
    tabs.forEach((t, j) => {
      const on = j === i;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const bar = $('.itab__bar i', t);
      if (bar) bar.style.transform = on && reduce ? 'scaleX(1)' : 'scaleX(0)';
    });
    activeBar = $('.itab__bar i', tabs[i]);
    if (focus) tabs[i].focus();
    if (incidentScene) incidentScene.setScenario(tabs[i].dataset.scenario);
    describir();
    // Sólo la fila de pestañas: scrollIntoView movía también la página, y el pase automático se la
    // llevaba hacia arriba a quien miraba la escena.
    const fila = tabs[i].parentElement;
    fila.scrollTo({ left: tabs[i].offsetLeft - (fila.clientWidth - tabs[i].offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }

  const desc = $('#incident-desc');
  function describir() { if (desc) desc.textContent = $('.itab__desc', tabs[tabIndex]).textContent; }
  langHooks.push(describir);
  describir();

  tabs.forEach((t, i) => {
    // Con el foco en una pestaña, el pase automático se detiene: si no, le quita la selección a quien la está oyendo.
    t.addEventListener('focus', () => { autoplay = false; });
    t.addEventListener('click', () => { autoplay = false; selectTab(i, false); });
    t.addEventListener('keydown', (e) => {
      let n = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); autoplay = false; selectTab(n, true); }
    });
  });
  if (reduce && activeBar) activeBar.style.transform = 'scaleX(1)';

  if (screen) {
    new IntersectionObserver((es) => { incidentsVisible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(screen);
  }

  /* ---------- Preguntas: cada una con su enlace ---------- */

  // La dirección sigue a la pregunta abierta, para poder copiarla y mandarla.
  const copiar = $('.copiar'), aviso = $('[role="status"]', copiar);
  let borrarAviso;
  $('button', copiar).addEventListener('click', async () => {
    const url = `${location.href.split('#')[0]}#${copiar.parentNode.id}`;
    let dice = 'faq.copied';
    try { await navigator.clipboard.writeText(url); } catch (e) { dice = 'faq.notCopied'; }
    aviso.textContent = $(`[data-i18n="${dice}"]`, copiar).textContent;
    clearTimeout(borrarAviso);
    borrarAviso = setTimeout(() => { aviso.textContent = ''; }, 4000);
  });
  $$('.faq details').forEach((d) => {
    const ancla = `#${$('.faq__answer', d).id}`;
    d.addEventListener('toggle', () => {
      if (d.open && navigator.clipboard) {
        aviso.textContent = '';
        $('.faq__answer', d).append(copiar);
        copiar.hidden = false;
      }
      if (d.open) history.replaceState(null, '', ancla);
      else if (location.hash === ancla) history.replaceState(null, '', location.pathname + location.search);
    });
  });
  // Los navegadores que aún no abren solos el <details> del ancla.
  const abrirPregunta = () => {
    const r = location.hash.startsWith('#pregunta-') && document.getElementById(location.hash.slice(1));
    const d = r && r.closest('details');
    if (d && !d.open) { d.open = true; r.scrollIntoView({ block: 'start' }); }
  };
  window.addEventListener('hashchange', abrirPregunta);
  abrirPregunta();

  /* ---------- Contadores ---------- */

  /** Cifra final de un contador, con los miles como se escriben en cada idioma: 1.741 y 1,741. */
  const cifra = (el, n) => String(n).replace(/\B(?=(\d{3})+$)/g, lang === 'en' ? ',' : '.') + (el.dataset.suffix || '');
  function runCounter(el) {
    const to = Number(el.dataset.count);
    const from = to === 0 ? 12 : 0;
    el.dataset.contado = '';   // desde aquí, un cambio de idioma la vuelve a escribir
    if (reduce) { el.textContent = cifra(el, to); return; }
    const dur = 1600;
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = cifra(el, Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      runCounter(e.target);
      countIO.unobserve(e.target);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => {
    if (reduce) el.textContent = cifra(el, Number(el.dataset.count));
    else el.textContent = cifra(el, Number(el.dataset.count) === 0 ? 12 : 0);
    countIO.observe(el);
  });
  const cifrasFinales = (sel) => $$(sel).forEach((el) => { el.textContent = cifra(el, Number(el.dataset.count)); });
  langHooks.push(() => cifrasFinales(reduce ? '[data-count]' : '[data-contado]'));
  window.addEventListener('beforeprint', () => cifrasFinales('[data-count]'));   // en papel no hay contador que esperar

  /* ---------- Dashboards: pestañas, gráficos y cifras ---------- */

  // Gráfico de línea a partir de data-chart='{"a":[...],"b":[...]}' (24 horas).
  function buildLineChart(svg) {
    let data;
    try { data = JSON.parse(svg.dataset.chart); } catch (e) { return; }
    const W = 520, H = 190, L = 8, R = 8, T = 10, B = 24;
    const max = Math.max(...data.a, ...data.b) * 1.1;
    const x = (i, n) => L + (i / (n - 1)) * (W - L - R);
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const path = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i, arr.length).toFixed(1)},${y(v).toFixed(1)}`).join('');
    let html = '<defs>' +
      '<linearGradient id="dashLine" x1="0" x2="1"><stop offset="0" stop-color="#667eea"/><stop offset="1" stop-color="#a888c8"/></linearGradient>' +
      '<linearGradient id="dashArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#667eea" stop-opacity=".35"/><stop offset="1" stop-color="#667eea" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    for (let g = 0; g <= 3; g++) {
      const gy = T + (g / 3) * (H - T - B);
      html += `<line class="chart__grid" x1="${L}" x2="${W - R}" y1="${gy}" y2="${gy}"/>`;
    }
    [0, 6, 12, 18, 23].forEach((h) => {
      html += `<text class="chart__axis" x="${x(h, 24).toFixed(1)}" y="${H - 6}" text-anchor="${h === 0 ? 'start' : h === 23 ? 'end' : 'middle'}">${String(h).padStart(2, '0')}:00</text>`;
    });
    const a = path(data.a);
    html += `<path class="chart__area" d="${a}L${x(23, 24)},${H - B}L${L},${H - B}Z"/>`;
    html += `<path class="chart__line chart__line--b" pathLength="1" d="${path(data.b)}"/>`;
    html += `<path class="chart__line" pathLength="1" d="${a}"/>`;
    svg.innerHTML = html;
  }

  // Barras dobles (entradas / salidas) a partir de data-vbars='[[a,b],...]'.
  function buildVbars(el) {
    let data, labels;
    try { data = JSON.parse(el.dataset.vbars); labels = JSON.parse(el.dataset.labels || '[]'); } catch (e) { return; }
    const max = Math.max(...data.flat());
    el.innerHTML = data.map((pair, i) =>
      `<div class="vbars__col"><div class="vbars__pair">${pair.map((v, k) =>
        `<i data-var="--v: ${((v / max) * 100).toFixed(1)}%; --d: ${(i * 0.04 + k * 0.02).toFixed(2)}s"></i>`).join('')}</div><small>${labels[i] || ''}</small></div>`).join('');
    ponerVars(el);
  }

  function countTo(el, to, dur) {
    const fmt = (n) => Math.round(n).toLocaleString(lang === 'en' ? 'en-US' : 'es-CL');
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const dtabs = $$('.dtab');
  const dviews = $$('.dview');
  const dashWindow = $('.dash__window');
  let dashSeen = false;
  let dashAuto = !reduce;
  let dashVisible = false;
  $$('.dview .chart[data-chart]').forEach(buildLineChart);
  $$('.vbars[data-vbars]').forEach(buildVbars);

  function drawView(v) {
    v.classList.remove('is-drawn');
    void v.offsetWidth;   // reinicia las transiciones de barras y líneas
    requestAnimationFrame(() => v.classList.add('is-drawn'));
    $$('[data-kpi]', v).forEach((el) => countTo(el, Number(el.dataset.kpi), 900));
  }

  function showView(name, focus) {
    dtabs.forEach((t) => {
      const on = t.dataset.view === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    dviews.forEach((v) => {
      const on = v.id === `dview-${name}`;
      v.classList.toggle('is-active', on);
      if (!on) v.classList.remove('is-drawn');
      else if (dashSeen) drawView(v);
    });
  }

  dtabs.forEach((t, i) => {
    t.addEventListener('focus', () => { dashAuto = false; });
    t.addEventListener('click', () => { dashAuto = false; showView(t.dataset.view, false); });
    t.addEventListener('keydown', (e) => {
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % dtabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + dtabs.length) % dtabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = dtabs.length - 1;
      if (n !== null) { e.preventDefault(); dashAuto = false; showView(dtabs[n].dataset.view, true); }
    });
  });

  if (dashWindow) {
    new IntersectionObserver((es) => {
      dashVisible = es[0].isIntersecting;
      if (dashVisible && !dashSeen) {
        dashSeen = true;
        const active = $('.dview.is-active');
        if (active) drawView(active);
      }
    }, { threshold: 0.35 }).observe(dashWindow);
    // Recorre las vistas sola mientras está en pantalla, hasta que el visitante toque una.
    setInterval(() => {
      if (quieto || !dashAuto || !dashVisible || document.hidden) return;
      const i = dtabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      showView(dtabs[(i + 1) % dtabs.length].dataset.view, false);
    }, 6500);
  }

  /* ---------- Reloj del HUD ---------- */

  const clock = $('[data-clock]');
  if (clock) {
    const pad = (n) => String(n).padStart(2, '0');
    const tickClock = () => {
      const d = new Date();
      clock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };
    tickClock();
    setInterval(() => { if (!quieto) tickClock(); }, 1000);
  }

  const year = $('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  if (!reduce) {
    // Con «Ahorro de datos» la página parte quieta; quien quiera movimiento lo pide con el mismo botón.
    let guardado = null;
    try { guardado = localStorage.getItem('bn-quieto'); } catch (e) { /* sin almacenamiento */ }
    if (guardado === '1' || (guardado !== '0' && navigator.connection && navigator.connection.saveData)) pausar(true, false);
  }

  /* ---------- Luz que sigue al puntero en las tarjetas ---------- */

  $$('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Cursor ---------- */

  const cursor = $('.cursor');
  if (cursor && !reduce && window.matchMedia('(pointer: fine)').matches) {
    root.classList.add('has-cursor');
    let tx = -100, ty = -100, cx = -100, cy = -100, raf = 0;
    const follow = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(follow);
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('is-hover', !!e.target.closest('a, button, summary, [role="tab"]'));
    });
    document.addEventListener('pointerleave', () => cursor.classList.add('is-out'));
    document.addEventListener('pointerenter', () => cursor.classList.remove('is-out'));
  }

  /* ---------- Las secciones aplazadas (.aplazada) ---------- */

  // La carga ya no las esperó. Se completan de a una en los ratos libres: con sus alturas reales, un enlace
  // a una sección llega donde tiene que llegar. Si se entra con uno, se completan todas antes del salto.
  const aplazadas = $$('.aplazada');
  const completar = () => { const s = aplazadas.shift(); if (s) s.classList.remove('aplazada'); return aplazadas.length; };
  const alRato = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  const seguir = () => { if (completar()) alRato(seguir); };
  if (location.hash) while (completar());
  else window.addEventListener('load', () => alRato(seguir), { once: true });
  // Y si alguien toca un enlace antes de que terminen.
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) while (completar()); }, { capture: true });

  root.dataset.listo = '1';   // llegó al final: si falta, el script del <head> muestra la página sin JS
})();
