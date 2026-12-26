/* ===================== IRL AUTH: registration, login, sessions with refresh-token rotation, RBAC ===================== */
const A = IRL.auth = (() => {
  const ACCESS_TTL = 15 * 60;                      // access token lifetime (seconds)
  const REFRESH_TTL_REMEMBER = 30 * 86400;        // "Remember me": 30 days
  const REFRESH_TTL_SESSION = 24 * 3600;           // otherwise 24 hours in the tab session
  const api = { session: null, lastRouteDenied: null }; const A = api; // local alias (the outer const is still in its temporal dead zone while this IIFE runs)

  /* ---------- reference data ---------- */
  A.USER_CATEGORIES = ['Student', 'Innovator', 'Researcher', 'Scientist', 'Engineer', 'Government Organization', 'Private Organization', 'NGO', 'University', 'Mentor / Expert', 'Investor / Sponsor'];
  A.ORG_CATEGORIES = ['Government Organization', 'Private Organization', 'NGO', 'University'];
  A.ROLE_BY_CATEGORY = { Student: 'innovator', Innovator: 'innovator', Researcher: 'innovator', Scientist: 'innovator', Engineer: 'innovator',
    'Government Organization': 'org_manager', 'Private Organization': 'org_manager', NGO: 'org_manager', University: 'org_manager', 'Mentor / Expert': 'mentor', 'Investor / Sponsor': 'sponsor' };
  A.ROLE_LABELS = { admin: 'Administrator', moderator: 'Moderator', support: 'Support team', org_manager: 'Organization representative', innovator: 'Innovator', mentor: 'Mentor / Expert', sponsor: 'Investor / Sponsor' };
  A.PERMISSIONS = {
    'problem.submit': ['innovator', 'org_manager', 'mentor', 'sponsor'],
    'problem.moderate': ['admin', 'moderator'],
    'project.create': ['innovator', 'mentor'],
    'project.review': ['admin', 'moderator', 'mentor'],
    'project.publish': ['admin', 'moderator'],
    'org.manage': ['org_manager', 'admin'],
    'org.verify': ['admin'],
    'appointment.review': ['org_manager', 'admin'],
    'appointment.slots': ['org_manager', 'admin'],
    'sponsorship.create': ['org_manager', 'sponsor', 'admin'],
    'sponsorship.evaluate': ['org_manager', 'sponsor', 'admin'],
    'payment.refund': ['admin'],
    'payment.configure': ['admin'],
    'content.moderate': ['admin', 'moderator'],
    'analytics.org': ['org_manager', 'admin'],
    'analytics.admin': ['admin'],
    'support.view': ['support', 'admin'],
    'talent.view': ['support', 'admin', 'mentor'],
    'admin.view': ['admin'],
    'ai.config': ['admin'],
    'docs.manage': ['admin'],
  };
  A.DEFAULT_ROLE_PERMS = A.PERMISSIONS;
  // role → permissions map (admin editable; stored in settings "rolePerms")
  A.permsFor = (role) => { if (role === 'admin') return Object.keys(A.PERMISSIONS); const custom = S.setting('rolePerms', null); if (custom && Array.isArray(custom[role])) return custom[role]; const base = []; Object.entries(A.PERMISSIONS).forEach(([p, roles]) => { if (roles.includes(role)) base.push(p); }); return base; };
  A.setRolePerms = (role, list) => { const custom = Object.assign({}, S.setting('rolePerms', {})); custom[role] = list; S.setSetting('rolePerms', custom); };

  /* ---------- helpers ---------- */
  const secret = () => { let k = S.setting('sessionSecret'); if (!k) { k = U.randomHex(32); S.setSetting('sessionSecret', k); } return k; };
  const b64j = (o) => U.bytesToB64url(U.enc.encode(JSON.stringify(o)));
  const issueAccess = async (user) => { const now = Math.floor(Date.now() / 1000); const h = b64j({ alg: 'HS256', typ: 'JWT' }); const p = b64j({ sub: user.id, iss: 'irl', iat: now, exp: now + ACCESS_TTL, jti: U.randomToken(6) }); return `${h}.${p}.${await C.hmacHex(secret(), `${h}.${p}`)}`; };
  const verifyAccess = async (token) => {
    try { if (!token || String(token).split('.').length !== 3) return null; const [h, p, sig] = token.split('.'); if (!(await C.safeCompare(sig, await C.hmacHex(secret(), `${h}.${p}`)))) return null; const pl = JSON.parse(new TextDecoder().decode(U.b64urlToBytes(p))); if (pl.iss !== 'irl' || pl.exp < Math.floor(Date.now() / 1000)) return null; return pl; } catch (e) { return null; }
  };
  const storageArea = (remember) => (remember ? localStorage : sessionStorage);
  const writeRefresh = (remember, token) => { try { localStorage.removeItem('irl.rt'); sessionStorage.removeItem('irl.rt'); storageArea(remember).setItem('irl.rt', token); } catch (e) { /* storage unavailable */ } };
  const readRefresh = () => { try { return localStorage.getItem('irl.rt') || sessionStorage.getItem('irl.rt') || null; } catch (e) { return null; } };
  const clearRefresh = () => { try { localStorage.removeItem('irl.rt'); sessionStorage.removeItem('irl.rt'); } catch (e) { /* ignore */ } };
  const newRefresh = async (userId, family, remember) => {
    const sessId = 'SES-' + U.randomHex(8); const secretPart = U.randomToken(32); const now = Date.now(); const ttl = remember ? REFRESH_TTL_REMEMBER : REFRESH_TTL_SESSION;
    S.insert('sessions', { id: sessId, userId, family, tokenHash: await C.sha256Hex(secretPart), createdAt: U.nowISO(), expiresAt: new Date(now + ttl * 1000).toISOString(), replacedBy: null, remember, userAgent: navigator.userAgent.slice(0, 120) });
    writeRefresh(remember, `${sessId}.${secretPart}`);
    return sessId;
  };
  const load = (id) => S.get('users', id);
  const loginAttempts = {}; // simple client-side throttle; real rate limiting must be enforced server-side
  const resetAttempts = {};
  api.ACCESS_TTL = ACCESS_TTL;
  const EMAIL_PATTERN = /^[A-Z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+\/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?$/i;

  /* ---------- validation ---------- */
  api.validatePassword = (pw) => (typeof pw === 'string' && pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw)) ? '' : 'Use at least 8 characters with upper and lower case letters and a number.';
  api.validateEmail = (value) => {
    const email = String(value || '').trim();
    const [localPart, ...domainParts] = email.split('@');
    const topLevelDomain = domainParts.length === 1 ? domainParts[0].split('.').pop() : '';
    return email.length <= 254 && localPart.length <= 64 && domainParts.length === 1 && topLevelDomain.length >= 2 && EMAIL_PATTERN.test(email) ? '' : 'Enter a valid email address.';
  };
  api.validatePhone = (p) => /^(\+?91[\s-]?)?[6-9]\d{9}$/.test(String(p || '').replace(/[\s-]/g, '')) ? '' : 'Enter a valid 10-digit Indian mobile number.';

  /* ---------- registration ---------- */
  api.register = async (f) => {
    const errors = {};
    if (!f.name || String(f.name).trim().length < 2) errors.name = 'Enter your full name.';
    if (!api.validateEmail(f.email)) { /* ok */ } else errors.email = api.validateEmail(f.email);
    if (api.validatePhone(f.phone)) errors.phone = api.validatePhone(f.phone);
    if (api.validatePassword(f.password)) errors.password = api.validatePassword(f.password);
    if (f.password !== f.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    if (!A.USER_CATEGORIES.includes(f.category)) errors.category = 'Choose a user category.';
    if (!f.country) errors.country = 'Choose a country.';
    if (!f.state) errors.state = 'Choose a state.';
    if (!f.city || !String(f.city).trim()) errors.city = 'Enter your city.';
    if (!f.acceptTerms) errors.acceptTerms = 'You must accept the terms and privacy policy.';
    const email = String(f.email || '').trim().toLowerCase();
    if (S.find('users', (u) => u.email.toLowerCase() === email)) errors.email = 'An account with this email already exists.';
    if (S.setting('allowRegistration', true) !== true && !S.setting('allowRegistration', true)) errors.email = 'Registration is currently closed by the administrator.';
    if (Object.keys(errors).length) return { ok: false, errors };
    const salt = U.randomHex(16);
    const user = S.insert('users', { __prefix: 'USR', name: String(f.name).trim(), email, phone: String(f.phone || '').replace(/[\s-]/g, ''), country: f.country, state: f.state, city: String(f.city).trim(),
      category: f.category, institution: String(f.institution || '').trim(), interests: f.interests || [], skills: f.skills || [], bio: '', roles: [A.ROLE_BY_CATEGORY[f.category] || 'innovator'],
      orgId: null, status: 'active', verifiedEmail: false, consentContact: false, demo: false, salt, passwordHash: await C.pbkdf2Hex(f.password, salt) });
    if (A.ORG_CATEGORIES.includes(f.category)) {
      const org = S.insert('organizations', { __prefix: 'ORG', name: String(f.institution || `${user.name}'s organization`), type: ({ 'Government Organization': 'Government department', 'Private Organization': 'Private company', NGO: 'NGO', University: 'University' })[f.category],
        description: 'Profile created at registration — complete it to request verification.', categories: f.interests || [], ownerId: user.id, verified: false, verificationStatus: 'not_requested', demo: false, listing: 'irl' });
      S.update('users', user.id, { orgId: org.id });
      user.orgId = org.id;
    }
    const code = await api.issueCode(email, 'verify');
    IRL.notify.email(user.email, 'auth.verify', { name: user.name, code }, { userId: user.id });
    IRL.audit.log('auth.register', `New ${f.category} account`, user.id);
    const tokens = await api.grant(S.get('users', user.id), false);
    return { ok: true, user: S.get('users', user.id), ...tokens };
  };

  /* ---------- login / logout / refresh ---------- */
  api.login = async (email, password, remember = false) => {
    const identifier = String(email || '').trim();
    email = identifier.toLowerCase();
    const normalizeUsername = (v) => String(v || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const normId = normalizeUsername(identifier);
    const user = S.find('users', (u) => {
      if (u.email.toLowerCase() === email) return true;
      if (u.username && u.username.toLowerCase() === identifier.toLowerCase()) return true;
      if (normId && normalizeUsername(u.name) === normId) return true;
      return !!identifier && u.email.split('@')[0].toLowerCase() === identifier.toLowerCase();
    });
    const throttleKey = (user ? user.email.toLowerCase() : email) + '|' + (location.hostname || 'local');
    const att = loginAttempts[throttleKey] || { count: 0, until: 0 };
    if (att.until > Date.now()) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil((att.until - Date.now()) / 1000)} s.` };
    if (!user || !user.passwordHash || !(await C.safeCompare(await C.pbkdf2Hex(password, user.salt), user.passwordHash))) {
      att.count += 1; if (att.count >= 5) { att.until = Date.now() + 60000; att.count = 0; }
      loginAttempts[throttleKey] = att; IRL.audit.log('auth.login_failed', 'Wrong email or password', email);
      return { ok: false, error: 'Incorrect email or password.' };
    }
    if (user.status === 'suspended') { IRL.audit.log('auth.login_blocked', 'Suspended account', user.id); return { ok: false, error: 'This account is suspended. Contact IRL support for help.' }; }
    loginAttempts[throttleKey] = { count: 0, until: 0 };
    S.update('users', user.id, { lastLoginAt: U.nowISO() });
    const tokens = await api.grant(user, remember);
    IRL.audit.log('auth.login', 'Logged in' + (remember ? ' (remember me)' : ''), user.id); IRL.activity.record('login', user.id);
    return { ok: true, user: S.get('users', user.id), unverified: !user.verifiedEmail, ...tokens };
  };
  api.loginWithGoogleDemo = async ({ email, name, category = 'Innovator', remember = false } = {}) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const emailError = api.validateEmail(cleanEmail);
    if (emailError) return { ok: false, error: emailError };
    if (S.find('users', (u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'This email already has an IRL account. Sign in with your IRL email and password instead.' };
    }
    if (S.setting('allowRegistration', true) !== true) {
      return { ok: false, error: 'Registration is currently closed by the administrator.' };
    }
    if (!A.USER_CATEGORIES.includes(category)) return { ok: false, error: 'Choose a valid account category.' };

    const cleanName = String(name || '').trim() || cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const salt = U.randomHex(16);
    const user = S.insert('users', {
      __prefix: 'USR', name: cleanName, email: cleanEmail, phone: '', country: 'India', state: '', city: '',
      category, institution: '', interests: [], skills: [], bio: '', roles: [A.ROLE_BY_CATEGORY[category] || 'innovator'],
      orgId: null, status: 'active', verifiedEmail: false, consentContact: false, demo: true, authProvider: 'google-demo',
      salt, passwordHash: await C.pbkdf2Hex(U.randomToken(24), salt),
    });
    if (A.ORG_CATEGORIES.includes(category)) {
      const org = S.insert('organizations', {
        __prefix: 'ORG', name: `${cleanName}'s organization`,
        type: ({ 'Government Organization': 'Government department', 'Private Organization': 'Private company', NGO: 'NGO', University: 'University' })[category],
        description: 'Profile created via the offline Google sign-in demo — complete it to request verification.',
        categories: [], ownerId: user.id, verified: false, verificationStatus: 'not_requested', demo: true, listing: 'irl',
      });
      S.update('users', user.id, { orgId: org.id });
    }
    const code = await api.issueCode(cleanEmail, 'verify');
    IRL.notify.email(cleanEmail, 'auth.verify', { name: cleanName, code }, { userId: user.id });
    const tokens = await api.grant(S.get('users', user.id), remember);
    IRL.audit.log('auth.register_google_demo', `New ${category} account via offline sign-in demo`, user.id);
    IRL.activity.record('login', user.id);
    return { ok: true, created: true, unverified: true, user: S.get('users', user.id), ...tokens };
  };
  api.grant = async (user, remember) => {
    const sessId = await newRefresh(user.id, U.randomToken(8), remember);
    api.session = { userId: user.id, access: await issueAccess(user), sessionId: sessId, remember, accessExp: Date.now() + ACCESS_TTL * 1000 };
    scheduleRefresh();
    return { access: api.session.access };
  };
  // Refresh-token rotation: the old refresh token is invalidated whenever a new one is issued. Replaying an old token revokes the whole family.
  api.refresh = async () => {
    const token = readRefresh(); if (!token) { api.session = null; return null; }
    const [sessId, secretPart] = token.split('.'); if (!sessId || !secretPart) { clearRefresh(); api.session = null; return null; }
    const sess = S.get('sessions', sessId);
    if (!sess || sess.replacedBy === 'revoked' || new Date(sess.expiresAt).getTime() < Date.now()) { clearRefresh(); api.session = null; return null; }
    if (sess.replacedBy) {
      // replay of an already-rotated token: revoke the whole token family
      S.filter('sessions', (s) => s.family === sess.family).forEach((s) => S.update('sessions', s.id, { replacedBy: 'revoked' }));
      clearRefresh(); api.session = null; IRL.audit.log('auth.token_reuse', 'Rotated refresh token replay detected — sessions revoked', sess.userId); return null;
    }
    const hash = await C.sha256Hex(secretPart);
    if (!C.safeCompare(sess.tokenHash, hash)) {
      // replay of a rotated token: revoke the family
      S.filter('sessions', (s) => s.family === sess.family).forEach((s) => S.update('sessions', s.id, { replacedBy: 'revoked' }));
      clearRefresh(); api.session = null; IRL.audit.log('auth.token_reuse', 'Refresh token replay detected — sessions revoked', sess.userId); return null;
    }
    const user = load(sess.userId);
    if (!user || user.status === 'suspended') { clearRefresh(); api.session = null; return null; }
    const newId = await newRefresh(user.id, sess.family, sess.remember);
    S.update('sessions', sessId, { replacedBy: newId });
    api.session = { userId: user.id, access: await issueAccess(user), sessionId: newId, remember: sess.remember, accessExp: Date.now() + ACCESS_TTL * 1000 };
    scheduleRefresh();
    return api.session;
  };
  let refreshTimer = null;
  const scheduleRefresh = () => { clearTimeout(refreshTimer); if (!api.session) return; refreshTimer = setTimeout(async () => { if (api.session && document.visibilityState !== 'hidden') await api.refresh(); else if (api.session) scheduleRefresh(); }, Math.max(30000, api.session.accessExp - Date.now() - 60000)); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && api.session && Date.now() > api.session.accessExp - 30000) api.refresh(); });
  api.logout = async () => {
    const sessId = api.session && api.session.sessionId; if (sessId && S.get('sessions', sessId)) S.update('sessions', sessId, { replacedBy: 'revoked' });
    if (api.session) IRL.audit.log('auth.logout', 'Logged out', api.session.userId);
    clearRefresh(); api.session = null; clearTimeout(refreshTimer);
  };
  api.revokeAll = (userId) => { S.filter('sessions', (s) => s.userId === userId).forEach((s) => S.update('sessions', s.id, { replacedBy: 'revoked' })); };
  api.restore = async () => {
    const token = readRefresh(); if (!token) { api.session = null; return null; }
    const pl = await api.refresh(); return pl;
  };
  api.user = () => {
    if (!api.session) return null;
    const u = S.get('users', api.session.userId);
    if (!u || u.status === 'suspended') { clearRefresh(); api.session = null; return null; }
    return u;
  };
  api.isSignedIn = () => !!api.user();
  api.hasRole = (...roles) => { const u = api.user(); return !!u && u.roles.some((r) => roles.includes(r)); };
  api.perms = () => { const u = api.user(); if (!u) return []; return [...new Set(u.roles.flatMap((r) => A.permsFor(r)))]; };
  api.can = (perm) => api.hasRole('admin') || api.perms().includes(perm);
  api.org = (user = api.user()) => { if (!user || !user.orgId) return null; return S.get('organizations', user.orgId); };
  api.isOrgRep = (orgId) => { const o = api.org(); return !!o && o.id === orgId; };
  api.sessions = (userId) => S.filter('sessions', (s) => s.userId === userId && !s.replacedBy && new Date(s.expiresAt) > new Date());

  /* ---------- email verification / password reset (codes go to the local email outbox) ---------- */
  const issueCode = async (email, purpose) => {
    const n = new Uint32Array(1); crypto.getRandomValues(n);
    const code = String(100000 + (n[0] % 900000));
    S.insert('auth_codes', { id: U.uid('CODE'), email, purpose, codeHash: await C.sha256Hex(code), expiresAt: new Date(Date.now() + 15 * 60000).toISOString(), usedAt: null });
    return code;
  };
  api.issueCode = issueCode;
  const redeemCode = async (email, code, purpose) => {
    email = String(email || '').trim().toLowerCase();
    const row = S.filter('auth_codes', (c) => c.email === email && c.purpose === purpose && !c.usedAt).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
    if (!row || new Date(row.expiresAt) < new Date() || !(await C.safeCompare(await C.sha256Hex(String(code)), row.codeHash))) return false;
    S.update('auth_codes', row.id, { usedAt: U.nowISO() }); return true;
  };
  api.verifyEmail = async (email, code) => {
    const norm = String(email || '').trim().toLowerCase();
    if (!(await redeemCode(norm, code, 'verify'))) return { ok: false, error: 'The code is invalid or has expired. Request a new code.' };
    const u = S.find('users', (x) => x.email.toLowerCase() === norm); if (!u) return { ok: false, error: 'No account found for this email.' };
    S.update('users', u.id, { verifiedEmail: true }); IRL.audit.log('auth.email_verified', 'Email verified', u.id);
    IRL.notify.push([u.id], { title: 'Email verified', body: 'Your IRL account email has been verified.', type: 'ok' });
    return { ok: true, user: S.get('users', u.id) };
  };
  api.resendCode = async (email) => { const norm = String(email || '').trim().toLowerCase(); const u = S.find('users', (x) => x.email.toLowerCase() === norm); if (!u) return false; const code = await issueCode(u.email, 'verify'); IRL.notify.email(u.email, 'auth.verify', { name: u.name, code }, { userId: u.id }); return true; };
  api.forgotPassword = async (email) => {
    const normalized = String(email || '').trim().toLowerCase();
    const key = normalized + '|' + (location.hostname || 'local');
    const attempt = resetAttempts[key] || { count: 0, until: 0 };
    if (attempt.until > Date.now()) return { ok: true, throttled: true };
    attempt.count += 1;
    if (attempt.count >= 5) { attempt.until = Date.now() + 60000; attempt.count = 0; }
    resetAttempts[key] = attempt;
    const u = S.find('users', (x) => x.email.toLowerCase() === normalized);
    // Always answer the same way so the form does not reveal which emails are registered.
    if (u) { const code = await issueCode(u.email, 'reset'); IRL.notify.email(u.email, 'auth.reset', { name: u.name, code }, { userId: u.id }); IRL.audit.log('auth.forgot_password', 'Reset code issued', u.id); }
    return { ok: true };
  };
  api.resetPassword = async (email, code, password) => {
    const norm = String(email || '').trim().toLowerCase();
    if (api.validatePassword(password)) return { ok: false, error: api.validatePassword(password) };
    if (!(await redeemCode(norm, code, 'reset'))) return { ok: false, error: 'The code is invalid or has expired. Request a new code.' };
    const u = S.find('users', (x) => x.email.toLowerCase() === norm); if (!u) return { ok: false, error: 'No account found for this email.' };
    const salt = U.randomHex(16); S.update('users', u.id, { salt, passwordHash: await C.pbkdf2Hex(password, salt) });
    api.revokeAll(u.id); IRL.audit.log('auth.password_reset', 'Password reset — all sessions revoked', u.id);
    return { ok: true };
  };
  api.updateProfile = (patch) => { const u = api.user(); if (!u) return null; const safe = {}; ['name', 'phone', 'state', 'city', 'country', 'institution', 'bio', 'interests', 'skills', 'consentContact', 'avatarColor'].forEach((k) => { if (patch[k] !== undefined) safe[k] = patch[k]; }); return S.update('users', u.id, safe); };
  api.changePassword = async (current, next) => {
    const u = api.user(); if (!u) return { ok: false, error: 'Not signed in.' };
    if (!(await C.safeCompare(await C.pbkdf2Hex(current, u.salt), u.passwordHash))) return { ok: false, error: 'Current password is incorrect.' };
    if (api.validatePassword(next)) return { ok: false, error: api.validatePassword(next) };
    const salt = U.randomHex(16); S.update('users', u.id, { salt, passwordHash: await C.pbkdf2Hex(next, salt) });
    S.filter('sessions', (s) => s.userId === u.id && s.id !== (api.session && api.session.sessionId)).forEach((s) => S.update('sessions', s.id, { replacedBy: 'revoked' }));
    IRL.audit.log('auth.password_changed', 'Password changed — other sessions revoked', u.id); return { ok: true };
  };
  return api;
})();

