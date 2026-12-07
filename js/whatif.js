/*  whatif.js
    The "What if" tab. Two questions, answered by Prolog:
      1. What if we lose one box?   which outcomes could no longer be reached
      2. Which boxes matter most?   boxes ranked by how many outcomes depend on them

    Prolog (Tau Prolog) and prolog/whatif.pl are loaded only the first time
    the tab is opened, so the rest of the app stays fast.
*/
(function () {
  'use strict';

  // Loaded in this order the first time the tab is opened.
  const SCRIPTS = ['vendor/tau-prolog/core.js', 'vendor/tau-prolog/lists.js', 'js/whatif-lib.js', 'js/prolog-engine.js'];
  const OUTCOME_COLUMNS = ['short', 'medium', 'long'];
  const COLUMN_NAME = {
    input: 'Input',
    activity: 'Activity',
    output: 'Output',
    short: 'Short-term outcome',
    medium: 'Medium-term outcome',
    long: 'Long-term outcome',
  };

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs, ...children) => {
    const e = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'style') e.setAttribute('style', v);
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, '');
        else if (v !== false && v != null) e.setAttribute(k, v);
      }
    }
    for (const c of children) if (c != null) e.append(c);
    return e;
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Could not load ' + src));
      document.head.append(s);
    });
  }

  function init(api) {
    let engine = null;
    let loading = null;
    let report = null;
    let dirty = true; // the model changed since the answers were made
    let timer = null;
    let lossRun = 0;
    let rankRun = 0;
    let lastLoss = null; // { id, lost } for "Show on diagram"

    const visible = () => !$('#pane-whatif').hidden;
    const nodeOf = (id) => report && report.model.nodes.find((n) => n.id === id);
    const labelOf = (id) => {
      const n = nodeOf(id);
      return n ? n.label || '(empty box)' : id;
    };
    const quote = (id) => '“' + labelOf(id) + '”';
    /** Outcomes that can be reached now (the most that could be lost). */
    const reachedOutcomes = () =>
      report.status.filter((s) => s.achieved && OUTCOME_COLUMNS.includes(nodeOf(s.id).column)).length;

    function status(text) {
      $('#whatif-status').textContent = text || '';
    }

    // One message per source ('load', 'loss', 'rank'), so a good answer clears only its own.
    const errors = {};
    function showError(source, message) {
      errors[source] = message || '';
      const shown = errors.load || errors.loss || errors.rank;
      const box = $('#whatif-error');
      box.hidden = !shown;
      box.textContent = '';
      if (shown) box.append(el('strong', { text: 'There is a problem. ' }), el('span', { text: shown }));
    }

    function colTag(id) {
      const n = nodeOf(id);
      return n ? el('span', { class: 'col-tag col-' + n.column, text: COLUMN_NAME[n.column] || n.column }) : null;
    }

    // ---- loading Prolog -------------------------------------------------------------
    function ensureEngine() {
      if (engine) return Promise.resolve(engine);
      if (!loading) {
        status('Loading…');
        loading = SCRIPTS.reduce((p, src) => p.then(() => loadScript(src)), Promise.resolve())
          .then(() => {
            engine = window.LMPrologEngine.createEngine({ pl: window.pl, library: window.LM_WHATIF_PL });
            status('');
            showError('load', '');
            return engine;
          })
          .catch((e) => {
            loading = null;
            status('');
            showError('load', 'The what-if questions could not be loaded (' + e.message + ').');
            throw e;
          });
      }
      return loading;
    }

    async function open() {
      try {
        await ensureEngine();
      } catch (e) {
        return;
      }
      if (dirty) refresh();
    }

    function refresh() {
      if (!engine || !report) return;
      dirty = false;
      runLoss(false);
      runRanking();
    }

    // ---- 1. What if we lose one box? ------------------------------------------------------
    function fillBoxSelect() {
      const select = $('#whatif-box');
      const keep = select.value;
      select.textContent = '';
      select.append(el('option', { value: '', text: 'Choose a box…' }));
      for (const col of window.LMModel.COLUMNS) {
        if (col.key === 'problem') continue;
        const inCol = report.model.nodes.filter((n) => n.column === col.key);
        if (!inCol.length) continue;
        const group = el('optgroup', { label: col.title });
        for (const n of inCol) group.append(el('option', { value: n.id, text: n.label || '(empty box) ' + n.id }));
        select.append(group);
      }
      if (report.model.nodes.some((n) => n.id === keep && n.column !== 'problem')) select.value = keep;
    }

    function showLoss() {
      if (!lastLoss) return;
      const { id, lost } = lastLoss;
      api.highlight(
        [id].concat(lost),
        lost.length
          ? 'If ' + quote(id) + ' is lost, these outcomes can no longer be reached.'
          : 'Nothing is lost if ' + quote(id) + ' is lost.'
      );
    }

    /** highlight: true when the person just chose a box (then the diagram lights up). */
    async function runLoss(highlight) {
      const id = $('#whatif-box').value;
      const box = $('#whatif-loss');
      const my = ++lossRun; // also cancels any answer still on its way
      if (!id) {
        lastLoss = null;
        showError('loss', '');
        box.textContent = '';
        box.append(el('p', { class: 'whatif-empty', text: 'Choose a box to see what happens without it.' }));
        return;
      }
      if (!engine || !report) return;
      const r = report;
      const ans = await engine.lostWithout(r, id);
      if (my !== lossRun || r !== report) return; // a newer question, or the model changed
      box.textContent = '';
      if (!ans.ok) {
        showError('loss', ans.error.message);
        return;
      }
      showError('loss', '');
      lastLoss = { id, lost: ans.lost };
      const total = reachedOutcomes();
      const n = ans.lost.length;
      const answer = el('p', { class: 'whatif-answer ' + (n ? 'is-loss' : 'is-safe') });
      if (n) {
        answer.append(
          'If ', el('strong', { text: quote(id) }), ' is lost, ',
          el('strong', { text: n + ' of your ' + total + ' outcomes' }), ' can no longer be reached.'
        );
      } else {
        answer.append('If ', el('strong', { text: quote(id) }), ' is lost, every outcome can still be reached.');
      }
      box.append(answer);
      if (n) {
        box.append(
          el('ul', { class: 'lost-chips', 'aria-label': 'Outcomes that would be lost' },
            ...ans.lost.map((o) => el('li', { class: 'lost-chip col-' + nodeOf(o).column, text: labelOf(o) }))
          )
        );
      }
      box.append(el('button', { type: 'button', class: 'btn btn-small', text: 'Show on diagram', onclick: showLoss }));
      if (highlight) showLoss();
    }

    // ---- 2. Which boxes matter most? --------------------------------------------------------
    async function runRanking() {
      const my = ++rankRun;
      if (!engine || !report) return;
      const r = report;
      const list = $('#whatif-ranking');
      list.textContent = '';
      list.append(el('li', { class: 'whatif-empty', text: 'Working it out…' }));
      const ans = await engine.critical(r);
      if (my !== rankRun || r !== report) return; // a newer run, or the model changed
      list.textContent = '';
      if (!ans.ok) {
        showError('rank', ans.error.message);
        return;
      }
      showError('rank', '');
      const total = reachedOutcomes();
      if (!ans.critical.length) {
        list.append(
          el('li', { class: 'whatif-empty',
            text: total ? 'No single box would stop an outcome from being reached.' : 'No outcome can be reached yet, so nothing depends on any box.' })
        );
        return;
      }
      for (const c of ans.critical.slice(0, 10)) {
        const pct = total ? Math.round((100 * c.count) / total) : 0;
        const msg = 'If ' + quote(c.id) + ' is lost, ' + c.count + ' of your ' + total + ' outcomes can no longer be reached.';
        const row = el('button', {
          type: 'button',
          class: 'rank-row',
          'data-id': c.id,
          'aria-label': labelOf(c.id) + ': ' + c.count + ' of ' + total + ' outcomes depend on it. Show on diagram.',
          onclick: () => {
            list.querySelectorAll('.rank-row.active').forEach((r) => r.classList.remove('active'));
            row.classList.add('active');
            api.highlight([c.id].concat(c.lost), msg);
          },
        },
          el('span', { class: 'rank-name' }, el('span', { class: 'rank-label', text: labelOf(c.id) }), colTag(c.id)),
          el('span', { class: 'rank-bar', 'aria-hidden': 'true' }, el('span', { class: 'rank-fill', style: 'width:' + pct + '%' })),
          el('span', { class: 'rank-count', text: c.count + ' of ' + total })
        );
        list.append(el('li', {}, row));
      }
    }

    // ---- wiring ---------------------------------------------------------------------------
    // Prolog may still be loading (or have failed) when a box is chosen.
    $('#whatif-box').addEventListener('change', () => ensureEngine().then(() => runLoss(true), () => {}));
    // The Logic model / Theory of change / What if / Help tabs are switched by app.js; wait for that first.
    $('#tab-whatif').addEventListener('click', () => setTimeout(open, 0));

    return {
      /** The model was checked again (by rules.js). */
      reportChanged(r) {
        report = r;
        fillBoxSelect();
        dirty = true;
        clearTimeout(timer);
        if (engine && visible()) timer = setTimeout(refresh, 300);
      },
      open,
      isLoaded: () => !!engine,
    };
  }

  window.LMWhatIf = { init };
})();
