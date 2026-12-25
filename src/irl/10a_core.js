/* ===================== IRL CORE: utilities, crypto, icons ===================== */
'use strict';
window.IRL = window.IRL || {};
const IRL = window.IRL;

/* ---------- string / DOM helpers (every interpolation is escaped unless marked raw) ---------- */
const U = IRL.util = (() => {
  const escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => (v == null ? '' : String(v).replace(/[&<>"']/g, (c) => escMap[c]));
  const raw = (html) => {
    if (html && html.__raw !== undefined) return html;
    const value = String(html ?? '');
    return { __raw: value, toString: () => value };
  };
  const h = (strings, ...vals) => {
    let out = '';
    for (let i = 0; i < strings.length; i++) {
      out += strings[i];
      if (i < vals.length) { const v = vals[i]; out += (v && v.__raw !== undefined) ? v.__raw : esc(v); }
    }
    return out;
  };
  const el = (strings, ...vals) => {
    const t = document.createElement('template');
    t.innerHTML = h(strings, ...vals).trim();
    return t.content.firstElementChild;
  };
  const enc = new TextEncoder();
  const hexToBytes = (hex) => Uint8Array.from(hex.match(/.{2}/g) || [], (b) => parseInt(b, 16));
  const bytesToHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const bytesToB64url = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64urlToBytes = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='); return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const randomBytes = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
  const randomHex = (n = 16) => bytesToHex(randomBytes(n));
  const randomToken = (n = 24) => bytesToB64url(randomBytes(n));
  const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${randomHex(5)}`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const nowISO = () => new Date().toISOString();
  const dateInput = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
  const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  const fmtTime = (v) => { if (!v) return '—'; if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(String(v).trim())) return String(v).trim().slice(0, 5); const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); };
  const fromNow = (iso) => {
    if (!iso) return '—';
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
    return fmtDate(iso);
  };
  const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const num = (n) => Number(n || 0).toLocaleString('en-IN');
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(0) + '%' : '0%');
  const truncate = (t, n = 160) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const initials = (name = '') => name.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'IR';
  const param = (obj = {}) => { const p = new URLSearchParams(); Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v); }); const s = p.toString(); return s ? '?' + s : ''; };
  const words = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const STOP = new Set('the and for with that this from are was were will would can could into about have has had been their they them your our its not but you all any are is of to in on at by an as be or a it'.split(' '));
  const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const clampText = (t, n) => (String(t || '').length > n ? String(t).slice(0, n - 1) + '…' : String(t || ''));
  const download = (name, content, mime = 'text/plain;charset=utf-8') => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  };
  const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('File could not be read')); r.readAsDataURL(file); });
  const csv = (rows) => rows.map((r) => r.map((c) => { c = c == null ? '' : String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',')).join('\r\n');
  const safeUrl = (u) => { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) ? s : ''; };
  const safePath = (p, fallback = '/') => { const s = String(p || '').replace(/^#/, '').trim(); return s.startsWith('/') && !s.startsWith('//') ? s : fallback; };
  return { esc, raw, h, el, hexToBytes, bytesToHex, bytesToB64url, b64urlToBytes, randomBytes, randomHex, randomToken, uid, sleep, clamp, debounce,
    nowISO, dateInput, addDays, fmtDate, fmtDateTime, fmtTime, fromNow, money, num, pct, truncate, initials, param, words, escapeRegExp, clampText,
    download, readFile, csv, enc, safeUrl, safePath };
})();

/* ---------- colour helpers (WCAG contrast, used for adaptive readable overlays) ---------- */
Object.assign(IRL.util, (() => {
  const hexToRgb = (hex = '#000000') => { const h = String(hex).replace('#', ''); const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0'); const v = parseInt(n.slice(0, 6), 16); return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 }; };
  const lum = ({ r, g, b }) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const lumHex = (hex) => lum(hexToRgb(hex));
  const contrast = (a, b) => { const x = lumHex(a), y = lumHex(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const onColor = (hex) => (lumHex(hex) > 0.45 ? '#0B1E33' : '#FFFFFF');
  const rgbStr = (hex) => { const { r, g, b } = hexToRgb(hex); return `${r},${g},${b}`; };
  const alpha = (hex, a) => { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); const f = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); return '#' + f(A.r, B.r) + f(A.g, B.g) + f(A.b, B.b); };
  return { hexToRgb, lum, lumHex, contrast, onColor, rgbStr, alpha, mix };
})());

/* ---------- icons (Lucide, inlined at build time) + brand ---------- */
IRL.raw = U.raw;
IRL.icon = (name, size = 18) => {
  const custom = {
    moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    'mail-check': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/><path d="m16 18 2 2 4-4"/>',
    chrome: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M9 12h12M5.8 6.2l3 5.2M5.8 17.8l3-5.2"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    'eye-off': '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'
  }[name];
  return IRL.raw(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${custom || (IRL.__ICONS__ && IRL.__ICONS__[name]) || (IRL.__ICONS__ && IRL.__ICONS__['circle-help']) || ''}</svg>`);
};
IRL.logo = (size = 38) => IRL.raw(`<svg class="logo" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lg${IRL.__logoN = (IRL.__logoN || 0) + 1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#10B981"/></linearGradient></defs><path d="M24 2.5 43 13.5v21L24 45.5 5 34.5v-21z" fill="rgba(16,36,58,.35)" stroke="url(#lg${IRL.__logoN})" stroke-width="3" stroke-linejoin="round"/><path d="M20 12h8M22 12v9l-6.5 11.5A3 3 0 0 0 18.1 37h11.8a3 3 0 0 0 2.6-4.5L26 21v-9" fill="none" stroke="url(#lg${IRL.__logoN})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

/* ---------- toast ---------- */
IRL.toast = (msg, type = 'info', ms = 4200) => {
  const root = document.getElementById('toast-root'); if (!root) return;
  const t = U.el`<div class="toast toast-${type}" role="${type === 'err' ? 'alert' : 'status'}">${IRL.icon(type === 'ok' ? 'check' : type === 'err' ? 'alert-triangle' : 'info', 18)}<div>${msg}</div></div>`;
  root.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, ms);
};
IRL.toast.ok = (m) => IRL.toast(m, 'ok'); IRL.toast.err = (m) => IRL.toast(m, 'err', 6000);

/* ---------- crypto: PBKDF2 password hashing, signed tokens, HMAC (WebCrypto with a pure-JS SHA-256 fallback) ---------- */
const C = IRL.crypto = (() => {
  // Pure-JS SHA-256, only used when SubtleCrypto is unavailable (non-secure contexts).
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const sha256 = (data) => {
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const len = data.length, bit = len * 8;
    const padded = new Uint8Array(Math.ceil((len + 9) / 64) * 64); padded.set(data); padded[len] = 0x80;
    new DataView(padded.buffer).setUint32(padded.length - 4, bit >>> 0, false); new DataView(padded.buffer).setUint32(padded.length - 8, Math.floor(bit / 4294967296), false);
    const w = new Uint32Array(64), dv = new DataView(padded.buffer);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) { const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      let [a, b, c, d, e, f, g, hh] = H;
      for (let i = 0; i < 64; i++) { const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[i] + w[i]) | 0; const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + maj) | 0; hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + hh) | 0;
    }
    const out = new Uint8Array(32); H.forEach((v, i) => new DataView(out.buffer).setUint32(i * 4, v >>> 0, false)); return out;
  };
  const subtle = (window.crypto && crypto.subtle) ? crypto.subtle : null;
  const sha256Hex = async (str) => { const d = U.enc.encode(str); const out = subtle ? new Uint8Array(await subtle.digest('SHA-256', d)) : sha256(d); return U.bytesToHex(out); };
  const hmacHex = async (key, msg) => {
    if (subtle) { const k = await subtle.importKey('raw', U.enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return U.bytesToHex(new Uint8Array(await subtle.sign('HMAC', k, U.enc.encode(msg)))); }
    return U.bytesToHex(hmacSha256(key, msg));
  };
  // HMAC-SHA256 built on the JS SHA-256 (key padded / hashed per RFC 2104)
  const hmacSha256 = (key, msg) => {
    const kb = U.enc.encode(key); const block = new Uint8Array(64); block.set(kb.length > 64 ? sha256(kb) : kb);
    const ipad = new Uint8Array(64), opad = new Uint8Array(64); for (let i = 0; i < 64; i++) { ipad[i] = block[i] ^ 0x36; opad[i] = block[i] ^ 0x5c; }
    const m = typeof msg === 'string' ? U.enc.encode(msg) : msg;
    const inner = new Uint8Array(64 + m.length); inner.set(ipad); inner.set(m, 64);
    const outer = new Uint8Array(96); outer.set(opad); outer.set(sha256(inner), 64); return sha256(outer);
  };
  const PBKDF2_ITER = 120000;
  const pbkdf2Hex = async (password, saltHex, iterations = PBKDF2_ITER) => {
    if (subtle) { const k = await subtle.importKey('raw', U.enc.encode(password), 'PBKDF2', false, ['deriveBits']); return U.bytesToHex(new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', salt: U.hexToBytes(saltHex), iterations, hash: 'SHA-256' }, k, 256))); }
    // PBKDF2-HMAC-SHA256 (RFC 8018), one 32-byte block: U1 = PRF(pw, salt||INT), Uj = PRF(pw, Uj-1)
    const salt = U.hexToBytes(saltHex); const ctr = new Uint8Array(salt.length + 4); ctr.set(salt); new DataView(ctr.buffer).setUint32(salt.length, 1, false);
    let u = hmacSha256(password, ctr); const out = new Uint8Array(u);
    for (let i = 2; i <= iterations; i++) { u = hmacSha256(password, u); for (let j = 0; j < 32; j++) out[j] ^= u[j]; }
    return U.bytesToHex(out);
  };
  const safeCompare = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
  return { sha256Hex, hmacHex, pbkdf2Hex, safeCompare, PBKDF2_ITER, hasSubtle: !!subtle, sha256Js: sha256, hmacSha256 };
})();

/* ===================== IRL DATA STORE (local persistence layer) ===================== */
/* The static build keeps every record in the browser's localStorage, so forms, workflows and
   wallpapers persist across reloads. Each record that ships with the app is flagged demo:true. */
const S = IRL.store = (() => {
  const KEY = 'irl.db.v1';
  const TABLES = ['users', 'sessions', 'categories', 'problems', 'projects', 'project_versions', 'project_comments', 'project_analysis', 'organizations', 'org_members', 'org_verifications',
    'appointments', 'appointment_slots', 'appointment_history', 'sponsorships', 'sponsorship_applications', 'sponsorship_milestones', 'disbursement_records', 'payment_transactions', 'invoices',
    'documents', 'document_access_logs', 'notifications', 'emails', 'conversations', 'messages', 'knowledge_documents', 'posts', 'post_comments', 'reports', 'support_tickets', 'support_interactions',
    'user_activity', 'audit_logs', 'saved_projects', 'settings', 'theme_overrides', 'public_sources', 'impact_metrics', 'signed_links', 'outbox_jobs', 'auth_codes', 'mentor_links', 'project_collaborators'];
  let memoryOnly = false, saveT = null;
  const listeners = new Set();
  const api = {
    KEY, TABLES, data: null,
    storageOK: () => { try { localStorage.setItem('irl.probe', '1'); localStorage.removeItem('irl.probe'); return true; } catch (e) { return false; } },
    init() {
      try { const raw = localStorage.getItem(KEY); if (raw) { api.data = JSON.parse(raw); } } catch (e) { api.data = null; }
      // an empty store object is put in place first: the seed builder reads settings/categories through the store API
      if (!api.data || !api.data.db_meta || api.data.db_meta.version !== 1) { api.data = { db_meta: { version: 1 }, seq: {} }; api.data = IRL.seed.build(); }
      api.normalize();
      if (!api.storageOK()) { memoryOnly = true; setTimeout(() => IRL.toast('Browser storage is unavailable in this context — your changes will be lost when this page closes.', 'err', 9000), 900); }
      else api.saveNow();
      window.addEventListener('pagehide', () => api.saveNow());
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') api.saveNow(); });
    },
    normalize() { TABLES.forEach((t) => { if (!Array.isArray(api.data[t])) api.data[t] = []; }); if (typeof api.data.seq !== 'object') api.data.seq = {}; },
    saveNow() {
      if (memoryOnly || !api.data) return false;
      try { localStorage.setItem(KEY, JSON.stringify(api.data)); return true; }
      catch (e) { console.warn('IRL store save failed', e); setTimeout(() => IRL.toast('Could not save: local storage is full. Export your data (Settings → Data) and remove large uploads.', 'err', 9000), 200); return false; }
    },
    save() { clearTimeout(saveT); saveT = setTimeout(api.saveNow, 150); },
    table(name) { if (!Array.isArray(api.data[name])) api.data[name] = []; return api.data[name]; },
    all: (t) => api.table(t).slice(),
    live: (t) => api.table(t),
    get: (t, id) => api.table(t).find((r) => r.id === id) || null,
    find: (t, fn) => api.table(t).find(fn) || null,
    filter: (t, fn) => api.table(t).filter(fn),
    count: (t, fn) => api.table(t).filter(fn || (() => true)).length,
    insert(t, rec) {
      const at = U.nowISO(); const row = Object.assign({ createdAt: at, updatedAt: at }, rec);
      if (!row.id) row.id = api.nextId(row.__prefix || 'REC'); delete row.__prefix;
      api.table(t).push(row); api.save(); api.emit(t, 'insert', row); return row;
    },
    update(t, id, patch) { const row = api.get(t, id); if (!row) return null; Object.assign(row, patch, { updatedAt: U.nowISO() }); api.save(); api.emit(t, 'update', row); return row; },
    remove(t, id, { soft = false } = {}) { const arr = api.table(t); const i = arr.findIndex((r) => r.id === id); if (i < 0) return false; if (soft) { arr[i].deletedAt = U.nowISO(); } else { arr.splice(i, 1); } api.save(); api.emit(t, 'remove', { id }); return true; },
    nextId(prefix) { api.data.seq[prefix] = (api.data.seq[prefix] || 0) + 1; api.save(); return `${prefix}-${new Date().getFullYear()}-${String(api.data.seq[prefix]).padStart(4, '0')}`; },
    setting(key, fallback = null) { const s = api.find('settings', (r) => r.key === key); return s ? s.value : fallback; },
    setSetting(key, value) { const s = api.find('settings', (r) => r.key === key); if (s) { s.value = value; s.updatedAt = U.nowISO(); api.save(); } else { api.insert('settings', { key, value }); } api.emit('settings', 'change', { key, value }); },
    exportJSON: () => JSON.stringify(api.data, null, 2),
    importJSON(text) { const d = JSON.parse(text); if (!d || !d.db_meta || !Array.isArray(d.users)) throw new Error('This file is not an IRL data export'); localStorage.setItem(KEY, JSON.stringify(d)); api.data = d; api.normalize(); },
    // another tab saved: reload its data (the current tab's own pending save is flushed first)
    reload() { api.saveNow(); try { const raw = localStorage.getItem(KEY); if (!raw) return false; const d = JSON.parse(raw); if (!d || !d.db_meta) return false; api.data = d; api.normalize(); return true; } catch (e) { return false; } },
    reset({ seed = true } = {}) { api.data = seed ? IRL.seed.build() : IRL.seed.empty(); api.normalize(); if (!memoryOnly) localStorage.setItem(KEY, JSON.stringify(api.data)); api.emit('*', 'reset', null); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit(table, action, row) { listeners.forEach((fn) => { try { fn(table, action, row); } catch (e) { console.error(e); } }); },
    sizeKB: () => Math.round((localStorage.getItem(KEY) || '').length / 1024),
  };
  return api;
})();

/* ---------- audit log + activity history ---------- */
IRL.audit = {
  log(action, detail = '', target = '') {
    const u = IRL.auth && IRL.auth.user();
    S.insert('audit_logs', { userId: u ? u.id : 'anonymous', userName: u ? u.name : 'Guest', action, detail: String(detail).slice(0, 500), target, at: U.nowISO(), severity: /login|role|permission|suspend|verify|refund|delete|admin/i.test(action) ? 'high' : 'normal' });
  },
};
IRL.activity = {
  record(type, refId, meta = {}) {
    const u = IRL.auth && IRL.auth.user(); if (!u) return;
    const rows = S.live('user_activity'); rows.push({ id: U.uid('ACT'), userId: u.id, type, refId, meta, at: U.nowISO() });
    if (rows.length > 3000) rows.splice(0, rows.length - 3000); S.save();
  },
  of: (userId, type) => S.filter('user_activity', (a) => a.userId === userId && (!type || a.type === type)),
};
