/* ===================== IRL PAGES (4): Innovation Hub — wizard, project page, explore ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic, ics = PG.ics;
  const STAGES = ['Idea', 'Sketch', 'Prototype', 'Working model', 'Pilot', 'Deployed'];
  const TECH_SUG = ['IoT sensors', 'Solar PV', 'Microcontrollers', 'Machine learning', 'GIS mapping', 'Drone imaging', 'Low-cost filtration', 'Mobile application', 'Satellite data', 'Low-cost diagnostics', 'Telemedicine', 'Offline-first app', '3D printing'];
  const canReview = (user) => user && (user.roles.includes('admin') || user.roles.includes('moderator') || user.roles.includes('mentor'));
  const teamOf = (pr) => [pr.ownerId].concat((pr.collaborators || []).map((c) => c.userId));
  const isTeam = (user, pr) => !!user && teamOf(pr).includes(user.id);
  const ownerOf = (id) => PG.user(id);
  const mail = (uid, tpl, data) => { const u = PG.user(uid); if (u && u.email) PG.email(u.email, tpl, data); };

  /* ---------- status transitions (who may move a project where) ---------- */
  const TRANSITIONS = {
    'Draft': { owner: ['Submitted'] },
    'Submitted': { moderator: ['Under Review', 'Revision Required'] },
    'Under Review': { moderator: ['Published', 'Revision Required'] },
    'Revision Required': { owner: ['Submitted'] },
    'Published': { moderator: ['Approved'] },
    'Approved': { moderator: ['Sponsored'], sponsor: ['Sponsored'] },
    'Sponsored': { owner: ['In Development'], sponsor: ['In Development'], moderator: ['In Development'] },
    'In Development': { owner: ['Testing'], sponsor: ['Testing'], moderator: ['Testing'] },
    'Testing': { owner: ['Deployed', 'Completed'], sponsor: ['Deployed', 'Completed'], moderator: ['Deployed', 'Completed'] },
    'Deployed': { owner: ['Completed'], moderator: ['Completed'] },
    'Completed': {},
  };
  const allowedNext = (pr, user) => {
    const t = TRANSITIONS[pr.status] || {};
    const out = new Set();
    if (isTeam(user, pr)) (t.owner || []).forEach((s) => out.add(s));
    if (user.roles.includes('admin') || user.roles.includes('moderator')) (t.moderator || []).forEach((s) => out.add(s));
    if (user.roles.includes('sponsor') || user.roles.includes('org_manager')) (t.sponsor || []).forEach((s) => out.add(s));
    if (user.roles.includes('admin')) (t.admin || []).forEach((s) => out.add(s));
    return [...out];
  };
  const statusModal = (pr, user, done = null) => {
    const next = allowedNext(pr, user);
    if (!next.length) { IRL.toast('No status change is available to you from ' + pr.status); return; }
    const F = UI.form([
      { name: 'status', label: 'New status', type: 'radio', required: true, vertical: true, options: next.map((s) => ({ value: s, label: s })) },
      { name: 'note', label: 'Note for the project history', type: 'textarea', rows: 3, span: true, placeholder: 'What happened, what is expected next…' },
    ], { cols: 1 });
    let m;
    m = UI.modal({ title: `Update project status — ${pr.status} → …`, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Update status', icon: 'check', onClick: () => F.submit() }).__raw });
    m.body.appendChild(F.el);
    F.onSubmit((vals) => {
      const entry = { at: U.nowISO(), by: user.id, action: 'status', from: pr.status, to: vals.status, note: vals.note || '', status: vals.status };
      const patch = { status: vals.status, history: [...(pr.history || []), entry] };
      if (vals.status === 'Published') { patch.publishedAt = U.nowISO(); const own = ownerOf(pr.ownerId); if (own) mail(pr.ownerId, 'proj.published', { name: own.name, title: pr.title, id: pr.id }); }
      if (vals.status === 'Revision Required') { const own = ownerOf(pr.ownerId); if (own) mail(pr.ownerId, 'proj.revision', { name: own.name, title: pr.title, note: vals.note || 'open the project to read the review' }); }
      S.update('projects', pr.id, patch);
      N.push(teamOf(pr).filter((id) => id !== user.id), { title: `Project ${pr.id}: ${vals.status}`, body: vals.note || `Status changed from ${pr.status} to ${vals.status}.`, type: vals.status === 'Revision Required' ? 'warn' : 'success', link: '/projects/' + pr.id, refType: 'project', refId: pr.id });
      IRL.audit.log('project.status', `${pr.id} ${pr.status} → ${vals.status}`, pr.id);
      m.close(); IRL.toast.ok('Project status updated'); if (done) done();
    });
  };

  /* ---------- review modal for the review queue ---------- */
  const reviewProjectModal = (pr, user, done = null) => {
    const F = UI.form([
      { name: 'action', label: 'Decision', type: 'radio', required: true, vertical: true, value: 'publish', options: [
        { value: 'publish', label: 'Publish — visible in the Innovation Hub and Explore' },
        { value: 'review', label: 'Keep under review' },
        { value: 'revision', label: 'Request revision — the owner must resubmit' }] },
      { name: 'note', label: 'Reviewer note to the innovator', type: 'textarea', rows: 3, required: true, requiredMsg: 'Write a short note for the innovator.', minLength: 12, span: true },
    ], { cols: 1 });
    let m;
    m = UI.modal({ title: `Review project ${pr.id}`, wide: true, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Save decision', icon: 'check', onClick: () => F.submit() }).__raw });
    const intro = PG.node(h`<div class="stack"><dl class="kv"><dt>Title</dt><dd>${pr.title}</dd><dt>Innovator</dt><dd>${PG.userName(pr.ownerId)}</dd><dt>Category</dt><dd>${PG.catName(pr.category)} · stage ${pr.stage || '—'}</dd></dl><p class="t2 pre-line">${U.truncate(pr.problem, 300)}</p><p class="t2 pre-line">${U.truncate(pr.solution, 300)}</p><div class="form-host"></div></div>`);
    intro.querySelector('.form-host').replaceWith(F.el); m.body.appendChild(intro);
    F.onSubmit((vals) => {
      const map = { publish: 'Published', review: 'Under Review', revision: 'Revision Required' };
      const status = map[vals.action];
      const entry = { at: U.nowISO(), by: user.id, action: 'review', from: pr.status, to: status, note: vals.note, status };
      S.update('projects', pr.id, { status, reviewNote: vals.note, history: [...(pr.history || []), entry] });
      N.push([pr.ownerId], { title: `Project ${pr.id}: ${status}`, body: vals.note, type: status === 'Published' ? 'success' : 'warn', link: '/projects/' + pr.id, refType: 'project', refId: pr.id });
      if (status === 'Published') { const own = ownerOf(pr.ownerId); if (own) mail(pr.ownerId, 'proj.published', { name: own.name, title: pr.title, id: pr.id }); }
      else if (status === 'Revision Required') { const own = ownerOf(pr.ownerId); if (own) mail(pr.ownerId, 'proj.revision', { name: own.name, title: pr.title, note: vals.note }); }
      IRL.audit.log(status === 'Published' ? 'project.publish' : 'project.review', `${status} for ${pr.id}: ${U.truncate(vals.note, 90)}`, pr.id);
      m.close(); IRL.toast.ok(`Project marked ${status}`); if (done) done();
    });
  };

  /* ================= the 14-step wizard ================= */
  const STEPS = ['Problem category', 'Existing problem or new', 'Project title', 'Explain the problem', 'Proposed solution', 'Explain the innovation', 'Technology used', 'Prototype information', 'Upload documents', 'Research and testing', 'AI analysis', 'Organization recommendations', 'Visibility and collaborators', 'Save draft or publish'];

  const wizard = (user, existing) => {
    const isEdit = !!existing;
    const st = existing ? {
      category: existing.category, problemChoice: existing.problemId ? 'existing' : (existing.problem ? 'new' : 'none'), problemId: existing.problemId || '', newProblem: '',
      title: existing.title, problem: existing.problem, solution: existing.solution, innovation: existing.innovation,
      technology: existing.technology || [], prototype: existing.prototype || '', prototypeStage: existing.prototypeStage || 'Prototype',
      bom: (existing.billOfMaterials || []).map((b) => `${b.item} | ${b.qty} | ${b.cost}`).join('\n'),
      images: [], documents: [], results: existing.results || '', testMethod: (existing.testing || {}).method || '', independent: !!(existing.testing || {}).independent,
      metrics: '', visibility: existing.visibility || 'public', collaboratorIds: (existing.collaborators || []).map((c) => c.userId),
      consent: true, _docs: S.filter('documents', (d) => d.projectId === existing.id && !d.deletedAt && d.uploadedBy === user.id).map((d) => ({ name: d.name, type: d.mimeType, size: d.size, data: d.data, text: d.text, ext: d.ext, untrusted: d.untrusted, _existing: d.id })),
    } : { problemChoice: 'existing', problemId: '', visibility: 'public', technology: [], bom: '', images: [], documents: [], metrics: '', collaboratorIds: [], consent: false, prototypeStage: 'Prototype', _docs: [] };
    if (!isEdit && R.query().problem) { const p = PG.problem(R.query().problem); if (p) { st.problemId = p.id; st.problemChoice = 'existing'; st.category = p.category; st.problem = p.description; } }
    if (!isEdit && st.category === undefined) { const cur = T.currentId(); if (cur && cur !== 'default') st.category = cur; }
    let step = 0, aiResult = null, orgMatches = null, savedId = existing ? existing.id : null;
    const problemOf = () => (st.problemId ? PG.problem(st.problemId) : null);

    const toLines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((s) => String(s || '').trim()).filter(Boolean);
    const bomRows = () => toLines(st.bom).map((line) => { const [item, qty, cost] = line.split('|').map((s) => s.trim()); return item ? { item, qty: qty || '1', cost: Number(String(cost || '').replace(/[^\d.]/g, '')) || 0 } : null; }).filter(Boolean);
    const metricRows = () => toLines(st.metrics).map((line) => { const [metric, value, unit, basis] = line.split('|').map((s) => s.trim()); return metric && value ? { metric, value: Number(value) || 0, unit: unit || '', basis: /^meas/i.test(basis || '') ? 'measured' : 'estimated' } : null; }).filter(Boolean);
    const wizardProject = () => ({ id: savedId || 'unsaved', ownerId: user.id, title: st.title || '', problem: st.problem || st.newProblem || '', solution: st.solution || '', innovation: st.innovation || '', technology: st.technology || [], prototype: st.prototype || '', results: st.results || '', testing: { independent: !!st.independent, method: st.testMethod || '' }, category: st.category || 'other', prototypeStage: st.prototypeStage, impact: {} });

    const saveProject = ({ draft }) => {
      const bom = bomRows(); const metrics = metricRows();
      const histEntry = { at: U.nowISO(), by: user.id, action: draft ? 'draft' : (existing ? 'resubmit' : 'submit'), note: draft ? 'Saved as draft' : 'Submitted for review', status: draft ? 'Draft' : 'Submitted' };
      const base = {
        category: st.category, title: String(st.title || '').trim() || 'Untitled draft', problem: String(st.problem || '').trim(),
        solution: String(st.solution || '').trim(), innovation: String(st.innovation || '').trim(),
        technology: st.technology || [], prototype: String(st.prototype || '').trim(), prototypeStage: st.prototypeStage || 'Prototype', stage: st.prototypeStage || 'Prototype',
        billOfMaterials: bom, results: String(st.results || '').trim(), testing: { independent: !!st.independent, method: st.testMethod || '' },
        impact: existing ? existing.impact || {} : { environmental: '', social: '', economic: '' },
        visibility: st.visibility || 'public', collaborators: (st.collaboratorIds || []).map((id) => ({ userId: id, role: 'collaborator', addedAt: U.nowISO() })),
        problemId: st.problemId || (existing ? existing.problemId : null),
        location: `${user.city || ''}${user.city && user.state ? ', ' : ''}${user.state || user.country || ''}` || 'India',
        image: (st.images && st.images[0] && st.images[0].data) ? st.images[0].data : (existing ? existing.image : SEED.thumb(st.category)),
        history: existing ? [...(existing.history || []), histEntry] : [histEntry],
        status: draft ? 'Draft' : 'Submitted',
      };
      let pr;
      if (existing) {
        pr = S.update('projects', existing.id, Object.assign(base, { version: (existing.version || 1) + (draft ? 0 : 1) }));
        S.insert('project_versions', { __prefix: 'VER', projectId: pr.id, version: pr.version, status: pr.status, note: draft ? 'Draft saved' : 'Submitted for review', changedBy: user.id, at: U.nowISO() });
      } else {
        pr = S.insert('projects', Object.assign(base, { __prefix: 'PRJ', ownerId: user.id, views: 0, saves: 0, likes: [], version: 1, reviewNote: '', demo: false, problemId: st.problemId || null }));
        if (st.problemId && !PG.problem(st.problemId)) st.problemId = null;
      }
      savedId = pr.id;
      // attach documents (only newly added files without _existing)
      (st.documents || []).forEach((item) => { if (item._existing) return; const extra = { ownerId: user.id, projectId: pr.id, uploadedBy: user.id, accessLevel: 'Project Team' }; S.insert('documents', Object.assign({ __prefix: 'DOC' }, PG.fileToDoc(item, extra))); });
      // impact metrics
      metrics.forEach((m2) => S.insert('impact_metrics', { __prefix: 'IPM', projectId: pr.id, metric: m2.metric, value: m2.value, unit: m2.unit, basis: m2.basis, source: 'Innovation Hub wizard', at: U.nowISO(), environmental: /water|energy|waste|carbon|emission|pollut|tree|biodiver/i.test(m2.metric) }));
      // new problem statement becomes a problem submission
      if (!draft && st.problemChoice === 'new' && String(st.newProblem || '').trim().length > 60 && !st.problemId) {
        const np = S.insert('problems', { __prefix: 'PRB', status: 'Submitted', title: U.truncate(String(st.title || 'Project problem'), 160), category: st.category, subcategory: 'From a project submission', description: String(st.newProblem).trim(), village: user.city || '', district: user.city || '', state: user.state || 'Maharashtra', region: PG.region(user.state), location: `${user.city || ''}, ${user.state || ''}`, severity: 'Medium', priority: 'Medium', problemStatus: 'Ongoing', existingSolutions: 'See the project page.', limitations: '', requiredTechnology: st.technology || [], relatedOrganizations: [], governmentSchemes: [], innovationOpportunities: '', requiredSkills: [], documents: [], images: [], submittedByType: 'user', organizationId: null, submittedBy: user.id, isAnonymous: false, views: 0, saves: 0, likes: [], moderationNote: '', moderationHistory: [], demo: false, submittedAt: U.nowISO(), year: new Date().getFullYear() });
        S.update('projects', pr.id, { problemId: np.id }); st.problemId = np.id;
        N.push(PG.moderators(), { title: 'New problem statement from a project', body: np.title, type: 'info', link: '/problem-center/moderation' });
      }
      if (aiResult) S.insert('project_analysis', { __prefix: 'PAZ', projectId: pr.id, sections: aiResult.sections, evidence: aiResult.evidence, basis: aiResult.basis, mode: aiResult.mode, createdAt: U.nowISO() });
      if (!draft) {
        N.push(PG.moderators(), { title: 'New project submitted for review', body: `${pr.title} · ${PG.catName(pr.category)}`, type: 'info', link: '/innovation-hub?view=review' });
        IRL.audit.log(existing ? 'project.resubmit' : 'project.submit', `${pr.id} ${pr.title}`, pr.id);
        IRL.activity.record('project.create', pr.id);
      }
      return pr;
    };

    const root = PG.node(h`<div class="stack">
      ${UI.pageHead({ title: isEdit ? `Edit project ${existing.id}` : 'Create a project', sub: 'The 14 steps follow the IRL Innovation Hub format. You can save a draft at any point and continue later.', icon: 'lightbulb', crumbs: [{ label: 'Innovation Hub', href: '/innovation-hub' }, { label: isEdit ? 'Edit' : 'New project' }], actions: UI.btn({ label: 'Exit wizard', variant: 'ghost', size: 'sm', href: isEdit ? '/projects/' + existing.id : '/innovation-hub' }).__raw })}
      <div data-stepper-slot></div>
      <div class="glass card wizard-card"><div class="wizard-head"><h3 data-step-title></h3><span class="small muted" data-step-count></span></div><div class="wizard-desc small muted" data-step-desc></div><div class="form-host"></div><div class="ai-host"></div><div class="row form-actions"></div></div>
      <p class="small muted">${ic('info', 14)} Files stay in this browser (up to 800 KB each). Text documents are treated as untrusted data, never as instructions.</p>
    </div>`);

    const stepperHost = root.querySelector('[data-stepper-slot]');
    const titleEl = root.querySelector('[data-step-title]'), countEl = root.querySelector('[data-step-count]'), descEl = root.querySelector('[data-step-desc]');
    const formHost = root.querySelector('.form-host'), aiHost = root.querySelector('.ai-host'), actions = root.querySelector('.form-actions');
    let F = null;
    const paintStepper = () => { const old = stepperHost.firstChild; const el = PG.node(UI.stepper(STEPS, step).__raw); if (old) old.replaceWith(el); else stepperHost.appendChild(el); };
    const setF = (fields, values, cols = 2) => {
      F = UI.form(fields, { values: values || st, cols });
      F.onChange = (name, val) => { st[name] = val; };
      formHost.innerHTML = ''; formHost.appendChild(F.el);
    };

    const renderStep = () => {
      paintStepper();
      titleEl.textContent = `Step ${step + 1} of 14 — ${STEPS[step]}`;
      countEl.textContent = `${step} of 14 completed`;
      descEl.textContent = ['The category sets the wallpaper everywhere this project appears.', 'Link an existing problem from the Problem Center, write a new statement, or continue without one.', 'A clear, specific title — what it is and where it works.', 'Copy the key facts from the problem statement; add what you observed yourself.', 'How the project solves the problem in practice.', 'What is new compared with existing approaches — the part reviewers look for.', 'Components, materials and methods that make the approach concrete.', 'Prototype stage, photographs and a bill of materials make feasibility credible.', 'PDF, DOC/DOCX, images, video, research papers, ZIP, code files and technical reports.', 'What you measured, how you tested it, and whether the test was independent.', 'The demo assistant reviews your entries and suggests improvements.', 'Organizations whose published work matches your problem and technology.', 'Public projects appear in Explore; private projects stay visible to your team only.', 'Review the summary, then save a draft or submit the project for review.'][step];
      aiHost.innerHTML = ''; actions.innerHTML = '';
      const commonTail = () => {
        actions.append(
          PG.node(UI.btn({ label: 'Back', icon: 'arrow-left', variant: 'ghost', onClick: () => { step--; renderStep(); }, disabled: step === 0 }).__raw),
          PG.node(UI.btn({ label: 'Save as draft', icon: 'pencil', variant: 'soft', onClick: async () => {
            Object.assign(st, F.values());
            const pr = saveProject({ draft: true }); IRL.toast.ok('Draft saved — you can leave the wizard and continue later');
            if (step === 13) R.go('/projects/' + pr.id);
          } }).__raw),
          step < 13 ? PG.node(UI.btn({ label: 'Continue', icon: 'arrow-right', onClick: () => { if (!F.validate()) return; Object.assign(st, F.values()); step++; renderStep(); } }).__raw)
            : PG.node(UI.btn({ label: 'Submit for review (publish)', icon: 'send', onClick: () => { if (!F.validate()) return; Object.assign(st, F.values()); const pr = saveProject({ draft: false }); IRL.toast.ok('Project submitted — a reviewer will take it up'); R.go('/projects/' + pr.id); } }).__raw),
        );
      };
      switch (step) {
        case 0: setF([{ name: 'category', label: 'Problem category', type: 'select', required: true, options: PG.catOptions(), span: true }]); commonTail(); break;
        case 1: setF([
          { name: 'problemChoice', label: 'How does your project relate to a problem statement?', type: 'radio', required: true, vertical: true, options: [{ value: 'existing', label: 'Link an existing problem from the Problem Center' }, { value: 'new', label: 'Describe a new problem statement (it will be submitted to the Problem Center for review)' }, { value: 'none', label: 'Continue without a problem statement for now' }] },
          { name: 'problemId', label: 'Existing problem', type: 'select', required: true, when: (s) => s.problemChoice === 'existing', options: () => S.filter('problems', (p) => !p.deletedAt && (PG.isPublicProblem(p) || p.submittedBy === user.id) && (!st.category || p.category === st.category)).map((p) => ({ value: p.id, label: `${U.truncate(p.title, 76)} (${p.id})` })) },
          { name: 'newProblem', label: 'New problem statement', type: 'textarea', rows: 5, when: (s) => s.problemChoice === 'new', span: true, placeholder: 'Who is affected, where, how often, what it costs… (at least 80 characters)' },
        ]); commonTail(); break;
        case 2: setF([{ name: 'title', label: 'Project title', required: true, maxLength: 160, span: true, placeholder: 'e.g. Nitrate quick-test kit with a colour reader and SMS alerts' }]); commonTail(); break;
        case 3: setF([{ name: 'problem', label: 'The problem in your own words', type: 'textarea', required: true, requiredMsg: 'Describe the problem (at least 120 characters so reviewers can judge it).', minLength: 120, maxLength: 4000, counter: true, rows: 7, span: true }]); commonTail(); break;
        case 4: setF([{ name: 'solution', label: 'Proposed solution', type: 'textarea', required: true, minLength: 80, maxLength: 4000, counter: true, rows: 6, span: true, placeholder: 'What the solution does, for whom, and how it is used in the field.' }]); commonTail(); break;
        case 5: setF([{ name: 'innovation', label: 'What is the innovation?', type: 'textarea', required: true, minLength: 80, maxLength: 4000, counter: true, rows: 6, span: true, placeholder: 'The novelty: what is new here compared with what already exists.' }]); commonTail(); break;
        case 6: setF([{ name: 'technology', label: 'Technology used', type: 'tags', maxTags: 12, suggestions: TECH_SUG, span: true, hint: 'Press Enter after each component or method.' }]); commonTail(); break;
        case 7: setF([
          { name: 'prototype', label: 'Prototype / product information', type: 'textarea', rows: 5, span: true, placeholder: 'What exists today: a sketch, a bench unit, a pilot? How was it built?' },
          { name: 'prototypeStage', label: 'Prototype stage', type: 'select', required: true, options: STAGES.map((s) => ({ value: s, label: s })) },
          { name: 'bom', label: 'Bill of materials — one item per line: item | qty | unit cost (₹)', type: 'textarea', rows: 4, span: true, placeholder: 'Microcontroller board | 1 | 900\nColour sensor module | 1 | 650' },
          { name: 'images', label: 'Prototype photos', type: 'files', rule: 'image', maxFiles: 4, span: true },
        ]); commonTail(); break;
        case 8: {
          const combined = (st.documents || []).filter((d) => !d._existing).concat(st._docs || []);
          setF([{ name: 'documents', label: 'Documents and research papers', type: 'files', multiple: true, maxFiles: 8, span: true, hint: 'PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, MD, images, ZIP, MP4 and code files — up to 800 KB each, 8 files. Already-saved documents are kept.' }], Object.assign({}, st, { documents: combined }));
          commonTail();
          break;
        }
        case 9: setF([
          { name: 'results', label: 'Research and testing results', type: 'textarea', rows: 5, span: true, placeholder: 'What you measured, over what period, and what it means.' },
          { name: 'testMethod', label: 'Testing method', type: 'text', span: true, placeholder: 'e.g. 40 field samples compared against the block laboratory kit' },
          { name: 'independent', type: 'checkbox', label: 'An independent person or lab verified part of the testing', span: true },
          { name: 'metrics', label: 'Impact indicators — one per line: metric | value | unit | measured or estimated', type: 'textarea', rows: 4, span: true, placeholder: 'Water samples tested | 40 | samples | measured\nEstimated monthly saving | 900 | litres | estimated' },
        ]); commonTail(); break;
        case 10: {
          setF([{ name: '_aiRun', type: 'static', display: () => 'The assistant reviews the entries from steps 1–10 and lists strengths, gaps and risks.', label: 'AI project analysis', span: true }]);
          const run = () => { aiResult = AI.analyzeProject(wizardProject()); const ev = aiResult.evidence || {};
            aiHost.innerHTML = ''; aiHost.appendChild(PG.node(h`<div class="stack">${raw(aiResult.sections.map(([title, text]) => h`<div class="ai-sec"><b>${title}</b><p class="t2 small">${text}</p></div>`).join(''))}${PG.statGrid(Object.entries(ev).map(([k, v]) => ({ value: v ? 'Yes' : 'Gap', label: k, icon: v ? 'circle-check' : 'circle-x' })))}<div class="small muted">Mode: ${aiResult.mode} · analysis is advisory and stored with the project on submission.</div></div>`));
          };
          actions.append(PG.node(UI.btn({ label: aiResult ? 'Regenerate analysis' : 'Run AI analysis', icon: 'sparkles', onClick: run }).__raw), PG.node(UI.btn({ label: 'Continue', icon: 'arrow-right', onClick: () => { if (!F.validate()) return; step++; renderStep(); } }).__raw), PG.node(UI.btn({ label: 'Back', icon: 'arrow-left', variant: 'ghost', onClick: () => { step--; renderStep(); } }).__raw));
          break;
        }
        case 11: {
          setF([{ name: '_orgRun', type: 'static', display: () => 'Matches are computed from your problem, technology and category against organization profiles and their published work.', label: 'Organization matching', span: true }]);
          const run = () => { orgMatches = AI.matchOrganizations(wizardProject(), 6); aiHost.innerHTML = ''; aiHost.appendChild(PG.node(h`<div class="stack">${orgMatches.length ? raw(orgMatches.map((x) => h`<div class="list-row"><span class="pill pill-accent">${x.score}</span><div class="list-row-main"><b>${x.org.name}${x.org.verified ? ' · verified' : ''}</b><span class="small muted">${x.reasons.join(' · ')}</span></div>${x.org.listing === 'public-info' ? raw('<span class="small muted">via official website</span>') : raw(UI.btn({ label: 'Request appointment', size: 'sm', variant: 'soft', href: R.href('/appointments/new', { org: x.org.id, project: savedId || '' }) }).__raw)}</div>`).join('')) : raw('<p class="small muted">No match yet — fill in the problem and technology first.</p>')}</div>`));
          };
          actions.append(PG.node(UI.btn({ label: orgMatches ? 'Refresh matches' : 'Find matching organizations', icon: 'network', onClick: run }).__raw), PG.node(UI.btn({ label: 'Continue', icon: 'arrow-right', onClick: () => { if (!F.validate()) return; step++; renderStep(); } }).__raw), PG.node(UI.btn({ label: 'Back', icon: 'arrow-left', variant: 'ghost', onClick: () => { step--; renderStep(); } }).__raw));
          break;
        }
        case 12: setF([
          { name: 'visibility', label: 'Who can view this project?', type: 'radio', required: true, vertical: true, options: [{ value: 'public', label: 'Public — listed in Explore and search' }, { value: 'private', label: 'Private — only you, your collaborators and reviewers' }] },
          { name: 'collaboratorIds', label: 'Collaborators (project team)', type: 'search-list', options: () => S.filter('users', (u) => u.id !== user.id && u.status === 'active').map((u) => ({ value: u.id, label: `${u.name} · ${(u.roles || []).map((r) => A.ROLE_LABELS[r] || r).join('/')}` })), searchPlaceholder: 'Search members by name…', span: true, hint: 'Collaborators can open team documents and help edit the project.' },
        ]); commonTail(); break;
        case 13: {
          const rows = [['Category', PG.catName(st.category)], ['Problem', st.problemChoice === 'existing' ? (problemOf() ? problemOf().title : '—') : st.problemChoice === 'new' ? 'New statement (submitted to the Problem Center)' : 'None'], ['Title', st.title || '—'], ['Technology', (st.technology || []).join(', ') || '—'], ['Prototype stage', st.prototypeStage], ['Documents', `${(st.documents || []).length + (st._docs || []).length} file(s)`], ['Testing', st.results ? `${U.truncate(st.results, 90)}` : '—'], ['Visibility', st.visibility], ['Collaborators', (st.collaboratorIds || []).length ? st.collaboratorIds.map((id) => PG.userName(id)).join(', ') : 'None']];
          setF([{ name: 'consent', type: 'checkbox', required: true, requiredMsg: 'Confirm before submitting.', labelHtml: 'I confirm the information and files are mine to share, and I understand that submissions are reviewed before publication.', span: true }]);
          formHost.appendChild(PG.node(h`<dl class="kv">${raw(rows.map(([k, v]) => h`<dt>${k}</dt><dd>${v}</dd>`).join(''))}</dl>`));
          actions.append(
            PG.node(UI.btn({ label: 'Back', icon: 'arrow-left', variant: 'ghost', onClick: () => { step--; renderStep(); } }).__raw),
            PG.node(UI.btn({ label: 'Save as draft', icon: 'pencil', variant: 'soft', onClick: () => { const pr = saveProject({ draft: true }); IRL.toast.ok('Draft saved'); R.go('/projects/' + pr.id); } }).__raw),
            PG.node(UI.btn({ label: 'Submit for review (publish)', icon: 'send', onClick: () => { if (!F.validate()) return; const pr = saveProject({ draft: false }); IRL.toast.ok('Project submitted — a reviewer will take it up'); R.go('/projects/' + pr.id); } }).__raw),
          );
          break;
        }
      }
    };
    renderStep();
    return root;
  };

  R.add({ path: '/innovation-hub/new', access: 'user', perm: 'project.create', forbiddenHint: 'Project creation is open to innovators and mentors. Organization and sponsor accounts collaborate through appointments and sponsorship instead.', title: 'New project', skeleton: 3, render: ({ user }) => wizard(user, null) });
  R.add({ path: '/projects/:id/edit', access: 'user', title: 'Edit project', skeleton: 3, render: ({ user, params }) => { const pr = PG.project(params.id); if (!pr || pr.deletedAt || !isTeam(user, pr)) return PG.gone('Project not found', 'This project does not exist or you are not on its team.'); return wizard(user, pr); } });

  /* ================= Innovation Hub home ================= */
  R.add({
    path: '/innovation-hub', access: 'user', title: 'Innovation Hub', skeleton: 3,
    render: ({ user, query }) => {
      const cat = T.currentId(), t = T.get(cat);
      const view = ['mine', 'review', 'all'].includes(query.view) ? query.view : 'mine';
      const mine = PG.myProjects(user);
      const review = canReview(user) ? S.filter('projects', (p) => !p.deletedAt && ['Submitted', 'Under Review'].includes(p.status)) : [];
      const all = S.filter('projects', (p) => !p.deletedAt && (PG.isPublicProject(p) || isTeam(user, p)));
      const hero = T.hero(cat, { kicker: 'Innovation Hub', title: view === 'mine' ? 'My innovation projects' : view === 'review' ? 'Review queue' : 'Published innovations', subtitle: 'Document a problem, build the innovation, run the AI analysis and submit it for review — all in the 14-step wizard.', stats: [{ value: U.num(mine.length), label: 'My projects' }, { value: U.num(review.length), label: 'In review' }, { value: U.num(all.filter((p) => PG.isPublicProject(p)).length), label: 'Published' }] });
      hero.querySelector('.cat-hero-inner').appendChild(PG.node(h`<div class="row wrap">${UI.btn({ label: 'Start a new project (14 steps)', icon: 'circle-plus', variant: 'white', size: 'sm', href: '/innovation-hub/new' })}</div>`));
      const tabs = [['mine', 'My projects', mine.length], ['review', 'Review queue', review.length], ['all', 'All projects', all.length]].filter(([id]) => id !== 'review' || canReview(user)).map(([id, label, count]) => ({ id, label, count, href: R.href('/innovation-hub', { view: id === 'mine' ? null : id }) }));
      let rows, bar = null;
      if (view === 'review') {
        rows = review;
        const table = UI.table({ minWidth: 780, caption: 'Projects in review', empty: 'The review queue is empty.', columns: [
          { label: 'Project', render: (r) => h`<a href="${R.href('/projects/' + r.id)}"><b>${r.title}</b></a><div class="small muted">${r.id} · ${PG.userName(r.ownerId)} · ${PG.catName(r.category)}</div>` },
          { label: 'Status', render: (r) => UI.statusPill(r.status) },
          { label: 'Submitted', render: (r) => U.fmtDate(r.submittedAt) },
          { label: 'Docs', render: (r) => String(S.count('documents', (d) => d.projectId === r.id && !d.deletedAt)) },
          { label: '', render: (r) => raw(UI.btn({ label: 'Review', icon: 'list-checks', size: 'sm', variant: 'soft', onClick: () => reviewProjectModal(r, user, () => R.refresh({ keepScroll: true })) }).__raw) },
        ], rows });
        const rNode = PG.node(h`<div class="stack"><div data-hero-slot></div>${raw(UI.tabs(tabs, view))}${table}<p class="small muted">Reviewers can publish a project, keep it under review, or request revision. The innovator is notified and receives an email in the outbox.</p></div>`);
        rNode.querySelector('[data-hero-slot]').replaceWith(hero);
        PG.lazy(rNode);
        return rNode;
      }
      if (view === 'all') {
        const qw = U.words(query.q || '');
        rows = all.filter((p) => (!query.stage || p.stage === query.stage) && (!query.status || p.status === query.status) && (!query.state || (p.location || '').includes(query.state)) && (!query.tech || (p.technology || []).includes(query.tech)) && (!qw.length || (() => { const tw = U.words([p.title, p.problem, p.solution, (p.technology || []).join(' ')].join(' ')); return qw.every((w) => tw.some((x) => x.startsWith(w.slice(0, 4)))); })()));
        rows.sort((a, b) => (b.views || 0) - (a.views || 0));
        const stages = [...new Set(all.map((p) => p.stage).filter(Boolean))];
        const techs = [...new Set(all.flatMap((p) => p.technology || []))].sort();
        bar = PG.filters(query, [
          { key: 'stage', label: 'Stage', options: stages.map((s) => ({ value: s, label: s })) },
          { key: 'status', label: 'Status', options: PG.PROJECT_PUBLIC.map((s) => ({ value: s, label: s })) },
          { key: 'state', label: 'Location', options: PG.stateOptions(), more: true },
          { key: 'tech', label: 'Technology', options: techs.map((x) => ({ value: x, label: x })), more: true },
        ], { placeholder: 'Search published projects…' });
      } else {
        rows = mine.filter((p) => !query.status || p.status === query.status).sort((a, b) => (String(a.updatedAt) < String(b.updatedAt) ? 1 : -1));
      }
      const pg = PG.paged(rows, query, { size: 9 });
      const grid = pg.slice.length ? raw(h`<div class="cards cards-3">${raw(pg.slice.map((p) => PG.projectCard(p, user, { showSave: view !== 'mine' })).join(''))}</div>`) : raw(UI.empty('lightbulb', view === 'mine' ? 'No projects yet' : 'Nothing matches', view === 'mine' ? 'Start the 14-step wizard to document your first innovation.' : 'Try clearing a filter.', UI.btn({ label: view === 'mine' ? 'Start a new project' : 'Clear filter', href: view === 'mine' ? '/innovation-hub/new' : '/innovation-hub?view=all', variant: 'ghost' }).__raw));
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-tabs-slot></div>${view === 'all' ? raw('<div data-bar-slot></div>') : ''}${pg.total ? raw(h`<div class="small muted">Showing ${pg.from}–${pg.to} of ${U.num(pg.total)}</div>`) : ''}${grid}${PG.pager(pg)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-tabs-slot]').appendChild(PG.node(UI.tabs(tabs, view).__raw));
      if (view === 'all') root.querySelector('[data-bar-slot]').replaceWith(bar);
      if (view === 'mine') {
        root.appendChild(PG.node(h`<div class="dash-grid">${raw([
          UI.card({ title: 'Lifecycle', icon: 'git-branch', body: UI.stepper(PG.PROJECT_FLOW, Math.max(0, PG.PROJECT_FLOW.indexOf('Published'))).__raw + '<p class="small muted" style="margin:.5rem 0 0">Draft → Submitted → Under Review → Published → … → Completed. Reviewers publish; sponsors and teams advance the build stages.</p>' }),
          UI.card({ title: 'Next steps', icon: 'milestone', body: h`<div class="list">${UI.listRow({ icon: 'file-text', title: 'Submit a problem statement', sub: 'Document a real problem in the Problem Center', href: '/problem-center/submit' })}${UI.listRow({ icon: 'calendar-days', title: 'Request an appointment', sub: 'Present a published project to an organization', href: '/appointments/new' })}${UI.listRow({ icon: 'hand-coins', title: 'Apply for sponsorship', sub: 'Nine types of support from verified sponsors', href: '/sponsorship' })}</div>` }),
        ].map(PG.str).join(''))}</div>`));
      }
      PG.bindPager(root); PG.lazy(root); PG.refocus(root);
      return root;
    },
  });

  /* ================= project detail page ================= */
  const summaryFor = (pr) => `${pr.title}\n\nProblem\n${pr.problem}\n\nSolution\n${pr.solution}\n\nInnovation\n${pr.innovation}\n\nTechnology: ${(pr.technology || []).join(', ')}\nStage: ${pr.stage}\nStatus: ${pr.status}\nInnovator: ${PG.userName(pr.ownerId)} (${pr.id})\n\nIRL – Innovative Research Lab (static demo build)`;

  R.add({
    path: '/projects/:id', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Project', skeleton: 4,
    render: ({ user, params }) => {
      const pr = PG.project(params.id);
      const can = pr && !pr.deletedAt && (PG.isPublicProject(pr) || AI.canSeeProject(pr, user));
      if (!can) return PG.gone('This project is not available', user ? 'It may be private, or it is still a draft or under review.' : 'Sign in to open it — drafts and projects under review are visible only to their team and reviewers.', { actions: raw(user ? UI.btn({ label: 'Explore published projects', href: '/explore' }) : UI.btn({ label: 'Sign in', href: R.href('/login', { next: '/projects/' + params.id }) })) });
      PG.trackView('projects', pr, 'project.view');
      const owner = ownerOf(pr.ownerId);
      const isMod = PG.isModerator(user), team = isTeam(user, pr);
      const nextStatuses = user ? allowedNext(pr, user) : [];
      const docs = S.filter('documents', (d) => d.projectId === pr.id && !d.deletedAt && (user ? PG.docCanSee(d, user) : false));
      const metrics = S.filter('impact_metrics', (m) => m.projectId === pr.id);
      const analysis = S.filter('project_analysis', (a) => a.projectId === pr.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] || null;
      const problem = pr.problemId ? PG.problem(pr.problemId) : null;
      const comments = S.filter('project_comments', (c) => c.projectId === pr.id).sort((a, b) => (a.at < b.at ? 1 : -1));
      const appts = S.filter('appointments', (a) => a.projectId === pr.id && (user ? a.userId === user.id || A.can('appointment.review') : false));
      const apps = S.filter('sponsorship_applications', (a) => a.projectId === pr.id && (user ? a.userId === user.id || A.can('sponsorship.evaluate') : false));
      const orgMatches = AI.matchOrganizations(pr, 4);
      const hero = T.hero(pr.category || 'other', {
        kicker: 'Innovation project',
        title: pr.title,
        subtitle: U.truncate(pr.problem || pr.solution, 240),
        crumbs: `Innovation Hub / ${pr.id}`,
        actions: [
          UI.btn({ label: 'Share', icon: 'share-2', variant: 'glass', size: 'sm', onClick: () => UI.copy(location.href, 'Link copied') }),
          user ? UI.btn({ label: 'Download summary', icon: 'download', variant: 'glass', size: 'sm', onClick: () => U.download(`${pr.id}-summary.txt`, summaryFor(pr), 'text/plain;charset=utf-8') }) : '',
        ].filter(Boolean).map((b) => b.__raw).join(''),
        stats: [{ value: pr.status, label: 'Status' }, { value: pr.stage || 'Idea', label: 'Stage' }, { value: U.num(pr.views || 0), label: 'Views' }, { value: U.num(pr.saves || 0), label: 'Saves' }],
      });
      const bom = (pr.billOfMaterials || []);
      const images = docs.filter((d) => /^data:image\//.test(d.data || ''));
      const main = [
        UI.card({ title: 'Overview', icon: 'file-text', body: h`<div class="stack"><div><b class="small">Proposed solution</b><p class="t2 pre-line">${pr.solution || '—'}</p></div><div><b class="small">Innovation details</b><p class="t2 pre-line">${pr.innovation || '—'}</p></div><div><b class="small">Technology</b>${(pr.technology || []).length ? raw(h`<div class="chip-row">${raw(pr.technology.map((x) => `<span class="chip chip-static" style="--cat-accent:var(--accent)">${U.esc(x)}</span>`).join(''))}</div>`) : raw('<p class="muted small">—</p>')}</div></div>` }),
        UI.card({ title: 'Problem statement', icon: 'circle-alert', body: h`<p class="t2 pre-line">${pr.problem || '—'}</p>${problem ? raw(h`<a class="small" href="${R.href('/problems/' + problem.id)}">${ic('link', 14)} Linked problem: ${problem.title} (${problem.id})</a>`) : ''}` }),
        UI.card({ title: 'Prototype', icon: 'wrench', body: h`<div class="stack"><div class="row">${UI.statusPill(pr.prototypeStage || 'Prototype', 'Stage: ' + (pr.prototypeStage || 'Prototype'))}</div><p class="t2 pre-line">${pr.prototype || 'No prototype information yet.'}</p>${bom.length ? raw(UI.table({ minWidth: 420, caption: 'Bill of materials', columns: [{ label: 'Item', key: 'item' }, { label: 'Qty', key: 'qty', num: true }, { label: 'Unit cost', render: (r) => PG.inr(r.cost), num: true }, { label: 'Line total', render: (r) => PG.inr(r.cost * r.qty), num: true }], rows: bom.map((b) => ({ ...b, qty: b.qty })) })) : ''}${images.length ? raw(h`<div class="img-grid">${raw(images.map((d) => h`<button type="button" class="img-thumb" aria-label="View ${d.name}" data-act="${UI.act(() => PG.previewItem(d, 'Prototype photo'))}"><img src="${d.data}" alt="${d.name}" loading="lazy"></button>`).join(''))}</div>`) : ''}</div>` }),
        UI.card({ title: 'Research and testing results', icon: 'flask-conical', body: h`<div class="stack"><p class="t2 pre-line">${pr.results || 'No results recorded yet.'}</p><p class="small muted">Method: ${(pr.testing || {}).method || '—'}${(pr.testing || {}).independent ? ' · independently verified' : ''}</p></div>` }),
        UI.card({ title: 'AI analysis', icon: 'sparkles', sub: analysis ? `Generated ${U.fromNow(analysis.createdAt)} · ${analysis.mode}` : 'Advisory only — generated from the entries on this page.', actions: team ? UI.btn({ label: 'Re-run analysis', icon: 'sparkles', size: 'sm', variant: 'ghost', onClick: () => { const r = AI.analyzeProject(pr); S.insert('project_analysis', { __prefix: 'PAZ', projectId: pr.id, sections: r.sections, evidence: r.evidence, basis: r.basis, mode: r.mode }); IRL.toast.ok('Analysis refreshed'); R.refresh({ keepScroll: true }); } }).__raw : '', body: analysis ? h`<div class="stack">${raw((analysis.sections || []).map(([title, text]) => h`<div class="ai-sec"><b>${title}</b><p class="t2 small">${text}</p></div>`).join(''))}</div>` : h`<p class="small muted">No stored analysis yet.${team ? ' Use “Re-run analysis”.' : ''}</p>` }),
        UI.card({ title: 'Impact', icon: 'leaf', body: h`<div class="stack">${metrics.length ? raw(UI.table({ minWidth: 460, caption: 'Impact indicators', columns: [{ label: 'Indicator', key: 'metric' }, { label: 'Value', render: (r) => `${U.num(r.value)} ${r.unit || ''}` }, { label: 'Basis', render: (r) => UI.statusPill(r.basis) }, { label: 'Source', key: 'source' }], rows: metrics })) : raw('<p class="small muted">No indicators recorded yet — owners add them in the wizard (step 10) or from the project page.</p>')}${pr.impact && (pr.impact.environmental || pr.impact.social || pr.impact.economic) ? raw(h`<dl class="kv"><dt>Environmental impact</dt><dd>${pr.impact.environmental || '—'}</dd><dt>Social impact</dt><dd>${pr.impact.social || '—'}</dd><dt>Economic impact</dt><dd>${pr.impact.economic || '—'}</dd></dl>`) : ''}</div>` }),
        UI.card({ title: 'Documents', icon: 'folder', sub: 'Access levels decide who can open each file. Public visitors see only Public documents — none of these files are downloadable without signing in.', body: user ? PG.docList(docs, user, { emptyText: 'No documents are visible to you on this project.' }) : h`<p class="small muted">Sign in to open project documents (subject to their access level: Private, Project Team, Selected Organization, Authorized Evaluators or Public).</p>` }),
        problem ? UI.card({ title: 'Related problem', icon: 'link', body: h`<a class="list-row" href="${R.href('/problems/' + problem.id)}">${ic('circle-alert', 18)}<div class="list-row-main"><b>${problem.title}</b><span class="small muted">${problem.id} · ${problem.location} · ${problem.severity}</span></div>${ic('arrow-right', 16)}</a>` }) : '',
        UI.card({ title: 'Related organizations', icon: 'network', sub: 'Suggested by the assistant from the problem, technology and category. Public listings link to official websites only.', body: h`<div class="list">${raw(orgMatches.length ? orgMatches.map((x) => h`<a class="list-row" href="${R.href('/organizations/' + x.org.id)}"><span class="pill pill-accent">${x.score}</span><div class="list-row-main"><b>${x.org.name}</b><span class="small muted">${x.reasons.join(' · ')}</span></div>${ic('arrow-right', 16)}</a>`).join('') : '<p class="small muted">No suggestions yet.</p>')}</div>` }),
        user ? UI.card({ title: 'Appointments for this project', icon: 'calendar-days', body: h`<div class="stack">${appts.length ? raw(h`<div class="list">${raw(appts.map((a) => UI.listRow({ icon: 'calendar-days', title: a.projectName || a.id, sub: `${PG.org(a.targetOrganizationId) ? PG.org(a.targetOrganizationId).name : '—'} · ${a.status}`, href: '/appointments/' + a.id })).join(''))}</div>`) : raw('<p class="small muted">No appointment requests yet.</p>')}${raw(UI.btn({ label: 'Request an appointment', icon: 'calendar-days', href: R.href('/appointments/new', { project: pr.id }) }))}</div>` }) : '',
        user ? UI.card({ title: 'Sponsorship for this project', icon: 'hand-coins', body: h`<div class="stack">${apps.length ? raw(h`<div class="list">${raw(apps.map((a) => { const sp = S.get('sponsorships', a.sponsorshipId) || {}; return UI.listRow({ icon: 'hand-coins', title: sp.title || a.sponsorshipId, sub: `${a.status} · requested ${a.amountRequested !== null && a.amountRequested !== undefined ? PG.inr(a.amountRequested) : 'in-kind'}`, href: '/sponsorship/applications/' + a.id }); }).join(''))}</div>`) : raw('<p class="small muted">No sponsorship applications yet.</p>')}${raw(UI.btn({ label: 'Browse sponsorship opportunities', icon: 'hand-coins', href: R.href('/sponsorship', { project: pr.id }) }))}</div>` }) : '',
        UI.card({ title: 'Comments', icon: 'message-square', sub: 'Reviewers, mentors and members discuss the project here. Comments are visible on the project page.', body: h`<div class="stack">${comments.length ? raw(h`<div class="list">${raw(comments.map((c) => h`<div class="comment">${UI.avatar(PG.userName(c.userId), 'xs')}${raw(`<div><b class="small">${U.esc(PG.userName(c.userId))}</b> <span class="small muted">${U.esc(c.role || 'member')} · ${U.esc(U.fromNow(c.at))}</span><p class="t2 small" style="margin:.2rem 0 0">${U.esc(c.body)}</p></div>`)}</div>`).join(''))}</div>`) : raw('<p class="small muted">No comments yet.</p>')}${user ? '' : raw('<p class="small muted">Sign in to join the discussion.</p>')}</div>` }),
        UI.card({ title: 'Project history and versions', icon: 'git-branch', body: h`<div class="stack">${raw(UI.timeline((pr.history || []).map((e) => ({ at: e.at, title: e.note || `${e.from || '—'} → ${e.to || e.action}`, by: PG.userName(e.by), text: e.note && e.to ? `${e.from || '—'} → ${e.to}` : '' }))))}${S.filter('project_versions', (v) => v.projectId === pr.id).length ? raw(UI.table({ minWidth: 380, caption: 'Version history', columns: [{ label: 'Version', render: (r) => 'v' + r.version }, { label: 'Status', render: (r) => UI.statusPill(r.status) }, { label: 'Note', key: 'note' }, { label: 'By', render: (r) => PG.userName(r.changedBy) }, { label: 'When', render: (r) => U.fmtDate(r.at) }], rows: S.filter('project_versions', (v) => v.projectId === pr.id).sort((a, b) => (a.at < b.at ? 1 : -1)) })) : ''}</div>` }),
      ].filter(Boolean);
      const aside = [
        UI.card({ title: 'At a glance', icon: 'list-checks', body: UI.kv([['Project ID', raw(h`<b>${pr.id}</b>`)], ['Innovator', PG.userName(pr.ownerId)], ['Location', pr.location || '—'], ['Category', PG.catName(pr.category)], ['Visibility', pr.visibility], ['Version', 'v' + (pr.version || 1)], ['Collaborators', (pr.collaborators || []).length ? (pr.collaborators || []).map((c) => PG.userName(c.userId)).join(', ') : 'None'], ['Created', U.fmtDate(pr.createdAt)], ['Updated', U.fmtDate(pr.updatedAt || pr.createdAt)]]) }),
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          user ? PG.saveButton(user, pr.id).__raw : '',
          user ? UI.btn({ label: (pr.likes || []).includes(user.id) ? 'Liked' : 'Like', icon: 'heart', variant: 'ghost', block: true, onClick: () => { PG.toggleLike('projects', pr, user.id); R.refresh({ keepScroll: true }); } }).__raw : '',
          user && team ? UI.btn({ label: 'Edit project (wizard)', icon: 'pencil', variant: 'soft', block: true, href: '/projects/' + pr.id + '/edit' }).__raw : '',
          nextStatuses.length ? UI.btn({ label: `Update status (${pr.status} → …)`, icon: 'git-branch', block: true, onClick: () => statusModal(pr, user, () => R.refresh({ keepScroll: true })) }).__raw : '',
          user ? UI.btn({ label: 'Add a comment', icon: 'message-square', variant: 'ghost', block: true, onClick: () => {
            const F2 = UI.form([{ name: 'body', label: 'Comment', type: 'textarea', required: true, requiredMsg: 'Write a comment first.', minLength: 5, rows: 3, span: true }], { cols: 1 });
            const mm = UI.modal({ title: 'Add a comment', body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => mm.close() }).__raw + UI.btn({ label: 'Post comment', icon: 'send', onClick: () => F2.submit() }).__raw });
            mm.body.appendChild(F2.el);
            F2.onSubmit((vals) => { S.insert('project_comments', { __prefix: 'PCM', projectId: pr.id, userId: user.id, body: vals.body, role: isMod ? 'reviewer' : (user.roles.includes('mentor') ? 'mentor' : 'member'), at: U.nowISO() }); IRL.activity.record('comment.project', pr.id); mm.close(); IRL.toast.ok('Comment posted'); R.refresh({ keepScroll: true }); });
          } }).__raw : '',
          PG.flagBtn(user, 'project', pr.id, 'this project').__raw,
        ].filter(Boolean).join(''))}</div>` }),
        isMod ? UI.card({ title: 'Reviewer actions', icon: 'shield-check', body: raw(UI.btn({ label: 'Review this project', icon: 'list-checks', block: true, onClick: () => reviewProjectModal(pr, user, () => R.refresh({ keepScroll: true })) })) }) : '',
        UI.card({ title: 'Lifecycle', icon: 'git-branch', body: h`<div class="stack">${raw(UI.stepper(PG.PROJECT_FLOW, Math.max(0, PG.PROJECT_FLOW.indexOf(pr.status))))}<p class="small muted">Each change is recorded in the project history with the person who made it.</p></div>` }),
      ].filter(Boolean);
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div class="split"><div class="stack">${raw(main.map(PG.str).join(''))}</div><aside class="stack aside">${raw(aside.map(PG.str).join(''))}</aside></div></div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      PG.lazy(root);
      return root;
    },
  });

  /* ================= Explore innovations (public) ================= */
  R.add({
    path: '/explore', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Explore innovations', skeleton: 3,
    render: ({ user, query }) => {
      const cat = T.currentId(), t = T.get(cat);
      const all = S.filter('projects', PG.isPublicProject);
      const counts = {}; all.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
      const qw = U.words(query.q || '');
      const rows = all.filter((p) => (!query.cat || p.category === query.cat) && (!query.stage || p.stage === query.stage) && (!query.state || (p.location || '').includes(query.state)) && (!query.tech || (p.technology || []).includes(query.tech)) && (!qw.length || (() => { const tw = U.words([p.title, p.problem, p.solution, (p.technology || []).join(' ')].join(' ')); return qw.every((w) => tw.some((x) => x.startsWith(w.slice(0, 4)))); })()));
      rows.sort({ newest: (a, b) => (String(a.createdAt) < String(b.createdAt) ? 1 : -1), views: (a, b) => (b.views || 0) - (a.views || 0), saves: (a, b) => (b.saves || 0) - (a.saves || 0) }[query.sort] || ((a, b) => 0));
      const pg = PG.paged(rows, query, { size: 9 });
      const hero = T.hero(cat, { kicker: 'Explore innovations', title: query.cat ? `${t.name} innovations` : 'Explore innovations', subtitle: 'Published projects with their problem, solution, prototype, results and impact — open one to see the full profile.', stats: [{ value: U.num(all.length), label: 'Projects' }, { value: U.num(new Set(all.map((p) => p.category)).size), label: 'Categories' }, { value: U.num(all.filter((p) => ['Deployed', 'Completed'].includes(p.status)).length), label: 'Deployed or completed' }] });
      const strip = PG.node(h`<div class="cat-strip" role="group" aria-label="Category — switches the wallpaper and filters the gallery"></div>`);
      const pick = (id) => R.setQuery({ cat: query.cat === id ? null : id, page: null }, { replace: true });
      strip.append(T.tile('default', { count: all.length, selected: !query.cat, onSelect: () => pick(null) }));
      T.categories().forEach((c) => strip.append(T.tile(c.id, { count: counts[c.id] || 0, selected: query.cat === c.id, onSelect: () => pick(c.id) })));
      const stages = [...new Set(all.map((p) => p.stage).filter(Boolean))];
      const techs = [...new Set(all.flatMap((p) => p.technology || []))].sort();
      const bar = PG.filters(query, [
        { key: 'stage', label: 'Stage', options: stages.map((s) => ({ value: s, label: s })) },
        { key: 'state', label: 'Location (state)', options: PG.stateOptions(), more: true },
        { key: 'tech', label: 'Technology', options: techs.map((x) => ({ value: x, label: x })), more: true },
      ], { placeholder: 'Search innovations…', actions: h`<label class="sort-box"><span class="sr-only">Sort</span><select id="ex-sort"><option value="newest"${(query.sort || 'newest') === 'newest' ? raw(' selected') : ''}>Sort: newest</option><option value="views"${query.sort === 'views' ? raw(' selected') : ''}>Sort: most viewed</option><option value="saves"${query.sort === 'saves' ? raw(' selected') : ''}>Sort: most saved</option></select></label>` });
      bar.querySelector('#ex-sort').addEventListener('change', (e) => R.setQuery({ sort: e.target.value === 'newest' ? null : e.target.value, page: null }, { replace: true }));
      const grid = pg.slice.length ? raw(h`<div class="cards cards-3">${raw(pg.slice.map((p) => PG.projectCard(p, user)).join(''))}</div>`) : raw(UI.empty('search-x', 'No innovations match', 'Try another category or clear the filters.', UI.btn({ label: 'Clear filters', variant: 'ghost', onClick: () => R.setQuery({ stage: null, state: null, tech: null, q: null, page: null }, { replace: true }) }).__raw));
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-strip-slot></div><div data-bar-slot></div>${pg.total ? raw(h`<div class="small muted">Showing ${pg.from}–${pg.to} of ${U.num(pg.total)} projects</div>`) : ''}${grid}${PG.pager(pg)}${user ? '' : raw(h`<div class="callout callout-info">${ic('info', 16)}<div>Sign in to save projects, request appointments and apply for sponsorship.</div></div>`)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-strip-slot]').replaceWith(strip);
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.bindPager(root); PG.lazy(root); PG.refocus(root);
      return root;
    },
  });
})();
