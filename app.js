/* ==========================================================================
   calexlee.com — Unified 3-Mode Portfolio Application
   Canonical data source: ./data/profile.json
   Modes: Parse Tree (#parse, 1) · Orchestration (#orchestration, 2) · Editorial (#editorial, 3)
   ========================================================================== */

(function () {
  'use strict';

  const VIEWS = ['parse', 'orchestration', 'editorial'];
  const PARSE_STAGES = [
    { id: 'lex', num: '01', label: 'LEX', desc: 'Tokenize career highlights into a symbol stream. Click any token to jump to its AST node.' },
    { id: 'parse', num: '02', label: 'PARSE', desc: 'Assemble tokens into a hierarchical AST rooted at Program(calexlee), nesting Snowflake’s 5 workstreams.' },
    { id: 'analyze', num: '03', label: 'ANALYZE', desc: 'Resolve cross-cutting domain types and dashed semantic edges linking compiler, systems, and AI work.' },
    { id: 'emit', num: '04', label: 'EMIT', desc: 'Emit contact channels and calexlee_resume.pdf from the verified tree.' }
  ];
  const ORCH_STAGES = [
    { id: 0, code: '00', label: 'INGRESS', desc: 'Profile & focus entering the runtime graph.' },
    { id: 1, code: '01', label: 'ACTIVE RUNTIME', desc: 'Snowflake (5 active workstreams) executing in parallel with UT Austin M.S. in AI.' },
    { id: 2, code: '02', label: 'PRIOR EXECUTION', desc: 'Completed production and internship runtimes at Meta, Facebook, and Microsoft.' },
    { id: 3, code: '03', label: 'FOUNDATION', desc: 'Undergraduate CS grounding at Cornell University.' },
    { id: 4, code: '04', label: 'DISPATCH', desc: 'Output channels: email, LinkedIn, GitHub, and calexlee_resume.pdf.' }
  ];
  const DOMAIN_FILTERS = ['All', 'Compilers', 'Systems', 'AI / ML'];
  const MOBILE_BP = 960;

  const state = {
    profile: null,
    nodesById: {},
    parseOrder: [],
    orchOrder: [],
    view: 'editorial',
    parseStage: 'parse',
    orchSubView: 'dag',
    orchFilter: 'All',
    orchTraceStage: null,
    orchTracing: false,
    traceTimer: null,
    selectedParseId: 'ws-interactive-bench',
    selectedOrchId: 'ws-interactive-bench',
    astExpanded: {
      'root-program': true,
      'block-exp': true,
      'block-edu': true,
      'exp-snowflake': true
    },
    timelineSnowflakeOpen: true,
    editorialExpanded: {
      'exp-snowflake': true,
      'exp-meta': false,
      'exp-facebook': false,
      'exp-microsoft': false
    },
    sheetOpen: false,
    modalOpen: false,
    lastFocusedEl: null,
    toastTimer: null,
    copyTimer: null
  };

  const els = {};

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isMobile() {
    return window.innerWidth < MOBILE_BP;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function cacheElements() {
    els.brandWordmark = document.getElementById('brandWordmark');
    els.themeToggleBtn = document.getElementById('themeToggleBtn');
    els.parseCanvasCol = document.getElementById('parseCanvasCol');
    els.parseInspector = document.getElementById('parseInspector');
    els.orchCanvasCol = document.getElementById('orchCanvasCol');
    els.orchInspector = document.getElementById('orchInspector');
    els.editorialRoot = document.getElementById('editorialRoot');
    els.sheetBackdrop = document.getElementById('sheetBackdrop');
    els.resumeModal = document.getElementById('resumeModal');
    els.resumeSheet = document.getElementById('resumeSheet');
    els.resumePrintBtn = document.getElementById('resumePrintBtn');
    els.resumeCloseBtn = document.getElementById('resumeCloseBtn');
    els.resumeOpenPdfLink = document.getElementById('resumeOpenPdfLink');
    els.resumeDownloadPdfLink = document.getElementById('resumeDownloadPdfLink');
    els.resumeModalTitle = document.getElementById('resumeModalTitle');
    els.toast = document.getElementById('toast');
    els.footerCopyright = document.getElementById('footerCopyright');
    els.viewPanels = {
      parse: document.getElementById('view-parse'),
      orchestration: document.getElementById('view-orchestration'),
      editorial: document.getElementById('view-editorial')
    };
  }

  /* ------------------------------------------------------------------------
     Canonical Node Index Builder
     ------------------------------------------------------------------------ */
  function buildNodeIndex(profile) {
    const map = {};
    const sf = profile.experience[0];
    const priorRoles = profile.experience.slice(1);
    const ut = profile.education[0];
    const cornell = profile.education[1];

    map['root-program'] = {
      id: 'root-program',
      kind: 'Program',
      symbol: 'calexlee',
      path: 'Program(calexlee)',
      title: profile.identity.fullName,
      subtitle: `${profile.identity.role} · ${profile.identity.specialization}`,
      period: '2018 – Expected 2027',
      location: profile.identity.location,
      typeAnnotation: ': Profile<Systems, AI>',
      domains: ['Compilers', 'Systems', 'AI / ML'],
      summary: profile.identity.tagline,
      bullets: profile.atAGlance.map(g => `${g.label}: ${g.value}`),
      children: ['block-exp', 'block-edu', 'emit-contact']
    };

    map['block-exp'] = {
      id: 'block-exp',
      kind: 'ExperienceBlock',
      symbol: 'WorkExperience',
      path: 'Program.Experience[]',
      title: 'Work Experience',
      subtitle: `${profile.experience.length} Roles · ${sf.workstreams.length} Active Workstreams`,
      period: 'Summer 2021 – Current',
      location: 'Menlo Park · Seattle',
      typeAnnotation: ': Sequence<RoleStmt>',
      domains: ['Compilers', 'Systems', 'AI / ML'],
      summary: 'Career progression spanning Azure forecasting, Reality Labs computer vision, Meta AI privacy infrastructure, and Snowflake SQL compilers and agentic database systems.',
      children: profile.experience.map(r => r.id)
    };

    map['block-edu'] = {
      id: 'block-edu',
      kind: 'EducationBlock',
      symbol: 'Education',
      path: 'Program.Education[]',
      title: 'Education',
      subtitle: 'Graduate AI & Undergraduate CS',
      period: 'August 2018 – Expected 2027',
      location: 'Austin, TX · Ithaca, NY',
      typeAnnotation: ': Sequence<DegreeStmt>',
      domains: ['Compilers', 'Systems', 'AI / ML'],
      summary: 'Academic foundation in computer science at Cornell paired with ongoing graduate study in artificial intelligence at UT Austin.',
      children: profile.education.map(e => e.id)
    };

    map['ingress-profile'] = {
      id: 'ingress-profile',
      kind: 'IngressNode',
      symbol: 'calexlee',
      path: 'DAG.00_INGRESS(calexlee)',
      title: profile.identity.fullName,
      subtitle: profile.identity.role,
      period: 'Current',
      location: profile.identity.location,
      typeAnnotation: ': Profile<SWE>',
      domains: ['Compilers', 'Systems', 'AI / ML'],
      summary: profile.identity.tagline,
      bullets: profile.atAGlance.map(g => `${g.label}: ${g.value}`),
      isIngress: true
    };

    profile.experience.forEach((role, rIdx) => {
      map[role.id] = {
        id: role.id,
        kind: role.astKind,
        symbol: role.astSymbol,
        path: `Program.Experience[${rIdx}].${role.astSymbol}`,
        title: role.company,
        subtitle: role.title,
        period: role.period,
        location: role.location,
        typeAnnotation: role.typeAnnotation,
        domains: role.domains,
        summary: role.summary,
        bullets: role.bullets || null,
        metrics: role.metrics || null,
        children: role.workstreams ? role.workstreams.map(w => w.id) : null
      };

      if (role.workstreams) {
        role.workstreams.forEach((ws, wIdx) => {
          map[ws.id] = {
            id: ws.id,
            kind: ws.astKind,
            symbol: ws.astSymbol,
            path: `Program.Experience[${rIdx}].workstreams[${wIdx}]`,
            title: ws.title,
            subtitle: `${role.company} · Workstream ${ws.index}`,
            period: ws.period,
            location: ws.location,
            typeAnnotation: ws.typeAnnotation,
            domains: ws.domains,
            summary: ws.summary,
            bullets: ws.bullets,
            metrics: ws.metrics
          };
        });
      }
    });

    profile.education.forEach((edu, eIdx) => {
      map[edu.id] = {
        id: edu.id,
        kind: edu.astKind,
        symbol: edu.astSymbol,
        path: `Program.Education[${eIdx}].${edu.astSymbol}`,
        title: edu.school,
        subtitle: edu.fullDegree,
        period: edu.period,
        location: edu.location,
        typeAnnotation: edu.typeAnnotation,
        domains: edu.domains,
        summary: edu.summary
      };
    });

    map['emit-contact'] = {
      id: 'emit-contact',
      kind: 'EmitStmt',
      symbol: 'ContactAndResume',
      path: 'Program.Emit(Contact, Resume)',
      title: 'Contact & Resume',
      subtitle: 'Resume & direct channels',
      period: 'Updated 2026',
      location: profile.identity.location,
      typeAnnotation: ': Output<PDF, Channels>',
      domains: ['Compilers', 'Systems', 'AI / ML'],
      summary: 'Direct links to connect, copy email, inspect the printable resume quick-view, or download calexlee_resume.pdf.',
      isEmit: true
    };

    state.nodesById = map;
    state.parseOrder = [
      'root-program',
      'block-exp',
      sf.id,
      ...sf.workstreams.map(w => w.id),
      ...priorRoles.map(r => r.id),
      'block-edu',
      ut.id,
      cornell.id,
      'emit-contact'
    ];
    state.orchOrder = [
      'ingress-profile',
      sf.id,
      ...sf.workstreams.map(w => w.id),
      ut.id,
      ...priorRoles.map(r => r.id),
      cornell.id,
      'emit-contact'
    ];
  }

  /* ------------------------------------------------------------------------
     Theme, Toast & Clipboard
     ------------------------------------------------------------------------ */
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('calexlee-theme', next);
    } catch (e) {}
    const label = next === 'dark' ? 'Switched to dark mode' : 'Switched to light mode';
    showToast(label);
    scheduleEdgeRedraw();
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2400);
  }

  function getEmail() {
    const c = state.profile && state.profile.contact;
    if (!c || !Array.isArray(c.emailParts) || c.emailParts.length < 3) return '';
    return c.emailParts[0] + String.fromCharCode(64) + c.emailParts.slice(1).join('.');
  }

  function openMailClient() {
    const email = getEmail();
    if (!email) return;
    window.location.href = ['mail', 'to:'].join('') + email;
  }

  function copyEmail(triggerEl) {
    const email = getEmail();
    if (!email) return;
    const onCopied = () => {
      document.querySelectorAll('#headerEmailBtn').forEach(btn => {
        btn.classList.add('is-copied');
        btn.setAttribute('data-tooltip', 'Copied!');
      });
      clearTimeout(state.copyTimer);
      state.copyTimer = setTimeout(() => {
        document.querySelectorAll('#headerEmailBtn').forEach(btn => {
          btn.classList.remove('is-copied');
          btn.setAttribute('data-tooltip', 'Copy email');
        });
      }, 2000);
      showToast(`Copied ${email}`);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(onCopied).catch(() => fallbackCopy(email, onCopied));
    } else {
      fallbackCopy(email, onCopied);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch (e) {
      showToast(text);
    }
    document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------------
     View Switching & Hash Sync
     ------------------------------------------------------------------------ */
  function readHashView() {
    const raw = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    if (VIEWS.includes(raw)) return raw;
    return 'editorial';
  }

  function setView(view, updateHash = true) {
    if (!VIEWS.includes(view)) return;
    stopTrace();
    state.view = view;
    closeSheet();

    VIEWS.forEach(v => {
      const panel = els.viewPanels[v];
      if (panel) panel.classList.toggle('is-active', v === view);
    });

    document.querySelectorAll('.view-tab[data-view]').forEach(tab => {
      const active = tab.getAttribute('data-view') === view;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (updateHash && window.location.hash !== `#${view}`) {
      history.replaceState(null, '', `#${view}`);
    }

    scheduleEdgeRedraw();
  }

  /* ------------------------------------------------------------------------
     Mobile Bottom Sheet Control
     ------------------------------------------------------------------------ */
  function syncInspectorA11y() {
    const mobile = isMobile();
    const activeIns = state.view === 'parse' ? els.parseInspector : els.orchInspector;
    [els.parseInspector, els.orchInspector].forEach(ins => {
      if (!ins) return;
      const shouldHide = mobile && !(state.sheetOpen && ins === activeIns);
      if (shouldHide) {
        ins.setAttribute('aria-hidden', 'true');
        ins.setAttribute('inert', '');
      } else {
        ins.removeAttribute('aria-hidden');
        ins.removeAttribute('inert');
      }
    });
  }

  function openSheetIfMobile() {
    if (!isMobile()) return;
    const inspector = state.view === 'parse' ? els.parseInspector : els.orchInspector;
    if (!inspector) return;
    state.sheetOpen = true;
    inspector.classList.add('is-sheet-open');
    els.sheetBackdrop.classList.add('is-open');
    els.sheetBackdrop.setAttribute('aria-hidden', 'false');
    syncInspectorA11y();
  }

  function closeSheet() {
    state.sheetOpen = false;
    els.parseInspector.classList.remove('is-sheet-open');
    els.orchInspector.classList.remove('is-sheet-open');
    els.sheetBackdrop.classList.remove('is-open');
    els.sheetBackdrop.setAttribute('aria-hidden', 'true');
    syncInspectorA11y();
  }

  /* ------------------------------------------------------------------------
     Node Inspector Renderer (Shared between Parse Tree & Orchestration)
     ------------------------------------------------------------------------ */
  function renderInspector(mode) {
    const container = mode === 'parse' ? els.parseInspector : els.orchInspector;
    const order = mode === 'parse' ? state.parseOrder : state.orchOrder;
    const currentId = mode === 'parse' ? state.selectedParseId : state.selectedOrchId;
    const node = state.nodesById[currentId] || state.nodesById[order[0]];
    const idx = Math.max(0, order.indexOf(node.id));
    const contact = state.profile.contact;

    let extraHtml = '';

    if (node.domains && node.domains.length) {
      extraHtml += `
        <div>
          <div class="inspector-section-label">Domains & Type</div>
          <div class="tag-row">
            ${node.domains.map(d => `<span class="tag is-accent">${escapeHtml(d)}</span>`).join('')}
            ${node.typeAnnotation ? `<span class="tag">${escapeHtml(node.typeAnnotation)}</span>` : ''}
          </div>
        </div>
      `;
    }

    if (node.metrics && node.metrics.length) {
      extraHtml += `
        <div>
          <div class="inspector-section-label">Highlights</div>
          <div class="tag-row">
            ${node.metrics.map(m => `<span class="tag">${escapeHtml(m)}</span>`).join('')}
          </div>
        </div>
      `;
    }

    if (node.bullets && node.bullets.length) {
      extraHtml += `
        <div>
          <div class="inspector-section-label">Details</div>
          <ul class="inspector-bullets">
            ${node.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    if (node.children && node.children.length) {
      extraHtml += `
        <div>
          <div class="inspector-section-label">Nested Nodes (${node.children.length})</div>
          <div class="inspector-child-list">
            ${node.children.map(cid => {
              const ch = state.nodesById[cid];
              if (!ch) return '';
              return `
                <button type="button" class="inspector-child-btn" data-select-node="${escapeHtml(cid)}" data-mode="${mode}">
                  <span>${escapeHtml(ch.title)}</span>
                  <span class="mono-meta">→</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (node.isEmit || node.isIngress) {
      extraHtml += `
        <div class="inspector-actions">
          <div class="inspector-section-label">${node.isEmit ? 'Emitted Artifacts' : 'Direct Actions'}</div>
          <button type="button" class="action-row-btn is-primary" data-open-resume>
            <span>Open Resume Quick-View</span><span>↗</span>
          </button>
          <a class="action-row-btn" href="${escapeHtml(contact.resumeFile)}" download="${escapeHtml(contact.resumeFile)}" rel="noopener noreferrer nofollow">
            <span>Download ${escapeHtml(contact.resumeTitle)}</span><span>↓</span>
          </a>
          <button type="button" class="action-row-btn" data-copy-email>
            <span>Copy ${escapeHtml(getEmail())}</span><span>⧉</span>
          </button>
          <a class="action-row-btn" href="${escapeHtml(contact.linkedin)}" target="_blank" rel="noopener noreferrer">
            <span>LinkedIn</span><span>↗</span>
          </a>
          <a class="action-row-btn" href="${escapeHtml(contact.github)}" target="_blank" rel="noopener noreferrer">
            <span>GitHub</span><span>↗</span>
          </a>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="inspector-header">
        <span class="mono-label">Node Inspector</span>
        <div class="inspector-step-controls">
          <button type="button" class="step-arrow" data-step="-1" data-mode="${mode}" aria-label="Previous node">←</button>
          <span class="inspector-count">${idx + 1} / ${order.length}</span>
          <button type="button" class="step-arrow" data-step="1" data-mode="${mode}" aria-label="Next node">→</button>
          <button type="button" class="inspector-close-btn" data-close-sheet aria-label="Close inspector">×</button>
        </div>
      </div>
      <div class="inspector-body">
        <div>
          <div class="inspector-path">${escapeHtml(node.path)}</div>
          <h2 class="inspector-title">${escapeHtml(node.title)}</h2>
          <p class="inspector-subtitle">${escapeHtml(node.subtitle || '')}</p>
        </div>
        <div class="inspector-meta-grid">
          <div class="meta-cell">
            <span class="meta-cell-label">AST Kind</span>
            <span class="meta-cell-value">${escapeHtml(node.kind)}</span>
          </div>
          <div class="meta-cell">
            <span class="meta-cell-label">Period</span>
            <span class="meta-cell-value">${escapeHtml(node.period || '—')}</span>
          </div>
          <div class="meta-cell">
            <span class="meta-cell-label">Location</span>
            <span class="meta-cell-value">${escapeHtml(node.location || '—')}</span>
          </div>
          <div class="meta-cell">
            <span class="meta-cell-label">Symbol</span>
            <span class="meta-cell-value">${escapeHtml(node.symbol)}</span>
          </div>
        </div>
        <p class="inspector-summary">${escapeHtml(node.summary)}</p>
        ${extraHtml}
      </div>
    `;
  }

  function stepInspector(mode, delta) {
    const order = mode === 'parse' ? state.parseOrder : state.orchOrder;
    const currentId = mode === 'parse' ? state.selectedParseId : state.selectedOrchId;
    const idx = Math.max(0, order.indexOf(currentId));
    const nextIdx = (idx + delta + order.length) % order.length;
    selectNode(mode, order[nextIdx], false);
  }

  function selectNode(mode, id, openSheet = true) {
    if (!state.nodesById[id]) return;
    if (mode === 'parse') {
      state.selectedParseId = id;
      // Ensure parent branches are expanded if selecting a nested workstream
      const sf = state.profile.experience[0];
      if (sf.workstreams.some(w => w.id === id)) {
        state.astExpanded['root-program'] = true;
        state.astExpanded['block-exp'] = true;
        state.astExpanded['exp-snowflake'] = true;
      } else if (state.profile.experience.some(r => r.id === id)) {
        state.astExpanded['root-program'] = true;
        state.astExpanded['block-exp'] = true;
      } else if (state.profile.education.some(e => e.id === id)) {
        state.astExpanded['root-program'] = true;
        state.astExpanded['block-edu'] = true;
      }
      renderParseView();
    } else {
      state.selectedOrchId = id;
      const sf = state.profile.experience[0];
      if (sf.workstreams.some(w => w.id === id)) {
        state.timelineSnowflakeOpen = true;
      }
      renderOrchestrationView();
    }
    if (openSheet) openSheetIfMobile();
  }

  /* ------------------------------------------------------------------------
     View 1: Parse Tree Renderer
     ------------------------------------------------------------------------ */
  function renderParseView() {
    const p = state.profile;
    const sf = p.experience[0];
    const priorRoles = p.experience.slice(1);
    const stageObj = PARSE_STAGES.find(s => s.id === state.parseStage) || PARSE_STAGES[1];
    const stageIdx = PARSE_STAGES.findIndex(s => s.id === state.parseStage);

    const isSelected = id => state.selectedParseId === id;
    const showExp = !!state.astExpanded['block-exp'];
    const showEdu = !!state.astExpanded['block-edu'];
    const showSf = !!state.astExpanded['exp-snowflake'];
    const showRoot = !!state.astExpanded['root-program'];

    const astNodeHtml = (id, opts = {}) => {
      const node = state.nodesById[id];
      const hasToggle = !!opts.collapsible;
      const expanded = opts.expanded;
      const classes = [
        'ast-node',
        isSelected(id) ? 'is-selected' : '',
        (state.parseStage === 'emit' && id === 'emit-contact') ? 'is-emit-focus' : '',
        (state.parseStage === 'parse' && id === 'exp-snowflake') ? 'is-stage-focus' : ''
      ].filter(Boolean).join(' ');

      return `
        <div
          class="${classes}"
          role="button"
          tabindex="0"
          data-ast-node="${escapeHtml(id)}"
          data-select-node="${escapeHtml(id)}"
          data-mode="parse"
          aria-pressed="${isSelected(id) ? 'true' : 'false'}"
        >
          <div class="ast-node-top">
            <span class="ast-kind">${escapeHtml(node.kind)}(${escapeHtml(opts.shortSym || node.symbol)})</span>
            ${hasToggle ? `
              <button
                type="button"
                class="ast-toggle"
                data-toggle-ast="${escapeHtml(id)}"
                aria-expanded="${expanded ? 'true' : 'false'}"
                aria-label="${expanded ? 'Collapse' : 'Expand'} ${escapeHtml(node.title)}"
              >${expanded ? '−' : '+'}</button>
            ` : ''}
          </div>
          <div class="ast-title">${escapeHtml(opts.label || node.title)}</div>
          <div class="ast-meta">${escapeHtml(opts.meta || node.period || '')}</div>
          <div class="ast-type-badge">${escapeHtml(node.typeAnnotation || '')}</div>
        </div>
      `;
    };

    const mobileTreeHtml = `
      <div class="ast-mobile-tree" aria-label="Collapsible AST tree">
        ${astNodeHtml('root-program', { collapsible: true, expanded: showRoot, meta: '3 top-level blocks' })}
        <div class="ast-mobile-children ${showRoot ? '' : 'is-collapsed'}">
          ${astNodeHtml('block-exp', { collapsible: true, expanded: showExp, meta: '4 roles · 5 Snowflake workstreams' })}
          <div class="ast-mobile-children ${showExp ? '' : 'is-collapsed'}">
            ${astNodeHtml(sf.id, { collapsible: true, expanded: showSf, meta: `${sf.period} · 5 FeatureStmt` })}
            <div class="ast-mobile-children ${showSf ? '' : 'is-collapsed'}">
              ${sf.workstreams.map(w => astNodeHtml(w.id, { meta: `Workstream ${w.index} · ${w.domains.join(' · ')}` })).join('')}
            </div>
            ${priorRoles.map(r => astNodeHtml(r.id, { meta: `${r.period} · ${r.location}` })).join('')}
          </div>
          ${astNodeHtml('block-edu', { collapsible: true, expanded: showEdu, meta: 'UT Austin · Cornell' })}
          <div class="ast-mobile-children ${showEdu ? '' : 'is-collapsed'}">
            ${p.education.map(e => astNodeHtml(e.id, { label: e.shortSchool, meta: `${e.degree} · ${e.period}` })).join('')}
          </div>
          ${astNodeHtml('emit-contact', { meta: 'Email · LinkedIn · GitHub · calexlee_resume.pdf' })}
        </div>
      </div>
    `;

    els.parseCanvasCol.innerHTML = `
      <div class="workbench-intro">
        <div class="workbench-heading-group">
          <h1 class="workbench-title">${escapeHtml(p.identity.fullName)}</h1>
          <p class="workbench-subtitle">${escapeHtml(p.identity.role)} — ${escapeHtml(p.identity.specialization)}. Press <span class="mono-meta">1</span> / <span class="mono-meta">2</span> / <span class="mono-meta">3</span> to switch views.</p>
        </div>
        <div class="workbench-status">
          <span class="status-dot" aria-hidden="true"></span>
          <span>Snowflake · Menlo Park, CA</span>
        </div>
      </div>

      <div class="toolbar">
        <div class="stage-bar" role="group" aria-label="Compiler pipeline stages">
          ${PARSE_STAGES.map((st, i) => `
            <button
              type="button"
              class="stage-pill ${st.id === state.parseStage ? 'is-active' : (i < stageIdx ? 'is-done' : '')}"
              data-parse-stage="${st.id}"
            >${st.num}. ${st.label}</button>
          `).join('')}
        </div>
        <div class="toolbar-actions">
          <button type="button" class="ctrl-btn is-primary" id="parseStepBtn">Step ▶</button>
          <button type="button" class="ctrl-btn" id="parseResetBtn">Reset</button>
        </div>
      </div>

      <div class="lex-ribbon ${state.parseStage === 'lex' ? 'is-highlighted' : ''}" aria-label="Token stream">
        <span class="lex-ribbon-label">01. LEX</span>
        ${p.tokens.map((tok, i) => `
          <button
            type="button"
            class="token-chip ${state.selectedParseId === tok.nodeId ? 'is-selected' : ''}"
            data-token-node="${escapeHtml(tok.nodeId)}"
            title="${escapeHtml(tok.note)}"
          >
            <span class="token-idx">${String(i).padStart(2, '0')}</span>
            <span>${escapeHtml(tok.lexeme)}</span>
          </button>
        `).join('')}
      </div>

      <div class="ast-stage ${state.parseStage === 'analyze' ? 'is-analyzing' : ''}" id="astStage">
        <svg class="edge-layer" id="astEdgeLayer" aria-hidden="true"></svg>

        <div class="ast-columns" aria-label="Abstract syntax tree">
          <div class="ast-col">
            <div class="ast-col-head">Root</div>
            ${astNodeHtml('root-program', { collapsible: true, expanded: showRoot, meta: '3 top-level blocks' })}
          </div>

          <div class="ast-col ${showRoot ? '' : 'is-collapsed'}">
            <div class="ast-col-head">Declarations</div>
            ${showRoot ? `
              ${astNodeHtml('block-exp', { collapsible: true, expanded: showExp, meta: '4 roles · 5 workstreams' })}
              ${astNodeHtml('block-edu', { collapsible: true, expanded: showEdu, meta: '2 degrees' })}
              ${astNodeHtml('emit-contact', { meta: 'Contact & calexlee_resume.pdf' })}
            ` : ''}
          </div>

          <div class="ast-col">
            <div class="ast-col-head">Statements</div>
            ${(showRoot && showExp) ? `
              ${astNodeHtml(sf.id, { collapsible: true, expanded: showSf, meta: `${sf.period} · 5 FeatureStmt` })}
              ${priorRoles.map(r => astNodeHtml(r.id, { meta: `${r.period} · ${r.location}` })).join('')}
            ` : ''}
            ${(showRoot && showEdu) ? `
              ${p.education.map(e => astNodeHtml(e.id, { label: e.shortSchool, meta: `${e.degree}` })).join('')}
            ` : ''}
          </div>

          <div class="ast-col">
            <div class="ast-col-head">Snowflake Workstreams (01–05)</div>
            <div class="ast-leaf-group ${(showRoot && showExp && showSf) ? '' : 'is-collapsed'}">
              ${sf.workstreams.map(w => astNodeHtml(w.id, { label: `${w.index}. ${w.title}`, meta: w.domains.join(' · ') })).join('')}
            </div>
          </div>
        </div>

        ${mobileTreeHtml}
      </div>

      <div class="stage-explainer">
        <div><code>${stageObj.num}. ${stageObj.label}</code>${escapeHtml(stageObj.desc)}</div>
        <span class="mono-meta">Click any node · Use ← / → to step</span>
      </div>
    `;

    renderInspector('parse');
    scheduleEdgeRedraw();
  }

  function drawCubicEdge(svg, x1, y1, x2, y2, cls, label) {
    const dx = Math.max(28, Math.abs(x2 - x1) * 0.48);
    const c1x = x1 + (x2 >= x1 ? dx : -dx);
    const c2x = x2 - (x2 >= x1 ? dx : -dx);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${y1.toFixed(1)}, ${c2x.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    path.setAttribute('class', cls);
    svg.appendChild(path);

    if (label) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 - 4;
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', mx.toFixed(1));
      txt.setAttribute('y', my.toFixed(1));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('class', 'edge-label is-visible');
      txt.textContent = label;
      svg.appendChild(txt);
    }
  }

  function drawAstEdges() {
    if (state.view !== 'parse' || isMobile()) return;
    const stage = document.getElementById('astStage');
    const svg = document.getElementById('astEdgeLayer');
    if (!stage || !svg) return;

    const sRect = stage.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${Math.max(1, sRect.width)} ${Math.max(1, sRect.height)}`);
    svg.innerHTML = '';

    const getAnchor = (id, side) => {
      const el = stage.querySelector(`.ast-columns [data-ast-node="${id}"]`);
      if (!el || el.offsetParent === null) return null;
      const r = el.getBoundingClientRect();
      return {
        x: (side === 'right' ? r.right : side === 'left' ? r.left : r.left + r.width / 2) - sRect.left,
        y: (r.top + r.height / 2) - sRect.top
      };
    };

    const p = state.profile;
    const sf = p.experience[0];
    const structural = [
      ['root-program', 'block-exp'],
      ['root-program', 'block-edu'],
      ['root-program', 'emit-contact'],
      ...p.experience.map(r => ['block-exp', r.id]),
      ...p.education.map(e => ['block-edu', e.id]),
      ...sf.workstreams.map(w => [sf.id, w.id])
    ];

    structural.forEach(([from, to]) => {
      const a = getAnchor(from, 'right');
      const b = getAnchor(to, 'left');
      if (!a || !b) return;
      const active = state.selectedParseId === from || state.selectedParseId === to || (state.parseStage === 'emit' && to === 'emit-contact');
      drawCubicEdge(svg, a.x, a.y, b.x, b.y, `edge-path${active ? ' is-active-branch' : ''}`);
    });

    if (state.parseStage === 'analyze') {
      p.semanticEdges.forEach((edge, i) => {
        const elA = stage.querySelector(`.ast-columns [data-ast-node="${edge.from}"]`);
        const elB = stage.querySelector(`.ast-columns [data-ast-node="${edge.to}"]`);
        if (!elA || !elB || elA.offsetParent === null || elB.offsetParent === null) return;
        const rA = elA.getBoundingClientRect();
        const rB = elB.getBoundingClientRect();
        const sameCol = Math.abs(rA.left - rB.left) < 20;

        if (sameCol) {
          const x1 = rA.right - sRect.left;
          const y1 = rA.top + rA.height / 2 - sRect.top;
          const x2 = rB.right - sRect.left;
          const y2 = rB.top + rB.height / 2 - sRect.top;
          const bend = Math.min(sRect.width - 8, Math.max(x1, x2) + 22 + (i % 2) * 8);
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${bend.toFixed(1)} ${y1.toFixed(1)}, ${bend.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`);
          path.setAttribute('class', 'edge-path is-semantic is-visible');
          svg.appendChild(path);
        } else {
          const aIsLeft = rA.left < rB.left;
          const a = getAnchor(edge.from, aIsLeft ? 'right' : 'left');
          const b = getAnchor(edge.to, aIsLeft ? 'left' : 'right');
          if (!a || !b) return;
          drawCubicEdge(svg, a.x, a.y, b.x, b.y, 'edge-path is-semantic is-visible');
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     View 2: Orchestration Renderer (DAG + Trace Timeline)
     ------------------------------------------------------------------------ */
  function matchesFilter(domains) {
    if (state.orchFilter === 'All') return true;
    return Array.isArray(domains) && domains.includes(state.orchFilter);
  }

  function renderOrchestrationView() {
    const p = state.profile;
    const sf = p.experience[0];
    const priorRoles = p.experience.slice(1);
    const ut = p.education[0];
    const cornell = p.education[1];
    const activeStageObj = state.orchTraceStage != null ? ORCH_STAGES[state.orchTraceStage] : null;

    let bodyHtml = '';
    if (state.orchSubView === 'dag') {
      const stageHead = (idx, code, label) => `
        <div class="dag-col-header ${state.orchTraceStage === idx ? 'is-stage-active' : ''}">
          <span class="mono-label">${code}. ${label}</span>
        </div>
      `;

      const dagCard = (id, title, sub, meta, domains, stageIdx) => {
        const dim = !matchesFilter(domains);
        const sel = state.selectedOrchId === id;
        const tr = state.orchTraceStage === stageIdx;
        return `
          <button
            type="button"
            class="dag-card ${sel ? 'is-selected' : ''} ${dim ? 'is-dimmed' : ''} ${tr ? 'is-traced' : ''}"
            data-dag-node="${escapeHtml(id)}"
            data-select-node="${escapeHtml(id)}"
            data-mode="orchestration"
          >
            <span class="dag-card-title">${escapeHtml(title)}</span>
            <span class="dag-card-sub">${escapeHtml(sub)}</span>
            <span class="dag-card-meta">${escapeHtml(meta)}</span>
          </button>
        `;
      };

      bodyHtml = `
        <div class="dag-stage" id="dagStage">
          <svg class="edge-layer" id="dagEdgeLayer" aria-hidden="true"></svg>
          <div class="dag-grid">
            <div class="dag-col">
              ${stageHead(0, '00', 'INGRESS')}
              ${dagCard('ingress-profile', p.identity.fullName, 'SQL Compilers · Systems · AI Infra', p.identity.location, ['Compilers', 'Systems', 'AI / ML'], 0)}
            </div>

            <div class="dag-col dag-col-active">
              ${stageHead(1, '01', 'ACTIVE RUNTIME')}
              <div class="runtime-group ${state.orchTraceStage === 1 ? 'is-traced' : ''}" data-dag-group="exp-snowflake">
                <div class="runtime-group-head">
                  <button type="button" class="runtime-group-btn" data-select-node="exp-snowflake" data-mode="orchestration">Snowflake</button>
                  <span class="mono-meta">${escapeHtml(sf.period)}</span>
                </div>
                ${sf.workstreams.map(w => {
                  const dim = !matchesFilter(w.domains);
                  const sel = state.selectedOrchId === w.id;
                  return `
                    <button
                      type="button"
                      class="runtime-row ${sel ? 'is-selected' : ''} ${dim ? 'is-dimmed' : ''}"
                      data-dag-node="${escapeHtml(w.id)}"
                      data-select-node="${escapeHtml(w.id)}"
                      data-mode="orchestration"
                    >
                      <span class="runtime-row-idx">${escapeHtml(w.index)}</span>
                      <span class="runtime-row-text">
                        <span class="runtime-row-title">${escapeHtml(w.title)}</span>
                        <span class="runtime-row-meta">${escapeHtml(w.domains.join(' · '))}</span>
                      </span>
                    </button>
                  `;
                }).join('')}
              </div>

              ${dagCard(ut.id, ut.shortSchool, ut.degree, ut.period, ut.domains, 1)}
            </div>

            <div class="dag-col">
              ${stageHead(2, '02', 'PRIOR EXECUTION')}
              ${priorRoles.map(r => dagCard(r.id, r.company, r.shortTitle, `${r.period} · ${r.location}`, r.domains, 2)).join('')}
            </div>

            <div class="dag-col">
              ${stageHead(3, '03', 'FOUNDATION')}
              ${dagCard(cornell.id, cornell.shortSchool, cornell.degree, cornell.period, cornell.domains, 3)}
            </div>

            <div class="dag-col">
              ${stageHead(4, '04', 'DISPATCH')}
              ${dagCard('emit-contact', 'Contact & Resume', 'Email · LinkedIn · GitHub', p.contact.resumeTitle, ['Compilers', 'Systems', 'AI / ML'], 4)}
            </div>
          </div>
        </div>
      `;
    } else {
      // Trace Timeline (2018 -> 2027)
      const minY = 2018;
      const maxY = 2027;
      const span = maxY - minY;
      const pct = val => `${Math.max(0, Math.min(100, ((val - minY) / span) * 100)).toFixed(2)}%`;
      const widthPct = (s, e) => `${Math.max(1.8, ((e - s) / span) * 100).toFixed(2)}%`;
      const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

      const rowHtml = (id, title, meta, tl, domains, opts = {}) => {
        const dim = !matchesFilter(domains);
        const sel = state.selectedOrchId === id;
        const leftLabel = tl.start > 2024.4;
        return `
          <div class="timeline-row ${opts.primary ? 'is-primary' : ''} ${opts.child ? 'is-child' : ''} ${sel ? 'is-selected' : ''} ${dim ? 'is-dimmed' : ''}">
            <div class="timeline-row-head">
              ${opts.expandable ? `
                <button
                  type="button"
                  class="ast-toggle"
                  data-toggle-timeline-sf
                  aria-expanded="${state.timelineSnowflakeOpen ? 'true' : 'false'}"
                  aria-label="${state.timelineSnowflakeOpen ? 'Collapse' : 'Expand'} Snowflake workstreams"
                >${state.timelineSnowflakeOpen ? '−' : '+'}</button>
              ` : ''}
              <button type="button" class="timeline-row-name" data-select-node="${escapeHtml(id)}" data-mode="orchestration" style="text-align:left;width:100%;">
                <span class="timeline-span-title">${escapeHtml(title)}</span>
                <span class="timeline-span-meta">${escapeHtml(meta)}</span>
              </button>
            </div>
            <button type="button" class="timeline-track" data-select-node="${escapeHtml(id)}" data-mode="orchestration" aria-label="Inspect ${escapeHtml(title)}">
              <span class="timeline-bar" style="left:${pct(tl.start)};width:${widthPct(tl.start, tl.end)};">
                <span class="timeline-bar-label ${leftLabel ? 'is-inside-left' : ''}">${escapeHtml(tl.durationLabel)}</span>
              </span>
            </button>
          </div>
        `;
      };

      bodyHtml = `
        <div class="timeline-stage">
          <div class="timeline-frame">
            <div class="timeline-axis-row">
              <div class="timeline-axis-label">Span / Initiative</div>
              <div class="timeline-axis-ticks">
                ${years.map(y => `<span class="timeline-tick">${y}</span>`).join('')}
              </div>
            </div>
            ${rowHtml(sf.id, 'Snowflake', sf.period, sf.timeline, sf.domains, { primary: true, expandable: true })}
            ${state.timelineSnowflakeOpen ? sf.workstreams.map(w =>
              rowHtml(w.id, `${w.index}. ${w.title}`, w.domains.join(' · '), w.timeline, w.domains, { child: true })
            ).join('') : ''}
            ${rowHtml(ut.id, 'UT Austin · M.S. AI', ut.period, ut.timeline, ut.domains, { primary: true })}
            ${priorRoles.map(r => rowHtml(r.id, r.company, `${r.shortTitle} · ${r.period}`, r.timeline, r.domains)).join('')}
            ${rowHtml(cornell.id, 'Cornell · B.S. CS', cornell.period, cornell.timeline, cornell.domains)}
          </div>
        </div>
      `;
    }

    els.orchCanvasCol.innerHTML = `
      <div class="workbench-intro">
        <div class="workbench-heading-group">
          <h1 class="workbench-title">Execution Graph</h1>
          <p class="workbench-subtitle">5-stage orchestration DAG and OpenTelemetry-style career trace spanning 2018 → 2027.</p>
        </div>
        <div class="workbench-status">
          <span class="status-dot" aria-hidden="true"></span>
          <span>${state.orchSubView === 'dag' ? 'Pipeline DAG' : 'Trace Timeline (2018–2027)'}</span>
        </div>
      </div>

      <div class="toolbar">
        <div class="stage-bar">
          <button type="button" class="ctrl-btn is-primary" id="runTraceBtn">${state.orchTracing ? 'Stop Trace ■' : 'Run Trace ▶'}</button>
          <div class="filter-group" role="group" aria-label="Domain filter">
            ${DOMAIN_FILTERS.map(f => `
              <button type="button" class="filter-btn ${state.orchFilter === f ? 'is-active' : ''}" data-orch-filter="${escapeHtml(f)}">${escapeHtml(f)}</button>
            `).join('')}
          </div>
        </div>
        <div class="toolbar-actions">
          <div class="filter-group" role="group" aria-label="Orchestration sub-view">
            <button type="button" class="filter-btn ${state.orchSubView === 'dag' ? 'is-active' : ''}" data-orch-sub="dag">Pipeline DAG</button>
            <button type="button" class="filter-btn ${state.orchSubView === 'timeline' ? 'is-active' : ''}" data-orch-sub="timeline">Trace Timeline</button>
          </div>
        </div>
      </div>

      ${bodyHtml}

      <div class="stage-explainer">
        <div>
          ${activeStageObj
            ? `<code>${activeStageObj.code}. ${activeStageObj.label}</code>${escapeHtml(activeStageObj.desc)}`
            : `<code>TRACE</code>Click any runtime node or Snowflake workstream to inspect details; filter by domain above.`}
        </div>
        <span class="mono-meta">Filter: ${escapeHtml(state.orchFilter)}</span>
      </div>
    `;

    renderInspector('orchestration');
    scheduleEdgeRedraw();
  }

  function drawDagEdges() {
    if (state.view !== 'orchestration' || state.orchSubView !== 'dag' || isMobile()) return;
    const stage = document.getElementById('dagStage');
    const svg = document.getElementById('dagEdgeLayer');
    if (!stage || !svg) return;

    const sRect = stage.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${Math.max(1, sRect.width)} ${Math.max(1, sRect.height)}`);
    svg.innerHTML = '';

    const getAnchor = (selector, side) => {
      const el = stage.querySelector(selector);
      if (!el || el.offsetParent === null) return null;
      const r = el.getBoundingClientRect();
      return {
        x: (side === 'right' ? r.right : r.left) - sRect.left,
        y: (r.top + r.height / 2) - sRect.top
      };
    };

    const links = [
      ['[data-dag-node="ingress-profile"]', '[data-dag-group="exp-snowflake"]', 0],
      ['[data-dag-node="ingress-profile"]', '[data-dag-node="edu-utaustin"]', 0],
      ['[data-dag-group="exp-snowflake"]', '[data-dag-node="exp-meta"]', 1],
      ['[data-dag-group="exp-snowflake"]', '[data-dag-node="exp-facebook"]', 1],
      ['[data-dag-node="edu-utaustin"]', '[data-dag-node="exp-meta"]', 1],
      ['[data-dag-node="exp-meta"]', '[data-dag-node="edu-cornell"]', 2],
      ['[data-dag-node="exp-facebook"]', '[data-dag-node="edu-cornell"]', 2],
      ['[data-dag-node="exp-microsoft"]', '[data-dag-node="edu-cornell"]', 2],
      ['[data-dag-node="edu-cornell"]', '[data-dag-node="emit-contact"]', 3]
    ];

    links.forEach(([fromSel, toSel, stIdx]) => {
      const a = getAnchor(fromSel, 'right');
      const b = getAnchor(toSel, 'left');
      if (!a || !b) return;
      const active = state.orchTraceStage === stIdx || state.orchTraceStage === stIdx + 1;
      drawCubicEdge(svg, a.x, a.y, b.x, b.y, `edge-path${active ? ' is-active-branch' : ''}`);
    });
  }

  function stopTrace() {
    if (state.traceTimer) {
      clearInterval(state.traceTimer);
      state.traceTimer = null;
    }
    state.orchTracing = false;
  }

  function toggleTrace() {
    if (state.orchTracing) {
      stopTrace();
      renderOrchestrationView();
      return;
    }
    if (state.orchSubView !== 'dag') {
      state.orchSubView = 'dag';
    }
    state.orchTracing = true;
    state.orchTraceStage = 0;
    state.selectedOrchId = 'ingress-profile';
    renderOrchestrationView();

    const stepMs = prefersReducedMotion() ? 1400 : 1200;
    const stageFocusNode = ['ingress-profile', 'exp-snowflake', 'exp-meta', 'edu-cornell', 'emit-contact'];
    state.traceTimer = setInterval(() => {
      const next = (state.orchTraceStage + 1) % ORCH_STAGES.length;
      state.orchTraceStage = next;
      state.selectedOrchId = stageFocusNode[next];
      renderOrchestrationView();
      if (next === ORCH_STAGES.length - 1) {
        stopTrace();
        renderOrchestrationView();
      }
    }, stepMs);
  }

  /* ------------------------------------------------------------------------
     View 3: Editorial Monograph Renderer
     ------------------------------------------------------------------------ */
  function renderEditorialView() {
    const p = state.profile;
    const allExpanded = p.experience.every(r => !!state.editorialExpanded[r.id]);

    els.editorialRoot.innerHTML = `
      <header class="ed-hero">
        <div>
          <p class="ed-kicker">Software Engineer · ${escapeHtml(p.identity.location)}</p>
          <h1 class="ed-title">${escapeHtml(p.identity.fullName)}</h1>
          <p class="ed-lead">${escapeHtml(p.identity.tagline)}</p>
          <div class="ed-hero-actions">
            <button type="button" class="ctrl-btn is-primary" data-open-resume>View Resume Quick-View</button>
            <a class="ctrl-btn" href="${escapeHtml(p.contact.resumeFile)}" download="${escapeHtml(p.contact.resumeFile)}" rel="noopener noreferrer nofollow">Download ${escapeHtml(p.contact.resumeTitle)} ↓</a>
            <button type="button" class="ctrl-btn" data-copy-email>Copy Email</button>
          </div>
        </div>
        <figure class="ed-portrait">
          <img src="${escapeHtml(p.identity.photo)}" alt="Portrait of ${escapeHtml(p.identity.fullName)}">
        </figure>
      </header>

      <div class="glance-grid" aria-label="At a glance">
        ${p.atAGlance.map(item => `
          <div class="glance-cell">
            <div class="glance-label">${escapeHtml(item.label)}</div>
            <div class="glance-value">${escapeHtml(item.value)}</div>
          </div>
        `).join('')}
      </div>

      <section class="ed-section" aria-labelledby="ed-exp-heading">
        <div class="ed-section-head">
          <h2 class="ed-section-title" id="ed-exp-heading"><span class="ed-section-num">01 —</span>Experience</h2>
          <button type="button" class="ctrl-btn" id="edExpandAllBtn">${allExpanded ? 'Collapse all' : 'Expand all'}</button>
        </div>
        <div class="ed-role-list">
          ${p.experience.map(role => {
            const expanded = !!state.editorialExpanded[role.id];
            return `
              <article class="ed-role">
                <button
                  type="button"
                  class="ed-role-trigger"
                  data-toggle-ed-role="${escapeHtml(role.id)}"
                  aria-expanded="${expanded ? 'true' : 'false'}"
                >
                  <div>
                    <div class="ed-role-company">${escapeHtml(role.company)}</div>
                    <div class="ed-role-meta">${escapeHtml(role.period)} · ${escapeHtml(role.location)}</div>
                  </div>
                  <div class="ed-role-title-col">
                    <div class="ed-role-title">${escapeHtml(role.title)}</div>
                  </div>
                  <span class="ed-role-indicator">${expanded ? 'Collapse −' : 'Expand +'}</span>
                </button>
                <div class="ed-role-body" ${expanded ? '' : 'hidden'}>
                  <p class="ed-role-summary">${escapeHtml(role.summary)}</p>
                  ${role.workstreams ? `
                    <div class="ed-ws-list">
                      ${role.workstreams.map(ws => `
                        <div class="ed-ws-item">
                          <span class="ed-ws-num">${escapeHtml(ws.index)}</span>
                          <div>
                            <h3 class="ed-ws-title">${escapeHtml(ws.title)}</h3>
                            <ul class="ed-bullets">
                              ${ws.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                            </ul>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  ` : `
                    <ul class="ed-bullets">
                      ${role.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                    </ul>
                  `}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>

      <section class="ed-section" aria-labelledby="ed-edu-heading">
        <div class="ed-section-head">
          <h2 class="ed-section-title" id="ed-edu-heading"><span class="ed-section-num">02 —</span>Education</h2>
        </div>
        <div class="ed-edu-grid">
          ${p.education.map(edu => `
            <article class="ed-edu-card">
              <h3 class="ed-edu-school">${escapeHtml(edu.school)}</h3>
              <p class="ed-edu-degree">${escapeHtml(edu.fullDegree)}</p>
              <p class="mono-meta">${escapeHtml(edu.period)} · ${escapeHtml(edu.location)}</p>
            </article>
          `).join('')}
        </div>

        <div class="ed-skills-table" aria-label="Technical skills">
          ${p.skills.map(s => `
            <div class="ed-skill-row">
              <span class="ed-skill-cat">${escapeHtml(s.category)}</span>
              <span class="ed-skill-val">${escapeHtml(s.items)}</span>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="ed-section" aria-labelledby="ed-contact-heading">
        <div class="ed-section-head">
          <h2 class="ed-section-title" id="ed-contact-heading"><span class="ed-section-num">03 —</span>Contact</h2>
        </div>
        <div class="ed-contact-grid">
          <button type="button" class="ed-contact-item" data-copy-email>
            <span>
              <span class="ed-contact-k">Email</span>
              <span class="ed-contact-v">${escapeHtml(getEmail())}</span>
            </span>
            <span class="mono-meta">Copy ⧉</span>
          </button>
          <a class="ed-contact-item" href="${escapeHtml(p.contact.resumeFile)}" download="${escapeHtml(p.contact.resumeFile)}" rel="noopener noreferrer nofollow">
            <span>
              <span class="ed-contact-k">Resume PDF</span>
              <span class="ed-contact-v">${escapeHtml(p.contact.resumeTitle)}</span>
            </span>
            <span class="mono-meta">Download ↓</span>
          </a>
          <a class="ed-contact-item" href="${escapeHtml(p.contact.linkedin)}" target="_blank" rel="noopener noreferrer">
            <span>
              <span class="ed-contact-k">LinkedIn</span>
              <span class="ed-contact-v">${escapeHtml(p.contact.linkedinLabel)}</span>
            </span>
            <span class="mono-meta">↗</span>
          </a>
          <a class="ed-contact-item" href="${escapeHtml(p.contact.github)}" target="_blank" rel="noopener noreferrer">
            <span>
              <span class="ed-contact-k">GitHub</span>
              <span class="ed-contact-v">${escapeHtml(p.contact.githubLabel)}</span>
            </span>
            <span class="mono-meta">↗</span>
          </a>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Resume Quick-View Modal Renderer
     ------------------------------------------------------------------------ */
  function renderResumeSheet() {
    const p = state.profile;
    const c = p.contact;

    els.resumeModalTitle.textContent = c.resumeTitle;
    els.resumeOpenPdfLink.href = c.resumeFile;
    els.resumeDownloadPdfLink.href = c.resumeFile;
    els.resumeDownloadPdfLink.setAttribute('download', c.resumeFile);

    const expHtml = p.experience.map(role => {
      const bullets = role.workstreams
        ? role.workstreams.map(ws => ws.bullets[0] + (ws.bullets.length > 1 ? ' ' + ws.bullets.slice(1).join(' ') : ''))
        : role.bullets;

      return `
        <div class="rs-entry">
          <div class="rs-entry-head">
            <span>${escapeHtml(role.company)}</span>
            <span class="rs-entry-date">${escapeHtml(role.period)}</span>
          </div>
          <div class="rs-entry-sub">
            <span>${escapeHtml(role.title)}</span>
            <span>${escapeHtml(role.location)}</span>
          </div>
          <ul class="rs-bullets">
            ${bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        </div>
      `;
    }).join('');

    els.resumeSheet.innerHTML = `
      <header class="rs-header">
        <div class="rs-name">${escapeHtml(p.identity.fullName)}</div>
        <div class="rs-contact">
          <a href="#" data-mailto-email>${escapeHtml(getEmail())}</a>
          <span>|</span>
          <a href="${escapeHtml(c.linkedin)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.linkedinLabel)}</a>
          <span>|</span>
          <a href="${escapeHtml(c.github)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.githubLabel)}</a>
          <span>|</span>
          <a href="${escapeHtml(p.identity.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.identity.websiteLabel)}</a>
        </div>
        <p class="rs-role-summary">${escapeHtml(p.identity.tagline)}</p>
      </header>

      <section class="rs-section">
        <h3 class="rs-section-title">Work Experience</h3>
        ${expHtml}
      </section>

      <section class="rs-section">
        <h3 class="rs-section-title">Education</h3>
        ${p.education.map(edu => `
          <div class="rs-entry">
            <div class="rs-entry-head">
              <span>${escapeHtml(edu.school)}</span>
              <span class="rs-entry-date">${escapeHtml(edu.location)}</span>
            </div>
            <div class="rs-entry-sub">
              <span>${escapeHtml(edu.fullDegree)}</span>
              <span class="rs-entry-date">${escapeHtml(edu.period)}</span>
            </div>
          </div>
        `).join('')}
      </section>

      <section class="rs-section">
        <h3 class="rs-section-title">Technical Skills</h3>
        ${p.skills.map(s => `
          <p class="rs-skill-line"><strong>${escapeHtml(s.category)}:</strong> ${escapeHtml(s.items)}</p>
        `).join('')}
      </section>
    `;
  }

  function openResumeModal(trigger) {
    state.lastFocusedEl = trigger || document.activeElement;
    state.modalOpen = true;
    els.resumeModal.classList.add('is-open');
    els.resumeModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    els.resumePrintBtn.focus();
  }

  function closeResumeModal() {
    if (!state.modalOpen) return;
    state.modalOpen = false;
    els.resumeModal.classList.remove('is-open');
    els.resumeModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Edge Redraw Scheduling
     ------------------------------------------------------------------------ */
  let rafId = null;
  function scheduleEdgeRedraw() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      drawAstEdges();
      drawDagEdges();
      rafId = null;
    });
  }

  /* ------------------------------------------------------------------------
     Global Event Delegation
     ------------------------------------------------------------------------ */
  function bindEvents() {
    els.themeToggleBtn.addEventListener('click', toggleTheme);
    els.brandWordmark.addEventListener('click', e => {
      e.preventDefault();
      setView('editorial');
    });

    els.sheetBackdrop.addEventListener('click', closeSheet);
    els.resumePrintBtn.addEventListener('click', () => window.print());
    els.resumeCloseBtn.addEventListener('click', closeResumeModal);
    els.resumeModal.addEventListener('click', e => {
      if (e.target === els.resumeModal) closeResumeModal();
    });

    document.addEventListener('click', e => {
      const target = e.target;

      // View switcher tabs
      const viewTab = target.closest('.view-tab[data-view]');
      if (viewTab) {
        setView(viewTab.getAttribute('data-view'));
        return;
      }

      // Dynamic mail-client link (constructed only on click)
      const mailtoLink = target.closest('[data-mailto-email]');
      if (mailtoLink) {
        e.preventDefault();
        openMailClient();
        return;
      }

      // Copy email buttons
      const copyBtn = target.closest('[data-copy-email]');
      if (copyBtn) {
        e.preventDefault();
        copyEmail(copyBtn);
        return;
      }

      // Open Resume modal
      const resumeTrigger = target.closest('[data-open-resume]');
      if (resumeTrigger) {
        e.preventDefault();
        openResumeModal(resumeTrigger);
        return;
      }

      // Close mobile sheet
      if (target.closest('[data-close-sheet]')) {
        closeSheet();
        return;
      }

      // AST expand/collapse toggle
      const astToggle = target.closest('[data-toggle-ast]');
      if (astToggle) {
        e.stopPropagation();
        const id = astToggle.getAttribute('data-toggle-ast');
        state.astExpanded[id] = !state.astExpanded[id];
        renderParseView();
        return;
      }

      // Parse stage selector
      const stageBtn = target.closest('[data-parse-stage]');
      if (stageBtn) {
        const st = stageBtn.getAttribute('data-parse-stage');
        state.parseStage = st;
        if (st === 'emit') {
          state.selectedParseId = 'emit-contact';
        }
        renderParseView();
        return;
      }

      // Parse Step ▶
      if (target.closest('#parseStepBtn')) {
        const curIdx = PARSE_STAGES.findIndex(s => s.id === state.parseStage);
        const nextStage = PARSE_STAGES[(curIdx + 1) % PARSE_STAGES.length].id;
        state.parseStage = nextStage;
        if (nextStage === 'lex') state.selectedParseId = state.profile.tokens[0].nodeId;
        if (nextStage === 'parse') state.selectedParseId = 'exp-snowflake';
        if (nextStage === 'analyze') state.selectedParseId = 'ws-parser-tooling';
        if (nextStage === 'emit') state.selectedParseId = 'emit-contact';
        renderParseView();
        return;
      }

      // Parse Reset
      if (target.closest('#parseResetBtn')) {
        state.parseStage = 'parse';
        state.selectedParseId = 'ws-interactive-bench';
        state.astExpanded = {
          'root-program': true,
          'block-exp': true,
          'block-edu': true,
          'exp-snowflake': true
        };
        renderParseView();
        return;
      }

      // Lex token chip
      const tokenBtn = target.closest('[data-token-node]');
      if (tokenBtn) {
        const nid = tokenBtn.getAttribute('data-token-node');
        selectNode('parse', nid, true);
        return;
      }

      // Orchestration Run Trace ▶
      if (target.closest('#runTraceBtn')) {
        toggleTrace();
        return;
      }

      // Orchestration domain filter
      const filterBtn = target.closest('[data-orch-filter]');
      if (filterBtn) {
        state.orchFilter = filterBtn.getAttribute('data-orch-filter');
        renderOrchestrationView();
        return;
      }

      // Orchestration sub-view toggle
      const subBtn = target.closest('[data-orch-sub]');
      if (subBtn) {
        stopTrace();
        state.orchSubView = subBtn.getAttribute('data-orch-sub');
        state.orchTraceStage = null;
        renderOrchestrationView();
        return;
      }

      // Timeline Snowflake expand/collapse
      if (target.closest('[data-toggle-timeline-sf]')) {
        state.timelineSnowflakeOpen = !state.timelineSnowflakeOpen;
        renderOrchestrationView();
        return;
      }

      // Inspector stepping buttons
      const stepBtn = target.closest('[data-step]');
      if (stepBtn) {
        const delta = parseInt(stepBtn.getAttribute('data-step'), 10);
        const mode = stepBtn.getAttribute('data-mode');
        stepInspector(mode, delta);
        return;
      }

      // Node selection
      const nodeEl = target.closest('[data-select-node]');
      if (nodeEl) {
        const nid = nodeEl.getAttribute('data-select-node');
        const mode = nodeEl.getAttribute('data-mode') || state.view;
        selectNode(mode, nid, true);
        return;
      }

      // Editorial role accordion
      const edRoleBtn = target.closest('[data-toggle-ed-role]');
      if (edRoleBtn) {
        const rid = edRoleBtn.getAttribute('data-toggle-ed-role');
        state.editorialExpanded[rid] = !state.editorialExpanded[rid];
        renderEditorialView();
        return;
      }

      // Editorial Expand all / Collapse all
      if (target.closest('#edExpandAllBtn')) {
        const allOpen = state.profile.experience.every(r => !!state.editorialExpanded[r.id]);
        state.profile.experience.forEach(r => {
          state.editorialExpanded[r.id] = !allOpen;
        });
        renderEditorialView();
        return;
      }
    });

    // Keyboard activation for div[role="button"] AST nodes
    document.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-select-node]')) {
        e.preventDefault();
        const nid = e.target.getAttribute('data-select-node');
        const mode = e.target.getAttribute('data-mode') || state.view;
        selectNode(mode, nid, true);
        return;
      }

      if (e.key === 'Escape') {
        if (state.modalOpen) {
          closeResumeModal();
          return;
        }
        if (state.sheetOpen) {
          closeSheet();
          return;
        }
      }

      // Ignore shortcuts while typing or when modal open
      const tag = (e.target && e.target.tagName) || '';
      if (state.modalOpen || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key === '1') setView('parse');
      else if (e.key === '2') setView('orchestration');
      else if (e.key === '3') setView('editorial');
      else if (e.key === 'ArrowLeft' && (state.view === 'parse' || state.view === 'orchestration')) {
        e.preventDefault();
        stepInspector(state.view, -1);
      } else if (e.key === 'ArrowRight' && (state.view === 'parse' || state.view === 'orchestration')) {
        e.preventDefault();
        stepInspector(state.view, 1);
      }
    });

    window.addEventListener('hashchange', () => {
      const hv = readHashView();
      if (hv !== state.view) setView(hv, false);
    });

    window.addEventListener('resize', () => {
      if (!isMobile() && state.sheetOpen) closeSheet();
      syncInspectorA11y();
      scheduleEdgeRedraw();
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => scheduleEdgeRedraw());
      ro.observe(els.parseCanvasCol);
      ro.observe(els.orchCanvasCol);
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  async function init() {
    cacheElements();
    try {
      const res = await fetch('./data/profile.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.profile = await res.json();
    } catch (err) {
      els.parseCanvasCol.innerHTML = `<div style="padding:32px;">Unable to load <code>data/profile.json</code>. Please serve the site over HTTP(S).</div>`;
      return;
    }

    els.footerCopyright.textContent = state.profile.identity.footer;
    const footerEmailBtn = document.getElementById('footerEmailBtn');
    const resolvedEmail = getEmail();
    if (footerEmailBtn && resolvedEmail) {
      footerEmailBtn.textContent = resolvedEmail;
    }
    buildNodeIndex(state.profile);
    renderResumeSheet();
    renderParseView();
    renderOrchestrationView();
    renderEditorialView();
    bindEvents();

    const initialView = readHashView();
    setView(initialView, false);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => scheduleEdgeRedraw());
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
