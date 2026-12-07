/*  app.js
    The web page: form, checks and pathways panels, and export buttons.

    Flow:  form data ("state")  --(rules.js)-->  report
           report = checks + pathways + draw.io XML  -->  diagram
    The form data is the "source of truth". It is saved as a .json file.
*/
(function () {
  'use strict';

  const Model = window.LMModel;
  const Rules = window.LMRules;
  const EXAMPLES = window.LM_EXAMPLES;
  const STORAGE_KEY = 'logic-model-builder:json';

  // ---- state -------------------------------------------------------------------
  let state = Model.emptyState(); // form data
  let report = null; // last report
  let timer = null;
  let diagram = null;
  let whatIf = null; // the "What if" tab (js/whatif.js)
  let view = 'lm'; // which diagram is showing: 'lm' (logic model) or 'toc' (theory of change)

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs, ...children) => {
    const e = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, '');
        else if (v !== false && v != null) e.setAttribute(k, v);
      }
    }
    for (const c of children) if (c != null) e.append(c);
    return e;
  };

  // ---- storage (per browser only) ------------------------------------------------
  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, Model.toJSON(state));
    } catch (e) {
      /* storage may be blocked; the app still works */
    }
  }

  function loadLocal() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  // ---- checking ---------------------------------------------------------------------
  function scheduleAnalyse(delay) {
    clearTimeout(timer);
    timer = setTimeout(runAnalyse, delay == null ? 150 : delay);
  }

  /** Check the current form data and show the result. */
  function runAnalyse() {
    clearTimeout(timer);
    try {
      report = Rules.analyse(state);
    } catch (e) {
      showError('The logic model could not be checked: ' + e.message);
      return null;
    }
    hideError();
    renderReport();
    return report;
  }

  function showError(message, hint) {
    const box = $('#app-error');
    box.hidden = false;
    box.textContent = '';
    box.append(
      el('strong', { text: 'There is a problem. ' }),
      el('span', { text: message || 'Unknown error.' }),
      hint ? el('div', { class: 'small', text: hint }) : null
    );
  }

  function hideError() {
    $('#app-error').hidden = true;
  }

  // ---- when things change -----------------------------------------------------------
  /** The form changed: save it and check it again. */
  function formChanged() {
    saveLocal();
    scheduleAnalyse();
  }

  /** Load new form data (example or file) and rebuild the form.
      Anything that cannot be used (for example a box in an unknown column) is
      reported once and then left out of the form. */
  function loadState(data) {
    const first = Rules.analyse(data);
    state = Model.fromModel(first.model);
    saveLocal();
    renderForm();
    if (!state.toc) view = 'lm';
    // Show what was found in the file itself, before anything was left out.
    report = first;
    hideError();
    renderReport();
    return first;
  }

  /** Load the text of a .json file. Returns { ok, error }. */
  function loadText(text) {
    let data;
    try {
      data = Model.fromJSON(text);
    } catch (e) {
      showError(e.message, 'The diagram shows the last version that worked. Choose another file or an example.');
      return { ok: false, error: { message: e.message } };
    }
    hideError();
    return { ok: true, report: loadState(data) };
  }

  // ---- the form ------------------------------------------------------------------------
  function nodeById(id) {
    return state.nodes.find((n) => n.id === id);
  }

  function colIndex(key) {
    return Model.COLUMN_KEYS.indexOf(key);
  }

  function renderForm() {
    $('#title-input').value = state.title || '';
    const wrap = $('#form-columns');
    wrap.textContent = '';
    for (const col of Model.COLUMNS) wrap.append(renderColumn(col));
    renderExternals();
    renderToc();
  }

  function renderColumn(col) {
    const nodes = state.nodes.filter((n) => n.column === col.key);
    const card = el('div', { class: 'col-card col-' + col.key, 'data-column': col.key });
    card.append(
      el('div', { class: 'col-head' },
        el('h2', { text: col.title }),
        el('span', { class: 'count', text: nodes.length ? String(nodes.length) : '' }),
        el('button', { type: 'button', class: 'btn btn-small', 'data-add': col.key, text: '+ Add box', onclick: () => addNode(col.key) })
      ),
      el('p', { class: 'col-help', text: col.help })
    );
    if (!nodes.length) card.append(el('p', { class: 'empty', text: 'No boxes yet.' }));
    nodes.forEach((n, i) => card.append(renderNode(n, i, nodes.length)));
    return card;
  }

  function renderNode(n, index, total) {
    const box = el('div', { class: 'box', 'data-id': n.id });
    const label = el('textarea', {
      class: 'box-label',
      rows: 2,
      'aria-label': 'Text for box ' + n.id,
      placeholder: 'Write what goes in this box…',
    });
    label.value = n.label;
    label.addEventListener('input', () => {
      n.label = label.value;
      document.querySelectorAll('[data-chip-label="' + CSS.escape(n.id) + '"]').forEach((s) => (s.textContent = shortLabel(n)));
      formChanged();
    });

    box.append(
      el('div', { class: 'box-head' },
        el('span', { class: 'box-id', title: 'Id used in the .json file', text: n.id }),
        el('span', { class: 'spacer' }),
        el('button', { type: 'button', class: 'icon', title: 'Move up', 'aria-label': 'Move up', disabled: index === 0, onclick: () => moveNode(n, -1), text: '↑' }),
        el('button', { type: 'button', class: 'icon', title: 'Move down', 'aria-label': 'Move down', disabled: index === total - 1, onclick: () => moveNode(n, 1), text: '↓' }),
        el('button', { type: 'button', class: 'icon danger', title: 'Delete box', 'aria-label': 'Delete box ' + n.id, onclick: (e) => deleteNode(n, e.currentTarget.parentElement), text: '✕' })
      ),
      label
    );

    if (n.column !== 'problem' && n.column !== 'input') box.append(renderSources(n));
    return box;
  }

  function shortLabel(n) {
    const t = (n.label || '').trim() || '(empty)';
    return t.length > 60 ? t.slice(0, 57) + '…' : t;
  }

  /** "What leads to this box?" checkboxes, and the AND / OR choice. */
  function renderSources(n) {
    const wrap = el('div', { class: 'sources' });
    const myCol = colIndex(n.column);
    const sources = new Set(Model.sourcesOf(state, n.id));
    // Boxes in earlier chain columns (not the problem column).
    const candidates = state.nodes.filter((m) => m.column !== 'problem' && colIndex(m.column) < myCol);
    const prevKey = Model.COLUMN_KEYS[myCol - 1];
    const near = candidates.filter((m) => m.column === prevKey);
    const far = candidates.filter((m) => m.column !== prevKey);

    wrap.append(el('div', { class: 'sources-title', text: 'What leads to this box? (tick)' }));
    const chip = (m) => {
      const id = 'src-' + n.id + '-' + m.id;
      const cb = el('input', { type: 'checkbox', id, checked: sources.has(m.id) });
      cb.addEventListener('change', () => toggleLink(m.id, n.id, cb.checked));
      return el('label', { class: 'chip chip-' + m.column, for: id }, cb,
        el('span', { 'data-chip-label': m.id, text: shortLabel(m) }));
    };
    const nearWrap = el('div', { class: 'chips' });
    if (near.length) near.forEach((m) => nearWrap.append(chip(m)));
    else nearWrap.append(el('span', { class: 'small muted', text: 'Add boxes to the column on the left first.' }));
    wrap.append(nearWrap);

    if (far.length) {
      const anyFarTicked = far.some((m) => sources.has(m.id));
      const det = el('details', { class: 'far', open: anyFarTicked });
      det.append(el('summary', { text: 'Boxes from other columns' }));
      const farWrap = el('div', { class: 'chips' });
      far.forEach((m) => farWrap.append(chip(m)));
      det.append(farWrap);
      wrap.append(det);
    }

    return wrap;
  }

  function renderExternals() {
    const list = $('#external-list');
    list.textContent = '';
    if (!state.externals.length) list.append(el('p', { class: 'empty', text: 'No external factors yet.' }));
    for (const x of state.externals) {
      const ta = el('textarea', { class: 'box-label', rows: 1, 'aria-label': 'External factor ' + x.id, placeholder: 'e.g. Changes in government policy' });
      ta.value = x.label;
      ta.addEventListener('input', () => {
        x.label = ta.value;
        formChanged();
      });
      list.append(
        el('div', { class: 'box external', 'data-id': x.id },
          el('div', { class: 'box-head' },
            el('span', { class: 'box-id', text: x.id }),
            el('span', { class: 'spacer' }),
            el('button', { type: 'button', class: 'icon danger', title: 'Delete', 'aria-label': 'Delete factor ' + x.id, text: '✕',
              onclick: () => {
                state.externals = state.externals.filter((y) => y !== x);
                renderExternals();
                formChanged();
              } })
          ),
          ta
        )
      );
    }
  }

  // ---- form actions -----------------------------------------------------------------
  function addNode(column) {
    const id = Model.newId(state, column);
    // keep boxes of a column together, in order
    let at = state.nodes.length;
    for (let i = state.nodes.length - 1; i >= 0; i--) {
      if (colIndex(state.nodes[i].column) <= colIndex(column)) {
        at = i + 1;
        break;
      }
      at = i;
    }
    state.nodes.splice(at, 0, { id, column, label: '' });
    renderForm();
    formChanged();
    const ta = document.querySelector('.box[data-id="' + CSS.escape(id) + '"] textarea');
    if (ta) ta.focus();
  }

  /** An "Are you sure?" row shown in the page, placed just after `place`.
      (Not window.confirm: some browsers block pop-ups and then always answer "no".) */
  function confirmInline(place, message, yesText, onYes) {
    const next = place.nextElementSibling;
    if (next && next.classList.contains('confirm-row')) next.remove();
    const row = el('div', { class: 'confirm-row', role: 'group', 'aria-label': message },
      el('span', { class: 'confirm-text', text: message }),
      el('button', { type: 'button', class: 'btn btn-small btn-danger confirm-yes', text: yesText,
        onclick: () => { row.remove(); onYes(); } }),
      el('button', { type: 'button', class: 'btn btn-small confirm-no', text: 'Cancel', onclick: () => row.remove() })
    );
    place.after(row);
    row.querySelector('.confirm-yes').focus();
  }

  function deleteNode(n, head) {
    const hasText = (n.label || '').trim().length > 0;
    const hasAssumptions = !!state.toc && (state.toc.assumptions.some((x) => x.from === n.id || x.to === n.id) ||
      state.toc.rationale.some((r) => r.from === n.id || r.to === n.id));
    const message = hasAssumptions ? 'Delete this box, its arrows and their assumptions?' : 'Delete this box and its arrows?';
    if (hasText || hasAssumptions) confirmInline(head, message, 'Delete', () => removeNode(n));
    else removeNode(n);
  }

  function removeNode(n) {
    state.nodes = state.nodes.filter((m) => m !== n);
    state.links = state.links.filter((l) => l.from !== n.id && l.to !== n.id);
    // The assumptions on its arrows go too
    // (an arrow that is only unticked keeps them).
    if (state.toc) {
      state.toc.assumptions = state.toc.assumptions.filter((x) => x.from !== n.id && x.to !== n.id);
      state.toc.rationale = state.toc.rationale.filter((r) => r.from !== n.id && r.to !== n.id);
    }
    renderForm();
    formChanged();
  }

  function moveNode(n, dir) {
    const same = state.nodes.filter((m) => m.column === n.column);
    const i = same.indexOf(n);
    const other = same[i + dir];
    if (!other) return;
    const a = state.nodes.indexOf(n);
    const b = state.nodes.indexOf(other);
    state.nodes[a] = other;
    state.nodes[b] = n;
    renderForm();
    formChanged();
  }

  function toggleLink(from, to, on) {
    state.links = state.links.filter((l) => !(l.from === from && l.to === to));
    if (on) state.links.push({ from, to });
    renderToc();
    formChanged();
  }

  // ---- the theory of change tab ---------------------------------------------------------
  function renderToc() {
    const toc = state.toc || { rationale: [], assumptions: [] };
    const list = $('#toc-rationale-list');
    list.textContent = '';
    const whole = toc.rationale.filter((r) => !r.from);
    if (!whole.length) list.append(el('p', { class: 'empty', text: 'No rationale for the whole programme yet.' }));
    whole.forEach((r, i) =>
      list.append(tocItem(r, (i + 1) + '.', 'Why should the whole programme work?', () => removeTocItem('rationale', r)))
    );
    renderPaths();
  }

  /** The paths (arrows), grouped by step (from one column to the next). Each path can have rationale and
      practical assumptions. A path with assumptions gets a number (P1, P2 …), the same as on the diagram. */
  function renderPaths() {
    const wrap = $('#toc-paths');
    wrap.textContent = '';
    const toc = state.toc || { rationale: [], assumptions: [] };
    const paths = Rules.tocPaths(state);
    if (!paths.length) wrap.append(el('p', { class: 'empty', text: 'No arrows yet. Link some boxes in the Logic model tab first.' }));
    const colOf = (id) => (nodeById(id) || {}).column;
    const on = (p) => (x) => x.from === p.from && x.to === p.to;
    for (const st of Model.STEPS) {
      const mine = paths.filter((p) => colOf(p.from) === st.from);
      if (!mine.length) continue;
      const from = Model.COLUMNS.find((c) => c.key === st.from);
      const to = Model.COLUMNS.find((c) => c.key === st.to);
      const used = mine.filter((p) => p.num).length;
      const det = el('details', { class: 'toc-step', 'data-step': st.key, open: used > 0 },
        el('summary', {},
          el('span', { class: 'col-tag col-' + st.from, text: from.title }), ' → ',
          el('span', { class: 'col-tag col-' + st.to, text: to.title }),
          used ? el('span', { class: 'count', text: used + ' in use' }) : null)
      );
      for (const p of mine) {
        const add = (listName, prefix, text) => el('button', { type: 'button', class: 'btn btn-small',
          'data-add': listName + ':' + p.from + '>' + p.to, text,
          onclick: () => addTocItem(listName, prefix, { from: p.from, to: p.to }) });
        const row = el('div', { class: 'toc-path', 'data-path': p.from + '>' + p.to },
          el('div', { class: 'toc-path-name' },
            p.num ? el('span', { class: 'toc-marker', text: 'P' + p.num }) : null,
            el('span', { 'data-chip-label': p.from, text: shortLabel(nodeById(p.from)) }), ' → ',
            el('span', { 'data-chip-label': p.to, text: shortLabel(nodeById(p.to)) }))
        );
        toc.rationale.filter(on(p)).forEach((x) => row.append(
          tocItem(x, 'Rationale', 'Why do we believe this step works?', () => removeTocItem('rationale', x), 'rationale')));
        toc.assumptions.filter(on(p)).forEach((x) => row.append(
          tocItem(x, 'Practical', 'What must be in place for this step to work?', () => removeTocItem('assumptions', x), 'practical')));
        row.append(el('div', { class: 'toc-path-actions' }, add('rationale', 'r', '+ Rationale'), add('assumptions', 'c', '+ Practical')));
        det.append(row);
      }
      wrap.append(det);
    }
    // Assumptions whose arrow was removed in the form: kept, so no text is lost, until deleted here.
    const loose = [];
    for (const [listName, kind] of [['rationale', 'Rationale'], ['assumptions', 'Practical']]) {
      for (const x of toc[listName]) {
        if (x.from && !paths.some((p) => on(p)(x))) loose.push({ x, listName, kind });
      }
    }
    if (loose.length) {
      const box = el('div', { class: 'toc-loose' },
        el('h4', { text: 'Not attached any more' }),
        el('p', { class: 'col-help', text: 'The arrow for these was removed. They are not drawn. Delete them, or link the boxes again.' }));
      for (const { x, listName, kind } of loose) box.append(tocItem(x, kind, '', () => removeTocItem(listName, x), kind.toLowerCase()));
      wrap.append(box);
    }
  }

  /** One assumption: its label ("1." or "Rationale"), a text box and a delete button. */
  function tocItem(item, label, placeholder, onDelete, kind) {
    const ta = el('textarea', { class: 'box-label', rows: 2, 'aria-label': label + ' assumption', placeholder });
    ta.value = item.text;
    ta.addEventListener('input', () => {
      item.text = ta.value;
      formChanged();
    });
    return el('div', { class: 'box toc-item' + (kind ? ' toc-' + kind : ''), 'data-id': item.id },
      el('div', { class: 'box-head' },
        el('span', { class: 'toc-num', text: label }),
        el('span', { class: 'spacer' }),
        el('button', { type: 'button', class: 'icon danger', title: 'Delete', 'aria-label': 'Delete ' + label + ' assumption', text: '✕',
          onclick: (e) => {
            const head = e.currentTarget.parentElement;
            if ((item.text || '').trim()) confirmInline(head, 'Delete this assumption?', 'Delete', onDelete);
            else onDelete();
          } })
      ),
      ta
    );
  }

  /** Add an assumption to the rationale or causal list, then show the theory of change diagram. */
  function addTocItem(listName, prefix, extra) {
    const toc = Model.tocOf(state);
    const item = { id: Model.newTocId(state, prefix), text: '', ...extra };
    toc[listName].push(item);
    view = 'toc';
    renderToc();
    formChanged();
    const ta = document.querySelector('#pane-toc .toc-item[data-id="' + CSS.escape(item.id) + '"] textarea');
    if (ta) ta.focus();
  }

  function removeTocItem(listName, item) {
    state.toc[listName] = state.toc[listName].filter((x) => x !== item);
    renderToc();
    formChanged();
  }

  // ---- which diagram is showing ----------------------------------------------------------
  /** The draw.io code of the diagram that is showing. */
  function shown() {
    return view === 'toc' && report.toc ? report.toc : report;
  }

  function setView(v) {
    view = v;
    renderReport();
  }

  function updateViewSwitch() {
    const hasToc = !!(report && report.toc);
    $('#view-switch').hidden = !hasToc;
    const isToc = hasToc && view === 'toc';
    $('#btn-view-lm').setAttribute('aria-pressed', String(!isToc));
    $('#btn-view-toc').setAttribute('aria-pressed', String(isToc));
    $('#diagram').setAttribute('aria-label', isToc ? 'Theory of change diagram' : 'Logic model diagram');
  }

  // ---- showing the report ---------------------------------------------------------
  function labelOf(id) {
    const n = report && report.model.nodes.find((m) => m.id === id);
    return n ? n.label : id;
  }

  function renderReport() {
    if (!report) return;
    try {
      diagram.render(shown().graphXml);
    } catch (e) {
      showError('The diagram could not be drawn: ' + e.message);
    }
    clearHighlight();
    updateViewSwitch();
    $('#xml-output').value = shown().graphXml;
    renderIssues();
    renderPathways();
    renderStatements();
    markFormIssues();
    if (whatIf) whatIf.reportChanged(report);
  }

  function renderIssues() {
    const list = $('#issues');
    list.textContent = '';
    const count = { error: 0, warning: 0, tip: 0 };
    for (const i of report.issues) count[i.severity]++;
    const summary = $('#check-summary');
    summary.textContent = '';
    summary.append(
      el('span', { class: 'pill pill-error', text: count.error + ' error' + (count.error === 1 ? '' : 's') }),
      el('span', { class: 'pill pill-warning', text: count.warning + ' warning' + (count.warning === 1 ? '' : 's') }),
      el('span', { class: 'pill pill-tip', text: count.tip + ' tip' + (count.tip === 1 ? '' : 's') })
    );
    if (!report.issues.length) {
      list.append(el('li', { class: 'issue ok', text: '✓ No problems found. The logic model hangs together.' }));
      return;
    }
    const icon = { error: '✖', warning: '▲', tip: '💡' };
    for (const i of report.issues) {
      const li = el('li', { class: 'issue issue-' + i.severity, 'data-code': i.code },
        el('span', { class: 'issue-icon', 'aria-hidden': 'true', text: icon[i.severity] }),
        el('span', { class: 'sr-only', text: i.severity + ': ' }),
        el('span', { class: 'issue-text', text: i.message })
      );
      if (i.ids && i.ids.length) {
        li.append(el('button', { type: 'button', class: 'btn btn-tiny', text: 'Show',
          onclick: () => showHighlight(i.ids, 'Showing: ' + i.ids.map(labelOf).join(', ')) }));
      }
      list.append(li);
    }
  }

  // ---- pathways: what leads to each box ------------------------------------------
  function statusOf(id) {
    return report && report.status.find((s) => s.id === id);
  }

  /** Highlight a box and every box that leads to it. */
  function showPath(id) {
    const s = statusOf(id);
    const n = report.model.nodes.find((m) => m.id === id);
    if (!n) return;
    if (!s) {
      const why = n.column === 'input' ? 'Inputs are resources, so nothing leads to them.' : 'The problem box explains the need; it is not part of the chain.';
      showHighlight([id], '“' + n.label + '”. ' + why, id);
      return;
    }
    const count = s.path.length - 1;
    let msg = 'Pathway to “' + n.label + '”: ' + count + (count === 1 ? ' box leads' : ' boxes lead') + ' to it.';
    if (!s.achieved) msg += ' It cannot be achieved yet – press “Why?” to see where the chain breaks.';
    showHighlight(s.path, msg, id);
  }

  function showWhy(id) {
    const s = statusOf(id);
    if (!s || s.achieved) return;
    showHighlight([id].concat(s.blockers, s.roots),
      '“' + labelOf(id) + '” cannot be achieved. Highlighted: the box, what it is missing, and where the chain breaks.', id);
  }

  function renderPathways() {
    const groups = [
      ['long', '#path-long'],
      ['medium', '#path-medium'],
      ['short', '#path-short'],
    ];
    const other = $('#path-other');
    other.textContent = '';
    for (const [, sel] of groups) $(sel).textContent = '';
    const item = (n) => {
      const s = statusOf(n.id);
      const li = el('li', { class: 'ach ' + (s.achieved ? 'yes' : 'no'), 'data-id': n.id },
        el('span', { class: 'ach-icon', 'aria-hidden': 'true', text: s.achieved ? '✓' : '✗' }),
        el('span', { class: 'sr-only', text: s.achieved ? 'can be achieved: ' : 'cannot be achieved: ' }),
        el('span', { class: 'ach-label', text: n.label || '(empty box)' }),
        el('span', { class: 'ach-actions' },
          el('button', { type: 'button', class: 'btn btn-tiny', text: 'Show path', onclick: () => showPath(n.id) }),
          s.achieved ? null : el('button', { type: 'button', class: 'btn btn-tiny', text: 'Why?', onclick: () => showWhy(n.id) })
        )
      );
      return li;
    };
    for (const n of report.model.nodes) {
      if (!statusOf(n.id)) continue;
      const group = groups.find(([col]) => col === n.column);
      if (group) $(group[1]).append(item(n));
      else other.append(item(n));
    }
    for (const [col, sel] of groups) {
      if (!$(sel).children.length) {
        const name = Model.COLUMNS.find((c) => c.key === col).title.toLowerCase();
        $(sel).append(el('li', { class: 'muted small', text: 'No ' + name + ' yet.' }));
      }
    }
  }

  function renderStatements() {
    const list = $('#statements');
    list.textContent = '';
    if (!report.statements.length) list.append(el('li', { class: 'muted', text: 'Link some boxes to see the statements.' }));
    for (const s of report.statements) list.append(el('li', { text: s.text }));
  }

  /** Put a coloured edge on form boxes that have errors or warnings. */
  function markFormIssues() {
    document.querySelectorAll('.box.has-error, .box.has-warning').forEach((b) => b.classList.remove('has-error', 'has-warning'));
    for (const i of report.issues) {
      if (i.severity === 'tip') continue;
      for (const id of i.ids || []) {
        const b = document.querySelector('#form-columns .box[data-id="' + CSS.escape(id) + '"]');
        if (b) b.classList.add(i.severity === 'error' ? 'has-error' : 'has-warning');
      }
    }
  }

  function showHighlight(ids, message, activeId) {
    diagram.highlight(ids);
    $('#highlight-bar').hidden = false;
    $('#highlight-text').textContent = message;
    document.querySelectorAll('.pathways .ach.active').forEach((li) => li.classList.remove('active'));
    if (activeId) {
      const li = document.querySelector('.pathways .ach[data-id="' + CSS.escape(activeId) + '"]');
      if (li) li.classList.add('active');
    }
  }

  function clearHighlight() {
    diagram.highlight(null);
    $('#highlight-bar').hidden = true;
    document.querySelectorAll('.pathways .ach.active').forEach((li) => li.classList.remove('active'));
  }

  // ---- export ---------------------------------------------------------------------------
  function fileBase() {
    const t = (report && report.model.title) || state.title || 'logic-model';
    return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'logic-model';
  }

  /** File name for a diagram download: the programme name, plus "theory-of-change" for that drawing. */
  function diagramBase() {
    return fileBase() + (shown() === report ? '' : '-theory-of-change');
  }

  function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportStatus(msg, good) {
    const s = $('#export-status');
    s.textContent = msg;
    s.className = 'status ' + (good ? 'good' : 'bad');
    clearTimeout(exportStatus.t);
    exportStatus.t = setTimeout(() => (s.textContent = ''), 6000);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (e) {
      // Older browsers or file:// pages: copy through a hidden text box.
      const ta = el('textarea', { style: 'position:fixed;left:-9999px;top:0' });
      ta.value = value;
      document.body.append(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e2) {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  }

  function needReport() {
    if (!report) {
      exportStatus('Nothing to export yet.', false);
      return false;
    }
    return true;
  }

  function wireExports() {
    $('#btn-copy-xml').addEventListener('click', async () => {
      if (!needReport()) return;
      const ok = await copyText(shown().graphXml);
      if (ok) exportStatus('Copied! In draw.io: Extras › Edit Diagram…, paste, OK.', true);
      else {
        $('#xml-box').open = true;
        $('#xml-output').select();
        exportStatus('Could not copy automatically. The code is selected below – press Ctrl+C.', false);
      }
    });
    $('#btn-download-drawio').addEventListener('click', () => {
      if (!needReport()) return;
      download(diagramBase() + '.drawio', new Blob([shown().fileXml], { type: 'application/xml' }));
      exportStatus('Downloaded. Open it in draw.io with File › Open.', true);
    });
    $('#btn-download-svg').addEventListener('click', () => {
      if (!needReport()) return;
      clearHighlight();
      download(diagramBase() + '.svg', new Blob([diagram.toSvg().text], { type: 'image/svg+xml' }));
      exportStatus('SVG downloaded.', true);
    });
    $('#btn-download-png').addEventListener('click', async () => {
      if (!needReport()) return;
      clearHighlight();
      try {
        const blob = await diagram.toPng();
        download(diagramBase() + '.png', blob);
        exportStatus('PNG downloaded.', true);
      } catch (e) {
        exportStatus('PNG failed (' + e.message + '). Try SVG or open in draw.io.', false);
      }
    });
    $('#btn-open-drawio').addEventListener('click', () => {
      if (!needReport()) return;
      // draw.io opens a diagram passed in the address after "#R".
      const url = 'https://app.diagrams.net/?splash=0#R' + encodeURIComponent(shown().fileXml);
      window.open(url, '_blank', 'noopener');
    });
    $('#btn-zoom-in').addEventListener('click', () => diagram.zoomIn());
    $('#btn-zoom-out').addEventListener('click', () => diagram.zoomOut());
    $('#btn-zoom-fit').addEventListener('click', () => diagram.fit());
    $('#btn-enlarge').addEventListener('click', () => setEnlarged(!isEnlarged()));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isEnlarged()) setEnlarged(false);
    });
    $('#btn-clear-highlight').addEventListener('click', clearHighlight);
    $('#btn-view-lm').addEventListener('click', () => setView('lm'));
    $('#btn-view-toc').addEventListener('click', () => setView('toc'));
  }

  /** Large view: the diagram panel fills the window. */
  function isEnlarged() {
    return $('.diagram-panel').classList.contains('enlarged');
  }

  function setEnlarged(on) {
    $('.diagram-panel').classList.toggle('enlarged', on);
    document.body.classList.toggle('diagram-enlarged', on);
    const btn = $('#btn-enlarge');
    btn.textContent = on ? 'Close large view' : 'Enlarge';
    btn.title = on ? 'Back to the normal view (Esc)' : 'Show the diagram across the whole window';
    btn.setAttribute('aria-pressed', String(on));
    diagram.setEnlarged(on);
  }

  // ---- saving the .json file ------------------------------------------------------------
  /** A name for a new file: the programme name and today's date, e.g. my-programme-2026-09-30.json */
  function suggestedFileName() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return fileBase() + '-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
  }

  /** Clean up a typed file name and make sure it ends in .json. */
  function cleanFileName(name) {
    let n = String(name || '').trim().replace(/[\\/:*?"<>|]+/g, '-');
    if (!n) return '';
    if (!/\.json$/i.test(n)) n += '.json';
    return n;
  }

  /** Save .json file: let people choose the name, so an older file is not replaced by mistake.
      Chrome and Edge show the computer's own "Save as" window (name and folder).
      Other browsers get a small name box in the page, then a normal download. */
  async function saveJson() {
    const text = Model.toJSON(state);
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: suggestedFileName(),
          types: [{ description: 'Logic model (.json)', accept: { 'application/json': ['.json'] } }],
        });
        const w = await handle.createWritable();
        await w.write(text);
        await w.close();
        saveDone('Saved as ' + handle.name + '. To carry on later, press Open .json file and choose it.');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // the person pressed Cancel
        // Anything else (e.g. not allowed here): fall back to the name box.
      }
    }
    askFileName(text);
  }

  /** A short "Saved" note under the top buttons, which goes away by itself. */
  function saveDone(message) {
    const place = $('.top-actions');
    const next = place.nextElementSibling;
    if (next && next.classList.contains('confirm-row')) next.remove();
    const row = el('div', { class: 'confirm-row save-row save-done', role: 'status', text: '✓ ' + message });
    place.after(row);
    setTimeout(() => row.remove(), 8000);
  }

  function askFileName(text) {
    const place = $('.top-actions');
    const next = place.nextElementSibling;
    if (next && next.classList.contains('confirm-row')) next.remove();
    const input = el('input', { type: 'text', id: 'save-name', class: 'save-name', 'aria-label': 'File name', autocomplete: 'off' });
    input.value = suggestedFileName();
    const doSave = () => {
      const name = cleanFileName(input.value);
      if (!name) {
        input.focus();
        return;
      }
      row.remove();
      download(name, new Blob([text], { type: 'application/json' }));
      saveDone('Saved as ' + name + ' (look in your Downloads folder). To carry on later, press Open .json file and choose it.');
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doSave();
      if (e.key === 'Escape') row.remove();
    });
    const row = el('div', { class: 'confirm-row save-row', role: 'group', 'aria-label': 'Save your work' },
      el('label', { class: 'confirm-text', for: 'save-name', text: 'File name' }),
      input,
      el('button', { type: 'button', class: 'btn btn-small btn-primary save-yes', text: 'Save', onclick: doSave }),
      el('button', { type: 'button', class: 'btn btn-small confirm-no', text: 'Cancel', onclick: () => row.remove() })
    );
    place.after(row);
    input.focus();
    // Select the name without ".json", so typing replaces it.
    input.setSelectionRange(0, input.value.length - 5);
  }

  // ---- tabs, files, examples ------------------------------------------------------------
  function wireTabs() {
    const tabs = ['form', 'toc', 'whatif', 'help'];
    for (const t of tabs) {
      $('#tab-' + t).addEventListener('click', () => {
        for (const u of tabs) {
          $('#tab-' + u).classList.toggle('active', u === t);
          $('#tab-' + u).setAttribute('aria-selected', String(u === t));
          $('#pane-' + u).hidden = u !== t;
        }
        if (t === 'toc') {
          renderToc(); // box texts may have changed in the form
          if (report && report.toc && view !== 'toc') setView('toc');
        }
      });
    }
  }

  function wireEditor() {
    $('#title-input').addEventListener('input', (e) => {
      state.title = e.target.value;
      formChanged();
    });
    $('#btn-add-rationale').addEventListener('click', () => addTocItem('rationale', 'r'));
    $('#btn-add-external').addEventListener('click', () => {
      const id = Model.newId(state, 'external');
      state.externals.push({ id, label: '' });
      renderExternals();
      formChanged();
      const ta = document.querySelector('#external-list .box[data-id="' + id + '"] textarea');
      if (ta) ta.focus();
    });
    $('#example-select').addEventListener('change', (e) => {
      const v = e.target.value;
      e.target.value = '';
      if (!v) return;
      // The page and js/examples.js can be out of step when the browser keeps an older copy of one of them.
      if (v !== 'blank' && !EXAMPLES[v]) {
        showError('This example could not be loaded, because your browser is still using an older copy of the app.',
          'Refresh the page to get the newest version (Ctrl+Shift+R, or Cmd+Shift+R on a Mac). Your current model is unchanged.');
        return;
      }
      const name = v === 'blank' ? 'a blank logic model' : 'the example';
      confirmInline($('.top-actions'), 'Replace the current logic model with ' + name + '?', 'Replace', () => {
        if (v === 'blank') loadState(Model.emptyState());
        else loadState(EXAMPLES[v]);
      });
    });
    $('#btn-save-json').addEventListener('click', saveJson);
    $('#btn-open-json').addEventListener('click', () => $('#file-json').click());
    $('#file-json').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      loadText(await file.text());
    });
  }

  // ---- start ------------------------------------------------------------------------------
  function start() {
    diagram = window.LMDiagram.create($('#diagram'));
    // Click a box in the diagram to see its pathway; click empty space to clear.
    diagram.onBoxClick((id) => (id ? showPath(id) : clearHighlight()));
    whatIf = window.LMWhatIf.init({ highlight: showHighlight, clearHighlight });
    wireTabs();
    wireEditor();
    wireExports();
    const saved = loadLocal();
    let data = null;
    if (saved && saved.trim()) {
      try {
        data = Model.fromJSON(saved);
      } catch (e) {
        data = null; // the saved copy is damaged: start from the example
      }
    }
    loadState(data || EXAMPLES.senior_befriending);
    document.body.classList.add('ready');
  }

  // Exposed for the browser tests.
  window.LMApp = {
    getReport: () => report,
    getState: () => state,
    getText: () => Model.toJSON(state),
    loadText,
    loadState,
    diagram: () => diagram,
    whatIf: () => whatIf,
    getView: () => view,
    runAnalyse,
  };

  start();
})();
