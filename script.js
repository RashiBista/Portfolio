/* =========================================================
   Sketchbook portfolio — interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  /* ---------- Theme ---------- */
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : darkQuery.matches;
  const themeListeners = [];
  const onTheme = (fn) => themeListeners.push(fn);
  const emitTheme = () => themeListeners.forEach((fn) => fn(isDark()));
  // Keep the browser chrome colour in step with a manually chosen theme
  const syncChrome = () => { if (root.dataset.theme) $$('meta[name="theme-color"]').forEach((m) => { m.content = isDark() ? '#1d1d20' : '#fbf6ee'; }); };
  onTheme(syncChrome); syncChrome();

  let themeTransition = null;
  function toggleTheme() {
    const next = isDark() ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; store.set('theme', next); emitTheme(); };
    // Rapid toggles skip the cross-fade instead of aborting a running transition
    if (document.startViewTransition && !reducedMotion && !themeTransition) {
      themeTransition = document.startViewTransition(apply);
      [themeTransition.ready, themeTransition.updateCallbackDone].forEach((p) => p.catch(() => {}));
      themeTransition.finished.catch(() => {}).finally(() => { themeTransition = null; });
    } else apply();
  }
  $('#themeToggle').addEventListener('click', toggleTheme);
  darkQuery.addEventListener('change', () => { if (!root.dataset.theme) emitTheme(); });
  addEventListener('keydown', (e) => {
    if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) toggleTheme();
  });

  /* ---------- Mobile menu ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  const closeMenu = () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  $$('a', nav).forEach((a) => a.addEventListener('click', closeMenu));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('#nav, #menuBtn')) closeMenu(); });

  /* ---------- Path drawing helpers ---------- */
  const prepDraw = (scope = document) => $$('.draw', scope).forEach((p) => {
    if (p.setAttribute && 'getTotalLength' in p) p.setAttribute('pathLength', '1');
  });
  prepDraw();

  /* ---------- Reveal on scroll ---------- */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
  const observeReveal = (scope = document) => $$('.reveal, .section-title', scope).forEach((el, i) => {
    if (el.classList.contains('reveal')) el.style.setProperty('--d', `${(i % 4) * 0.08}s`);
    revealObs.observe(el);
  });

  /* ---------- Active nav + progress ---------- */
  const sections = $$('main section[id]');
  const links = $$('.nav a, .rail a');
  const bar = $('.scroll-progress span');
  let ticking = false;
  function onScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    let current = '';
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s.id; });
    links.forEach((a) => { const on = a.getAttribute('href') === `#${current}`; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Typed text ---------- */
  const phrases = ['training RL agents.', 'publishing to PyPI.', 'exploring GraphRAG.', 'shipping Django apps.', 'writing TCP servers in C.', 'doodling in notebooks.'];
  const typedEl = $('#typed');
  if (reducedMotion) typedEl.textContent = 'Lately: ' + phrases[0];
  else {
    let pi = 0, ci = 0, del = false;
    (function type() {
      const word = phrases[pi];
      typedEl.textContent = 'Lately: ' + word.slice(0, ci);
      if (!del && ci === word.length) { del = true; return setTimeout(type, 1600); }
      if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; }
      ci += del ? -1 : 1;
      setTimeout(type, del ? 35 : 70);
    })();
  }

  /* ---------- Tilt ---------- */
  if (!reducedMotion && matchMedia('(hover: hover)').matches) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.03)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Project list filters ---------- */
  observeReveal();
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    $$('.filter').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
    $$('#moreList li').forEach((li) => { li.hidden = btn.dataset.filter !== 'all' && li.dataset.cat !== btn.dataset.filter; });
  }));

  /* =========================================================
     Canvas helpers
     ========================================================= */
  function setupCanvas(canvas, w, h) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  const palette = () => ({ ink: css('--ink'), soft: css('--ink-soft'), faint: css('--ink-faint'), accent: css('--accent'), accentSoft: css('--accent-soft'), accent2: css('--accent2'), accent3: css('--accent3'), paper: css('--paper'), card: css('--card') });
  let colors = palette();
  onTheme(() => { colors = palette(); });
  const localPoint = (canvas, e, w, h) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (w / r.width), y: (e.clientY - r.top) * (h / r.height) };
  };
  // Run a loop only while its canvas is on screen
  function whenVisible(el, start, stop) {
    new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop()), { threshold: 0.05 }).observe(el);
  }

  /* =========================================================
     Falling sakura (light) / neutral drift (dark)
     ========================================================= */
  (function petals() {
    const canvas = $('#petals');
    const ctx = canvas.getContext('2d');
    let W, H, dpr, items = [], mouse = { x: -999, y: -999 };
    const lightCols = ['#f7b9cc', '#f4a6bd', '#fbd3de', '#f19bb5', '#ffe3ea'];
    const darkCols = ['#8a8277', '#a39a8c', '#6f6a63', '#b8ad9c', '#5f5b56'];

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(46, Math.max(16, (W * H) / 32000)));
      while (items.length < target) items.push(make(true));
      items.length = target;
    }
    function make(anywhere) {
      return {
        x: Math.random() * W, y: anywhere ? Math.random() * H : -20 - Math.random() * 60,
        s: 6 + Math.random() * 8, vy: 0.35 + Math.random() * 0.7, vx: -0.2 + Math.random() * 0.6,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.03,
        flip: Math.random() * Math.PI * 2, vf: 0.02 + Math.random() * 0.03,
        sway: Math.random() * Math.PI * 2, c: Math.floor(Math.random() * 5), a: 0.55 + Math.random() * 0.4,
        px: 0, py: 0,
      };
    }
    function drawPetal(p, dark) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.abs(Math.cos(p.flip)) * 0.75 + 0.25);
      ctx.globalAlpha = dark ? p.a * 0.45 : p.a;
      ctx.fillStyle = (dark ? darkCols : lightCols)[p.c];
      const s = p.s;
      ctx.beginPath();
      if (dark) {
        // softer, rounder flake for the neutral theme
        ctx.ellipse(0, 0, s * 0.45, s * 0.3, 0, 0, Math.PI * 2);
      } else {
        // sakura petal with the characteristic notch
        ctx.moveTo(0, s * 0.6);
        ctx.bezierCurveTo(s * 0.7, s * 0.25, s * 0.55, -s * 0.55, s * 0.15, -s * 0.6);
        ctx.lineTo(0, -s * 0.38);
        ctx.lineTo(-s * 0.15, -s * 0.6);
        ctx.bezierCurveTo(-s * 0.55, -s * 0.55, -s * 0.7, s * 0.25, 0, s * 0.6);
      }
      ctx.fill();
      if (!dark) {
        ctx.globalAlpha *= 0.35;
        ctx.strokeStyle = '#e07799';
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(0, -s * 0.2); ctx.stroke();
      }
      ctx.restore();
    }
    let raf, last = 0;
    function frame(ts = 0) {
      const k = last ? Math.min(3, (ts - last) / 16.67) : 1; // elapsed time in 60fps frames
      last = ts;
      const dark = isDark();
      ctx.clearRect(0, 0, W, H);
      for (const p of items) {
        p.sway += 0.012 * k;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120) { const f = (1 - Math.sqrt(d2) / 120) * 0.6 * k; p.px += (dx / 120) * f; p.py += (dy / 120) * f; }
        p.px *= Math.pow(0.94, k); p.py *= Math.pow(0.94, k);
        const speed = (dark ? 0.55 : 1) * k;
        p.x += (p.vx + Math.sin(p.sway) * 0.45) * speed + p.px * k;
        p.y += p.vy * speed + p.py * k;
        p.rot += p.vr * k; p.flip += p.vf * k;
        if (p.y > H + 20 || p.x < -40 || p.x > W + 40) Object.assign(p, make(false));
        drawPetal(p, dark);
      }
      raf = requestAnimationFrame(frame);
    }
    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    // click on empty space: a little burst
    addEventListener('click', (e) => {
      if (e.target.closest('a, button, canvas, input, pre')) return;
      for (let i = 0; i < 8; i++) {
        const p = make(false);
        Object.assign(p, { x: e.clientX, y: e.clientY, px: (Math.random() - 0.5) * 6, py: -Math.random() * 4 });
        items.push(p);
      }
      if (items.length > 90) items.splice(0, items.length - 90);
    });
    if (reducedMotion) { items.forEach((p) => drawPetal(p, isDark())); onTheme(() => { ctx.clearRect(0, 0, W, H); items.forEach((p) => drawPetal(p, isDark())); }); }
    else {
      frame();
      document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else { last = 0; frame(); } });
    }
  })();

  /* =========================================================
     Game of Life
     ========================================================= */
  (function life() {
    const canvas = $('#life'), W = 360, H = 240, S = 10, cols = W / S, rows = H / S;
    const ctx = setupCanvas(canvas, W, H);
    let cells = new Uint8Array(cols * rows), running = true, visible = false, gen = 0, timer = null;
    const genEl = $('#lifeGen');
    const idx = (x, y) => ((y + rows) % rows) * cols + ((x + cols) % cols);
    const randomize = () => { for (let i = 0; i < cells.length; i++) cells[i] = Math.random() < 0.22 ? 1 : 0; gen = 0; };
    function glider(x, y) { [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([dx, dy]) => { cells[idx(x + dx, y + dy)] = 1; }); }
    function step() {
      const next = new Uint8Array(cells.length);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        let n = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) n += cells[idx(x + i, y + j)];
        const alive = cells[idx(x, y)];
        next[idx(x, y)] = (alive && (n === 2 || n === 3)) || (!alive && n === 3) ? 1 : 0;
      }
      cells = next; gen++;
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = colors.faint; ctx.globalAlpha = 0.18; ctx.lineWidth = 0.5;
      for (let x = 0; x <= W; x += S) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += S) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (cells[idx(x, y)]) {
        ctx.fillStyle = (x + y) % 5 === 0 ? colors.accent2 : colors.accent;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x * S + 1, y * S + 1, S - 2, S - 2, 2.5) : ctx.rect(x * S + 1, y * S + 1, S - 2, S - 2); ctx.fill();
      }
      genEl.textContent = gen;
    }
    const tick = () => { if (running && visible) { step(); draw(); } };
    randomize(); glider(2, 2); draw();
    whenVisible(canvas, () => { visible = true; if (!timer) timer = setInterval(tick, 110); }, () => { visible = false; clearInterval(timer); timer = null; });
    onTheme(draw);
    if (reducedMotion) { running = false; $('#lifeToggle').textContent = 'Play'; }
    $('#lifeToggle').addEventListener('click', (e) => { running = !running; e.target.textContent = running ? 'Pause' : 'Play'; });
    $('#lifeStep').addEventListener('click', () => { step(); draw(); });
    $('#lifeRandom').addEventListener('click', () => { randomize(); draw(); });
    $('#lifeClear').addEventListener('click', () => { cells.fill(0); gen = 0; draw(); });
    let painting = false, paintVal = 1;
    const paint = (e) => { const p = localPoint(canvas, e, W, H); const i = idx(Math.floor(p.x / S), Math.floor(p.y / S)); cells[i] = paintVal; draw(); };
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; painting = true; const p = localPoint(canvas, e, W, H); paintVal = cells[idx(Math.floor(p.x / S), Math.floor(p.y / S))] ? 0 : 1; paint(e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => painting && paint(e));
    canvas.addEventListener('pointerup', () => { painting = false; });
    canvas.addEventListener('pointercancel', () => { painting = false; });
    canvas.addEventListener('click', (e) => { if (e.pointerType !== 'touch') return; const p = localPoint(canvas, e, W, H), i = idx(Math.floor(p.x / S), Math.floor(p.y / S)); cells[i] = cells[i] ? 0 : 1; draw(); });
  })();

  /* =========================================================
     Lunar lander mini-game
     ========================================================= */
  (function lander() {
    const canvas = $('#lander'), W = 360, H = 240;
    const ctx = setupCanvas(canvas, W, H);
    const status = $('#landerStatus');
    const G = 0.018, THRUST = 0.045, SIDE = 0.022;
    let s, keys = { up: false, left: false, right: false }, raf = null;
    const stars = Array.from({ length: 26 }, () => [Math.random() * W, Math.random() * H * 0.6, Math.random() * 1.2 + 0.4]);
    const terrain = [[0, 200], [40, 186], [80, 205], [120, 214], [130, 214], [190, 214], [215, 192], [260, 202], [300, 180], [330, 196], [360, 188]];
    const pad = { x1: 130, x2: 190, y: 214 };

    const coarse = matchMedia('(pointer: coarse)').matches;
    function reset() { s = { x: 60 + Math.random() * 240, y: 30, vx: (Math.random() - 0.5) * 0.8, vy: 0, fuel: 100, state: 'ready', flame: 0 }; status.textContent = coarse ? 'hold to thrust, tap a side to steer' : 'click, then ↑ ← →'; }
    const start = () => { if (s.state === 'ready') { s.state = 'fly'; status.textContent = 'land softly'; } };
    function groundY(x) {
      for (let i = 0; i < terrain.length - 1; i++) {
        const [x1, y1] = terrain[i], [x2, y2] = terrain[i + 1];
        if (x >= x1 && x <= x2) return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
      }
      return H;
    }
    function update(k) { // k = elapsed time in 60fps frames
      if (s.state !== 'fly') return;
      s.vy += G * k;
      s.flame = 0;
      if (keys.up && s.fuel > 0) { s.vy -= THRUST * k; s.fuel -= 0.35 * k; s.flame = 1; }
      if (keys.left && s.fuel > 0) { s.vx -= SIDE * k; s.fuel -= 0.12 * k; }
      if (keys.right && s.fuel > 0) { s.vx += SIDE * k; s.fuel -= 0.12 * k; }
      s.x += s.vx * k; s.y += s.vy * k;
      if (s.x < 10) { s.x = 10; s.vx *= -0.4; } if (s.x > W - 10) { s.x = W - 10; s.vx *= -0.4; }
      if (s.y < 10) { s.y = 10; s.vy = 0; }
      const gy = Math.min(groundY(s.x - 9), groundY(s.x + 9));
      if (s.y + 12 >= gy) {
        const onPad = s.x - 9 >= pad.x1 && s.x + 9 <= pad.x2;
        const soft = s.vy < 0.9 && Math.abs(s.vx) < 0.6;
        s.y = gy - 12;
        s.state = onPad && soft ? 'landed' : 'crashed';
        status.textContent = s.state === 'landed' ? 'The Eagle has landed! +100 ✿' : (onPad ? 'too fast — try again' : 'missed the pad — try again');
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = colors.faint;
      stars.forEach(([x, y, r]) => { ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      // terrain
      ctx.beginPath(); ctx.moveTo(0, H);
      terrain.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(W, H); ctx.closePath();
      ctx.fillStyle = colors.accentSoft; ctx.fill();
      ctx.strokeStyle = colors.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = colors.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pad.x1 + 2, pad.y); ctx.lineTo(pad.x2 - 2, pad.y); ctx.stroke();
      // flags
      ctx.lineWidth = 1.5; ctx.strokeStyle = colors.ink;
      [pad.x1 + 2, pad.x2 - 2].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, pad.y); ctx.lineTo(x, pad.y - 14); ctx.stroke(); ctx.fillStyle = colors.accent3; ctx.beginPath(); ctx.moveTo(x, pad.y - 14); ctx.lineTo(x + (x < 160 ? 8 : -8), pad.y - 11); ctx.lineTo(x, pad.y - 8); ctx.fill(); });
      // lander
      ctx.save(); ctx.translate(s.x, s.y);
      if (s.state === 'crashed') ctx.rotate(0.6);
      if (s.flame) {
        ctx.fillStyle = colors.accent3;
        ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(0, 16 + Math.random() * 8); ctx.lineTo(5, 8); ctx.fill();
      }
      ctx.lineWidth = 2; ctx.strokeStyle = colors.ink; ctx.fillStyle = colors.card;
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -9, 5, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 6); ctx.lineTo(-11, 12); ctx.moveTo(7, 6); ctx.lineTo(11, 12); ctx.stroke();
      ctx.restore();
      // HUD
      ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = colors.soft;
      ctx.fillText(`fuel ${Math.max(0, s.fuel).toFixed(0)}`, 10, 18);
      ctx.fillText(`vy ${s.vy.toFixed(2)}`, 10, 32);
      ctx.fillStyle = s.vy < 0.9 ? colors.accent2 : colors.accent; ctx.fillRect(80, 10, Math.min(60, s.vy * 40), 4);
    }
    let last = 0;
    function loop(ts) { const k = last ? Math.min(3, (ts - last) / 16.67) : 1; last = ts; update(k); draw(); raf = requestAnimationFrame(loop); }
    reset(); draw();
    whenVisible(canvas, () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }, () => { cancelAnimationFrame(raf); raf = null; });
    onTheme(draw);
    $('#landerReset').addEventListener('click', reset);
    const thrust = $('#thrust');
    const on = (e) => { e.preventDefault(); start(); keys.up = true; thrust.classList.add('pressed'); };
    const off = () => { keys.up = false; thrust.classList.remove('pressed'); };
    thrust.addEventListener('pointerdown', on); thrust.addEventListener('pointerup', off); thrust.addEventListener('pointerleave', off); thrust.addEventListener('pointercancel', off);
    thrust.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(e); });
    thrust.addEventListener('keyup', off); thrust.addEventListener('blur', off);
    // Tap left/right side of canvas to steer on touch
    canvas.addEventListener('pointerdown', (e) => { start(); const p = localPoint(canvas, e, W, H); keys[p.x < W / 2 ? 'left' : 'right'] = true; keys.up = true; canvas.setPointerCapture(e.pointerId); });
    const release = () => { keys.left = keys.right = keys.up = false; };
    ['pointerup', 'pointercancel', 'blur'].forEach((ev) => canvas.addEventListener(ev, release));
    const map = { ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
    canvas.addEventListener('keydown', (e) => {
      if (!map[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if ((s.state === 'landed' || s.state === 'crashed') && e.key === 'ArrowUp' && !e.repeat) reset();
      start(); keys[map[e.key]] = true;
    });
    addEventListener('keyup', (e) => { if (map[e.key]) keys[map[e.key]] = false; });
  })();

  /* =========================================================
     Bank queue simulation (M/M/1)
     ========================================================= */
  (function queue() {
    const canvas = $('#queue'), W = 360, H = 240;
    const ctx = setupCanvas(canvas, W, H);
    const lambdaIn = $('#lambda'), qLenEl = $('#qLen'), servedEl = $('#qServed');
    const MU = 0.75; // service rate / s
    const TELLER_X = 300, SPOT = 30;
    let people = [], served = 0, nextArrival = 0, serving = null, serviceEnd = 0, last = 0, raf = null, t = 0;
    const expRand = (rate) => -Math.log(1 - Math.random()) / rate;
    const hues = () => [colors.accent, colors.accent2, colors.accent3, colors.soft];

    function update(dt) {
      t += dt;
      const lambda = +lambdaIn.value;
      if (t >= nextArrival) { people.push({ x: -10, y: 150, c: Math.floor(Math.random() * 4), leaving: false }); nextArrival = t + expRand(lambda); }
      if (!serving && people.length && !people[0].leaving && Math.abs(people[0].x - (TELLER_X - 40)) < 2) { serving = people[0]; serviceEnd = t + expRand(MU); }
      if (serving && t >= serviceEnd) { serving.leaving = true; serving = null; served++; }
      const waiting = people.filter((p) => !p.leaving);
      waiting.forEach((p, i) => {
        const target = TELLER_X - 40 - i * SPOT;
        p.x += Math.max(-3, Math.min(3, (target - p.x) * 0.12));
      });
      people.forEach((p) => { if (p.leaving) { p.y += 1.6; p.x += 1.2; } });
      people = people.filter((p) => p.y < H + 30);
      qLenEl.textContent = Math.max(0, waiting.length - (serving ? 1 : 0));
      servedEl.textContent = served;
    }
    function person(p, bob) {
      const y = p.y + (bob ? Math.sin(t * 8 + p.x) * 1.2 : 0);
      ctx.strokeStyle = colors.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.fillStyle = hues()[p.c];
      ctx.beginPath(); ctx.arc(p.x, y - 22, 7, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x, y - 15); ctx.lineTo(p.x, y + 2);
      ctx.moveTo(p.x - 8, y - 8); ctx.lineTo(p.x + 8, y - 8);
      ctx.moveTo(p.x, y + 2); ctx.lineTo(p.x - 6, y + 14); ctx.moveTo(p.x, y + 2); ctx.lineTo(p.x + 6, y + 14);
      ctx.stroke();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = colors.faint; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 166); ctx.lineTo(W, 166); ctx.stroke(); ctx.setLineDash([]);
      // teller desk
      ctx.fillStyle = colors.accentSoft; ctx.strokeStyle = colors.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(TELLER_X, 96, 46, 70); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(TELLER_X, 120); ctx.lineTo(TELLER_X + 46, 120); ctx.stroke();
      ctx.font = '22px Caveat, cursive'; ctx.fillStyle = colors.ink; ctx.fillText('BANK', TELLER_X - 2, 88);
      ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = colors.soft;
      ctx.fillText(`λ=${(+lambdaIn.value).toFixed(2)}/s  μ=${MU}/s  ρ=${(lambdaIn.value / MU).toFixed(2)}`, 10, 20);
      if (lambdaIn.value / MU >= 1) { ctx.fillStyle = colors.accent; ctx.fillText('ρ ≥ 1 → queue grows without bound', 10, 36); }
      people.forEach((p) => person(p, !p.leaving && p !== serving));
      if (serving) { // progress ring
        ctx.strokeStyle = colors.accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(serving.x, serving.y - 44, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ((t % 1))); ctx.stroke();
      }
    }
    function loop(ts) { const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; update(dt); draw(); raf = requestAnimationFrame(loop); }
    draw();
    whenVisible(canvas, () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }, () => { cancelAnimationFrame(raf); raf = null; });
    onTheme(draw);
  })();

  /* =========================================================
     Doodle pad
     ========================================================= */
  (function pad() {
    const canvas = $('#pad'), W = 360, H = 240;
    const ctx = setupCanvas(canvas, W, H);
    let strokes = [], cur = null, colorKey = 'ink';
    const colorOf = (k) => ({ ink: colors.ink, accent: colors.accent, accent2: colors.accent2 })[k];
    function hint() {
      ctx.font = '26px Caveat, cursive'; ctx.fillStyle = colors.faint; ctx.textAlign = 'center';
      ctx.fillText(matchMedia('(pointer: coarse)').matches && !canvas.classList.contains('armed') ? 'tap, then draw here ✎' : 'draw something here ✎', W / 2, H / 2); ctx.textAlign = 'start';
    }
    function render() {
      ctx.clearRect(0, 0, W, H);
      if (!strokes.length) return hint();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      strokes.forEach((st) => {
        ctx.strokeStyle = colorOf(st.c); ctx.lineWidth = 3;
        ctx.beginPath();
        st.pts.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else { const prev = st.pts[i - 1]; ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + p.x) / 2, (prev.y + p.y) / 2); }
        });
        ctx.stroke();
      });
    }
    // On touch the first tap switches drawing on, so the page can scroll past the pad
    let armed = false;
    const arm = (v) => { armed = v; canvas.classList.toggle('armed', v); render(); };
    canvas.addEventListener('click', (e) => { if (e.pointerType === 'touch' && !armed) arm(true); });
    document.addEventListener('pointerdown', (e) => { if (armed && !e.target.closest('.play-card')?.contains(canvas)) arm(false); });
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !armed) return; cur = { c: colorKey, pts: [localPoint(canvas, e, W, H)] }; strokes.push(cur); canvas.setPointerCapture(e.pointerId); render(); });
    canvas.addEventListener('pointermove', (e) => { if (cur) { cur.pts.push(localPoint(canvas, e, W, H)); render(); } });
    const end = () => { cur = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    $('#padClear').addEventListener('click', () => { strokes = []; render(); });
    $('#padSave').addEventListener('click', () => {
      const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
      const o = out.getContext('2d'); o.fillStyle = colors.paper; o.fillRect(0, 0, out.width, out.height); o.drawImage(canvas, 0, 0);
      const a = document.createElement('a'); a.download = 'doodle.png'; a.href = out.toDataURL('image/png'); a.click();
    });
    $$('#swatches .sw').forEach((b) => b.addEventListener('click', () => {
      $$('#swatches .sw').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); }); colorKey = b.dataset.c;
    }));
    onTheme(render); // strokes are stored by colour role, so they re-tint with the theme
    render();
  })();

  /* ---------- Email links ----------
     mailto: silently does nothing when no desktop mail app is set up, so we
     also copy the address and offer a Gmail compose link as a fallback. */
  const toast = $('#toast');
  let toastTimer;
  function showToast(text, email) {
    $('#toastText').textContent = text;
    $('#toastGmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.classList.remove('show'); setTimeout(() => { toast.hidden = true; }, 300); }, 6000);
  }
  $$('[data-email]').forEach((a) => a.addEventListener('click', async () => {
    const email = a.dataset.email;
    let copied = false;
    try { await navigator.clipboard.writeText(email); copied = true; } catch {}
    showToast(copied ? `Copied ${email}` : email, email);
  }));

  document.fonts?.ready.then(emitTheme); // canvas text needs the web fonts

  /* ---------- Footer ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
