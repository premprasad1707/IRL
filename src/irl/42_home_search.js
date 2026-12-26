/* ===================== IRL PAGES (2): home dashboard + global search ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  IRL.pages = IRL.pages || {};
  const ENV = ['environment', 'water', 'air-pollution', 'waste-management', 'wildlife', 'climate-change', 'coastal'];
  PG.ENV = ENV;
  const byTime = (f) => (a, b) => (String(f(a)) < String(f(b)) ? 1 : -1);
  const linkRow = (icon, href, title, sub, right = '') => h`<a class="list-row" href="${href}">${ic(icon, 18)}<div class="list-row-main"><b>${title}</b><span class="small muted">${sub}</span></div>${right ? raw(h`<span class="small muted">${right}</span>`) : ''}${ic('arrow-right', 16)}</a>`;

  /* ---------- header + footer for pages that visitors can open without signing in ---------- */
  PG.publicShell = (inner, { active = '' } = {}) => {
    const navHtml = [['/explore', 'Explore innovations'], ['/problem-center', 'Problem Center'], ['/organizations', 'Organizations'], ['/news', 'News'], ['/help', 'Help']].map(([href, label]) => h`<a href="${href}"${href === active ? raw(' aria-current="page"') : ''}>${label}</a>`).join('');
    const root = PG.page(h`<header class="pub-head"><a class="brand" href="#/">${IRL.logo(34)}<span><span class="s-name">IRL</span><span class="s-sub">Innovative Research Lab</span></span></a><nav class="pub-nav">${raw(navHtml)}</nav><div class="row">${UI.btn({ label: 'Log in', href: '/login', variant: 'ghost', size: 'sm' })}${UI.btn({ label: 'Sign up', href: '/signup', size: 'sm' })}</div></header><main class="pub-main" data-main></main><footer class="landing-footer"><div><b>IRL – Innovative Research Lab</b><p class="small muted">An independent innovation platform. Not an official government portal.</p></div><nav><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="#/help">Help</a></nav></footer>`, 'public-shell');
    root.querySelector('[data-main]').appendChild(inner);
    return root;
  };
  const signInNote = (msg) => raw(h`<div class="callout callout-info">${ic('info', 16)}<div>${msg} <a href="${R.href('/login', { next: location.hash.replace(/^#/, '') })}">Sign in</a> or <a href="${R.href('/signup')}">create a free account</a>.</div></div>`);

  /* ---------- what a visitor may see ---------- */
  const visibleProjects = (user) => S.filter('projects', (p) => !p.deletedAt && (user ? AI.canSeeProject(p, user) : PG.isPublicProject(p)));
  const visibleProblems = (user) => S.filter('problems', (p) => !p.deletedAt && (user ? AI.canSeeProblem(p, user) : PG.isPublicProblem(p)));
  PG.visibleProjects = visibleProjects; PG.visibleProblems = visibleProblems;

  /* ---------- the eight dashboard feeds ---------- */
  const FEEDS = [
    ['recommended', 'Recommended innovations'], ['latest', 'Latest innovations'], ['added', 'Recently added'], ['trending', 'Trending problems'],
    ['impact', 'High-impact projects'], ['environmental', 'Environmental problems'], ['sponsored', 'Sponsored projects'], ['saved', 'Saved projects'],
  ];
  const feedItems = (key, user, cat) => {
    const projects = visibleProjects(user); const problems = visibleProblems(user);
    const interests = new Set([...(user ? user.interests || [] : []), ...(cat && cat !== 'default' ? [cat] : [])]);
    switch (key) {
      case 'recommended': {
        const mine = user ? user.id : null;
        return projects.filter((p) => p.ownerId !== mine).map((p) => ({ kind: 'project', row: p, score: (interests.has(p.category) ? 4 : 0) + (cat !== 'default' && p.category === cat ? 2 : 0) + (['Deployed', 'Completed', 'Testing', 'In Development'].includes(p.status) ? 1 : 0), why: interests.has(p.category) ? `Matches your interest in ${PG.catName(p.category)}` : (cat !== 'default' && p.category === cat ? `In your current category: ${PG.catName(cat)}` : 'Active project from the community') })).sort((a, b) => b.score - a.score || byTime((x) => x.row.updatedAt)(a, b));
      }
      case 'latest': return projects.slice().sort(byTime((p) => p.updatedAt)).map((p) => ({ kind: 'project', row: p, score: 0, why: `Updated ${U.fromNow(p.updatedAt)}` }));
      case 'added': return projects.slice().sort(byTime((p) => p.createdAt)).map((p) => ({ kind: 'project', row: p, score: 0, why: `Added ${U.fromNow(p.createdAt)}` }));
      case 'trending': return problems.slice().sort(byTime((p) => (p.views || 0) + (p.saves || 0) * 3)).map((p) => ({ kind: 'problem', row: p, score: 0, why: `${U.num(p.views || 0)} views · ${U.num(p.saves || 0)} saves` }));
      case 'impact': {
        const metrics = S.all('impact_metrics');
        return projects.map((p) => ({ kind: 'project', row: p, score: metrics.filter((m) => m.projectId === p.id).length * 2 + (['Deployed', 'Completed', 'Testing'].includes(p.status) ? 3 : 0) + (p.impact && p.impact.environmental ? 1 : 0), why: `${metrics.filter((m) => m.projectId === p.id).length} impact indicator(s) · ${p.status}` })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
      }
      case 'environmental': return problems.filter((p) => ENV.includes(p.category)).sort(byTime((p) => p.createdAt)).map((p) => ({ kind: 'problem', row: p, score: 0, why: `${PG.catName(p.category)} · severity ${p.severity}` }));
      case 'sponsored': return projects.filter((p) => ['Sponsored', 'In Development', 'Testing'].includes(p.status) || S.find('sponsorship_applications', (a) => a.projectId === p.id && ['Active', 'Approved'].includes(a.status))).map((p) => ({ kind: 'project', row: p, score: 0, why: p.status === 'Sponsored' ? 'Sponsorship approved' : `${p.status}${S.find('sponsorship_applications', (a) => a.projectId === p.id && a.status === 'Active') ? ' · active sponsorship' : ''}` }));
      case 'saved': return (user ? S.filter('saved_projects', (s) => s.userId === user.id).sort(byTime((s) => s.at || s.createdAt)) : []).map((s) => ({ kind: 'project', row: S.get('projects', s.projectId), score: 0, why: `Saved ${U.fromNow(s.at || s.createdAt)}` })).filter((x) => x.row && !x.row.deletedAt);
      default: return [];
    }
  };
  IRL.pages.dashboard = ({ user, query }) => {
    const cat = T.currentId(); const t = T.get(cat);
    const projects = visibleProjects(user); const problems = visibleProblems(user);
    const mine = PG.myProjects(user);
    const upcoming = S.filter('appointments', (a) => a.userId === user.id && a.confirmedDate && a.confirmedDate >= U.dateInput() && !['Closed', 'Cancelled', 'Rejected', 'Completed'].includes(a.status)).sort((a, b) => (a.confirmedDate > b.confirmedDate ? 1 : -1));
    const savedCount = S.count('saved_projects', (s) => s.userId === user.id);
    const hero = T.hero(cat, { kicker: 'Home dashboard', title: `${user.name.split(' ')[0]}'s workspace`, subtitle: `Signed in as ${A.ROLE_LABELS[user.roles[0]] || user.category} · ${user.city ? user.city + ', ' : ''}${user.state || user.country || ''} · current category: ${t.name}`, stats: [[cat === 'default' ? 'Problems' : PG.catName(cat), cat === 'default' ? problems.length : problems.filter((p) => p.category === cat).length], [cat === 'default' ? 'All projects' : 'Projects', cat === 'default' ? projects.length : projects.filter((p) => p.category === cat).length], ['My projects', mine.length], ['Saved', savedCount]].map(([l, v]) => ({ label: l, value: U.num(v) })) });
    hero.querySelector('.cat-hero-inner').appendChild(PG.node(h`<div class="row wrap">${UI.btn({ label: 'Report a problem', icon: 'circle-alert', variant: 'white', size: 'sm', href: '/problem-center/submit' })}${UI.btn({ label: 'Create project', icon: 'lightbulb', variant: 'glass', size: 'sm', href: '/innovation-hub/new' })}${UI.btn({ label: 'Book appointment', icon: 'calendar-days', variant: 'glass', size: 'sm', href: '/appointments/new' })}${UI.btn({ label: 'Ask the AI assistant', icon: 'sparkles', variant: 'glass', size: 'sm', href: '/ai-assistant' })}</div>`));
    /* ---- feed: tabs, category filter, sorting, pagination ---- */
    const active = FEEDS.some((f) => f[0] === query.feed) ? query.feed : 'recommended';
    const sort = query.sort || 'relevance';
    let items = feedItems(active, user, cat);
    if (query.cat && T.get(query.cat).id === query.cat && query.cat !== 'default') items = items.filter((x) => x.row.category === query.cat);
    const sorters = { relevance: (a, b) => (b.score || 0) - (a.score || 0), newest: byTime((x) => x.row.createdAt), views: byTime((x) => x.row.views || 0), saves: byTime((x) => x.row.saves || 0) };
    items.sort(sorters[sort] || sorters.relevance);
    const pg = PG.paged(items, query, { size: 6 });
    const cardsHtml = pg.slice.map((x) => h`<div class="card-wrap">${raw(x.kind === 'problem' ? PG.problemCard(x.row, user) : PG.projectCard(x.row, user))}<span class="why small muted">${ic('sparkles', 13)} ${x.why}</span></div>`).join('');
    const tabsHtml = FEEDS.map(([id, label]) => h`<a class="tab${id === active ? ' on' : ''}" role="tab" aria-selected="${id === active}" href="${R.href('/', { ...query, feed: id === 'recommended' ? null : id, page: null })}">${label}</a>`).join('');
    const chips = [h`<button type="button" class="chip${!query.cat ? ' on' : ''}" data-chip="">All categories</button>`].concat(T.categories().map((c) => h`<button type="button" class="chip${query.cat === c.id ? ' on' : ''}" data-chip="${c.id}" data-name="${c.name}">${c.name}</button>`)).join('');
    const emptyHtml = raw(UI.empty('inbox', 'Nothing to show here', active === 'saved' ? 'Save a project to keep it in this list.' : 'No records match this view yet.', active === 'saved' ? UI.btn({ label: 'Explore innovations', href: '/explore' }) : ''));
    const cards = PG.node(h`<div class="stack"><div class="row wrap page-head-top"><div class="tabs" role="tablist">${raw(tabsHtml)}</div><div class="row"><label class="sort-box"><span class="sr-only">Sort</span><select id="feed-sort"><option value="relevance"${sort === 'relevance' ? ' selected' : ''}>Sort: recommended</option><option value="newest"${sort === 'newest' ? ' selected' : ''}>Sort: newest</option><option value="views"${sort === 'views' ? ' selected' : ''}>Sort: most viewed</option><option value="saves"${sort === 'saves' ? ' selected' : ''}>Sort: most saved</option></select></label></div></div><div class="chip-row scroll" role="group" aria-label="Category filter">${raw(chips)}</div><div class="cards cards-2" id="feed-list">${pg.slice.length ? raw(cardsHtml) : emptyHtml}</div>${raw(PG.pager(pg, { anchor: '#feed-list' }))}</div>`);
    cards.querySelector('#feed-sort').addEventListener('change', (e) => R.setQuery({ sort: e.target.value === 'relevance' ? null : e.target.value, page: null }, { replace: true }));
    cards.querySelectorAll('[data-chip]').forEach((b) => b.addEventListener('click', () => R.setQuery({ cat: b.dataset.chip || null, page: null }, { replace: true })));
    /* ---- side panels ---- */
    const rowsOf = (list, f) => (list.length ? h`<div class="list">${raw(list.map((x) => f(x)).join(''))}</div>` : raw('<p class="small muted">Nothing here yet.</p>'));
    const panel = (title, icon, body, more) => UI.card({ title, icon, body, actions: more ? raw(UI.btn({ label: more[0], href: more[1], variant: 'ghost', size: 'sm', icon: 'arrow-right' })) : '' });
    const orgName = (id) => (PG.org(id) || {}).name || 'Organization';
    const apptPanel = panel('Upcoming appointments', 'calendar-days', rowsOf(upcoming.slice(0, 4), (a) => linkRow('calendar-days', R.href('/appointments/' + a.id), a.projectName, `${U.fmtDate(a.confirmedDate)} · ${a.confirmedTime || a.preferredTime} · ${orgName(a.targetOrganizationId)} · ${a.mode}`)), ['All appointments', '/appointments']);
    const posts = S.filter('posts', (p) => !p.deletedAt && p.status === 'Published');
    const research = posts.filter((p) => ['research', 'update'].includes(p.type)).sort(byTime((p) => p.publishedAt)).slice(0, 4);
    const news = posts.filter((p) => ['news', 'short'].includes(p.type)).sort(byTime((p) => p.publishedAt)).slice(0, 4);
    const researchPanel = panel('Latest research updates', 'flask-conical', rowsOf(research, (p) => linkRow('newspaper', R.href('/news/' + p.id), p.title, `${PG.userName(p.authorId)} · ${U.fromNow(p.publishedAt || p.createdAt)} · ${U.num((p.likes || []).length)} likes`)), ['All posts', '/news']);
    const newsPanel = panel('Innovation news and shorts', 'newspaper', rowsOf(news, (p) => linkRow(p.type === 'short' ? 'video' : 'newspaper', R.href('/news/' + p.id), p.title, `${PG.catName(p.category)} · ${U.fromNow(p.publishedAt || p.createdAt)} · ${p.type}`)), ['News feed', '/news']);
    const openSponsors = S.filter('sponsorships', (s) => !s.deletedAt && s.status === 'Active' && (!s.deadline || s.deadline >= U.dateInput())).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const spPanel = panel('Recent sponsorship opportunities', 'hand-coins', rowsOf(openSponsors.slice(0, 4), (s) => linkRow('hand-coins', R.href('/sponsorship/opportunities/' + s.id), s.title, `${s.type} · ${s.amountText || PG.inr(s.amount)} · ${s.deadline ? 'apply by ' + U.fmtDate(s.deadline) : 'open call'}`)), ['All opportunities', '/sponsorship']);
    const govtVerified = openSponsors.filter((s) => { const o = PG.org(s.sponsorId); return o && o.verified && ['Government departments', 'Public sector organizations'].includes(PG.orgGroup(o)); });
    const verifiedPanel = panel('Verified government-related opportunities', 'badge-check', govtVerified.length ? raw(h`<div class="list">${raw(govtVerified.slice(0, 3).map((s) => linkRow('landmark', R.href('/sponsorship/opportunities/' + s.id), s.title, `${orgName(s.sponsorId)} (verified profile) · ${s.type}`)).join(''))}</div>`) : h`<p class="small muted">No verified government opportunity is open right now. Opportunities are listed here only when the sponsoring organization has a verified IRL profile.</p>${raw(UI.btn({ label: 'Browse all opportunities', href: '/sponsorship', variant: 'ghost', size: 'sm' }))}`, ['Opportunities', '/sponsorship']);
    const innovators = S.filter('users', (u) => ['innovator', 'mentor', 'researcher'].some((r) => u.roles.includes(r)) && projects.some((p) => p.ownerId === u.id && PG.isPublicProject(p))).map((u) => ({ u, n: projects.filter((p) => p.ownerId === u.id && PG.isPublicProject(p)).length, views: projects.filter((p) => p.ownerId === u.id).reduce((s, p) => s + (p.views || 0), 0) })).sort((a, b) => b.n - a.n || b.views - a.views).slice(0, 4);
    const peoplePanel = panel('Featured innovators', 'users', rowsOf(innovators, (x) => { const p = projects.find((q) => q.ownerId === x.u.id && PG.isPublicProject(q)); return h`<a class="list-row" href="${p ? R.href('/projects/' + p.id) : '#/explore'}">${UI.avatar(x.u.name, 'sm', x.u.avatarColor)}<div class="list-row-main"><b>${x.u.name}</b><span class="small muted">${(x.u.roles || []).map((r) => A.ROLE_LABELS[r] || r).join(', ')} · ${x.n} published project${x.n === 1 ? '' : 's'}${x.u.city ? ' · ' + x.u.city : ''}</span></div>${ic('arrow-right', 16)}</a>`; }), ['Explore innovations', '/explore']);
    const stories = posts.filter((p) => p.type === 'story').sort(byTime((p) => p.publishedAt)).slice(0, 2);
    const done = projects.filter((p) => ['Deployed', 'Completed'].includes(p.status)).slice(0, 2);
    const storyPanel = panel('Success stories', 'award', rowsOf(stories.concat(done.map((p) => ({ isProject: true, row: p }))), (x) => (x.isProject ? linkRow('award', R.href('/projects/' + x.row.id), x.row.title, `Project ${x.row.status.toLowerCase()} · ${PG.userName(x.row.ownerId)} · ${x.row.location}`) : linkRow('newspaper', R.href('/news/' + x.id), x.title, `${PG.userName(x.authorId)} · ${U.fromNow(x.publishedAt || x.createdAt)}`))), ['News and stories', '/news']);
    const orgs = S.filter('organizations', (o) => !o.deletedAt).map((o) => ({ o, n: projects.filter((p) => S.find('sponsorship_applications', (a) => a.projectId === p.id && a.sponsorshipId && (PG.org((S.get('sponsorships', a.sponsorshipId) || {}).sponsorId) || {}).id === o.id)).length + (o.verified ? 1 : 0) })).sort((a, b) => b.n - a.n).slice(0, 4);
    const orgPanel = panel('Organization highlights', 'building', rowsOf(orgs, (x) => linkRow(x.o.verified ? 'badge-check' : 'building', R.href('/organizations/' + x.o.id), x.o.name, `${esc(x.o.type)}${x.o.verified ? ' · verified profile' : x.o.listing === 'public-info' ? ' · public information listing' : ''}`)), ['Directory', '/organizations']);
    const activeCat = T.current();
    const root = PG.page(h`<div class="stack"><div data-hero-slot></div>
      <div class="glass card" style="padding:1rem" data-home-search-slot></div>
      ${upcoming.length ? raw(h`<div class="callout callout-accent">${ic('calendar-days', 18)}<div><b>Next appointment:</b> ${U.fmtDate(upcoming[0].confirmedDate)} at ${upcoming[0].confirmedTime || upcoming[0].preferredTime} with ${orgName(upcoming[0].targetOrganizationId)} — <a href="${R.href('/appointments/' + upcoming[0].id)}">view details</a></div></div>`) : ''}
      <section><div class="section-head"><div><h2>Discover</h2><div class="small muted">Personalised for ${user.category} · shown in the <b>${t.name}</b> category; pick another category to change the wallpaper</div></div></div><div data-cards-slot></div></section>
      <div class="dash-grid">${apptPanel}${researchPanel}${newsPanel}${spPanel}${verifiedPanel}${peoplePanel}${storyPanel}${orgPanel}</div>
      <p class="small muted">Sample records are marked <span class="badge b-demo">Demo</span>. Everything in this build is stored in this browser only.</p></div>`, 'dash');
    root.querySelector('[data-hero-slot]').replaceWith(hero);
    root.querySelector('[data-home-search-slot]').appendChild(PG.smartSearchBar({ id: 'home-smart-search', large: true, placeholder: 'Search problems, innovations, research, AI, technologies, organizations, funding, mentors…' }));
    root.querySelector('[data-cards-slot]').replaceWith(cards);
    PG.lazy(root);
    return root;
  };

  /* ================= smart search engine + autocomplete + /search ================= */
  const SYNONYMS = {
    ai: ['artificial intelligence', 'machine learning', 'deep learning', 'neural', 'data science'],
    artificial: ['ai', 'machine learning', 'deep learning'],
    ml: ['machine learning', 'ai', 'data science'],
    water: ['drinking water', 'borewell', 'groundwater', 'nitrate', 'irrigation', 'river', 'flood', 'hydrology'],
    solar: ['renewable', 'energy', 'photovoltaic', 'battery', 'micro-grid'],
    energy: ['solar', 'wind', 'renewable', 'electricity', 'power', 'battery'],
    agri: ['agriculture', 'farming', 'farmer', 'crop', 'soil', 'irrigation', 'millet'],
    agriculture: ['farming', 'farmer', 'crop', 'soil', 'irrigation', 'harvest'],
    health: ['healthcare', 'medical', 'hospital', 'disease', 'screening', 'clinic'],
    iot: ['sensor', 'sensors', 'microcontroller', 'esp32', 'arduino', 'lora'],
    sensor: ['sensors', 'iot', 'monitoring', 'telemetry'],
    waste: ['recycling', 'plastic', 'compost', 'segregation', 'sanitation'],
    funding: ['grant', 'grants', 'sponsorship', 'incubation', 'seed', 'scholarship'],
    grant: ['funding', 'sponsorship', 'fellowship'],
    education: ['literacy', 'school', 'student', 'learning', 'teaching'],
    wildlife: ['forest', 'elephant', 'animal', 'biodiversity', 'habitat'],
    climate: ['warming', 'carbon', 'emission', 'flood', 'drought', 'coastal'],
    hackathon: ['event', 'challenge', 'competition', 'workshop'],
    challenge: ['event', 'hackathon', 'competition'],
  };
  const EVENT_TYPES = new Set(['event', 'challenge', 'competition', 'hackathon', 'workshop', 'conference']);
  const normalizeWords = (text) => String(text || '').toLowerCase().normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).filter(Boolean);
  const fuzzyEq = (a, b) => {
    if (a === b) return true;
    const la = a.length, lb = b.length;
    if (la < 4 || lb < 4 || Math.abs(la - lb) > 2) return false;
    const maxD = Math.max(la, lb) >= 7 ? 2 : 1;
    const dp = Array.from({ length: lb + 1 }, (_, j) => j);
    for (let i = 1; i <= la; i++) {
      let prev = dp[0]; dp[0] = i;
      let rowMin = dp[0];
      for (let j = 1; j <= lb; j++) {
        const tmp = dp[j];
        dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
        prev = tmp;
        if (dp[j] < rowMin) rowMin = dp[j];
      }
      if (rowMin > maxD) return false;
    }
    return dp[lb] <= maxD;
  };
  const expandQuery = (q) => {
    const ql = String(q || '').trim().toLowerCase();
    const words = normalizeWords(ql);
    const tokens = U.words(ql);
    const scoredTokens = tokens.length ? tokens : words.filter((w) => w.length >= 2);
    const syns = new Set();
    scoredTokens.forEach((w) => (SYNONYMS[w] || []).forEach((s) => syns.add(s)));
    return { ql, tokens: scoredTokens, syns: [...syns] };
  };
  const scoreItem = (qInfo, { title = '', desc = '', tags = [], extra = '', views = 0, verified = false }) => {
    if (!qInfo.ql) return 1;
    const titleWords = normalizeWords(title);
    const titleText = titleWords.join(' ');
    const descWords = normalizeWords(desc);
    const tagWords = normalizeWords(tags.join(' '));
    const extraWords = normalizeWords(extra);
    const narrativeWords = [...descWords, ...extraWords];
    const allWords = [...descWords, ...tagWords, ...extraWords];
    const queryText = normalizeWords(qInfo.ql).join(' ');
    let s = 0;
    if (titleText === queryText) s += 40;
    else if (queryText.length >= 3 && titleText.startsWith(queryText)) s += 24;
    else if (queryText.length >= 3 && (` ${titleText} `).includes(` ${queryText} `)) s += 16;
    for (const tok of qInfo.tokens) {
      if (titleWords.includes(tok)) s += 12;
      else if (tok.length >= 3 && titleWords.some((w) => w.startsWith(tok))) s += 7;
      else if (tok.length >= 4 && titleWords.some((w) => fuzzyEq(tok, w))) s += 4;
      if (tagWords.includes(tok)) s += 6;
      else if (tok.length >= 3 && tagWords.some((w) => w.startsWith(tok))) s += 3;
      else if (tok.length >= 4 && tagWords.some((w) => fuzzyEq(tok, w))) s += 2;
      if (narrativeWords.includes(tok)) s += 3;
      else if (tok.length >= 3 && narrativeWords.some((w) => w.startsWith(tok))) s += 2;
      else if (tok.length >= 4 && narrativeWords.some((w) => fuzzyEq(tok, w))) s += 2;
    }
    if (s === 0 && qInfo.syns.length) {
      const hay = [...titleWords, ...allWords].join(' ');
      if (qInfo.syns.some((syn) => (` ${hay} `).includes(` ${normalizeWords(syn).join(' ')} `))) s += 3;
    }
    if (s > 0) s += Math.min(3, (views || 0) / 80) + (verified ? 1 : 0);
    return s;
  };
  const inDateRange = (iso, days) => (!days ? true : (Date.now() - new Date(iso || 0).getTime()) <= Number(days) * 864e5);

  const runSmartSearch = (q, user, opts = {}) => {
    const qInfo = expandQuery(q);
    const cat = opts.cat && T.get(opts.cat).id === opts.cat && opts.cat !== 'default' ? opts.cat : '';
    const tech = opts.tech || '';
    const state = opts.state || '';
    const orgType = opts.orgType || '';
    const status = opts.status || '';
    const funding = opts.funding || '';
    const date = opts.date || '';
    const sort = opts.sort || 'relevance';
    const hasFilter = !!(cat || tech || state || orgType || status || funding || date);
    const visibleProjectRows = visibleProjects(user);
    const visibleProblemRows = visibleProblems(user);
    const projectOwnerIds = new Set(visibleProjectRows.map((p) => p.ownerId));

    const makeItems = (id, label, icon, list) => {
      const filtered = list.filter((it) => {
        if (cat && it.cat && it.cat !== cat && !(Array.isArray(it.cats) && it.cats.includes(cat))) return false;
        if (cat && !it.cat && !it.cats) return false;
        if (tech && !(it.tags || []).some((x) => x.toLowerCase() === tech.toLowerCase())) return false;
        if (state && !String(it.location || '').toLowerCase().includes(state.toLowerCase())) return false;
        if (orgType && it.orgType !== orgType) return false;
        if (status && it.status !== status) return false;
        if (funding === 'open' && !it.fundingOpen) return false;
        if (date && !inDateRange(it.date, date)) return false;
        return !qInfo.ql || it.score > 0;
      });
      filtered.sort({
        relevance: (a, b) => b.score - a.score || (String(b.date || '') > String(a.date || '') ? 1 : -1),
        newest: (a, b) => (String(b.date || '') > String(a.date || '') ? 1 : -1),
        views: (a, b) => (b.views || 0) - (a.views || 0),
      }[sort] || ((a, b) => b.score - a.score));
      const topScore = filtered[0] ? filtered[0].score : 0;
      return { id, label, icon, items: filtered, topScore };
    };

    const problems = makeItems('problems', 'Problems', 'circle-alert', visibleProblemRows.map((p) => {
      const tags = [...(p.requiredTechnology || []), ...(p.requiredSkills || [])];
      const org = p.organizationId ? PG.org(p.organizationId) : null;
      return {
        id: p.id, kind: 'Problems', title: p.title, desc: U.truncate(p.description, 170),
        cat: p.category, tags, location: p.location || p.state || '',
        contributor: org ? org.name : (p.isAnonymous ? 'Anonymous' : PG.userName(p.submittedBy)),
        status: p.status, views: p.views || 0, date: p.submittedAt || p.createdAt,
        href: '/problems/' + p.id,
        score: scoreItem(qInfo, { title: p.title, desc: p.description, tags: [...tags, PG.catName(p.category), p.subcategory || ''], extra: p.location || '', views: p.views }),
      };
    }));

    const projects = makeItems('projects', 'Projects', 'lightbulb', visibleProjectRows.map((p) => {
      const tags = p.technology || [];
      const hasSp = S.count('sponsorship_applications', (a) => a.projectId === p.id && ['Active', 'Approved'].includes(a.status)) > 0;
      return {
        id: p.id, kind: 'Projects', title: p.title, desc: U.truncate(p.solution || p.problem, 170),
        cat: p.category, tags, location: p.location || '', contributor: PG.userName(p.ownerId),
        status: p.status, fundingOpen: hasSp || p.status === 'Sponsored', views: p.views || 0, date: p.createdAt,
        href: '/projects/' + p.id,
        score: scoreItem(qInfo, { title: p.title, desc: `${p.problem || ''} ${p.solution || ''} ${p.innovation || ''}`, tags: [...tags, PG.catName(p.category), p.stage || ''], extra: `${p.location || ''} ${PG.userName(p.ownerId)}`, views: p.views }),
      };
    }));

    const researchRows = S.filter('knowledge_documents', (k) => !k.deletedAt && k.status === 'published' && (k.visibility === 'public' || (user && k.ownerId === user.id)))
      .map((k) => ({
        id: k.id, kind: 'Research & Knowledge', title: k.title, desc: U.truncate(k.summary || k.body || '', 170),
        tags: k.tags || [], contributor: k.sourceLabel || 'IRL guide', status: 'Published', date: k.updatedAt || k.createdAt,
        href: user ? '/knowledge/' + k.id : '/help',
        score: scoreItem(qInfo, { title: k.title, desc: `${k.summary || ''} ${k.body || ''}`, tags: k.tags || [], extra: k.sourceLabel || '' }),
      }))
      .concat(S.filter('posts', (p) => !p.deletedAt && p.status === 'Published' && p.type === 'research').map((p) => ({
        id: p.id, kind: 'Research & Knowledge', title: p.title, desc: U.truncate(p.summary || p.body || '', 170),
        cat: p.category, tags: [PG.catName(p.category), 'Research'], contributor: PG.userName(p.authorId), status: 'Published', views: p.views || 0, date: p.publishedAt || p.createdAt,
        href: '/news/' + p.id,
        score: scoreItem(qInfo, { title: p.title, desc: `${p.summary || ''} ${p.body || ''}`, tags: [PG.catName(p.category), 'research'], extra: PG.userName(p.authorId), views: p.views }),
      })));
    const research = makeItems('research', 'Research & Knowledge', 'book-open', researchRows);

    const orgs = makeItems('organizations', 'Organizations', 'building', S.filter('organizations', (o) => !o.deletedAt).map((o) => ({
      id: o.id, kind: 'Organizations', title: o.name, desc: U.truncate(o.description, 170),
      cats: o.categories || [], orgType: PG.orgGroup(o), tags: [...(o.areas || []).slice(0, 4), PG.orgGroup(o)],
      location: [o.city, o.state].filter(Boolean).join(', '), contributor: o.ministry || o.type,
      status: o.verified ? 'Verified' : (o.listing === 'public-info' ? 'Public listing' : 'Pending'),
      fundingOpen: S.count('sponsorships', (s) => !s.deletedAt && s.sponsorId === o.id && s.status === 'Active') > 0,
      date: o.createdAt, href: '/organizations/' + o.id,
      score: scoreItem(qInfo, { title: o.name, desc: o.description, tags: [...(o.areas || []), ...(o.programs || []), PG.orgGroup(o), o.type || ''], extra: `${o.city || ''} ${o.state || ''} ${o.ministry || ''}`, verified: o.verified }),
    })));

    const fundingItems = makeItems('funding', 'Funding & Opportunities', 'hand-coins', S.filter('sponsorships', (s) => !s.deletedAt).map((s) => {
      const o = PG.org(s.sponsorId) || {};
      return {
        id: s.id, kind: 'Funding & Opportunities', title: s.title, desc: U.truncate(s.description, 170),
        cat: s.category, tags: [s.type, s.amountText || PG.inr(s.amount)], contributor: o.name || 'Sponsor',
        location: [o.city, o.state].filter(Boolean).join(', '), status: s.status, fundingOpen: s.status === 'Active',
        date: s.createdAt, href: user ? '/sponsorship/opportunities/' + s.id : '/login?next=' + encodeURIComponent('/sponsorship/opportunities/' + s.id),
        score: scoreItem(qInfo, { title: s.title, desc: `${s.description} ${(s.eligibility || []).join(' ')}`, tags: [s.type, PG.catName(s.category), 'funding', 'grant', 'sponsorship'], extra: o.name || '' }),
      };
    }));

    const peopleRows = S.filter('users', (u) => {
      const roles = u.roles || [];
      const categoryPerson = /innovator|researcher|student|developer|entrepreneur|scientist|engineer/i.test(u.category || '');
      const isMentor = roles.includes('mentor') || /mentor|expert/i.test(u.category || '');
      const individual = isMentor || categoryPerson || roles.some((r) => ['innovator', 'researcher', 'student', 'developer', 'entrepreneur'].includes(r));
      const internalAccount = roles.some((r) => ['admin', 'moderator'].includes(r));
      return u.status === 'active' && individual && !internalAccount &&
        (u.consentContact || projectOwnerIds.has(u.id) || isMentor);
    }).map((u) => {
      const isMentor = (u.roles || []).includes('mentor') || /mentor|expert/i.test(u.category || '');
      const uPrj = visibleProjectRows.find((p) => p.ownerId === u.id);
      const href = uPrj ? '/projects/' + uPrj.id : (user && A.can('talent.view') ? '/support-talent?q=' + encodeURIComponent(u.name) : '/explore');
      return {
        id: u.id, kind: isMentor ? 'Mentors & Experts' : 'Innovators & Researchers', isMentor, title: u.name,
        desc: U.truncate(u.bio || `${u.category}${u.institution ? ' at ' + u.institution : ''}`, 170),
        cats: u.interests || [], tags: [...(u.skills || []), ...(u.interests || []).map((c) => PG.catName(c))],
        skills: u.skills || [],
        location: [u.city, u.state].filter(Boolean).join(', '), contributor: u.institution || u.category,
        status: isMentor ? 'Mentor' : 'Innovator', date: u.createdAt, href,
        score: scoreItem(qInfo, { title: u.name, desc: `${u.bio || ''} ${u.category} ${u.institution || ''}`, tags: [...(u.skills || []), ...(u.interests || []).map((c) => PG.catName(c)), isMentor ? 'mentor expert' : 'innovator'], extra: `${u.city || ''} ${u.state || ''}` }),
      };
    });
    const people = makeItems('people', 'Innovators & Researchers', 'users', peopleRows.filter((u) => !u.isMentor));
    const mentors = makeItems('mentors', 'Mentors & Experts', 'graduation-cap', peopleRows.filter((u) => u.isMentor));

    const techMap = new Map();
    const addTech = (name, refCat, href) => {
      const k = String(name || '').trim();
      if (!k) return;
      if (!techMap.has(k)) techMap.set(k, { name: k, count: 0, cats: new Set(), href });
      const e = techMap.get(k);
      e.count++;
      if (refCat) e.cats.add(refCat);
      if (!e.href && href) e.href = href;
    };
    visibleProjectRows.forEach((p) => (p.technology || []).forEach((x) => addTech(x, p.category, '/projects/' + p.id)));
    visibleProblemRows.forEach((p) => {
      (p.requiredTechnology || []).forEach((x) => addTech(x, p.category, '/problems/' + p.id));
      (p.requiredSkills || []).forEach((x) => addTech(x, p.category, '/problems/' + p.id));
    });
    peopleRows.forEach((person) => {
      const project = visibleProjectRows.find((p) => p.ownerId === person.id);
      (person.skills || []).forEach((x) => addTech(x, (person.cats || [])[0], project ? '/projects/' + project.id : ''));
    });
    const techItems = makeItems('tech', 'Technologies & Skills', 'cpu', [...techMap.values()].map((x) => ({
      id: 'TECH-' + x.name, kind: 'Technologies & Skills', title: x.name,
      desc: `Found in ${x.count} project, problem, or member profile record${x.count === 1 ? '' : 's'} on IRL.`,
      cats: [...x.cats], tags: [x.name, ...[...x.cats].map((c) => PG.catName(c))],
      status: `${x.count} record${x.count === 1 ? '' : 's'}`, views: x.count,
      href: x.href || '/search?q=' + encodeURIComponent(x.name) + '&type=tech',
      score: scoreItem(qInfo, { title: x.name, tags: [x.name, ...[...x.cats].map((c) => PG.catName(c))] }),
    })));

    const eventItems = makeItems('events', 'Events & Challenges', 'calendar-days', S.filter('posts', (p) => !p.deletedAt && p.status === 'Published' && EVENT_TYPES.has(String(p.type || '').toLowerCase())).map((p) => ({
      id: p.id, kind: 'Events & Challenges', title: p.title, desc: U.truncate(p.summary || p.body || '', 170),
      cat: p.category, tags: [PG.catName(p.category), p.type], contributor: PG.userName(p.authorId),
      status: p.type, views: p.views || 0, date: p.publishedAt || p.createdAt, href: '/news/' + p.id,
      score: scoreItem(qInfo, { title: p.title, desc: `${p.summary || ''} ${p.body || ''}`, tags: [PG.catName(p.category), p.type], extra: PG.userName(p.authorId), views: p.views }),
    })));
    const news = makeItems('news', 'News & Shorts', 'newspaper', S.filter('posts', (p) => !p.deletedAt && p.status === 'Published' && p.type !== 'research' && !EVENT_TYPES.has(String(p.type || '').toLowerCase())).map((p) => ({
      id: p.id, kind: 'News & Shorts', title: p.title, desc: U.truncate(p.summary || p.body || '', 170),
      cat: p.category, tags: [PG.catName(p.category), p.type], contributor: PG.userName(p.authorId),
      status: p.type, views: p.views || 0, date: p.publishedAt || p.createdAt, href: '/news/' + p.id,
      score: scoreItem(qInfo, { title: p.title, desc: `${p.summary || ''} ${p.body || ''}`, tags: [PG.catName(p.category), p.type], extra: PG.userName(p.authorId), views: p.views }),
    })));

    const groups = [projects, problems, research, orgs, fundingItems, people, mentors, techItems, eventItems, news];
    if (qInfo.ql) groups.sort((a, b) => (b.topScore - a.topScore) || (b.items.length - a.items.length));
    const total = groups.reduce((s, g) => s + g.items.length, 0);
    return { qInfo, groups, total, hasFilter, techOptions: [...techMap.values()].map((x) => x.name).sort() };
  };

  const highlight = (qInfo, s) => {
    const safe = esc(s);
    if (!qInfo.ql) return safe;
    const parts = qInfo.tokens.length ? qInfo.tokens : [qInfo.ql];
    return safe.replace(new RegExp('(' + parts.map(U.escapeRegExp).join('|') + ')', 'ig'), '<mark>$1</mark>');
  };

  PG.smartSearchBar = ({ id = 'smart-q', placeholder = 'Search problems, projects, organizations, technologies, funding…', initialQuery = '', large = false, onSearch = null } = {}) => {
    const wrap = PG.node(h`<div class="smart-search"><div class="smart-search-box"><span class="smart-search-icon">${ic('search', large ? 18 : 16)}</span><input id="${id}" class="smart-search-input${large ? ' lg' : ''}" type="search" value="${initialQuery}" placeholder="${placeholder}" aria-label="${placeholder}" autocomplete="off"><button type="button" class="smart-search-clear" aria-label="Clear search" title="Clear"${initialQuery ? '' : raw(' hidden')}>${ic('x', 14)}</button></div><div class="smart-ac" role="listbox" hidden></div></div>`);
    const inp = wrap.querySelector('input');
    const clearBtn = wrap.querySelector('.smart-search-clear');
    const ac = wrap.querySelector('.smart-ac');
    let acTimer = 0;

    const closeAc = () => { ac.hidden = true; ac.innerHTML = ''; };
    const paintAc = () => {
      const q = inp.value.trim();
      if (q.length < 2) { closeAc(); return; }
      const { qInfo, groups, total } = runSmartSearch(q, A.user(), {});
      const nonEmpty = groups.filter((g) => g.items.length > 0).slice(0, 5);
      if (!nonEmpty.length) {
        ac.innerHTML = `<div class="smart-ac-head"><span>No instant matches</span></div><div class="smart-ac-foot"><span class="muted small">Try another keyword or press Enter</span><a href="${R.href('/search', { q })}">Full search →</a></div>`;
        ac.hidden = false;
        return;
      }
      ac.innerHTML = nonEmpty.map((g) => `<div class="smart-ac-head"><span>${esc(g.label)}</span><span>${g.items.length}</span></div>` + g.items.slice(0, 3).map((it) => `<a class="smart-ac-item" role="option" href="${R.href(it.href)}">${PG.ics(g.icon, 16)}<div class="smart-ac-main"><b>${highlight(qInfo, it.title)}</b><span>${esc([it.contributor, it.location, it.status].filter(Boolean).join(' · ') || U.truncate(it.desc, 65))}</span></div></a>`).join('')).join('') + `<div class="smart-ac-foot"><span class="muted small">${total} match${total === 1 ? '' : 'es'} across ${groups.filter((g) => g.items.length).length} categories</span><a href="${R.href('/search', { q })}">See all results →</a></div>`;
      ac.hidden = false;
    };

    inp.addEventListener('input', () => {
      clearBtn.hidden = !inp.value.length;
      clearTimeout(acTimer);
      acTimer = setTimeout(() => {
        if (onSearch) onSearch(inp.value.trim());
        else paintAc();
      }, 200);
    });
    inp.addEventListener('focus', () => { if (!onSearch && inp.value.trim().length >= 2) paintAc(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeAc(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        closeAc();
        const v = inp.value.trim();
        if (onSearch) onSearch(v, true);
        else if (v) R.go('/search', { q: v });
      }
    });
    clearBtn.addEventListener('click', () => {
      inp.value = '';
      clearBtn.hidden = true;
      closeAc();
      inp.focus();
      if (onSearch) onSearch('', true);
    });
    ac.addEventListener('click', (e) => { if (e.target.closest('a')) closeAc(); });
    document.addEventListener('click', (e) => { if (wrap.isConnected && !wrap.contains(e.target)) closeAc(); });
    return wrap;
  };

  R.add({ path: '/search', access: 'public', layout: (user) => (user ? 'app' : 'public'), title: 'Search', skeleton: 3, render: async ({ user, query }) => {
    const q = String(query.q || '').trim();
    const type = query.type || 'all';
    const cat = query.cat && T.get(query.cat).id === query.cat && query.cat !== 'default' ? query.cat : '';
    const { qInfo, groups, total, techOptions } = runSmartSearch(q, user, query);
    const activeGroups = groups.filter((g) => type === 'all' || g.id === type);
    const typeTabs = [['all', 'All', total], ...groups.map((g) => [g.id, g.label, g.items.length])];
    const tabsHtml = typeTabs.map(([id, label, cnt]) => h`<a class="tab${(type === id || (id === 'all' && type === 'all')) ? ' on' : ''}" href="${R.href('/search', { ...query, type: id === 'all' ? null : id })}">${label}<span class="tab-count">${cnt}</span></a>`).join('');

    const allTechs = techOptions;
    const filterBar = PG.filters(query, [
      { key: 'cat', label: 'Category', options: PG.catOptions() },
      { key: 'tech', label: 'Technology or skill', options: allTechs.map((x) => ({ value: x, label: x })) },
      { key: 'state', label: 'Location (state)', options: PG.stateOptions(), more: true },
      { key: 'orgType', label: 'Organization type', options: PG.ORG_GROUPS.map((x) => ({ value: x, label: x })), more: true },
      { key: 'status', label: 'Status', options: PG.PROJECT_PUBLIC.concat(['Active', 'Verified']).map((x) => ({ value: x, label: x })), more: true },
      { key: 'funding', label: 'Funding', options: [{ value: 'open', label: 'Funding available' }], more: true },
      { key: 'date', label: 'Date posted', options: [{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: '365', label: 'Last 12 months' }], more: true },
    ], {
      placeholder: 'Refine keyword…',
      actions: h`<label class="sort-box"><span class="sr-only">Sort</span><select id="sr-sort"><option value="relevance"${(query.sort || 'relevance') === 'relevance' ? raw(' selected') : ''}>Sort: most relevant</option><option value="newest"${query.sort === 'newest' ? raw(' selected') : ''}>Sort: recently added</option><option value="views"${query.sort === 'views' ? raw(' selected') : ''}>Sort: most viewed</option></select></label>`,
    });
    filterBar.querySelector('label.search')?.remove();
    filterBar.querySelector('#sr-sort').addEventListener('change', (e) => R.setQuery({ sort: e.target.value === 'relevance' ? null : e.target.value }, { replace: true }));

    const renderCard = (it) => h`<article class="sres-card">
      <div class="sres-head"><h3 class="sres-title"><a href="${R.href(it.href)}">${raw(highlight(qInfo, it.title))}</a></h3><div class="row">${it.status ? UI.statusPill(it.status) : ''}${it.cat ? PG.catChip(it.cat) : ''}</div></div>
      <p class="t2 small" style="margin:0">${raw(highlight(qInfo, it.desc || ''))}</p>
      ${(it.tags || []).length ? raw(h`<div class="chip-row">${raw(it.tags.slice(0, 5).map((tg) => `<span class="pill pill-neutral">${esc(tg)}</span>`).join(''))}</div>`) : ''}
      <div class="sres-foot"><div class="sres-meta">${it.contributor ? raw(h`<span>${ic('user', 13)} ${esc(it.contributor)}</span>`) : ''}${it.location ? raw(h`<span>${ic('map-pin', 13)} ${esc(it.location)}</span>`) : ''}${it.date ? raw(h`<span>${U.fmtDate(it.date)}</span>`) : ''}</div>${raw(UI.btn({ label: 'View details', icon: 'arrow-right', size: 'sm', variant: 'soft', href: it.href }).__raw)}</div>
    </article>`;

    const shownGroups = activeGroups.filter((g) => g.items.length > 0 || type !== 'all');
    const groupsHtml = shownGroups.map((g) => h`<section class="glass card"><div class="section-head"><div class="row"><h2 style="margin:0">${ic(g.icon, 18)} ${g.label}</h2><span class="pill pill-accent">${g.items.length}</span></div>${g.items.length > 6 && type === 'all' ? raw(h`<button type="button" class="btn btn-sm btn-ghost" data-more="${g.id}">See all (${g.items.length})</button>`) : ''}</div><div class="list">${raw(g.items.length ? g.items.slice(0, type === 'all' ? 6 : 40).map(renderCard).join('') : '<p class="small muted">No matches in this category.</p>')}</div></section>`).join('');

    const suggestions = ['water', 'solar', 'sensors', 'agriculture', 'healthcare', 'funding'];
    const externalFallback = total === 0 && q
      ? raw(h`<div class="glass empty"><div class="callout callout-info">${ic('globe', 18)}<div><b>No matching records were found in IRL for “${q}”.</b><div class="small">Try a suggested topic below, or search externally with Google in a new tab (your session stays private).</div></div></div><div class="chip-row" style="justify-content:center;margin:.75rem 0">${raw(suggestions.map((kw) => `<a class="chip" href="${R.href('/search', { q: kw })}">${kw}</a>`).join(''))}</div><a class="btn btn-soft" href="${'https://www.google.com/search?q=' + encodeURIComponent(q)}" target="_blank" rel="noopener noreferrer">${ic('external-link', 16)}Search Google externally</a></div>`)
      : '';

    const inner = PG.node(h`<div class="stack">${UI.pageHead({ title: q ? `Results for “${q}”` : 'Smart Global Search', sub: `${total} result${total === 1 ? '' : 's'} across problems, projects, research, organizations, funding, innovators, mentors, technologies, events and news${user ? '' : ' — sign in to include your private drafts'}.`, kicker: 'Global search', icon: 'search' })}<div data-smart-slot></div><div data-filter-slot></div><div class="tabs" role="tablist">${raw(tabsHtml)}</div>${raw(groupsHtml)}${externalFallback}</div>`);
    const smartBar = PG.smartSearchBar({
      id: 'big-q',
      large: true,
      initialQuery: q,
      placeholder: 'Search problems, projects, research, technologies, organizations, funding, skills…',
      onSearch: (v) => {
        if (v === q) return;
        PG.refocusNext = true;
        R.setQuery({ q: v || null }, { replace: true });
      },
    });
    inner.querySelector('[data-smart-slot]').replaceWith(smartBar);
    inner.querySelector('[data-filter-slot]').replaceWith(filterBar);
    inner.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => R.setQuery({ type: b.dataset.more })));
    if (PG.refocusNext) { PG.refocusNext = false; setTimeout(() => { const i = inner.querySelector('#big-q'); if (i && i.isConnected) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) { /* ignore */ } } }, 0); }
    return user ? inner : PG.publicShell(inner, { active: '' });
  } });
})();
