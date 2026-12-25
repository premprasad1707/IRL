/* ===================== IRL ROUTER (hash based, category-aware, role guarded) ===================== */
const R = IRL.router = (() => {
  const api = { routes: [], current: null, hooks: [] };
  api.add = (def) => { api.routes.push(Object.assign({ access: 'user', theme: 'inherit', layout: 'app' }, def)); return def; };
  api.parse = () => {
    let h = location.hash || '#/'; if (h.startsWith('#')) h = h.slice(1); if (!h.startsWith('/')) h = '/' + h;
    const qi = h.indexOf('?'); const query = {}; new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '').forEach((v, k) => { query[k] = v; });
    const path = (qi >= 0 ? h.slice(0, qi) : h); return { path: path.replace(/\/+$/, '') || '/', query };
  };
  api.match = (path) => {
    const sk = path.split('/').filter(Boolean);
    for (const route of api.routes) {
      const pk = route.path.split('/').filter(Boolean); if (pk.length !== sk.length) continue;
      const params = {}; let ok = true;
      for (let i = 0; i < pk.length; i++) { if (pk[i].startsWith(':')) params[pk[i].slice(1)] = decodeURIComponent(sk[i]); else if (pk[i] !== sk[i]) { ok = false; break; } }
      if (ok) return { route, params };
    }
    return null;
  };
  api.resolve = () => { const { path, query } = api.parse(); const m = api.match(path); return m ? { ...m, path, query } : null; };
  api.go = (path, query = {}, { replace = false } = {}) => {
    const target = '#' + (path.startsWith('/') ? path : '/' + path) + U.param(query);
    const keep = api._keepNext; api._keepNext = false;
    if (replace) { try { history.replaceState(null, '', target); } catch (e) { location.hash = target.slice(1); } if (keep) api.refresh({ keepScroll: true }); else api.render(); }
    else if (location.hash === target) { if (keep) api.refresh({ keepScroll: true }); else api.render(); } else { if (keep) api._keepNext = true; location.hash = target; }
  };
  api.href = (path, query) => '#' + (path.startsWith('/') ? path : '/' + path) + U.param(query || {});
  api.refresh = ({ keepScroll = false } = {}) => api.render({ keepScroll }).then(() => { if (keepScroll && api._scrollY) window.scrollTo(0, api._scrollY); });
  api.onRender = (fn) => api.hooks.push(fn);
  api.query = () => api.parse().query;
  api.setQuery = (patch, { replace = false, keepScroll = true } = {}) => {
    const { path, query } = api.parse(); const q = Object.assign({}, query); Object.entries(patch).forEach(([k, v]) => { if (v === null || v === undefined || v === '') delete q[k]; else q[k] = v; });
    api.go(path, q, { replace });
  };
  let token = 0, lastPath = null;
  api.render = async ({ keepScroll = false } = {}) => {
    const my = ++token; const scrollY = window.scrollY; if (keepScroll) api._scrollY = scrollY; if (IRL.ui) IRL.ui.beginRender();
    api.current = api.resolve(); IRL.ui.closePopover(); IRL.layout.closeDrawer();
    const { route, params, query, path } = api.current || {};
    const user = A.user();
    const layout = route && typeof route.layout === 'function' ? route.layout(user) : (route && route.layout);
    const shell = IRL.layout.ensure((!route || layout === 'public') ? 'public' : 'app');
    const view = shell.view; view.classList.remove('enter');
    if (!route) { api.hooks.forEach((fn) => fn('notfound', path)); view.innerHTML = IRL.ui.empty('search-x', 'Page not found', `No page exists at ${U.esc(path)}.`, IRL.ui.btn({ href: '/', label: 'Go to home' })); document.title = 'Not found – IRL'; return; }
    // ---- access control ----
    let allowed = true;
    if (typeof route.access === 'function') allowed = route.access(user, { params, query });
    else if (route.access === 'public') allowed = true;
    else if (Array.isArray(route.access)) allowed = !user ? false : (user.roles.some((r) => route.access.includes(r)) ? true : 'forbidden');
    else if (route.access === 'user' || route.access === 'auth') allowed = !!user;
    if (allowed && route.perm && !A.can(route.perm)) allowed = 'forbidden';
    if (allowed === false) { api.go('/login', { next: path + U.param(query) }, { replace: true }); return; }
    if (allowed === 'forbidden') { api.hooks.forEach((fn) => fn('forbidden', path)); IRL.audit.log('access.denied', `Tried to open ${path} without the required permission`); view.innerHTML = IRL.ui.empty('shield-alert', 'You do not have access to this page', route.forbiddenHint || 'Your account role does not include this area. Contact your administrator if you think this is a mistake.', IRL.ui.btn({ href: '/', label: 'Go to home' })); return; }
    if (user && !user.verifiedEmail && !['/verify', '/settings', '/help', '/terms', '/privacy'].includes(route.path)) { api.go('/verify', {}, { replace: true }); return; }
    // ---- category theme: ?cat= switches the wallpaper instantly, otherwise the selection is preserved ----
    if (query.cat && T.get(query.cat).id === query.cat && query.cat !== 'default' && route.theme !== 'fixed') T.set(query.cat, { persist: route.persistCat !== false });
    // ---- render ----
    const title = typeof route.title === 'function' ? route.title({ params, query, user }) : (route.title || 'IRL');
    document.title = `${title} – IRL – Innovative Research Lab`;
    IRL.layout.setActive(route, title, params);
    view.innerHTML = ''; view.appendChild(IRL.ui.loading(route.skeleton || 3));
    try {
      const out = await route.render({ params, query, user, path });
      if (my !== token) return; // a newer navigation superseded this one
      view.innerHTML = ''; if (typeof out === 'string') view.innerHTML = out; else if (out) view.appendChild(out);
    } catch (e) { console.error('Route render failed', e); if (my !== token) return; view.innerHTML = ''; view.appendChild(IRL.ui.errorState(e)); }
    if (my !== token) return;
    if (!keepScroll) { window.scrollTo(0, 0); const h = view.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); } }
    void view.offsetWidth; view.classList.add('enter');
    api.hooks.forEach((fn) => { try { fn('render', route, path); } catch (e) { console.error(e); } });
  };
  api.start = () => {
    window.addEventListener('hashchange', () => { const k = api._keepNext; api._keepNext = false; if (k) api.refresh({ keepScroll: true }); else api.render(); });
    window.addEventListener('error', (e) => { console.error('IRL runtime error', e.error || e.message); });
    window.addEventListener('unhandledrejection', (e) => console.error('IRL unhandled promise rejection', e.reason));
    if (!location.hash) location.hash = '#/';
  };
  return api;
})();
