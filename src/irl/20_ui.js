/* ===================== IRL UI KIT: shared components, declarative forms, modal + popover ===================== */
const UI = IRL.ui = (() => {
  const api = {};
  const ic = (name, size = 18) => IRL.icon(name, size).__raw;
  const raw = U.raw, esc = U.esc;
  const html = (value) => (value && value.__raw !== undefined ? value.__raw : String(value ?? ''));

  /* ---- action registry: string templates carry data-act ids; one delegated listener dispatches them ---- */
  const acts = new Map(); let actSeq = 0;
  api.act = (fn) => { const id = 'act-' + (++actSeq); acts.set(id, fn); return id; };
  // page-level wallpaper backgrounds (heroes, side panels) are released before a new page renders; the global #bg-root stays
  const releaseBackgrounds = () => { document.querySelectorAll('.dc-bg').forEach((el) => { if (el.id === 'bg-root' || !el.__irlBg) return; try { el.__irlBg.destroy(); } catch (e) { /* ignore */ } }); };
  api.beginRender = () => { releaseBackgrounds(); if (IRL.pg) IRL.pg.clearTimers(); acts.clear(); api.closePopover(); api.closeAllModals(); };
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if (!el || el.disabled) return;
    const fn = acts.get(el.getAttribute('data-act')); if (!fn) return;
    const isNavLink = el.tagName === 'A' && el.hasAttribute('href') && !el.getAttribute('href').startsWith('#_');
    if (!isNavLink) e.preventDefault();
    if (fn(e, el) === false && isNavLink) e.preventDefault();
  });

  /* ---- buttons, chips, badges ---- */
  const VARIANTS = { primary: '', ghost: 'btn-ghost', glass: 'btn-glass', danger: 'btn-danger', soft: 'btn-soft', white: 'btn-white' };
  api.btn = (o = {}) => {
    const { label = '', icon = null, variant = 'primary', size = '', block = false, href = null, onClick = null, attrs = '', disabled = false, title = '', type = 'button', className = '', id = '', active = false } = o;
    const cls = ['btn', VARIANTS[variant] ?? '', size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', block ? 'btn-block' : '', className].filter(Boolean).join(' ');
    const inner = (icon ? ic(icon, size === 'sm' ? 15 : 17) : '') + (label ? `<span>${esc(label)}</span>` : '');
    const act = onClick ? ` data-act="${api.act(onClick)}"` : '';
    const dis = disabled ? ' disabled aria-disabled="true"' : ''; const t = (title ? ` title="${esc(title)}"` : '') + (active ? ' aria-pressed="true"' : '');
    if (href) return raw(`<a class="${cls}" href="${esc(href)}"${attrs ? ' ' + attrs : ''}${act}${t}>${inner}</a>`);
    return raw(`<button type="${esc(type)}" class="${cls}"${id ? ` id="${esc(id)}"` : ''}${act}${dis}${attrs ? ' ' + attrs : ''}${t}>${inner}</button>`);
  };
  api.iconBtn = ({ icon, label, onClick = null, active = false, attrs = '', className = '', disabled = false } = {}) => raw(`<button type="button" class="icon-btn ${active ? 'active' : ''} ${className}" aria-label="${esc(label)}" title="${esc(label)}"${disabled ? ' disabled' : ''}${onClick ? ` data-act="${api.act(onClick)}"` : ''}${attrs ? ' ' + attrs : ''}>${ic(icon)}</button>`);
  api.chip = (label, { on = false, icon = null, onClick = null, count = null, title = '' } = {}) => raw(`<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}"${onClick ? ` data-act="${api.act(onClick)}"` : ''}${title ? ` title="${esc(title)}"` : ''}>${icon ? ic(icon, 14) : ''}${esc(label)}${count !== null ? ` <span class="chip-count">${esc(count)}</span>` : ''}</button>`);
  api.badge = (text, kind = '') => raw(`<span class="badge ${kind ? 'b-' + kind : ''}">${esc(text)}</span>`);
  api.demoBadge = (title = 'Sample data created for this demo — not a real record') => raw(`<span class="badge b-demo" title="${esc(title)}">Demo</span>`);
  const STATUS_KIND = { Draft: 'neutral', Submitted: 'info', 'Under Review': 'info', 'More Information Required': 'warn', 'Additional Information Required': 'warn', 'Revision Required': 'warn', 'Agreement Pending': 'warn', Confirmed: 'ok', Scheduled: 'ok', Approved: 'ok', Active: 'ok', Published: 'ok', Verified: 'ok', Completed: 'ok', 'Follow-up': 'info', Info: 'info', Closed: 'neutral', Rejected: 'danger', Cancelled: 'neutral', Rescheduled: 'warn', Suspended: 'danger', Pending: 'warn', 'Pending Verification': 'warn', 'Not Requested': 'neutral', Processing: 'info', Successful: 'ok', Failed: 'danger', Refunded: 'info', Paid: 'ok', 'In Development': 'info', Testing: 'info', Deployed: 'ok', Idea: 'neutral', Prototype: 'info', New: 'info', 'In Progress': 'info', Escalated: 'warn', Resolved: 'ok', Open: 'info', Overdue: 'danger', Upcoming: 'info', archived: 'neutral', active: 'ok', revoked: 'danger', sent: 'ok', outbox: 'info', failed: 'danger', queued: 'info' };
  api.statusPill = (s, label) => raw(`<span class="pill pill-${STATUS_KIND[s] || 'neutral'}">${esc(label || s || '—')}</span>`);
  api.callout = (text, kind = 'info', icon = null) => raw(`<div class="callout callout-${kind}">${ic(icon || (kind === 'ok' ? 'check-circle-2' : kind === 'warn' ? 'alert-triangle' : kind === 'danger' ? 'shield-alert' : 'info'), 20)}<div>${text && text.__raw !== undefined ? text.__raw : esc(text)}</div></div>`);
  api.progress = (value, max = 100, color = null) => { const p = max ? U.clamp((value / max) * 100, 0, 100) : 0; return raw(`<div class="progress" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.toFixed(1)}%${color ? ';background:' + color : ''}"></span></div>`); };
  api.avatar = (name = '', size = '', color = null) => raw(`<span class="avatar ${size}"${color ? ` style="background:linear-gradient(135deg,${color},${U.mix(color, '#10243A', .45)})"` : ''} aria-hidden="true">${esc(U.initials(name))}</span>`);

  /* ---- page structure ---- */
  api.crumbs = (items) => { const parts = items.map((c) => (c.href ? `<a href="${esc(c.href)}">${esc(c.label)}</a>` : `<span aria-current="page">${esc(c.label)}</span>`)); return raw(`<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a>${parts.map((p) => ' <span aria-hidden="true">/</span> ' + p).join('')}</nav>`); };
  api.pageHead = ({ title, sub = '', kicker = '', icon = null, actions = '', crumbs = null }) => raw(`<header class="page-head"><div class="page-head-top"><div>${crumbs ? html(api.crumbs(crumbs)) : ''}${kicker ? `<div class="row" style="margin-bottom:.4rem">${html(kicker)}</div>` : ''}<h1>${icon ? ic(icon, 28) : ''}${title && title.__raw !== undefined ? title.__raw : esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${actions ? `<div class="row page-head-actions">${html(actions)}</div>` : ''}</div></header>`);
  api.sectionHead = (title, actions = '', sub = '') => raw(`<div class="section-head"><div><h2 style="margin:0">${esc(title)}</h2>${sub ? `<div class="muted small">${esc(sub)}</div>` : ''}</div>${actions ? `<div class="row">${html(actions)}</div>` : ''}</div>`);
  api.card = ({ title = '', icon = null, sub = '', actions = '', body = '', className = '', id = '' } = {}) => raw(`<section${id ? ` id="${esc(id)}"` : ''} class="glass card ${className}">${title || actions ? `<div class="card-head"><div>${title ? `<h3 class="card-title">${icon ? ic(icon) : ''}${esc(title)}</h3>` : ''}${sub ? `<div class="muted small">${esc(sub)}</div>` : ''}</div>${actions ? `<div class="card-actions">${html(actions)}</div>` : ''}</div>` : ''}${html(body)}</section>`);
  api.stat = (label, value, hint = '', icon = null, foot = '') => raw(`<div class="glass stat">${icon ? raw(`<span class="stat-label">${ic(icon, 15)} ${esc(label)}</span>`) : raw(`<span class="stat-label">${esc(label)}</span>`)}<span class="stat-value">${value && value.__raw !== undefined ? value.__raw : esc(value)}</span>${hint ? `<span class="stat-hint">${hint && hint.__raw !== undefined ? hint.__raw : esc(hint)}</span>` : ''}${html(foot)}</div>`);
  api.statGrid = (stats, cols = 4) => raw(`<div class="grid grid-${cols}">${stats.map((s) => api.stat(...s)).join('')}</div>`);
  api.kv = (pairs) => raw(`<dl class="kv">${pairs.filter(Boolean).map(([k, v]) => raw(`<dt>${esc(k)}</dt><dd>${v && v.__raw !== undefined ? v.__raw : esc(v === null || v === undefined || v === '' ? '—' : v)}</dd>`)).join('')}</dl>`);
  api.tabs = (items, active, { className = '' } = {}) => raw(`<div class="tabs ${className}" role="tablist">${items.filter(Boolean).map((it) => { const on = it.id === active; const inner = `${it.icon ? ic(it.icon, 15) : ''}<span>${esc(it.label)}</span>${it.count !== undefined && it.count !== null ? `<span class="tab-count">${esc(it.count)}</span>` : ''}`; return it.href ? `<a class="tab ${on ? 'on' : ''}" role="tab" aria-selected="${on}" href="${esc(it.href)}">${inner}</a>` : `<button type="button" class="tab ${on ? 'on' : ''}" role="tab" aria-selected="${on}"${it.onClick ? ` data-act="${api.act(it.onClick)}"` : ''}>${inner}</button>`; }).join('')}</div>`);
  api.table = ({ columns, rows, empty = 'No records yet.', minWidth = 560, caption = '', rowClass = null }) => raw(`<div class="table-wrap"><table class="table" style="min-width:${minWidth}px">${caption ? `<caption class="sr-only">${esc(caption)}</caption>` : ''}<thead><tr>${columns.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((r, i) => `<tr${rowClass ? ` class="${esc(rowClass(r, i))}"` : ''}>${columns.map((c) => `<td${c.num ? ' class="num"' : ''}>${c.render ? html(c.render(r, i)) : esc(r[c.key] === null || r[c.key] === undefined ? '—' : r[c.key])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length}" class="muted" style="text-align:center;padding:1.4rem">${esc(empty)}</td></tr>`}</tbody></table></div>`);
  api.pager = ({ page = 1, pages = 1, onPage, total = null, from = null, to = null }) => {
    if (pages <= 1 && total === null) return '';
    const b = (label, p, disabled, icon) => api.btn({ label, icon, size: 'sm', variant: 'ghost', disabled, onClick: () => onPage(p) });
    return raw(`<div class="row-between pager"><span class="muted small">${total !== null ? `Showing ${esc(from)}–${esc(to)} of ${esc(total)}` : ''}</span><span class="row">${b('Previous', page - 1, page <= 1, 'chevron-left')}<span class="small">Page ${esc(page)} of ${esc(Math.max(1, pages))}</span>${b('Next', page + 1, page >= pages, 'chevron-right')}</span></div>`);
  };
  api.timeline = (items) => raw(`<ol class="timeline">${items.map((it) => raw(`<li><time>${esc(U.fmtDateTime(it.at))}${it.by ? ` · ${esc(it.by)}` : ''}</time><b>${esc(it.title)}</b>${it.text ? `<div class="t2 small" style="overflow-wrap:anywhere">${it.text && it.text.__raw !== undefined ? it.text.__raw : esc(it.text)}</div>` : ''}</li>`)).join('')}</ol>`);
  api.stepper = (steps, current, { onClick = null } = {}) => raw(`<div class="stepper" aria-label="Progress">${steps.map((s, i) => { const st = i < current ? 'done' : i === current ? 'on' : ''; return `<${onClick && i < current ? 'button type="button" data-act="' + api.act(() => onClick(i)) + '"' : 'div'} class="step ${st}"><b>${i < current ? ic('check', 12) : i + 1}</b>${esc(s)}</${onClick && i < current ? 'button' : 'div'}>`; }).join('')}</div>`);
  api.listRow = ({ icon = 'file', title, sub = '', meta = '', href = null, right = '', onClick = null }) => {
    const tag = href ? `a href="${esc(href)}"` : onClick ? `button type="button"` : 'div';
    const closeTag = href ? 'a' : onClick ? 'button' : 'div';
    const act = onClick ? ` data-act="${api.act(onClick)}"` : '';
    return raw(`<${tag} class="list-row"${act}>${ic(icon, 18)}<div class="list-row-main"><b>${title && title.__raw !== undefined ? title.__raw : esc(title)}</b><span>${sub && sub.__raw !== undefined ? sub.__raw : esc(sub)}</span></div>${meta ? `<span class="small muted" style="white-space:nowrap">${html(meta)}</span>` : ''}${html(right)}</${closeTag}>`);
  };

  /* ---- loading / empty / error ---- */
  api.loading = (n = 3) => { const w = document.createElement('div'); w.className = 'stack'; w.setAttribute('aria-busy', 'true'); w.innerHTML = Array.from({ length: n }, () => '<div class="glass card"><div class="skeleton" style="height:18px;width:42%;margin-bottom:.75rem"></div><div class="skeleton" style="height:14px;width:100%;margin-bottom:.5rem"></div><div class="skeleton" style="height:14px;width:78%"></div></div>').join(''); return w; };
  api.empty = (icon, title, text, action = '') => `<div class="glass empty">${ic(icon || 'inbox', 40)}<h3>${esc(title)}</h3><p class="t2">${esc(text || '')}</p>${action || ''}</div>`;
  api.errorState = () => {
    const w = document.createElement('div');
    w.className = 'glass card';
    w.innerHTML = `<div class="callout callout-danger">${ic('shield-alert', 20)}<div><b>Something went wrong on this page.</b><div class="small">Please try again. Your information has not been removed.</div></div></div><div class="row" style="margin-top:.8rem"><button type="button" class="btn btn-ghost btn-sm" id="irl-retry">Try again</button></div>`;
    w.querySelector('#irl-retry').addEventListener('click', () => R.refresh());
    return w;
  };
  api.copy = async (text, msg = 'Copied to clipboard') => { try { await navigator.clipboard.writeText(String(text)); IRL.toast.ok(msg); } catch (e) { IRL.toast('Clipboard is blocked by the browser', 'err'); } };

  /* ---- modal ---- */
  const modals = [];
  api.closeAllModals = () => { while (modals.length) modals[modals.length - 1].close(); };
  api.modal = ({ title = '', body = '', actions = '', wide = false, onClose = null, className = '' } = {}) => {
    const root = document.getElementById('modal-root') || document.body;
    const prevFocus = document.activeElement;
    const ariaTitle = title && title.__raw !== undefined ? title.__raw.replace(/<[^>]*>/g, '') : String(title || 'Dialog');
    const wrap = U.el`<div class="modal-backdrop"><div class="modal ${wide ? 'wide' : ''} ${className}" role="dialog" aria-modal="true" aria-label="${ariaTitle}"></div></div>`;
    const modalEl = wrap.firstElementChild;
    const m = { el: modalEl, body: null, setTitle: (t) => { const h = m.el.querySelector('.modal-head h3'); if (h) h.textContent = t; }, setBody: (b) => fill(m.body, b), close };
    if (title) {
      const head = document.createElement('div'); head.className = 'modal-head';
      const h3 = document.createElement('h3');
      if (title && title.__raw !== undefined) h3.innerHTML = title.__raw; else h3.textContent = title;
      head.appendChild(h3);
      const closeBtn = document.createElement('template'); closeBtn.innerHTML = api.iconBtn({ icon: 'x', label: 'Close', onClick: () => m.close() }).__raw;
      head.appendChild(closeBtn.content.firstElementChild);
      modalEl.appendChild(head);
    }
    const bodyEl = document.createElement('div'); bodyEl.className = 'modal-body'; modalEl.appendChild(bodyEl); m.body = bodyEl;
    if (actions) { const footEl = document.createElement('div'); footEl.className = 'modal-foot'; fill(footEl, actions); modalEl.appendChild(footEl); }
    function close() { if (!wrap.isConnected) return; wrap.remove(); const i = modals.indexOf(m); if (i >= 0) modals.splice(i, 1); document.removeEventListener('keydown', onKey); if (onClose) onClose(m); if (prevFocus && prevFocus.focus && prevFocus.isConnected) prevFocus.focus(); }
    function onKey(e) { if (modals[modals.length - 1] !== m) return; if (e.key === 'Escape') { e.stopPropagation(); m.close(); } else if (e.key === 'Tab') { const f = [...m.el.querySelectorAll('button,[href],input,select,textarea')].filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } }
    fill(m.body, body); root.appendChild(wrap); modals.push(m);
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) m.close(); });
    document.addEventListener('keydown', onKey);
    setTimeout(() => { const f = m.el.querySelector('input:not([type=hidden]),select,textarea,button.btn'); if (f) f.focus(); }, 30);
    return m;
  };
  api.closeModal = () => { if (modals.length) modals[modals.length - 1].close(); };
  function fill(host, content) { if (content === null || content === undefined || content === '') { if (host.firstChild) host.innerHTML = ''; return; } if (typeof content === 'string') { host.innerHTML = content; return; } if (content.__raw !== undefined) { host.innerHTML = content.__raw; return; } host.innerHTML = ''; host.appendChild(content); }
  api.confirm = ({ title = 'Are you sure?', message = '', okLabel = 'Confirm', cancelLabel = 'Cancel', danger = true, icon = 'alert-triangle' } = {}) => new Promise((res) => {
    let decided = false, m;
    m = api.modal({ title, body: `<div class="row" style="align-items:flex-start"><span style="color:var(--danger)">${ic(icon, 22)}</span><div style="white-space:pre-line">${esc(message)}</div></div>`, onClose: () => { if (!decided) res(false); },
      actions: api.btn({ label: cancelLabel, variant: 'ghost', onClick: () => { decided = true; m.close(); res(false); } }) + api.btn({ label: okLabel, variant: danger ? 'danger' : 'primary', onClick: () => { decided = true; m.close(); res(true); } }) });
  });

  /* ---- popover (anchored, auto-positioned) ---- */
  let pop = null, popTimer = 0;
  const outside = (e) => { if (pop && pop.el && !pop.el.contains(e.target) && !(pop.anchor && pop.anchor.contains(e.target))) api.closePopover(); };
  const escKey = (e) => { if (e.key === 'Escape') api.closePopover(); };
  api.popover = (anchor, content, { className = '', align = 'start', offsetY = 6 } = {}) => {
    api.closePopover(); if (!anchor || !anchor.isConnected) return null;
    const el = U.el`<div class="popover ${className}" role="dialog"></div>`; fill(el, content); document.body.appendChild(el);
    const r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    let left = align === 'end' ? r.right - w : r.left; left = U.clamp(left, 8, Math.max(8, window.innerWidth - w - 8));
    let top = r.bottom + offsetY; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - offsetY);
    el.style.left = left + 'px'; el.style.top = top + 'px'; pop = { el, anchor };
    popTimer = setTimeout(() => { popTimer = 0; if (pop) document.addEventListener('click', outside); }, 0); document.addEventListener('keydown', escKey);
    return el;
  };
  api.closePopover = () => { if (popTimer) { clearTimeout(popTimer); popTimer = 0; } if (!pop) return; if (pop.el) pop.el.remove(); document.removeEventListener('click', outside); document.removeEventListener('keydown', escKey); pop = null; };

  /* ---- file rules (MIME + extension allow-list, size limits) ---- */
  const fmtBytes = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB');
  api.fmtBytes = fmtBytes;
  const MIME_OK = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', zip: 'application/zip', mp4: 'video/mp4', py: 'text/x-python', js: 'text/javascript', c: 'text/x-c', cpp: 'text/x-c++', java: 'text/x-java', json: 'application/json', mpy: 'application/octet-stream' };
  const TEXT_EXTS = ['txt', 'csv', 'md', 'py', 'js', 'c', 'cpp', 'java', 'json'];
  api.FILE_RULES = {
    document: { exts: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md', 'png', 'jpg', 'jpeg', 'webp', 'zip', 'mp4', 'py', 'js', 'c', 'cpp', 'java', 'json'], maxBytes: 800 * 1024, maxFiles: 8, label: 'PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, MD, images, ZIP, MP4 and code files — up to 800 KB each (browser storage limit), 8 files' },
    image: { exts: ['png', 'jpg', 'jpeg', 'webp'], maxBytes: 8 * 1024 * 1024, maxFiles: 1, label: 'PNG, JPG or WebP — compressed to WebP in your browser' },
    wallpaper: { exts: ['png', 'jpg', 'jpeg', 'webp'], maxBytes: 6 * 1024 * 1024, maxFiles: 1, label: 'PNG, JPG or WebP up to 6 MB' },
  };
  api.validateFile = (file, rule = api.FILE_RULES.document) => {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!rule.exts.includes(ext)) return `"${file.name}" is not an allowed file type (.${ext || '?'}). Allowed: ${rule.label}`;
    if (file.type && !rule.exts.some((e) => MIME_OK[e] === file.type)) return `"${file.name}" — its declared type (${file.type}) does not match an allowed file type.`;
    if (!file.size) return `"${file.name}" is empty.`;
    if (file.size > rule.maxBytes) return `"${file.name}" is ${fmtBytes(file.size)}; the limit is ${fmtBytes(rule.maxBytes)}.`;
    return '';
  };
  api.compressImage = (file, max = 1280, quality = .78) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(`"${file.name}" could not be decoded as an image.`)); };
    img.onload = () => { try { const scale = Math.min(1, max / Math.max(img.width, img.height)); const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale)); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); let data = c.toDataURL('image/webp', quality); if (!data.startsWith('data:image/webp')) { data = c.toDataURL('image/jpeg', quality); if (!data.startsWith('data:image/jpeg')) data = c.toDataURL('image/png'); } URL.revokeObjectURL(url); res({ data, width: w, height: h }); } catch (e) { URL.revokeObjectURL(url); rej(e); } };
    img.src = url;
  });
  api.fileToData = async (file, rule = api.FILE_RULES.document, { imageMax = 1280 } = {}) => {
    const bad = api.validateFile(file, rule); if (bad) { const err = new Error(bad); err.userFacing = true; throw err; }
    const ext = (file.name.split('.').pop() || '').toLowerCase(); const isImage = ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
    if (isImage) { const img = await api.compressImage(file, imageMax); return { name: file.name, type: 'image/webp', size: Math.round(img.data.length * .75), data: img.data, width: img.width, height: img.height, ext }; }
    if (TEXT_EXTS.includes(ext)) { const text = String(await file.text()).slice(0, 60000); return { name: file.name, type: file.type || 'text/plain', size: file.size, data: null, text, ext, untrusted: true }; }
    const data = await U.readFile(file); return { name: file.name, type: file.type || MIME_OK[ext] || 'application/octet-stream', size: file.size, data, ext };
  };

  /* ---- declarative form builder ---- */
  const MULTI = ['multiselect', 'tags', 'files', 'search-list'];
  const optVal = (o) => (o !== null && typeof o === 'object' ? o.value : o), optLabel = (o) => (o !== null && typeof o === 'object' ? o.label : o);
  api.form = (fields, { values = {}, cols = 2, id = '', className = '' } = {}) => {
    const form = U.el`<form class="form ${className}" data-cols="${cols}" novalidate${id ? raw(` id="${esc(id)}"`) : ''}></form>`;
    const state = {}, errs = {}, slot = {}, zone = {}, main = {}; let dirty = false, submitFn = null;
    const hasValue = (f, v) => (typeof v === 'string' ? !!v.trim() : Array.isArray(v) ? v.length > 0 : f.type === 'checkbox' ? v === true : v !== null && v !== undefined && v !== '');
    const visible = (f) => !f.when || !!f.when(state);
    const optsOf = (f) => (typeof f.options === 'function' ? f.options(state) || [] : f.options || []);
    fields.forEach((f) => { const init = values[f.name] !== undefined ? values[f.name] : (f.value !== undefined ? f.value : (MULTI.includes(f.type) ? [] : (f.type === 'checkbox' ? false : ''))); state[f.name] = Array.isArray(init) ? init.slice() : init; });

    const show = (f, msg) => { errs[f.name] = msg || ''; if (slot[f.name]) { slot[f.name].textContent = msg || ''; slot[f.name].hidden = !msg; } const inp = main[f.name]; if (inp && inp.setAttribute) { if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); } };
    const check = (f) => {
      let msg = '';
      if (visible(f)) {
        const v = state[f.name]; const str = typeof v === 'string' ? v.trim() : '';
        if (f.required && !hasValue(f, v)) msg = f.requiredMsg || (f.type === 'files' || f.type === 'image' ? 'Attach at least one file.' : f.type === 'checkbox' ? 'You must tick this box to continue.' : 'This field is required.');
        if (!msg && str) {
          if (f.type === 'email' && A.validateEmail(str)) msg = A.validateEmail(str);
          if (f.type === 'password' && f.strong !== false && A.validatePassword(str)) msg = A.validatePassword(str);
          if (f.type === 'tel' && !f.loose && A.validatePhone(str)) msg = A.validatePhone(str);
          if (f.type === 'url' && !/^https?:\/\/[^\s./?#]+\.[^\s]{2,}/i.test(str)) msg = 'Enter a full URL starting with http:// or https://';
          if (f.maxLength && str.length > f.maxLength) msg = `Use at most ${f.maxLength} characters.`;
          if (f.minLength && str.length < f.minLength) msg = `Use at least ${f.minLength} characters.`;
        }
        if (!msg && f.type === 'number' && v !== '' && v !== null && v !== undefined) { const n = Number(v); if (!isFinite(n)) msg = 'Enter a number.'; else if (f.min !== undefined && n < f.min) msg = `Must be at least ${f.min}.`; else if (f.max !== undefined && n > f.max) msg = `Must be at most ${f.max}.`; }
        if (!msg && f.type === 'date' && str) { const min = typeof f.minDate === 'function' ? f.minDate(state) : f.minDate; const max = typeof f.maxDate === 'function' ? f.maxDate(state) : f.maxDate; if (min && str < min) msg = f.pastMsg || `Choose a date from ${U.fmtDate(min)} onwards.`; if (max && str > max) msg = `Choose a date on or before ${U.fmtDate(max)}.`; }
        if (!msg && f.match && str && state[f.match] !== str) msg = f.matchMsg || 'Values do not match.';
        if (!msg && f.validate) { const r = f.validate(v, state, f); if (r) msg = r; }
      }
      show(f, msg); return !msg;
    };
    const refresh = () => { fields.forEach((f) => { const w = form.querySelector(`[data-field="${f.name}"]`); if (!w) return; w.hidden = !visible(f); if (f.type === 'select' && typeof f.options === 'function') refill(f); }); };
    const set = (f, v) => { state[f.name] = v; if (dirty || errs[f.name]) check(f); if (f.onChange) f.onChange(v, F); if (F.onChange) F.onChange(f.name, v, F); refresh(); };
    const fillSelect = (f, keep) => { const s = main[f.name]; if (!s) return; const cur = keep ? s.value : state[f.name]; const os = optsOf(f); const hasBlank = !(f.required && os.length && !f.placeholder); s.innerHTML = (hasBlank ? `<option value="">${esc(f.placeholder || (os.length ? 'Choose…' : 'No options available'))}</option>` : '') + os.map((o) => `<option value="${esc(optVal(o))}">${esc(optLabel(o))}</option>`).join(''); if (os.some((o) => String(optVal(o)) === String(cur))) s.value = cur; else if (hasBlank) s.value = ''; else s.value = String(optVal(os[0])); if (s.value !== String(state[f.name])) state[f.name] = s.value; };
    function refill(f) { fillSelect(f, true); }
    const base = (input, f, wid) => { input.className = 'input'; input.id = wid; input.name = f.name; if (f.placeholder) input.placeholder = f.placeholder; if (f.autocomplete !== undefined) input.setAttribute('autocomplete', f.autocomplete); if (f.disabled) input.disabled = true; if (f.maxLength) input.maxLength = f.maxLength; if (f.min !== undefined) input.min = f.min; if (f.max !== undefined) input.max = f.max; if (f.step !== undefined) input.step = f.step; if (f.inputmode) input.inputMode = f.inputmode; if (f.required) input.required = true; input.setAttribute('aria-describedby', wid + '-err'); return input; };
    const fileIcon = (it) => (it.type && it.type.startsWith('image/') ? 'image' : it.ext === 'pdf' ? 'file-text' : ['mp4'].includes(it.ext) ? 'video' : 'file');
    const renderFiles = (f) => {
      const z = zone[f.name]; if (!z) return; const arr = state[f.name];
      z.innerHTML = arr.length ? `<div class="file-list">${arr.map((it, i) => raw(`<div class="file-row">${it.type && it.type.startsWith('image/') && it.data ? `<img src="${esc(it.data)}" alt="" style="width:44px;height:34px;object-fit:cover;border-radius:6px">` : ic(fileIcon(it), 16)}<span class="fname">${esc(it.name)}${it.size ? ` · ${fmtBytes(it.size)}` : ''}${it.type === 'image/webp' && it.ext && it.ext !== 'webp' ? ' (converted to WebP)' : ''}</span><button type="button" class="icon-btn" style="width:30px;height:30px" aria-label="Remove ${esc(it.name)}" data-act="${api.act(() => { arr.splice(i, 1); renderFiles(f); if (dirty) check(f); })}">${ic('x', 14)}</button></div>`)).join('')}</div>` : '';
    };
    const addFiles = async (f, list) => {
      const rule = f.type === 'image' || f.rule === 'image' ? api.FILE_RULES.image : (f.rule && typeof f.rule === 'object' ? f.rule : (api.FILE_RULES[f.rule] || api.FILE_RULES.document));
      const single = f.type === 'image' || f.multiple === false; const maxFiles = f.maxFiles || (single ? 1 : rule.maxFiles); const arr = state[f.name];
      show(f, ''); let fileErr = '';
      for (const file of Array.from(list || [])) {
        if (single) arr.length = 0; else if (arr.length >= maxFiles) { fileErr = `You can attach up to ${maxFiles} file(s).`; show(f, fileErr); break; }
        try { const item = await api.fileToData(file, rule); if (!single && arr.some((x) => x.name === item.name && x.size === item.size)) continue; arr.push(item); }
        catch (e) { if (!(e && e.userFacing)) console.error('File processing failed', e); fileErr = e && e.userFacing ? e.message : 'Unable to process this file. Check the format and size, then try again.'; show(f, fileErr); }
      }
      renderFiles(f); if (!fileErr && (dirty || errs[f.name])) check(f); if (F.onChange) F.onChange(f.name, arr, F);
    };
    const dropzone = (f, wid, rule, multiple) => {
      const wrap = document.createElement('div'); wrap.className = 'stack';
      const inp = document.createElement('input'); inp.type = 'file'; inp.className = 'sr-only'; inp.tabIndex = -1; inp.multiple = multiple; inp.accept = rule.exts.map((e) => '.' + e).join(',');
      const dz = U.el`<div class="dropzone" role="button" tabindex="0" aria-describedby="${wid}-err">${raw(ic('upload', 20))}<div><b>Choose ${multiple ? 'files' : 'a file'}</b> or drop ${multiple ? 'them' : 'it'} here</div><div class="f-hint">${rule.label}</div></div>`;
      dz.addEventListener('click', () => inp.click()); dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
      ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
      ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
      dz.addEventListener('drop', (e) => addFiles(f, e.dataTransfer.files)); inp.addEventListener('change', () => { addFiles(f, inp.files); inp.value = ''; });
      const list = document.createElement('div'); zone[f.name] = list; wrap.append(dz, inp, list); return wrap;
    };
    fields.forEach((f) => {
      const wid = 'f-' + f.name; const span = f.span !== undefined ? f.span : (['textarea', 'files', 'image', 'search-list'].includes(f.type) || !!f.full);
      const w = U.el`<div class="field ${span ? 'span' : ''}" data-field="${f.name}"></div>`;
      const labelText = f.label || f.name; const labelHtml = (f.type === 'checkbox' || !f.label) ? '' : `<label for="${wid}">${esc(labelText)}${f.required ? '<span class="req" aria-hidden="true">*</span>' : ''}</label>`;
      w.insertAdjacentHTML('beforeend', labelHtml);
      const options = optsOf(f);
      switch (f.type) {
        case 'select': { const wrap = U.el`<div class="select-wrap"></div>`; const s = base(document.createElement('select'), f, wid); wrap.appendChild(s); w.appendChild(wrap); main[f.name] = s; fillSelect(f, false); s.addEventListener('change', () => set(f, s.value)); break; }
        case 'multiselect': case 'search-list': {
          const collapsible = f.type === 'multiselect' && f.collapsible;
          const box = document.createElement(collapsible ? 'details' : 'div');
          box.className = collapsible ? 'multiselect-picker' : f.type === 'search-list' ? 'stack' : `opt-chips ${f.vertical ? 'vertical' : ''}`;
          let summary = null, optionsPanel = null;
          if (collapsible) {
            summary = document.createElement('summary');
            summary.className = 'input multiselect-picker-trigger';
            optionsPanel = document.createElement('div');
            optionsPanel.className = 'multiselect-picker-options opt-chips vertical';
            box.append(summary, optionsPanel);
          }
          let filter = null; const search = f.type === 'search-list' ? U.el`<input class="input" type="search" placeholder="${f.searchPlaceholder || 'Search…'}" aria-label="${f.searchPlaceholder || 'Search ' + labelText}">` : null;
          if (search) { box.appendChild(search); filter = document.createElement('div'); filter.className = 'search-list'; box.appendChild(filter); search.addEventListener('input', () => paintList(search.value)); }
          const host = collapsible ? optionsPanel : search ? filter : box;
          const paintSummary = () => {
            if (!summary) return;
            const selected = state[f.name].map((v) => options.find((o) => String(optVal(o)) === String(v))).filter(Boolean).map(optLabel);
            summary.textContent = selected.length ? `${selected.length} selected: ${selected.slice(0, 3).join(', ')}${selected.length > 3 ? ` +${selected.length - 3} more` : ''}` : (f.placeholder || `Choose ${labelText.toLowerCase()}`);
            summary.setAttribute('aria-label', `${labelText}: ${summary.textContent}`);
          };
          const paintList = (q) => { const ql = String(q || '').trim().toLowerCase(); const tokens = ql ? ql.split(/\s+/).filter(Boolean) : []; host.innerHTML = options.filter((o) => { if (!tokens.length) return true; const lab = optLabel(o).toLowerCase(); return tokens.every((tok) => lab.includes(tok)); }).map((o) => { const v = String(optVal(o)); const id = wid + '-' + v.replace(/[^a-zA-Z0-9_-]/g, '-'); return `<label for="${esc(id)}"><input type="checkbox" id="${esc(id)}" value="${esc(v)}" ${state[f.name].map(String).includes(v) ? 'checked' : ''}>${esc(optLabel(o))}</label>`; }).join('') || '<span class="muted small">No match</span>'; host.querySelectorAll('input').forEach((c) => c.addEventListener('change', () => { const arr = state[f.name]; const i = arr.map(String).indexOf(c.value); if (c.checked && i < 0) arr.push(optVal(options.find((o) => String(optVal(o)) === c.value))); else if (!c.checked && i >= 0) arr.splice(i, 1); paintSummary(); if (dirty || errs[f.name]) check(f); if (F.onChange) F.onChange(f.name, arr, F); })); paintSummary(); };
          if (collapsible) paintSummary();
          if (f.type === 'multiselect') paintList(''); w.appendChild(box); main[f.name] = search || box; zone[f.name] = host; slot[f.name + '__paint'] = paintList; break;
        }
        case 'radio': { const box = U.el`<div class="opt-chips ${f.vertical ? 'vertical' : ''}" role="radiogroup" aria-label="${labelText}"></div>`; box.innerHTML = options.map((o) => { const v = String(optVal(o)); return `<label><input type="radio" name="${esc(f.name)}" value="${esc(v)}" ${String(state[f.name]) === v ? 'checked' : ''}>${esc(optLabel(o))}</label>`; }).join(''); box.querySelectorAll('input').forEach((r) => r.addEventListener('change', () => set(f, r.value))); w.appendChild(box); main[f.name] = box.querySelector('input'); break; }
        case 'checkbox': { const l = U.el`<label class="check"></label>`; const c = base(document.createElement('input'), f, wid); c.type = 'checkbox'; c.checked = !!state[f.name]; const span = document.createElement('span'); span.innerHTML = f.labelHtml ? f.labelHtml : esc(f.label || f.name); l.append(c, span); c.addEventListener('change', () => set(f, c.checked)); w.appendChild(l); main[f.name] = c; break; }
        case 'tags': {
          const box = U.el`<div class="tags-box"></div>`; const inp = base(document.createElement('input'), f, wid); inp.type = 'text'; inp.placeholder = f.placeholder || 'Type and press Enter'; inp.autocomplete = 'off';
          if (f.suggestions && f.suggestions.length) { const dl = document.createElement('datalist'); dl.id = wid + '-dl'; dl.innerHTML = f.suggestions.map((s) => `<option value="${esc(s)}">`).join(''); box.appendChild(dl); inp.setAttribute('list', dl.id); }
          const paint = () => { box.querySelectorAll('.tag').forEach((t) => t.remove()); state[f.name].forEach((t, i) => { const el = U.el`<span class="tag">${t}<button type="button" aria-label="Remove ${t}">×</button></span>`; el.querySelector('button').addEventListener('click', () => { state[f.name].splice(i, 1); paint(); if (dirty) check(f); }); box.insertBefore(el, inp); }); };
          const add = () => { const v = inp.value.split(',')[0].trim().slice(0, 40); if (v && !state[f.name].some((t) => t.toLowerCase() === v.toLowerCase()) && (!f.maxTags || state[f.name].length < f.maxTags)) state[f.name].push(v); inp.value = ''; paint(); if (dirty) check(f); if (F.onChange) F.onChange(f.name, state[f.name], F); };
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') { if (e.key === 'Tab' && !inp.value.trim()) return; e.preventDefault(); add(); } }); inp.addEventListener('blur', () => { if (inp.value.trim()) add(); }); box.appendChild(inp); w.appendChild(box); paint(); main[f.name] = inp; break;
        }
        case 'files': case 'image': w.appendChild(dropzone(f, wid, f.type === 'image' ? api.FILE_RULES.image : (f.rule && typeof f.rule === 'object' ? f.rule : (api.FILE_RULES[f.rule] || api.FILE_RULES.document)), f.type !== 'image' && f.multiple !== false)); if (state[f.name].length) setTimeout(() => renderFiles(f), 0); main[f.name] = w.querySelector('.dropzone'); break;
        case 'textarea': { const t = base(document.createElement('textarea'), f, wid); t.rows = f.rows || 4; t.value = state[f.name]; t.addEventListener('input', () => { state[f.name] = t.value; if (dirty) check(f); if (f.counter) counter.textContent = t.value.length + (f.maxLength ? ' / ' + f.maxLength : ''); if (F.onChange) F.onChange(f.name, t.value, F); }); const counter = f.counter ? U.el`<span class="f-hint"></span>` : null; w.appendChild(t); if (counter) { counter.textContent = String(state[f.name]).length + (f.maxLength ? ' / ' + f.maxLength : ''); w.appendChild(counter); } main[f.name] = t; break; }
        case 'static': { const d = U.el`<div class="input" style="display:flex;align-items:center;min-height:42px;white-space:pre-line"></div>`; d.textContent = f.display ? f.display(state[f.name], state) : (state[f.name] ?? ''); w.appendChild(d); break; }
        case 'hidden': { const i = base(document.createElement('input'), f, wid); i.type = 'hidden'; i.value = state[f.name] ?? ''; w.appendChild(i); break; }
        default: { const i = base(document.createElement('input'), f, wid); i.type = f.type || 'text'; i.value = state[f.name] ?? ''; i.addEventListener('input', () => set(f, (f.type === 'number' && i.value !== '') ? Number(i.value) : i.value)); i.addEventListener('blur', () => { if (dirty) check(f); }); w.appendChild(i); main[f.name] = i; }
      }
      const err = U.el`<div class="field-error" id="${wid}-err" role="alert" hidden></div>`; w.appendChild(err); slot[f.name] = err;
      if (f.hint) { const hint = document.createElement('div'); hint.className = 'f-hint'; hint.innerHTML = f.hint.__raw !== undefined ? f.hint.__raw : esc(f.hint); w.appendChild(hint); }
      form.appendChild(w);
    });
    const getValues = () => { const out = {}; fields.forEach((f) => { if (visible(f)) out[f.name] = Array.isArray(state[f.name]) ? state[f.name].slice() : state[f.name]; }); return out; };
    const F = { el: form, state, errors: errs, values: getValues, onChange: null,
      validate() { dirty = true; let first = null; fields.forEach((f) => { if (!check(f) && !first && visible(f)) first = f; }); if (first) { const t = main[first.name]; if (t && t.focus) t.focus(); else { const fl = form.querySelector(`[data-field="${first.name}"] input, [data-field="${first.name}"] .dropzone`); if (fl) fl.focus(); } } return !Object.keys(errs).some((k) => errs[k]); },
      setError: (name, msg) => { const f = fields.find((x) => x.name === name); if (f) show(f, msg); },
      clearErrors: () => fields.forEach((f) => show(f, '')),
      set: (name, value) => { const f = fields.find((x) => x.name === name); if (!f) return; state[name] = Array.isArray(value) ? value.slice() : value; const m = main[name]; if (f.type === 'radio') { form.querySelectorAll(`input[type="radio"][name="${name}"]`).forEach((r) => { r.checked = r.value === String(value); }); } else if (m) { if (f.type === 'select') fillSelect(f, false); else if (m.tagName === 'INPUT' || m.tagName === 'TEXTAREA') { if (f.type === 'checkbox') m.checked = !!value; else m.value = value ?? ''; } } if (zone[name] && slot[name + '__paint']) slot[name + '__paint'](''); if (['files', 'image'].includes(f.type)) renderFiles(f); refresh(); },
      submit: () => form.requestSubmit(),
      onSubmit: (fn) => { submitFn = fn; },
      input: (name) => main[name],
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); if (F.validate() && submitFn) submitFn(getValues(), F); });
    refresh();
    return F;
  };
  return api;
})();
