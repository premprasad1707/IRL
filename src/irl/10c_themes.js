/* ===================== IRL DYNAMIC CATEGORY WALLPAPER SYSTEM =====================
   CategoryThemeProvider – single source of truth for the active category; drives CSS variables + backgrounds
   CategoryWallpaperLoader – lazy/decoded loading, luminance measurement, fallback wallpaper, cache
   DynamicCategoryBackground – crossfading wallpaper layers + adaptive overlay + category particles
   CategoryCard / CategoryHero – reusable category components used across Problem Center, Innovation Hub,
   AI Assistant, organization recommendations, dashboards and news. */
const T = IRL.themes = (() => {
  const EMB = IRL.__WALLPAPERS__ || {};
  const api = {};
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- centralized category-theme configuration ----------
     id | name | wallpaper (embedded desktop / mobile / thumb WebP) | accent | gradient | icon | description | particles (animation settings) */
  const P = (shape, color, count, speed, drift = 'up', extra = {}) => Object.assign({ shape, color, count, speed, drift }, extra);
  const BUILTIN = [
    { id: 'default', name: 'IRL', accent: '#2563EB', gradient: ['#0B1E33', '#2563EB'], icon: 'atom', description: 'Scientific and futuristic — innovation across every category.', particles: P('orb', '#7DD3FC', 26, .35, 'up', { twinkle: true }), keywords: ['innovation', 'research', 'technology', 'irl'] },
    { id: 'environment', name: 'Environment', accent: '#10B981', gradient: ['#064E3B', '#059669'], icon: 'leaf', description: 'Green forests, mountains, trees, biodiversity, natural landscapes and reforestation.', particles: P('leaf', '#86EFAC', 18, .5, 'down', { rotate: true }), keywords: ['forest', 'mountain', 'tree', 'biodiversity', 'landscape', 'reforestation', 'green', 'deforestation'] },
    { id: 'water', name: 'Water', accent: '#0EA5E9', gradient: ['#0C4A6E', '#0284C7'], icon: 'droplets', description: 'Rivers, waterfalls, oceans, lakes, clean drinking water and water conservation.', particles: P('drop', '#7DD3FC', 22, .45, 'up'), keywords: ['river', 'waterfall', 'ocean', 'lake', 'drinking water', 'water', 'conservation', 'groundwater', 'contamination'] },
    { id: 'air-pollution', name: 'Air Pollution', accent: '#6366F1', gradient: ['#1E1B4B', '#4F46E5'], icon: 'wind', description: 'Clean blue skies, atmospheric visuals, urban pollution, green cities and air quality monitoring.', particles: P('orb', '#C7D2FE', 22, .25, 'up', { twinkle: true }), keywords: ['air', 'pollution', 'smog', 'sky', 'monitoring', 'emissions', 'pm2.5', 'air quality'] },
    { id: 'agriculture', name: 'Agriculture', accent: '#84CC16', gradient: ['#1A2E05', '#4D7C0F'], icon: 'sprout', description: 'Green agricultural fields, crops, organic farming, smart farming and agricultural technology.', particles: P('grain', '#BEF264', 20, .35, 'down'), keywords: ['agriculture', 'farm', 'crop', 'organic', 'farming', 'irrigation', 'soil', 'farmer'] },
    { id: 'wildlife', name: 'Wildlife', accent: '#F97316', gradient: ['#431407', '#C2410C'], icon: 'paw-print', description: 'Forest ecosystems, wild animals, biodiversity, wildlife conservation and natural habitats.', particles: P('orb', '#FDE68A', 20, .3, 'up', { twinkle: true }), keywords: ['wildlife', 'animal', 'species', 'habitat', 'conservation', 'tiger', 'poaching', 'biodiversity'] },
    { id: 'energy', name: 'Energy', accent: '#EAB308', gradient: ['#422006', '#A16207'], icon: 'zap', description: 'Solar panels, wind turbines, renewable energy, hydroelectric power and sustainable electricity.', particles: P('spark', '#FDE68A', 22, .45, 'up'), keywords: ['energy', 'solar', 'wind', 'turbine', 'renewable', 'electricity', 'hydro', 'power', 'battery', 'grid'] },
    { id: 'transportation', name: 'Transportation', accent: '#06B6D4', gradient: ['#164E63', '#0E7490'], icon: 'car', description: 'Smart mobility, electric vehicles, modern roads and futuristic transportation systems.', particles: P('streak', '#67E8F9', 14, .9, 'right'), keywords: ['transport', 'traffic', 'vehicle', 'ev', 'electric', 'road', 'transit', 'mobility', 'metro', 'emissions'] },
    { id: 'climate-change', name: 'Climate Change', accent: '#F97316', gradient: ['#431407', '#EA580C'], icon: 'globe', description: 'Planet Earth, glaciers, climate action, global warming and sustainable ecosystems.', particles: P('snow', '#E0F2FE', 16, .4, 'down', { rotate: true }), keywords: ['climate', 'glacier', 'warming', 'carbon', 'emission', 'flood', 'drought', 'sea level'] },
    { id: 'waste-management', name: 'Waste Management', accent: '#14B8A6', gradient: ['#134E4A', '#0F766E'], icon: 'recycle', description: 'Recycling facilities, waste segregation, circular economy, clean cities and sustainable waste processing.', particles: P('square', '#5EEAD4', 18, .35, 'up', { rotate: true }), keywords: ['waste', 'recycling', 'garbage', 'plastic', 'segregation', 'circular', 'landfill', 'compost'] },
    { id: 'healthcare', name: 'Healthcare', accent: '#EC4899', gradient: ['#4C0519', '#BE185D'], icon: 'heart-pulse', description: 'Medical research, hospitals, biotechnology, healthcare innovation and public health.', particles: P('plus', '#FBCFE8', 16, .3, 'up'), keywords: ['health', 'medical', 'hospital', 'disease', 'diagnosis', 'vaccine', 'biotechnology', 'patient', 'public health'] },
    { id: 'education', name: 'Education', accent: '#8B5CF6', gradient: ['#2E1065', '#6D28D9'], icon: 'graduation-cap', description: 'Modern classrooms, laboratories, research facilities, digital learning and educational technology.', particles: P('square', '#DDD6FE', 16, .3, 'up', { rotate: true }), keywords: ['education', 'school', 'student', 'classroom', 'learning', 'literacy', 'teaching', 'skill'] },
    { id: 'rural-development', name: 'Rural Development', accent: '#A855F7', gradient: ['#3B0764', '#7E22CE'], icon: 'home', description: 'Indian villages, rural infrastructure, sustainable development, village innovation and smart agriculture.', particles: P('grain', '#E9D5FF', 16, .3, 'down'), keywords: ['rural', 'village', 'farmer', 'livelihood', 'countryside', 'agriculture', 'sanitation'] },
    { id: 'smart-cities', name: 'Smart Cities', accent: '#3B82F6', gradient: ['#172554', '#1D4ED8'], icon: 'building-2', description: 'Futuristic cities, smart infrastructure, intelligent traffic systems and sustainable urban development.', particles: P('orb', '#93C5FD', 22, .3, 'up', { twinkle: true }), keywords: ['city', 'urban', 'smart', 'traffic', 'infrastructure', 'iot', 'sensor', 'parking', 'housing'] },
    { id: 'food-security', name: 'Food Security', accent: '#CA8A04', gradient: ['#422006', '#CA8A04'], icon: 'wheat', description: 'Organic farming, food production, sustainable agriculture, food storage and agricultural research.', particles: P('grain', '#FDE68A', 16, .35, 'down'), keywords: ['food', 'hunger', 'grain', 'storage', 'nutrition', 'harvest', 'supply', 'crop'] },
    { id: 'public-safety', name: 'Public Safety', accent: '#EF4444', gradient: ['#450A0A', '#B91C1C'], icon: 'shield-alert', description: 'Disaster management, emergency response, public infrastructure and safety technology.', particles: P('streak', '#FECACA', 10, 1, 'down', { diagonal: true }), keywords: ['safety', 'disaster', 'emergency', 'flood', 'earthquake', 'rescue', 'alert', 'security', 'accident'] },
  ];
  const OTHER = { id: 'other', name: 'Other Real-World Problems', accent: '#64748B', gradient: ['#0F172A', '#475569'], icon: 'circle-help', description: 'Other real-world problems that do not fit the existing categories.', particles: P('orb', '#CBD5E1', 16, .25, 'up'), keywords: ['other', 'general', 'civic', 'community'] };
  api.BUILTIN = BUILTIN;
  api.isBuiltin = (id) => BUILTIN.some((b) => b.id === id) || id === 'other';
  api.categoryIds = () => BUILTIN.filter((b) => b.id !== 'default').map((b) => b.id).concat(S.all('categories').map((c) => c.id));

  /* ---------- theme lookup: built-in → custom category → admin override ---------- */
  const override = (id) => { const o = S.find('theme_overrides', (r) => r.categoryId === id); return o ? o.theme : null; };
  api.get = (id) => {
    let base = BUILTIN.find((b) => b.id === id) || null;
    if (!base && id === 'other') base = OTHER;
    if (!base) base = S.get('categories', id);
    if (!base) base = BUILTIN[0];
    const ov = override(base.id);
    const t = Object.assign({}, base, ov || {});
    t.wallpaper = (ov && ov.wallpaper) || EMB[base.id] || null;
    if (!t.particles) t.particles = P('orb', t.accent, 18, .3, 'up');
    return t;
  };
  api.categories = () => BUILTIN.filter((b) => b.id !== 'default').map((b) => api.get(b.id)).concat([api.get('other')], S.all('categories').map((c) => api.get(c.id)));
  api.all = () => [api.get('default')].concat(api.categories());
  api.emb = EMB;

  /* ---------- CategoryWallpaperLoader ---------- */
  const cache = new Map();
  api.reducedMotion = reducedMotion;
  api.variant = () => ((window.innerWidth || 1200) < 768 || (window.innerHeight || 800) > (window.innerWidth || 1200) * 1.25 ? 'mobile' : 'desktop');
  const lumCanvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: 48, height: 27 }) : null;
  if (lumCanvas) { const c = lumCanvas.getContext('2d', { willReadFrequently: true }); if (c) lumCanvas.__ctx = c; }
  api.measure = (url) => new Promise((res) => {
    const done = (l) => res({ avg: l, top: l });
    try { const ctx = lumCanvas.__ctx; const img = new Image(); const t = setTimeout(() => done(.5), 2500);
      img.onload = () => { try { ctx.clearRect(0, 0, 48, 27); ctx.drawImage(img, 0, 0, 48, 27); const d = ctx.getImageData(0, 0, 48, 27).data; let sum = 0, top = 0, n = 0, tn = 0; for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; sum += l; n++; if (i / 4 < 48 * 10) { top += l; tn++; } } clearTimeout(t); res({ avg: sum / n, top: top / tn }); } catch (e) { clearTimeout(t); done(.5); } };
      img.onerror = () => { clearTimeout(t); done(.5); }; img.src = url;
    } catch (e) { done(.5); }
  });
  // Gradient fallback wallpaper (SVG) shown whenever an image is missing or fails to load
  api.fallback = (theme) => { const [a, b] = theme.gradient; const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient><radialGradient id='r'><stop offset='0' stop-color='#fff' stop-opacity='.14'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs><rect width='1600' height='900' fill='url(#g)'/><circle cx='300' cy='200' r='380' fill='url(#r)'/><circle cx='1300' cy='700' r='420' fill='url(#r)'/></svg>`; return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
  api.load = (id, variant = api.variant()) => new Promise(async (res) => {
    const theme = api.get(id); const key = theme.id + ':' + variant;
    const fallbackResult = () => { const url = api.fallback(theme); cache.set(key, { url, lum: { avg: .35, top: .35 }, fallback: true }); return cache.get(key); };
    if (cache.has(key)) return res(cache.get(key));
    const url = theme.wallpaper && (theme.wallpaper[variant] || theme.wallpaper.desktop);
    if (!url) return res(fallbackResult());
    const t = setTimeout(() => res(fallbackResult()), 5000);
    try { const img = new Image(); img.decoding = 'async'; await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; }); if (img.decode) { try { await img.decode(); } catch (e) { /* decode() is best-effort */ } } clearTimeout(t); const lum = await api.measure(url); cache.set(key, { url, lum, fallback: false }); res(cache.get(key)); }
    catch (e) { clearTimeout(t); res(fallbackResult()); }
  });
  api.clearCache = () => cache.clear();
  // thumbnails are tiny embedded WebP files; they are attached when a card scrolls into view (lazy loading)
  let lazyIO = null; const pendingLazy = [];
  const ensureIO = () => { if (lazyIO || !('IntersectionObserver' in window)) return; lazyIO = new IntersectionObserver((entries) => { entries.forEach((en) => { if (en.isIntersecting) { lazyIO.unobserve(en.target); const fn = en.target.__irlLazy; delete en.target.__irlLazy; if (fn) fn(); } }); }, { rootMargin: '240px' }); while (pendingLazy.length) lazyIO.observe(pendingLazy.shift()); };
  api.lazyThumb = (img, theme, onDone) => {
    const url = theme.wallpaper && (theme.wallpaper.thumb || theme.wallpaper.mobile);
    img.__irlLazy = () => { img.onload = () => { img.classList.add('is-loaded'); if (onDone) onDone(true); }; img.onerror = () => { if (onDone) onDone(false); }; img.src = url || api.fallback(theme); };
    ensureIO(); if (lazyIO) lazyIO.observe(img); else img.__irlLazy();
  };

  /* ---------- adaptive overlay: scrim strength follows the wallpaper luminance so text stays readable ---------- */
  api.scrimFor = (lum, dark, accentRGB) => dark
    ? { a1: Math.min(.48 + lum * .45, .88), a2: U.clamp(.42 + lum * .45, .42, .82) }
    : { a1: Math.min(.73 + (1 - lum) * .22, .95), a2: U.clamp(.68 + (1 - lum) * .22, .68, .9) };
  const HERO_SCRIM = (lum) => { const f = U.clamp(.45 + lum * 1.6, .45, 1); return `linear-gradient(180deg, rgba(6,16,30,${(.25 * f).toFixed(2)}), rgba(6,16,30,${(.7 * f).toFixed(2)})), linear-gradient(90deg, rgba(6,16,30,${(.85 * f).toFixed(2)}), rgba(6,16,30,${(.55 * f).toFixed(2)}))`; };
  api.HERO_SCRIM = HERO_SCRIM;

  /* ---------- particles: subtle, category-specific (shape / colour / direction / twinkle) ---------- */
  function Particles(canvas) {
    if (!canvas || reducedMotion()) return null;
    const ctx = canvas.getContext('2d'); let parts = [], cfg = null, w = 0, h = 0, raf = 0, visible = true, inView = true, color = 'rgba(255,255,255,.5)';
    const resize = () => { const r = canvas.getBoundingClientRect(); w = canvas.width = Math.max(2, Math.floor(r.width)); h = canvas.height = Math.max(2, Math.floor(r.height)); };
    const spawn = (p) => { const sp = p.speed * .35; const o = { x: Math.random() * w, y: Math.random() * h, s: 2 + Math.random() * 3.2, r: Math.random() * 6.28, vr: p.rotate ? (.004 + Math.random() * .01) * (Math.random() < .5 ? -1 : 1) : 0, a: .22 + Math.random() * .4, ph: Math.random() * 6.28, len: 14 + Math.random() * 26 };
      if (p.drift === 'up') { o.vx = (Math.random() - .5) * sp * .6; o.vy = -(sp * .6 + Math.random() * sp); }
      else if (p.drift === 'down') { o.vx = (Math.random() - .5) * sp * .6 + sp * .25; o.vy = sp * .5 + Math.random() * sp; }
      else if (p.drift === 'right') { o.vx = sp * 2 + Math.random() * sp * 2; o.vy = 0; }
      return o; };
    const loop = () => {
      raf = 0; if (!cfg || !visible || !inView || document.hidden) return;
      const t = performance.now(); ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.x < -40) p.x = w + 30; if (p.x > w + 40) p.x = -30; if (p.y < -40) p.y = h + 30; if (p.y > h + 40) p.y = -30;
        const a = cfg.twinkle ? p.a * (.55 + .45 * Math.sin(t * .0016 + p.ph)) : p.a; ctx.globalAlpha = a; ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        switch (cfg.shape) {
          case 'leaf': case 'grain': ctx.beginPath(); ctx.ellipse(0, 0, p.s * (cfg.shape === 'leaf' ? 1.4 : .45), p.s * (cfg.shape === 'leaf' ? .7 : 1.1), 0, 0, 6.29); ctx.fill(); break;
          case 'drop': ctx.beginPath(); ctx.arc(0, 0, p.s * .7, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -p.s * 1.5); ctx.lineTo(p.s * .6, 0); ctx.lineTo(-p.s * .6, 0); ctx.closePath(); ctx.fill(); break;
          case 'spark': case 'snow': { const n = cfg.shape === 'snow' ? 6 : 4; for (let i = 0; i < n; i++) { const ang = i * Math.PI / (n / 2); ctx.beginPath(); ctx.moveTo(-Math.cos(ang) * p.s * 1.6, -Math.sin(ang) * p.s * 1.6); ctx.lineTo(Math.cos(ang) * p.s * 1.6, Math.sin(ang) * p.s * 1.6); ctx.stroke(); } break; }
          case 'streak': ctx.beginPath(); ctx.moveTo(-p.len, 0); ctx.lineTo(p.len, 0); ctx.stroke(); break;
          case 'square': ctx.beginPath(); ctx.rect(-p.s * .6, -p.s * .6, p.s * 1.2, p.s * 1.2); ctx.fill(); break;
          case 'plus': ctx.beginPath(); ctx.rect(-p.s * .2, -p.s, p.s * .4, p.s * 2); ctx.rect(-p.s, -p.s * .2, p.s * 2, p.s * .4); ctx.fill(); break;
          default: ctx.beginPath(); ctx.arc(0, 0, p.s * .7, 0, 6.29); ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1; raf = requestAnimationFrame(loop);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { inView = es[0].isIntersecting; if (inView) loop(); }) : null;
    if (io) io.observe(canvas);
    const onVis = () => { if (!document.hidden) loop(); };
    document.addEventListener('visibilitychange', onVis);
    return {
      set(p) { cfg = p; color = p.color; const mobile = window.innerWidth < 768; parts = Array.from({ length: Math.round((p.count || 20) * (mobile ? .5 : 1)) }, () => spawn(p)); if (!raf) loop(); },
      stop() { cfg = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (ro) ro.disconnect(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', onVis); },
    };
  }

  /* ---------- DynamicCategoryBackground ---------- */
  api.attach = (root, opts = {}) => {
    if (!root) return null;
    root.classList.add('dc-bg'); root.innerHTML = '<div class="dc-layer"></div><div class="dc-layer"></div><div class="dc-scrim"></div>' + (opts.particles === false ? '' : '<canvas class="dc-canvas" aria-hidden="true"></canvas>');
    const layers = root.querySelectorAll('.dc-layer'), scrim = root.querySelector('.dc-scrim');
    const pc = opts.particles === false ? null : Particles(root.querySelector('.dc-canvas'));
    let cur = 0, has = false, ticket = 0, id = null, cleanupTimer = 0;
    const isDark = () => document.documentElement.dataset.mode !== 'light';
    const paint = (lum) => {
      const accent = U.hexToRgb(api.get(id).accent);
      scrim.style.background = opts.hero ? HERO_SCRIM(lum) : (isDark()
        ? `radial-gradient(ellipse at 12% 0%, rgba(${accent.r},${accent.g},${accent.b},.16), transparent 60%), linear-gradient(180deg, rgba(8,18,32,${api.scrimFor(lum, true).a1}), rgba(8,18,32,${api.scrimFor(lum, true).a2}))`
        : `radial-gradient(ellipse at 12% 0%, rgba(${accent.r},${accent.g},${accent.b},.14), transparent 60%), linear-gradient(180deg, rgba(245,248,252,${api.scrimFor(lum, false).a1}), rgba(245,248,252,${api.scrimFor(lum, false).a2}))`);
    };
    const ctl = {
      root, id: null,
      async set(next) {
        const my = ++ticket; id = next; ctl.id = next; root.dataset.theme = next; root.dataset.state = has ? root.dataset.state : 'loading';
        const r = await api.load(next); if (my !== ticket) return;
        const inEl = layers[cur ^ 1], outEl = layers[cur];
        inEl.innerHTML = ''; const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = r.url; inEl.appendChild(img);
        outEl.classList.remove('is-active'); void inEl.offsetWidth; inEl.classList.add('is-active');
        cur ^= 1; has = true; root.dataset.state = r.fallback ? 'fallback' : 'ready'; root.dataset.lum = r.lum.avg.toFixed(2);
        paint(r.lum.avg); if (pc) pc.set(api.get(next).particles);
        clearTimeout(cleanupTimer); cleanupTimer = setTimeout(() => { if (layers[cur ^ 1] && !layers[cur ^ 1].classList.contains('is-active')) layers[cur ^ 1].innerHTML = ''; }, 1000);
        root.dispatchEvent(new CustomEvent('wallpaper', { detail: { id: next, fallback: !!r.fallback, lum: r.lum.avg } }));
      },
      repaint() { if (id) paint(parseFloat(root.dataset.lum || '.5')); },
      destroy() { ticket++; clearTimeout(cleanupTimer); root.classList.remove('dc-bg'); root.innerHTML = ''; const i = api.subs.indexOf(ctl.repaint); if (i >= 0) api.subs.splice(i, 1); if (pc) pc.stop(); },
    };
    root.__irlBg = ctl; api.subs.push(ctl.repaint); return ctl;
  };
  api.subs = [];

  /* ---------- CategoryThemeProvider (global state) ---------- */
  const state = { id: 'default', listeners: new Set() };
  const persisted = () => { try { return localStorage.getItem('irl.theme'); } catch (e) { return null; } };
  const persist = (id) => { try { localStorage.setItem('irl.theme', id); } catch (e) { /* ignore */ } };
  let bg = null;
  api.current = () => api.get(state.id);
  api.currentId = () => state.id;
  api.apply = (t) => {
    const r = document.documentElement.style; r.setProperty('--accent', t.accent); r.setProperty('--accent-rgb', U.rgbStr(t.accent)); r.setProperty('--accent-ink', U.onColor(t.accent));
    r.setProperty('--grad-a', t.gradient[0]); r.setProperty('--grad-b', t.gradient[1]); document.documentElement.dataset.cat = t.id; document.body.style.background = `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[1]})`;
  };
  api.set = (id, { persist: save = true } = {}) => {
    const t = api.get(id); if (!t) return; const changed = t.id !== state.id; state.id = t.id;
    api.apply(t); if (save) persist(t.id); if (bg) bg.set(t.id);
    if (changed) state.listeners.forEach((fn) => { try { fn(t); } catch (e) { console.error(e); } });
    return t;
  };
  api.onChange = (fn) => { state.listeners.add(fn); return () => state.listeners.delete(fn); };
  api.mountGlobal = (root) => { bg = api.attach(root, { particles: true }); api.set(state.id, { persist: false }); return bg; };
  api.restore = () => {
    const saved = persisted(); state.id = (saved && (api.get(saved) || {}).id === saved) ? saved : 'default'; api.apply(api.get(state.id));
    let mode = 'dark';
    try { mode = localStorage.getItem('irl.mode') === 'light' ? 'light' : 'dark'; } catch (e) { /* ignore */ }
    document.documentElement.dataset.mode = mode;
  };
  api.setMode = (mode) => { document.documentElement.dataset.mode = mode === 'light' ? 'light' : 'dark'; try { localStorage.setItem('irl.mode', document.documentElement.dataset.mode); } catch (e) { /* ignore */ } api.subs.forEach((fn) => fn()); };
  api.mode = () => document.documentElement.dataset.mode;
  api.guessCategory = (text) => { const w = U.words(text); let best = null, bestScore = 0; for (const c of api.categories()) { const score = (c.keywords || []).reduce((s, k) => s + (w.some((x) => (k.includes(' ') ? k.split(' ').every((kk) => w.includes(kk)) : k.length >= 4 ? x.startsWith(k.slice(0, 5)) : x === k)) ? 1 : 0), 0); if (score > bestScore) { best = c; bestScore = score; } } return bestScore ? best.id : null; };

  /* ---------- CategoryCard / CategoryTile / CategoryHero ---------- */
  api.card = (id, { count = null, selected = false, onSelect = null, className = '' } = {}) => {
    const t = api.get(id);
    const btn = U.el`<button type="button" class="cat-card ${selected ? 'on' : ''} ${className}" data-cat="${t.id}" style="--cat-a:${t.gradient[0]};--cat-b:${t.gradient[1]}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="${t.name}: ${t.description}">
      <span class="cat-card-bg" style="background:linear-gradient(135deg,${t.gradient[0]},${t.gradient[1]})"><img alt="" decoding="async"></span><span class="cat-card-scrim"></span>
      <span class="cat-card-body"><span class="cat-icon">${IRL.icon(t.icon, 20)}</span><span class="cat-name">${t.name}</span><span class="cat-desc">${t.description}</span>${count === null ? '' : U.raw(`<span class="cat-count">${U.num(count)} problem${count === 1 ? '' : 's'}</span>`)}</span></button>`;
    api.lazyThumb(btn.querySelector('img'), t);
    btn.addEventListener('click', () => { if (onSelect) onSelect(t); else { api.set(t.id); IRL.router.go('/problem-center', { cat: t.id }); } });
    return btn;
  };
  api.tile = (id, { count = null, selected = false, onSelect = null } = {}) => {
    const t = api.get(id);
    const btn = U.el`<button type="button" class="cat-tile ${selected ? 'on' : ''}" data-cat="${t.id}" style="--cat-a:${t.gradient[0]};--cat-b:${t.gradient[1]}" aria-pressed="${selected ? 'true' : 'false'}" title="${t.name}">
      <span class="cat-tile-bg" style="background:linear-gradient(135deg,${t.gradient[0]},${t.gradient[1]})"><img alt="" decoding="async"></span><span>${t.name}${count === null ? '' : ' · ' + U.num(count)}</span></button>`;
    api.lazyThumb(btn.querySelector('img'), t);
    btn.addEventListener('click', () => onSelect ? onSelect(t) : api.set(t.id));
    return btn;
  };
  api.hero = (id, { kicker = '', title, subtitle = '', crumbs = null, actions = null, stats = null } = {}) => {
    const t = api.get(id);
    const sec = U.el`<section class="cat-hero" data-cat="${t.id}">
      <div class="hero-bg" style="position:absolute;inset:0"></div>
      <div class="cat-hero-inner">
        ${crumbs ? U.raw(`<nav class="crumbs" style="color:rgba(255,255,255,.8)"><a href="#/">Home</a> / ${U.esc(crumbs)}</nav>`) : ''}
        <span class="cat-chip">${IRL.icon(t.icon, 14)} ${kicker || t.name}</span>
        <h1>${title}</h1>
        ${subtitle ? U.raw(`<p>${U.esc(subtitle)}</p>`) : ''}
        ${actions ? U.raw(`<div class="row" style="padding-top:.25rem">${actions}</div>`) : ''}
        ${stats ? U.raw(`<div class="row" style="gap:1.5rem;margin-top:.5rem">${stats.map((s) => `<div><div style="font-size:1.4rem;font-weight:800;color:#fff">${U.esc(s.value)}</div><div style="font-size:.8rem;color:rgba(255,255,255,.85)">${U.esc(s.label)}</div></div>`).join('')}</div>`) : ''}
      </div></section>`;
    const bgHost = sec.querySelector('.hero-bg'); bgHost.className = ''; const ctl = api.attach(bgHost, { particles: true, hero: true }); bgHost.style.position = 'absolute'; bgHost.style.inset = '0'; ctl.set(id);
    sec.__bg = ctl; return sec;
  };

  /* ---------- wallpaper administration (custom categories + admin-configurable wallpapers) ---------- */
  api.adminSave = async (id, patch) => {
    const theme = patch; let row = S.find('theme_overrides', (r) => r.categoryId === id);
    if (row) S.update('theme_overrides', row.id, { theme: Object.assign({}, row.theme, theme) }); else S.insert('theme_overrides', { __prefix: 'THM', categoryId: id, theme });
    cache.clear(); IRL.audit.log('admin.wallpaper', `Wallpaper/theme configured for ${id}`, id);
    if (state.id === id) api.set(id, { persist: false }); else { api.apply(api.current()); }
  };
  api.adminReset = (id) => { const row = S.find('theme_overrides', (r) => r.categoryId === id); if (row) S.remove('theme_overrides', row.id); cache.clear(); api.set(state.id, { persist: false }); IRL.audit.log('admin.wallpaper_reset', `Wallpaper reset for ${id}`, id); };
  api.adminCreateCategory = ({ name, accent, gradient, icon, description, wallpaper, keywords }) => {
    const id = 'c-' + U.randomHex(4);
    S.insert('categories', { id, name, accent, gradient, icon, description, keywords: keywords || [], custom: true, createdAt: U.nowISO() });
    if (wallpaper) S.insert('theme_overrides', { __prefix: 'THM', categoryId: id, theme: { wallpaper } });
    cache.clear(); IRL.audit.log('admin.category_create', `Custom category ${name} created`, id); return api.get(id);
  };
  api.fileToWallpaper = (file, maxDim = 1280) => new Promise((res, rej) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return rej(new Error('Use a PNG, JPG or WebP image.'));
    if (file.size > 6 * 1024 * 1024) return rej(new Error('Image is larger than 6 MB.'));
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height)); const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      const data = c.toDataURL('image/webp', .72); if (data.length > 450000) return rej(new Error('Compressed wallpaper is still too large for local storage; use a smaller image.'));
      res({ desktop: data, mobile: data, thumb: c.toDataURL('image/webp', .5) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Image could not be decoded.')); }; img.src = url;
  });
  return api;
})();
