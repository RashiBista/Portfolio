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
    if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(e.target.tagName)) toggleTheme();
  });

  /* ---------- Mobile menu ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));

  /* ---------- Path drawing helpers ---------- */
  const prepDraw = (scope = document) => $$('.draw, .modal-art .art, .modal-art .art-accent', scope).forEach((p) => {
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
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${current}`));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Typed text ---------- */
  const phrases = ['training RL agents.', 'building GraphRAG pipelines.', 'shipping Django apps.', 'writing TCP servers in C.', 'doodling in notebooks.'];
  const typedEl = $('#typed');
  if (reducedMotion) typedEl.textContent = phrases[0];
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

  /* ---------- Counters ---------- */
  const countObs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, target = +el.dataset.count, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    countObs.unobserve(el);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countObs.observe(el));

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

  /* =========================================================
     Projects
     ========================================================= */
  const GH = 'https://github.com/RashiBista/';
  const art = {
    pet: `<svg viewBox="0 0 300 150"><g class="art-anim"><ellipse class="art-fill" cx="150" cy="95" rx="22" ry="18"/><ellipse class="art-fill" cx="118" cy="62" rx="10" ry="13"/><ellipse class="art-fill" cx="140" cy="48" rx="10" ry="13"/><ellipse class="art-fill" cx="162" cy="48" rx="10" ry="13"/><ellipse class="art-fill" cx="184" cy="62" rx="10" ry="13"/></g><path class="art-accent" d="M40 120 h40 M60 100 v40"/><path class="art" d="M230 40 h36 v28 h-36 z M236 50 h24 M236 58 h16"/></svg>`,
    graph: `<svg viewBox="0 0 300 150"><path class="art" d="M70 40 L140 75 L220 35 M140 75 L110 120 M140 75 L200 115 M220 35 L250 90 L200 115 M70 40 L50 100 L110 120"/><g class="art-anim"><circle class="art-fill" cx="140" cy="75" r="14"/></g><circle class="art-fill2" cx="70" cy="40" r="9"/><circle class="art-fill2" cx="220" cy="35" r="9"/><circle class="art-fill2" cx="110" cy="120" r="9"/><circle class="art-fill2" cx="200" cy="115" r="9"/><circle class="art-fill2" cx="250" cy="90" r="7"/><circle class="art-fill2" cx="50" cy="100" r="7"/></svg>`,
    lander: `<svg viewBox="0 0 300 150"><path class="art" d="M10 130 L60 110 L90 125 L120 128 L180 128 L210 105 L250 118 L290 100"/><path class="art-accent" d="M120 128 h60"/><g class="art-anim"><path class="art-fill" d="M138 50 h24 l6 20 h-36 z"/><path class="art" d="M134 70 l-8 18 M166 70 l8 18 M150 70 v8"/><path class="art-accent" d="M144 82 l6 14 l6 -14"/></g><circle class="art" cx="60" cy="30" r="2"/><circle class="art" cx="240" cy="40" r="2"/><circle class="art" cx="200" cy="20" r="1.5"/></svg>`,
    fraud: `<svg viewBox="0 0 300 150"><rect class="art-fill2" x="60" y="40" width="130" height="80" rx="10"/><path class="art" d="M60 62 h130 M76 100 h40"/><g class="art-anim"><circle class="art-fill" cx="210" cy="70" r="26"/><path class="art" d="M229 89 l22 22"/><path class="art-accent" d="M200 62 l20 16 M220 62 l-20 16"/></g></svg>`,
    asl: `<svg viewBox="0 0 300 150"><rect class="art" x="70" y="20" width="160" height="110" rx="6" stroke-dasharray="6 6"/><g class="art-anim"><path class="art-fill" d="M130 120 v-40 l-10 -30 a6 6 0 0 1 11 -3 l9 24 v-30 a6 6 0 0 1 12 0 v28 v-32 a6 6 0 0 1 12 0 v34 v-26 a6 6 0 0 1 12 0 v45 c0 18 -12 30 -30 30 z"/></g><path class="art-accent" d="M70 20 h30 M70 20 v20 M230 130 h-30 M230 130 v-20"/><text x="236" y="34" font-family="JetBrains Mono" font-size="13" fill="currentColor">A 0.97</text></svg>`,
    asl2: `<svg viewBox="0 0 300 150"><g font-family="Caveat" font-size="38" fill="currentColor"><text x="60" y="60">A</text><text x="120" y="60">B</text><text x="180" y="60">C</text><text x="60" y="120">D</text><text x="180" y="120">F</text></g><g class="art-anim"><rect class="art-fill" x="110" y="80" width="44" height="50" rx="6"/><text x="122" y="118" font-family="Caveat" font-size="34" fill="currentColor">E</text></g></svg>`,
    life: `<svg viewBox="0 0 300 150"><g class="art-anim">${[[130,40],[150,60],[110,80],[130,80],[150,80]].map(([x,y])=>`<rect class="art-fill" x="${x}" y="${y}" width="18" height="18" rx="3"/>`).join('')}</g>${[[200,40],[220,40],[240,40],[60,100],[60,80],[60,120]].map(([x,y])=>`<rect class="art-fill2" x="${x}" y="${y}" width="18" height="18" rx="3"/>`).join('')}</svg>`,
    rps: `<svg viewBox="0 0 300 150"><rect class="art" x="30" y="45" width="70" height="50" rx="6"/><rect class="art" x="200" y="45" width="70" height="50" rx="6"/><path class="art-accent" d="M100 62 h100 M200 80 h-100" stroke-dasharray="6 6"/><g class="art-anim"><circle class="art-fill" cx="150" cy="40" r="14"/><text x="140" y="46" font-size="16">✊</text></g><text x="44" y="76" font-family="JetBrains Mono" font-size="12" fill="currentColor">client</text><text x="212" y="76" font-family="JetBrains Mono" font-size="12" fill="currentColor">server</text><text x="128" y="118" font-family="JetBrains Mono" font-size="12" fill="currentColor">TCP</text></svg>`,
    queue: `<svg viewBox="0 0 300 150"><rect class="art-fill2" x="220" y="40" width="50" height="70" rx="6"/><path class="art" d="M220 70 h50"/>${[60,100,140,180].map((x)=>`<g class="art-anim"><circle class="art-fill" cx="${x}" cy="74" r="10"/><path class="art" d="M${x} 84 v20 M${x-10} 94 h20 M${x} 104 l-8 14 M${x} 104 l8 14"/></g>`).join('')}</svg>`,
    photo: `<svg viewBox="0 0 300 150"><g transform="rotate(-8 110 75)"><rect class="art-fill2" x="70" y="30" width="80" height="90" rx="3"/><path class="art" d="M80 100 l20 -24 l16 16 l10 -10 l14 18"/></g><g class="art-anim" transform="rotate(6 190 75)"><rect class="art-fill" x="150" y="28" width="80" height="90" rx="3"/><circle class="art" cx="190" cy="65" r="14"/></g></svg>`,
    bg: `<svg viewBox="0 0 300 150"><rect class="art" x="50" y="25" width="90" height="100" rx="6" stroke-dasharray="4 5"/><rect class="art-fill2" x="160" y="25" width="90" height="100" rx="6"/><g class="art-anim"><circle class="art-fill" cx="205" cy="62" r="14"/><path class="art-fill" d="M180 125 c0 -30 50 -30 50 0 z"/></g><circle class="art" cx="95" cy="62" r="14"/><path class="art" d="M70 125 c0 -30 50 -30 50 0"/><path class="art-accent" d="M140 75 h20 l-6 -6 M160 75 l-6 6"/></svg>`,
    more: `<svg viewBox="0 0 300 150"><g class="art-anim"><path class="art-accent" d="M150 40 v70 M115 75 h70"/></g><circle class="art" cx="150" cy="75" r="46" stroke-dasharray="6 7"/></svg>`,
  };

  const projects = [
    { id: 'pet', title: 'PetCentre', cat: 'web', label: 'Web platform', repo: 'PetCenter', pin: '--accent',
      short: 'Django platform connecting pet owners with vets — bookings, chat, reminders and an AI assistant.',
      desc: 'A full Django web platform that connects pet owners with veterinarians. Several standalone prototypes (chatbot, notifications, pet profiles, search, RAG) were merged into one unified app.',
      points: ['Appointment booking backed by real vet-managed availability', 'Real-time chat between owners and vets', 'Medicine dictionary with location-aware vet search', 'AI assistant plus appointment & vaccination reminders'],
      stack: ['Django', 'Python', 'WebSockets', 'RAG', 'SQL'] },
    { id: 'graph', title: 'GraphRAG', cat: 'ml', label: 'LLMs · Retrieval', repo: 'GraphRAG',
      short: 'Knowledge graph + vector search + LLM to answer questions that span many documents.',
      desc: 'Graph-based Retrieval-Augmented Generation: combines a knowledge graph, vector search and an LLM to answer questions that require connecting information across multiple documents.',
      points: ['Entity & relation extraction into a knowledge graph', 'Hybrid graph traversal + vector retrieval', 'Multi-hop question answering grounded in sources'],
      stack: ['Python', 'LLMs', 'Knowledge graphs', 'Embeddings', 'Jupyter'] },
    { id: 'lander', title: 'Lunar Lander RL', cat: 'ml sim', label: 'Reinforcement learning', repo: 'lunar-lander-rl',
      short: 'PPO agent, custom rewards, reward hacking demonstrated — and fixed with potential-based shaping.',
      desc: 'A controlled study of reward shaping on LunarLander-v3: what happens when you reward the wrong thing, and how to fix it — with reproducible multi-seed results.',
      points: ['Baseline PPO agent on standard rewards', 'Custom reward functions to steer behaviour', 'Documented reward hacking, fixed with potential-based shaping', 'Multi-seed experiments for reproducibility'],
      stack: ['PPO', 'Gymnasium', 'Stable-Baselines3', 'Python'] },
    { id: 'fraud', title: 'Fraud Detection', cat: 'ml', label: 'Classification', repo: 'Fraud_Detection',
      short: 'Credit-card fraud classifier with preprocessing and SMOTE for heavy class imbalance.',
      desc: 'A machine-learning credit card fraud detection system built on transaction data, with careful preprocessing and SMOTE to handle extreme class imbalance.',
      points: ['Preprocessing & feature scaling of transaction data', 'SMOTE oversampling for the minority class', 'Compared classification models on precision/recall'],
      stack: ['scikit-learn', 'SMOTE', 'pandas', 'Jupyter'] },
    { id: 'asl', title: 'Real-time ASL Detector', cat: 'ml', label: 'Computer vision', repo: 'RealTime_ASLDetector',
      short: 'CNN + YOLO working together to recognise American Sign Language in real time.',
      desc: 'A real-time American Sign Language detector that pairs YOLO hand localisation with a CNN classifier to recognise signs from a live camera feed.',
      points: ['YOLO for fast hand detection', 'CNN classifier on the cropped hand region', 'Runs live on a webcam stream'],
      stack: ['YOLO', 'CNN', 'OpenCV', 'Python'] },
    { id: 'asl2', title: 'ASL Alphabet Model', cat: 'ml', label: 'Computer vision', repo: 'ASLL',
      short: 'Image model trained to recognise the ASL fingerspelling alphabet.',
      desc: 'A model created to detect alphabet letters from American Sign Language hand shapes — the groundwork for the real-time detector.',
      points: ['Image dataset preparation & augmentation', 'CNN-based alphabet classification'],
      stack: ['CNN', 'Python', 'Jupyter'] },
    { id: 'life', title: "Game of Life", cat: 'sim', label: 'Simulation', repo: 'Game_of_Life',
      short: "Conway's cellular automaton in Python — try the live version in the Playground below.",
      desc: "A take on Conway's Game of Life built in Python with tkinter — simple rules, surprisingly rich emergent behaviour.",
      points: ['Interactive grid with tkinter', 'Classic B3/S23 rules', 'Reworked from an earlier initial-vision prototype'],
      stack: ['Python', 'tkinter'] },
    { id: 'rps', title: 'Multiplayer RPS', cat: 'systems', label: 'Networking · C', repo: 'MyltiPlayer_RockPaperSissors',
      short: 'Rock-Paper-Scissors over TCP using UNIX POSIX sockets in C.',
      desc: 'A UNIX/POSIX-based multiplayer Rock-Paper-Scissors game in C, using the TCP protocol to connect players and run each round.',
      points: ['Client/server architecture over TCP sockets', 'POSIX system calls for process & connection handling', 'Turn-based protocol design'],
      stack: ['C', 'POSIX', 'TCP', 'Linux'] },
    { id: 'queue', title: 'Bank Queuing', cat: 'sim', label: 'Simulation', repo: 'Bank-Queuing',
      short: 'Single-server bank queue simulation — there’s an interactive version in the Playground.',
      desc: 'A simulation of a single-server bank queue, exploring how arrival and service rates shape waiting times.',
      points: ['Random arrivals and service times', 'Queue length & waiting-time statistics'],
      stack: ['Python', 'Simulation', 'Jupyter'] },
    { id: 'photo', title: 'Photo-Book', cat: 'web', label: 'Frontend', repo: 'Photo-Book',
      short: 'A creative photo-sharing website.',
      desc: 'A creative photo sharing website built with JavaScript.',
      points: ['Gallery-style layout for sharing photos', 'Vanilla JavaScript interactions'],
      stack: ['JavaScript', 'HTML', 'CSS'] },
    { id: 'bg', title: 'Background Remover', cat: 'ml', label: 'Image tool', repo: 'background',
      short: 'A small Python program that removes the background from images.',
      desc: 'A simple Python program that removes the background from images — handy, quick and scriptable.',
      points: ['Foreground segmentation on any image', 'Exports transparent PNGs'],
      stack: ['Python', 'Image processing'] },
    { id: 'more', title: 'More on GitHub', cat: 'ml web systems sim', label: '25 public repos', repo: '', link: 'https://github.com/RashiBista?tab=repositories',
      short: 'OpenCV experiments, search, a budget tracker, open-source contributions and more.',
      desc: 'There is a lot more in the sketchbook: OpenCV studies, a simple search engine, a budget tracker, a to-do app, and contributions to open-source projects like kana-dojo.',
      points: ['OpenCV learning notebooks', 'Budget tracking app in Python', 'Open-source contributions'],
      stack: ['Python', 'JavaScript', 'Java'] },
  ];

  const grid = $('#projectsGrid');
  const pins = ['var(--accent)', 'var(--accent2)', 'var(--accent3)'];
  grid.innerHTML = projects.map((p, i) => `
    <button class="project reveal" data-cat="${p.cat}" data-id="${p.id}" style="--r:${[-1.6, 1.2, -0.6, 1.8, -1.2, 0.8][i % 6]}deg; --pin:${pins[i % 3]}" aria-label="Open details for ${p.title}">
      <span class="pin" aria-hidden="true"></span>
      <span class="thumb" aria-hidden="true">${art[p.id]}</span>
      <span class="open-hint" aria-hidden="true">open ↗</span>
      <span class="p-body">
        <span class="p-cat">${p.label}</span>
        <h3>${p.title}</h3>
        <p>${p.short}</p>
        <ul class="chips">${p.stack.slice(0, 4).map((s) => `<li>${s}</li>`).join('')}</ul>
      </span>
    </button>`).join('');
  observeReveal();

  // Filters
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    $$('.filter').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', b === btn); });
    const f = btn.dataset.filter;
    $$('.project').forEach((card) => {
      const show = f === 'all' || card.dataset.cat.split(' ').includes(f);
      card.classList.toggle('hide', !show);
      if (show && !reducedMotion) card.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: getComputedStyle(card).transform === 'none' ? 'none' : getComputedStyle(card).transform }], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }));

  // Modal
  const modal = $('#modal');
  let lastFocus = null;
  function openModal(id) {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    lastFocus = document.activeElement;
    $('#modalArt').innerHTML = art[p.id];
    prepDraw($('#modalArt'));
    $('#modalKicker').textContent = p.label;
    $('#modalTitle').textContent = p.title;
    $('#modalDesc').textContent = p.desc;
    $('#modalPoints').innerHTML = p.points.map((t) => `<li>${t}</li>`).join('');
    $('#modalStack').innerHTML = p.stack.map((s) => `<li>${s}</li>`).join('');
    const link = $('#modalLink');
    link.href = p.link || GH + p.repo;
    link.textContent = p.link ? 'Browse all repositories →' : 'View on GitHub →';
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    $('.modal-close', modal).focus();
  }
  function closeModal() {
    if (modal.hidden) return;
    const done = () => { modal.hidden = true; modal.classList.remove('closing'); document.body.classList.remove('no-scroll'); lastFocus && lastFocus.focus(); };
    if (reducedMotion) return done();
    modal.classList.add('closing');
    setTimeout(done, 280);
  }
  grid.addEventListener('click', (e) => { const c = e.target.closest('.project'); if (c) openModal(c.dataset.id); });
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
  addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') { // simple focus trap
      const f = $$('button, a[href]', modal);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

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
      if (e.target.closest('a, button, canvas, input, .modal')) return;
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
    canvas.addEventListener('pointerdown', (e) => { painting = true; const p = localPoint(canvas, e, W, H); paintVal = cells[idx(Math.floor(p.x / S), Math.floor(p.y / S))] ? 0 : 1; paint(e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => painting && paint(e));
    canvas.addEventListener('pointerup', () => { painting = false; });
  })();

  /* =========================================================
     Lunar lander mini-game
     ========================================================= */
  (function lander() {
    const canvas = $('#lander'), W = 360, H = 240;
    const ctx = setupCanvas(canvas, W, H);
    const status = $('#landerStatus');
    const G = 0.018, THRUST = 0.045, SIDE = 0.022;
    let s, keys = { up: false, left: false, right: false }, raf = null, visible = false;
    const stars = Array.from({ length: 26 }, () => [Math.random() * W, Math.random() * H * 0.6, Math.random() * 1.2 + 0.4]);
    const terrain = [[0, 200], [40, 186], [80, 205], [120, 214], [130, 214], [190, 214], [215, 192], [260, 202], [300, 180], [330, 196], [360, 188]];
    const pad = { x1: 130, x2: 190, y: 214 };

    function reset() { s = { x: 60 + Math.random() * 240, y: 30, vx: (Math.random() - 0.5) * 0.8, vy: 0, fuel: 100, state: 'fly', flame: 0 }; status.textContent = 'land softly · ↑ ← →'; }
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
    whenVisible(canvas, () => { visible = true; if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }, () => { visible = false; cancelAnimationFrame(raf); raf = null; });
    onTheme(draw);
    $('#landerReset').addEventListener('click', reset);
    const thrust = $('#thrust');
    const on = (e) => { e.preventDefault(); keys.up = true; thrust.classList.add('pressed'); };
    const off = () => { keys.up = false; thrust.classList.remove('pressed'); };
    thrust.addEventListener('pointerdown', on); thrust.addEventListener('pointerup', off); thrust.addEventListener('pointerleave', off); thrust.addEventListener('pointercancel', off);
    // Tap left/right side of canvas to steer on touch
    canvas.addEventListener('pointerdown', (e) => { const p = localPoint(canvas, e, W, H); keys[p.x < W / 2 ? 'left' : 'right'] = true; keys.up = true; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', () => { keys.left = keys.right = keys.up = false; });
    const map = { ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
    addEventListener('keydown', (e) => { if (visible && map[e.key] && modal.hidden) { keys[map[e.key]] = true; if (e.key.startsWith('Arrow')) e.preventDefault(); if (s.state !== 'fly' && e.key === 'ArrowUp') reset(); } });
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
      ctx.fillText('draw something here ✎', W / 2, H / 2); ctx.textAlign = 'start';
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
    canvas.addEventListener('pointerdown', (e) => { cur = { c: colorKey, pts: [localPoint(canvas, e, W, H)] }; strokes.push(cur); canvas.setPointerCapture(e.pointerId); render(); });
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
      $$('#swatches .sw').forEach((x) => x.classList.toggle('active', x === b)); colorKey = b.dataset.c;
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

  /* ---------- Footer ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
