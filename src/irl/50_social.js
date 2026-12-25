/* ===================== IRL PAGES (10): Innovation News & Shorts, Messages, Notifications ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const hit = (text, qw) => qw.every((w) => U.words(text).some((x) => x.startsWith(w.slice(0, 4))));
  const TYPES = { short: 'Short', update: 'Update', story: 'Story', research: 'Research update', news: 'News' };

  /* ---------- news feed (public) ---------- */
  R.add({
    path: '/news', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'News & Shorts', skeleton: 3,
    render: ({ user, query }) => {
      const cat = T.currentId(), t = T.get(cat);
      const all = S.filter('posts', (p) => !p.deletedAt && p.status === 'Published');
      const qw = U.words(query.q || '');
      const rows = all.filter((p) => (!query.type || p.type === query.type) && (!query.cat || p.category === query.cat) && (!qw.length || hit([p.title, p.summary, p.body].join(' '), qw)));
      rows.sort((a, b) => (String(a.publishedAt || a.createdAt) < String(b.publishedAt || b.createdAt) ? 1 : -1));
      const pg = PG.paged(rows, query, { size: 9 });
      const hero = T.hero(cat, { kicker: 'Innovation News & Shorts', title: query.cat ? `${t.name} updates` : 'News, shorts and stories', subtitle: 'Short field updates, research notes, success stories and platform news from the community. Views and likes are per member; comments are moderated.', stats: [{ value: U.num(all.length), label: 'Posts' }, { value: U.num(new Set(all.map((p) => p.category)).size), label: 'Categories' }, { value: U.num(all.reduce((s, p) => s + (p.likes || []).length, 0)), label: 'Likes' }] });
      const strip = PG.node(h`<div class="cat-strip" role="group" aria-label="Category — switches the wallpaper and filters posts"></div>`);
      const pick = (id) => R.setQuery({ cat: query.cat === id ? null : id, page: null }, { replace: true });
      const counts = {}; all.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
      strip.append(T.tile('default', { count: all.length, selected: !query.cat, onSelect: () => pick(null) }));
      T.categories().forEach((c) => strip.append(T.tile(c.id, { count: counts[c.id] || 0, selected: query.cat === c.id, onSelect: () => pick(c.id) })));
      const typeTabs = UI.tabs([{ id: 'all', label: 'All posts', href: R.href('/news', { type: null, q: query.q || null, cat: query.cat || null }) }].concat(Object.entries(TYPES).map(([k, label]) => ({ id: k, label, count: all.filter((p) => p.type === k).length, href: R.href('/news', { type: k, q: query.q || null, cat: query.cat || null }) }))), query.type || 'all');
      const bar = PG.filters(query, [], { placeholder: 'Search posts…', actions: user ? raw(UI.btn({ label: 'Write a post', icon: 'pencil', size: 'sm', href: '/news/new' })) : '' });
      const cards = pg.slice.map((p) => {
        const author = PG.user(p.authorId);
        return h`<article class="pcard"><a class="pcard-img" href="${R.href('/news/' + p.id)}" tabindex="-1" aria-hidden="true"><img data-thumb="${p.category}" alt="">${p.image && /^data:image/.test(p.image) ? raw(`<img src="${U.esc(p.image)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`) : ''}<span class="pcard-cat">${PG.catChip(p.category)}</span></a><div class="pcard-body"><div class="pcard-kicker">${UI.statusPill(p.type === 'short' ? 'Info' : 'Published', TYPES[p.type] || p.type)}</div><h3 class="pcard-title"><a href="${R.href('/news/' + p.id)}">${p.title}</a></h3><div class="pcard-meta small muted">${UI.avatar(author ? author.name : 'IRL', 'xs', author ? author.avatarColor : null)}<span>${author ? author.name : 'IRL member'}</span><span>·</span><span>${U.fromNow(p.publishedAt || p.createdAt)}</span></div><p class="pcard-text">${U.truncate(p.summary || p.body, 130)}</p><div class="pcard-foot"><span class="small muted">${U.num((p.likes || []).length)} likes · ${U.num(p.shares || 0)} shares · ${U.num((p.commentIds || []).length)} comments</span>${raw(UI.btn({ label: 'Read', icon: 'arrow-right', size: 'sm', href: '/news/' + p.id }).__raw)}</div></div></article>`;
      }).join('');
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-strip-slot></div>${typeTabs}<div data-bar-slot></div>${pg.total ? raw(h`<div class="small muted">Showing ${pg.from}–${pg.to} of ${U.num(pg.total)}</div>`) : ''}${pg.slice.length ? raw(h`<div class="cards cards-3">${raw(cards)}</div>`) : raw(UI.empty('newspaper', 'No posts match', 'Try another category or clear the filters.', UI.btn({ label: 'Clear filters', variant: 'ghost', onClick: () => R.setQuery({ type: null, cat: null, q: null, page: null }, { replace: true }) }).__raw))}${PG.pager(pg)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-strip-slot]').replaceWith(strip);
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.lazy(root); PG.refocus(root);
      return root;
    },
  });

  /* ---------- composer (registered before /news/:id!) ---------- */
  R.add({
    path: '/news/new', access: 'user', title: 'Write a post', skeleton: 3,
    render: ({ user, query }) => {
      const existing = query.edit ? S.get('posts', query.edit) : null;
      if (query.edit && (!existing || existing.authorId !== user.id)) return PG.gone('Post not found', 'You can edit only your own posts.');
      const F = UI.form([
        { name: 'type', label: 'Post type', type: 'select', required: true, options: Object.entries(TYPES).map(([k, v]) => ({ value: k, label: v })) },
        { name: 'category', label: 'Category', type: 'select', required: true, options: PG.catOptions() },
        { name: 'title', label: 'Title', required: true, maxLength: 140, span: true },
        { name: 'summary', label: 'Summary (shown in the feed)', type: 'textarea', rows: 2, maxLength: 280, counter: true, span: true },
        { name: 'body', label: 'Post text', type: 'textarea', required: true, requiredMsg: 'Write the post (at least 80 characters).', minLength: 80, maxLength: 6000, counter: true, rows: 8, span: true },
        { name: 'image', label: 'Cover image (optional)', type: 'files', rule: 'image', maxFiles: 1, span: true },
      ], { values: existing ? Object.assign({}, existing, { image: [] }) : { category: T.currentId() !== 'default' ? T.currentId() : '', type: 'update' }, cols: 2 });
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: existing ? 'Edit post' : 'Write a post', sub: 'Shorts are brief field updates; research updates and stories go to the feed and the dashboard panels. Posts are published immediately and can be reported to moderators.', icon: 'pencil', crumbs: [{ label: 'News', href: '/news' }] })}<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div></div>`);
      root.querySelector('.form-host').replaceWith(F.el);
      const acts = root.querySelector('.form-actions');
      acts.append(PG.node(UI.btn({ label: existing ? 'Save changes' : 'Publish post', icon: 'send', onClick: () => F.submit() }).__raw), PG.node(UI.btn({ label: 'Cancel', variant: 'ghost', href: '/news' }).__raw));
      F.onSubmit((vals) => {
        const img = (F.state.image || [])[0];
        const payload = { type: vals.type, category: vals.category, title: vals.title, summary: vals.summary || '', body: vals.body, image: img ? img.data : (existing ? existing.image : null) };
        let row;
        if (existing) row = S.update('posts', existing.id, payload);
        else row = S.insert('posts', Object.assign(payload, { __prefix: 'POST', status: 'Published', authorId: user.id, likes: [], bookmarks: [], shares: 0, commentIds: [], publishedAt: U.nowISO(), demo: false }));
        IRL.activity.record('post.create', row.id);
        IRL.toast.ok(existing ? 'Post updated' : 'Post published');
        R.go('/news/' + row.id);
      });
      return root;
    },
  });

  /* ---------- post detail ---------- */
  R.add({
    path: '/news/:id', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Post', skeleton: 4,
    render: ({ user, params }) => {
      const p = S.get('posts', params.id);
      if (!p || p.deletedAt || (p.status !== 'Published' && p.authorId !== (user && user.id))) return PG.gone('Post not available', 'It may be unpublished or removed.');
      PG.trackView('posts', p, 'post.view');
      const author = PG.user(p.authorId);
      const comments = (p.commentIds || []).map((id) => S.get('post_comments', id)).filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1));
      const liked = user && (p.likes || []).includes(user.id);
      const hero = T.hero(p.category || 'other', { kicker: (TYPES[p.type] || 'Post'), title: p.title, subtitle: U.truncate(p.summary || p.body, 220), crumbs: 'News / ' + p.id, stats: [{ value: U.num((p.likes || []).length), label: 'Likes' }, { value: U.num(p.shares || 0), label: 'Shares' }, { value: U.num((p.commentIds || []).length), label: 'Comments' }] });
      const main = [
        UI.card({ title: 'Post', icon: 'newspaper', body: h`<div class="stack">${p.image && /^data:image/.test(p.image) ? raw(h`<img class="modal-img" src="${p.image}" alt="">`) : ''}<p class="t2 pre-line">${p.body}</p></div> `}),
        UI.card({ title: 'Comments', icon: 'message-square', sub: 'Comments are visible to everyone and can be reported to moderators.', body: h`<div class="stack">${comments.length ? raw(h`<div class="list">${raw(comments.map((c) => h`<div class="comment">${UI.avatar(PG.userName(c.userId), 'xs')}${raw(`<div><b class="small">${U.esc(PG.userName(c.userId))}</b> <span class="small muted">${U.esc(U.fromNow(c.at || c.createdAt))}</span><p class="t2 small" style="margin:.2rem 0 0">${U.esc(c.body)}</p></div>`)}</div>`).join(''))}</div>`) : raw('<p class="small muted">No comments yet.</p>')}${user ? '' : raw('<p class="small muted">Sign in to comment.</p>')}</div> `}),
      ].map(PG.str).join('');
      const aside = [
        UI.card({ title: 'About', icon: 'info', body: UI.kv([['Author', PG.userName(p.authorId)], ['Type', TYPES[p.type] || p.type], ['Category', PG.catChip(p.category)], ['Published', U.fmtDate(p.publishedAt || p.createdAt)], ['Views', U.num(p.views || 0)]]) }),
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          user ? UI.btn({ label: liked ? 'Liked' : 'Like', icon: 'heart', variant: 'ghost', block: true, onClick: () => { PG.toggleLike('posts', p, user.id); R.refresh({ keepScroll: true }); } }).__raw : '',
          UI.btn({ label: 'Copy link', icon: 'share-2', variant: 'ghost', block: true, onClick: () => { S.update('posts', p.id, { shares: (p.shares || 0) + 1 }); UI.copy(location.href, 'Link copied'); R.refresh({ keepScroll: true }); } }).__raw,
          user ? UI.btn({ label: 'Comment', icon: 'message-square', variant: 'soft', block: true, onClick: () => {
            PG.modalForm({ title: 'Add a comment', submitLabel: 'Post', cols: 1, fields: [{ name: 'body', label: 'Comment', type: 'textarea', required: true, requiredMsg: 'Write a comment first.', minLength: 5, rows: 3, span: true }], onSubmit: (vals, F2, m) => { const c = S.insert('post_comments', { __prefix: 'PCO', postId: p.id, userId: user.id, body: vals.body, at: U.nowISO() }); S.update('posts', p.id, { commentIds: [...(p.commentIds || []), c.id] }); m.close(); IRL.toast.ok('Comment posted'); R.refresh({ keepScroll: true }); } });
          } }).__raw : '',
          p.authorId === (user && user.id) ? UI.btn({ label: 'Edit post', icon: 'pencil', variant: 'ghost', block: true, href: '/news/new?edit=' + p.id }).__raw : '',
          PG.flagBtn(user, 'post', p.id, 'this post').__raw,
        ].filter(Boolean).join(''))}</div> `}),
      ].map(PG.str).join('');
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div class="split"><div class="stack">${raw(main)}</div><aside class="stack aside">${raw(aside)}</aside></div></div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      PG.lazy(root);
      return root;
    },
  });

  /* ---------- messages ---------- */
  R.add({
    path: '/messages', access: 'user', title: 'Messages', skeleton: 3,
    render: ({ user, query }) => {
      const convs = S.filter('conversations', (c) => c.participantIds.includes(user.id)).sort((a, b) => (String(a.lastAt) < String(b.lastAt) ? 1 : -1));
      const convRows = convs.map((c) => { const other = c.participantIds.find((id) => id !== user.id); const unread = (c.unread || {})[user.id] || 0; const row = UI.listRow({ icon: 'messages-square', title: c.subject, sub: PG.userName(other) + ' · ' + (c.lastText || ''), meta: U.fromNow(c.lastAt), href: '/messages/' + c.id }).__raw; return unread ? row.replace('class="list-row"', 'class="list-row unread"') : row; });
      const listHtml = convs.length ? h`<div class="list">${raw(convRows.join(''))}</div>` : UI.empty('messages-square', 'No conversations', 'Start one from a project, an appointment or the button above.', UI.btn({ label: 'New conversation', icon: 'circle-plus', onClick: () => newConversation() }).__raw);
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Messages', sub: 'Direct conversations with members, mentors and organization representatives. Attachments link to your secure documents.', icon: 'messages-square', actions: UI.btn({ label: 'New conversation', icon: 'circle-plus', size: 'sm', onClick: () => newConversation() }).__raw })}${raw(listHtml)}</div>`);
      function newConversation() {
        const opts = S.filter('users', (u) => u.id !== user.id && u.status === 'active').map((u) => ({ value: u.id, label: `${u.name} (${(u.roles || []).map((r) => A.ROLE_LABELS[r] || r).join('/')})` }));
        PG.modalForm({ title: 'New conversation', submitLabel: 'Start', fields: [
          { name: 'userId', label: 'Member', type: 'select', required: true, options: opts },
          { name: 'subject', label: 'Subject', required: true, maxLength: 120 },
          { name: 'body', label: 'First message', type: 'textarea', required: true, minLength: 2, rows: 3, span: true },
        ], onSubmit: (vals, F2, m) => {
          const c = S.insert('conversations', { __prefix: 'CON', participantIds: [user.id, vals.userId], subject: vals.subject, lastText: vals.body, lastAt: U.nowISO(), unread: {} });
          S.insert('messages', { __prefix: 'MSG', conversationId: c.id, senderId: user.id, body: vals.body, at: U.nowISO() });
          N.push([vals.userId], { title: 'New message from ' + user.name, body: vals.subject, type: 'info', link: '/messages/' + c.id });
          m.close(); IRL.toast.ok('Conversation started'); R.go('/messages/' + c.id);
        } });
      }
      return root;
    },
  });

  R.add({
    path: '/messages/:id', access: 'user', title: 'Conversation', skeleton: 4,
    render: ({ user, params }) => {
      const c = S.get('conversations', params.id);
      if (!c || !c.participantIds.includes(user.id)) return PG.gone('Conversation not found', 'This conversation does not exist or you are not part of it.');
      const other = c.participantIds.find((id) => id !== user.id);
      const msgs = S.filter('messages', (m) => m.conversationId === c.id).sort((a, b) => (a.at > b.at ? 1 : -1));
      S.update('conversations', c.id, { unread: Object.assign({}, c.unread, { [user.id]: 0 }) });
      msgs.filter((m) => m.senderId !== user.id && !m.readAt).forEach((m) => S.update('messages', m.id, { readAt: U.nowISO() }));
      const thread = msgs.map((m) => h`<div class="chat-msg ${m.senderId === user.id ? 'user' : 'bot'}">${UI.avatar(PG.userName(m.senderId), 'xs')}${raw(`<div><p class="t2">${U.esc(m.body)}</p>${m.attachments && m.attachments.length ? '<span class="small muted">' + PG.ics('file', 13) + ' ' + m.attachments.map((a) => { const doc = a.documentId ? S.get('documents', a.documentId) : null; return doc && PG.docCanSee(doc, user) ? `<a href="${R.href('/documents/' + doc.id)}">${U.esc(a.name)}</a>` : U.esc(a.name); }).join(', ') + '</span>' : ''}<span class="small muted">${U.esc(U.fromNow(m.at))}</span></div>`)}</div>`).join('');
      const F = UI.form([{ name: 'body', label: 'Message', type: 'textarea', required: true, requiredMsg: 'Type a message first.', rows: 3, span: true }, { name: 'attach', label: 'Attach from my documents', type: 'select', options: S.filter('documents', (d) => !d.deletedAt && (d.ownerId === user.id || d.uploadedBy === user.id)).map((d) => ({ value: d.id, label: d.name })) }], { cols: 1 });
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: c.subject, sub: 'Conversation with ' + PG.userName(other), icon: 'messages-square', crumbs: [{ label: 'Messages', href: '/messages' }], actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/messages' }).__raw })}<div class="glass card chat-card"><div class="chat-log">${raw(thread)}</div><div class="form-host"></div></div></div>`);
      const chatLog = root.querySelector('.chat-log'); if (chatLog) setTimeout(() => { chatLog.scrollTop = chatLog.scrollHeight; }, 0);
      root.querySelector('.form-host').replaceWith(F.el);
      const sendBtn = PG.node(UI.btn({ label: 'Send', icon: 'send', onClick: () => F.submit() }).__raw);
      F.el.appendChild(sendBtn);
      F.onSubmit((vals) => {
        const docId = F.values().attach;
        const doc = docId ? S.get('documents', docId) : null;
        S.insert('messages', { __prefix: 'MSG', conversationId: c.id, senderId: user.id, body: vals.body, at: U.nowISO(), attachments: doc ? [{ documentId: doc.id, name: doc.name }] : [] });
        S.update('conversations', c.id, { lastText: vals.body, lastAt: U.nowISO(), unread: Object.assign({}, c.unread, { [other]: ((c.unread || {})[other] || 0) + 1 }) });
        N.push([other], { title: 'New message from ' + user.name, body: U.truncate(vals.body, 80), type: 'info', link: '/messages/' + c.id });
        IRL.toast.ok('Message sent'); R.refresh({ keepScroll: true });
      });
      return root;
    },
  });

  /* ---------- notifications ---------- */
  R.add({
    path: '/notifications', access: 'user', title: 'Notifications', skeleton: 3,
    render: ({ user }) => {
      const rows = N.list(user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      const unread = rows.filter((r) => !r.readAt).length;
      const items = rows.map((r) => h`<div class="list-row${r.readAt ? '' : ' unread'}">${ic(r.type === 'success' ? 'circle-check' : r.type === 'warn' ? 'circle-alert' : 'bell', 18)}<div class="list-row-main"><b>${r.title}</b><span class="small muted">${r.body || ''} · ${U.fromNow(r.createdAt)}</span></div>${raw(UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', href: r.link || '/notifications', onClick: () => N.markRead(r.id) }).__raw)}</div>`).join('');
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Notifications', sub: 'In-app notifications for reviews, appointments, sponsorship decisions, messages and reports. Email copies go to the local outbox.', icon: 'bell', actions: UI.btn({ label: 'Mark all as read', icon: 'check', size: 'sm', variant: 'ghost', onClick: () => { N.markAll(user.id); R.refresh({ keepScroll: true }); } }).__raw })}${PG.statGrid([{ value: rows.length, label: 'Total', icon: 'bell' }, { value: unread, label: 'Unread', icon: 'circle-alert' }, { value: rows.filter((r) => r.type === 'success').length, label: 'Success', icon: 'circle-check' }, { value: rows.filter((r) => r.type === 'warn').length, label: 'Needs attention', icon: 'shield-alert' }])}${rows.length ? raw(h`<div class="list">${raw(items)}</div>`) : raw(UI.empty('bell', 'No notifications', 'You are all caught up.'))}</div>`);
      return root;
    },
  });
})();