/* ===================== NOTIFICATIONS + EMAIL OUTBOX + REALTIME ===================== */
const N = IRL.notify = (() => {
  const api = {};
  let channel = null; const handlers = new Map();
  try { channel = new BroadcastChannel('irl-realtime'); channel.onmessage = (e) => api.emitLocal(e.data && e.data.type, e.data && e.data.payload, false); } catch (e) { channel = null; }
  api.emitLocal = (type, payload, broadcast = true) => { (handlers.get(type) || []).forEach((fn) => { try { fn(payload); } catch (err) { console.error(err); } }); if (broadcast && channel) { try { channel.postMessage({ type, payload }); } catch (e) { /* ignore */ } } };
  api.on = (type, fn) => { if (!handlers.has(type)) handlers.set(type, new Set()); handlers.get(type).add(fn); return () => handlers.get(type).delete(fn); };
  api.available = () => !!channel;
  api.push = (userIds, { title, body = '', type = 'info', link = '', refType = '', refId = '' }) => {
    const ids = (Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean); const out = [];
    ids.forEach((uid) => out.push(S.insert('notifications', { __prefix: 'NTF', userId: uid, title, body, type, link, refType, refId, readAt: null, deliveredVia: ['in-app'] })));
    api.emitLocal('notify', { userIds: ids, title, type });
    return out;
  };
  api.list = (userId, { unreadOnly = false } = {}) => S.filter('notifications', (n) => n.userId === userId && (!unreadOnly || !n.readAt)).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  api.unread = (userId) => S.count('notifications', (n) => n.userId === userId && !n.readAt);
  api.markRead = (id, read = true) => S.update('notifications', id, { readAt: read ? U.nowISO() : null });
  api.markAll = (userId) => S.filter('notifications', (n) => n.userId === userId && !n.readAt).forEach((n) => S.update('notifications', n.id, { readAt: U.nowISO() }));
  // Email provider abstraction: "outbox" keeps mail in the browser (no provider configured); "http" hands it to your backend.
  api.email = async (to, templateKey, data = {}, meta = {}) => {
    const t = (IRL.emailTemplates && IRL.emailTemplates[templateKey]) || { subject: 'IRL notification', text: () => JSON.stringify(data) };
    const provider = S.setting('emailProvider', 'outbox'); const endpoint = S.setting('emailEndpoint', '');
    const mail = { __prefix: 'EML', to, templateKey, subject: typeof t.subject === 'function' ? t.subject(data) : t.subject, text: t.text(data), html: t.html ? t.html(data) : null, meta,
      status: 'queued', provider, sentAt: null, error: null, demo: true };
    const row = S.insert('emails', mail);
    if (provider === 'http' && endpoint) {
      try { const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, subject: row.subject, text: row.text, html: row.html, templateKey, data }) }); if (!r.ok) throw new Error('HTTP ' + r.status); S.update('emails', row.id, { status: 'sent', sentAt: U.nowISO(), demo: false }); }
      catch (e) { S.update('emails', row.id, { status: 'failed', error: String(e.message || e) }); }
    } else { S.update('emails', row.id, { status: 'outbox' }); }
    return S.get('emails', row.id);
  };
  return api;
})();
