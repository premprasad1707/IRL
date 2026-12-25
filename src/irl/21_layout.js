/* ===================== IRL APP SHELL: sidebar with 15 menu items, topbar, drawer, category switcher ===================== */
const L = IRL.layout = (() => {
  const api = { kind: null, view: null, title: '' };
  const ic = (name, size = 18) => IRL.icon(name, size).__raw;
  const raw = U.raw, esc = U.esc;
  api.NAV = [
    { group: 'Discover', items: [
      { id: 'home', href: '/', icon: 'layout-dashboard', label: 'Home' },
      { id: 'problem-center', href: '/problem-center', icon: 'circle-alert', label: 'Problem Center' },
      { id: 'innovation-hub', href: '/innovation-hub', icon: 'lightbulb', label: 'Innovation Hub' },
      { id: 'explore', href: '/explore', icon: 'compass', label: 'Explore Innovations' },
      { id: 'organizations', href: '/organizations', icon: 'building-2', label: 'Government & Organization Association' } ] },
    { group: 'Connect', items: [
      { id: 'appointments', href: '/appointments', icon: 'calendar-days', label: 'Appointment Center' },
      { id: 'sponsorship', href: '/sponsorship', icon: 'hand-coins', label: 'Sponsorship & Funding' },
      { id: 'ai-assistant', href: '/ai-assistant', icon: 'sparkles', label: 'AI Assistant' },
      { id: 'news', href: '/news', icon: 'newspaper', label: 'Innovation News / Shorts' } ] },
    { group: 'You', items: [
      { id: 'messages', href: '/messages', icon: 'message-circle', label: 'Messages' },
      { id: 'notifications', href: '/notifications', icon: 'bell', label: 'Notifications', badge: 'unread' },
      { id: 'analytics', href: '/analytics', icon: 'chart-column', label: 'Analytics' },
      { id: 'account', href: '/account', icon: 'user', label: 'My Account' },
      { id: 'support', href: '/support', icon: 'circle-help', label: 'Help & Support' },
      { id: 'settings', href: '/settings', icon: 'settings', label: 'Settings' },
      { id: 'admin', href: '/admin', icon: 'shield', label: 'Admin', when: (u) => !!u && A.can('admin.view') } ] },
  ];
  let refs = {}, globalBound = false;

  /* ---- role-aware navigation ---- */
  api.visibleNav = (u) => api.NAV.map((g) => ({ group: g.group, items: g.items.filter((it) => !it.when || it.when(u)) })).filter((g) => g.items.length);
  const isMobile = () => window.matchMedia('(max-width:1023px)').matches;

  const paintSidebar = () => {
    if (!refs.nav) return; const u = A.user();
    refs.nav.innerHTML = api.visibleNav(u).map((g) => `<div class="nav-group">${esc(g.group)}</div>` + g.items.map((it) => `<a class="nav-item" data-nav="${it.id}" href="${R.href(it.href)}">${ic(it.icon, 18)}<span class="s-label">${esc(it.label)}</span>${it.badge ? `<span class="nav-badge" data-badge="unread" hidden></span>` : ''}</a>`).join('')).join('');
    if (u) {
      refs.user.innerHTML = `<div class="s-user-row" id="user-row" role="button" tabindex="0" aria-haspopup="menu">${UI.avatar(u.name, '', u.avatarColor).__raw}<span class="s-user-meta"><span class="s-user-name">${esc(u.name)}</span><span class="s-user-role">${esc(u.roles.map((r) => A.ROLE_LABELS[r] || r).join(', '))}</span></span>${ic('chevron-up', 16)}</div>`;
      refs.actions.innerHTML = `${UI.iconBtn({ icon: 'log-out', label: 'Sign out', onClick: api.logout }).__raw}${UI.iconBtn({ icon: 'settings', label: 'Settings', onClick: () => R.go('/settings') }).__raw}${UI.iconBtn({ icon: 'panel-left', label: 'Collapse sidebar', onClick: api.toggleCollapse, className: 'collapse-btn' }).__raw}`;
      const row = refs.user.querySelector('#user-row');
      row.addEventListener('click', () => api.userMenu(row)); row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.userMenu(row); } });
    } else {
      refs.user.innerHTML = `<a class="btn btn-sm" href="${R.href('/login')}" style="justify-content:center">${ic('log-in', 15)}<span>Sign in</span></a>`; refs.actions.innerHTML = '';
    }
    api.paintBadges();
  };
  api.paintBadges = () => {
    const u = A.user(); const n = u ? N.unread(u.id) : 0;
    refs.nav && refs.nav.querySelectorAll('[data-badge="unread"]').forEach((b) => { b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n); });
    const bell = refs.topbar && refs.topbar.querySelector('#notif-btn'); if (bell) bell.innerHTML = ic('bell') + (n ? `<span class="bell-dot" aria-label="${n} unread"></span>` : '');
  };
  api.paintCat = () => { const b = refs.topbar && refs.topbar.querySelector('#cat-btn'); if (!b) return; const t = T.current(); b.innerHTML = `${ic(t.icon, 14)}<span class="cat-switch-name">${esc(t.name)}</span>`; b.style.background = t.accent; b.style.color = U.onColor(t.accent); b.style.borderColor = U.alpha(t.accent, .6); };
  api.paintBanners = () => {
    const host = refs.banners; if (!host) return;
    const parts = [];
    if (S.setting('maintenance', false)) parts.push(`<div class="platform-banner warn" role="status">${ic('alert-triangle', 16)}<div><b>Maintenance notice.</b> Some features may be temporarily limited while updates are applied.</div></div>`);
    const ann = S.setting('announcement', null);
    if (ann && ann.text && String(ann.text).trim()) parts.push(`<div class="platform-banner" role="status">${ic('info', 16)}<div>${esc(String(ann.text).trim())}</div></div>`);
    host.innerHTML = parts.join('');
  };
  api.paintMode = () => { const b = refs.topbar && refs.topbar.querySelector('#mode-btn'); if (!b) return; const light = T.mode() === 'light'; b.innerHTML = ic(light ? 'moon' : 'sun'); b.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); b.title = b.getAttribute('aria-label'); };

  const bind = () => {
    const tb = refs.topbar;
    tb.querySelector('#menu-btn').addEventListener('click', () => (isMobile() ? api.toggleDrawer() : api.toggleCollapse()));
    refs.backdrop.addEventListener('click', api.closeDrawer);
    const searchSlot = tb.querySelector('#global-search-slot');
    if (searchSlot && IRL.pg && IRL.pg.smartSearchBar) {
      searchSlot.replaceWith(IRL.pg.smartSearchBar({ id: 'global-search', placeholder: 'Search problems, projects, organizations, news' }));
    }
    tb.querySelector('#cat-btn').addEventListener('click', (e) => api.categoryMenu(e.currentTarget));
    tb.querySelector('#mode-btn').addEventListener('click', () => { T.setMode(T.mode() === 'light' ? 'dark' : 'light'); api.paintMode(); });
    tb.querySelector('#notif-btn').addEventListener('click', (e) => api.notificationsPopover(e.currentTarget));
    if (!globalBound) {
      globalBound = true;
      window.addEventListener('resize', U.debounce(() => { if (!isMobile()) api.closeDrawer(); }, 150));
      document.addEventListener('keydown', (e) => {
        const ae = document.activeElement;
        if (e.key === '/' && ae && !/INPUT|TEXTAREA|SELECT/.test(ae.tagName) && !ae.isContentEditable && refs.topbar) {
          const s = refs.topbar.querySelector('#global-search');
          if (s) { e.preventDefault(); s.focus(); }
        }
        if (e.key === 'Escape') api.closeDrawer();
      });
    }
  };
  const build = (kind) => {
    const app = document.getElementById('app'); app.innerHTML = ''; refs = {};
    if (kind === 'public') { const v = document.createElement('div'); v.id = 'view'; v.className = 'view-public'; app.appendChild(v); api.kind = 'public'; api.view = v; return; }
    app.innerHTML = `<div class="shell"><aside class="sidebar" id="sidebar" aria-label="Main navigation"><a class="brand" href="${R.href('/')}">${IRL.logo(38).__raw}<span><span class="s-name">IRL</span><span class="s-sub">Innovative Research Lab</span></span></a><nav class="nav" id="sb-nav" aria-label="Menu"></nav><div class="s-user" id="sb-user"></div><div class="s-actions" id="sb-actions"></div></aside><div class="backdrop" id="backdrop"></div><main class="main" id="main"><header class="topbar" id="topbar"><button class="icon-btn" id="menu-btn" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">${ic('menu')}</button><div class="topbar-title" id="topbar-title" aria-live="polite"></div><div id="global-search-slot"></div><div class="top-tools"><button class="chip cat-switch" id="cat-btn" title="Switch category — the wallpaper changes instantly"></button><button class="icon-btn" id="mode-btn"></button><button class="icon-btn" id="notif-btn" aria-label="Notifications"></button></div></header><div id="banner-host"></div><div class="view" id="view"></div></main></div>`;
    refs = { app, nav: app.querySelector('#sb-nav'), user: app.querySelector('#sb-user'), actions: app.querySelector('#sb-actions'), backdrop: app.querySelector('#backdrop'), topbar: app.querySelector('#topbar'), banners: app.querySelector('#banner-host'), view: app.querySelector('#view'), title: app.querySelector('#topbar-title') };
    api.kind = 'app'; api.view = refs.view; api.applySidebarPref(); paintSidebar(); api.paintCat(); api.paintMode(); api.paintBanners(); bind();
  };
  api.ensure = (kind) => { if (api.kind === kind && api.view && api.view.isConnected) return api; build(kind); return api; };
  api.refreshChrome = () => { paintSidebar(); api.paintCat(); api.paintMode(); api.paintBanners(); };
  api.setActive = (route, title) => {
    api.title = title || ''; if (refs.title) refs.title.textContent = title || '';
    const key = route ? (route.nav || (route.path.split('/').filter(Boolean)[0] || '')) : '';
    refs.nav && refs.nav.querySelectorAll('.nav-item').forEach((a) => { const on = a.dataset.nav === key; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    api.paintBadges(); api.closeDrawer();
  };
  api.logout = async () => { await A.logout(); IRL.toast.ok('Signed out'); R.go('/'); };
  api.userMenu = (anchor) => {
    const u = A.user(); if (!u) return;
    const menu = document.createElement('div'); menu.className = 'menu';
    menu.innerHTML = `<div style="padding:.35rem .7rem .5rem"><b>${esc(u.name)}</b><div class="muted small">${esc(u.email)}</div></div><hr>${[['user', 'My account', '/account'], ['bell', 'Notifications', '/notifications'], ['settings', 'Settings', '/settings']].map(([i, l, p]) => `<a href="${R.href(p)}">${ic(i, 16)}${esc(l)}</a>`).join('')}<hr><button type="button">${ic('log-out', 16)}Sign out</button>`;
    menu.querySelector('button').addEventListener('click', () => { UI.closePopover(); api.logout(); });
    UI.popover(anchor, menu, { align: 'end' });
  };
  /* category switcher: the wallpaper crossfades in place, nothing reloads */
  api.categoryMenu = (anchor) => {
    const box = document.createElement('div'); box.className = 'cat-menu'; const cur = T.currentId();
    T.categories().forEach((c) => box.appendChild(T.tile(c.id, { selected: c.id === cur, onSelect: (t) => { UI.closePopover(); api.pickCategory(t.id); } })));
    const foot = document.createElement('div'); foot.style.gridColumn = '1/-1'; foot.style.display = 'flex'; foot.style.gap = '.4rem'; foot.style.flexWrap = 'wrap';
    foot.innerHTML = UI.btn({ label: 'IRL default', icon: 'rotate-ccw', size: 'sm', variant: 'ghost', onClick: () => { UI.closePopover(); api.pickCategory('default'); } }).__raw + (A.can('admin.view') ? UI.btn({ label: 'Configure wallpapers', icon: 'paintbrush', size: 'sm', variant: 'ghost', onClick: () => { UI.closePopover(); R.go('/admin', { tab: 'wallpapers' }); } }).__raw : '');
    box.appendChild(foot); UI.popover(anchor, box, { align: 'end' });
  };
  api.pickCategory = (id) => { T.set(id); IRL.activity.record('theme_change', id); if (R.query().cat !== undefined) R.setQuery({ cat: id === 'default' ? null : id }, { replace: true, keepScroll: true }); };

  /* notifications popover */
  api.notificationsPopover = (anchor) => {
    const u = A.user(); if (!u) { R.go('/login'); return; }
    const box = document.createElement('div'); box.style.width = 'min(92vw,380px)'; box.style.padding = '.3rem';
    const list = N.list(u.id).slice(0, 8); const unread = N.unread(u.id);
    box.className = 'notif-pop';
    box.innerHTML = `<div class="row-between" style="padding:.3rem .5rem .5rem"><b>Notifications</b><span class="row">${unread ? `<button type="button" class="btn btn-sm btn-ghost" id="notif-markall">Mark all read</button>` : ''}<a class="btn btn-sm btn-ghost" href="${R.href('/notifications')}">View all</a></span></div><div class="list">` + (list.length ? list.map((n) => `<a class="list-row ${n.readAt ? '' : 'unread'}" href="#${esc(U.safePath(n.link, '/notifications'))}" data-id="${esc(n.id)}">${ic({ ok: 'check-circle-2', success: 'check-circle-2', warn: 'alert-triangle', err: 'shield-alert', info: 'info' }[n.type] || 'info', 16)}<div class="list-row-main"><b>${esc(n.title)}</b><span class="muted small">${esc(U.truncate(n.body, 110))} · ${U.fromNow(n.createdAt)}</span></div></a>`).join('') : `<div class="empty" style="padding:1rem">${ic('bell-off')}<p>No notifications yet.</p></div>`) + '</div>';
    box.querySelectorAll('[data-id]').forEach((a) => a.addEventListener('click', () => { N.markRead(a.dataset.id); api.paintBadges(); UI.closePopover(); }));
    const ma = box.querySelector('#notif-markall'); if (ma) ma.addEventListener('click', (e) => { e.preventDefault(); N.markAll(u.id); api.paintBadges(); UI.closePopover(); });
    UI.popover(anchor, box, { align: 'end' });
  };

  /* drawer (mobile) + collapse (desktop) */
  api.openDrawer = () => { document.documentElement.dataset.drawer = 'open'; const b = refs.topbar && refs.topbar.querySelector('#menu-btn'); if (b) b.setAttribute('aria-expanded', 'true'); };
  api.closeDrawer = () => { if (document.documentElement.dataset.drawer === 'open') document.documentElement.dataset.drawer = 'closed'; const b = refs.topbar && refs.topbar.querySelector('#menu-btn'); if (b) b.setAttribute('aria-expanded', 'false'); };
  api.toggleDrawer = () => (document.documentElement.dataset.drawer === 'open' ? api.closeDrawer() : api.openDrawer());
  api.applySidebarPref = () => { let v = 'expanded'; try { v = localStorage.getItem('irl.sidebar') || 'expanded'; } catch (e) { /* ignore */ } document.documentElement.dataset.sidebar = v === 'collapsed' ? 'collapsed' : 'expanded'; };
  api.toggleCollapse = () => { const next = document.documentElement.dataset.sidebar === 'collapsed' ? 'expanded' : 'collapsed'; document.documentElement.dataset.sidebar = next; try { localStorage.setItem('irl.sidebar', next); } catch (e) { /* ignore */ } };
  return api;
})();
