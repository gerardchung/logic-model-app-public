/*  rules.js
    The "brain" of the Logic Model Builder, in plain JavaScript.

    analyse(state) takes the form data:
      { title, nodes: [{ id, column, label }], links: [{ from, to }], externals: [{ id, label }],
        toc: { rationale: [{ id, text, from?, to? }], assumptions: [{ id, text, from, to }] } }   (toc is optional)
    and returns a report:
      { model, issues, status, statements, graphXml, fileXml, toc }
    report.toc is null, or { graphXml, fileXml } for the theory of change diagram.

    Steps:
      1. clean the data            (prepare)
      2. check the model           (issues)
      3. work out which boxes can be reached, and the pathway to each
      4. draw it                   (layout.js)

    Every arrow into a box is needed: a box is reached only when all the boxes
    that lead to it are reached.

    Works in the browser (window.LMRules) and in Node (require) for tests.
*/
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(require('./layout.js'));
  } else {
    root.LMRules = factory(root.LMLayout);
  }
})(typeof self !== 'undefined' ? self : this, function (Layout) {
  'use strict';

  // ---- columns ---------------------------------------------------------------
  // fill / stroke are the draw.io colours for each column.
  const COLUMNS = [
    { key: 'problem', order: 0, title: 'Problem / Needs', fill: '#f8cecc', stroke: '#b85450' },
    { key: 'input', order: 1, title: 'Inputs', fill: '#dae8fc', stroke: '#6c8ebf' },
    { key: 'activity', order: 2, title: 'Activities', fill: '#d5e8d4', stroke: '#82b366' },
    { key: 'output', order: 3, title: 'Outputs', fill: '#fff2cc', stroke: '#d6b656' },
    { key: 'short', order: 4, title: 'Short-term outcomes', fill: '#ffe6cc', stroke: '#d79b00' },
    { key: 'medium', order: 5, title: 'Medium-term outcomes', fill: '#e1d5e7', stroke: '#9673a6' },
    { key: 'long', order: 6, title: 'Long-term outcomes / Impact', fill: '#d0cee2', stroke: '#56517e' },
  ];
  const COLUMN_BY_KEY = new Map(COLUMNS.map((c) => [c.key, c]));
  const COLUMN_KEYS = COLUMNS.map((c) => c.key);
  const orderOf = (key) => COLUMN_BY_KEY.get(key).order;
  const nameOf = (key) => COLUMN_BY_KEY.get(key).title;
  const isChain = (key) => key !== 'problem'; // the problem column only gives context
  // Steps of the chain, from one column to the next: input>activity, activity>output, …
  const STEPS = COLUMNS.slice(2).map((c, i) => ({ key: COLUMNS[i + 1].key + '>' + c.key, from: COLUMNS[i + 1].key, to: c.key }));

  // ---- small helpers ---------------------------------------------------------
  /** An id is a non-empty piece of text. */
  const isId = (x) => typeof x === 'string' && x !== '';

  /** Labels may be text or numbers. Anything else becomes "(not text)". */
  function toText(x) {
    if (typeof x === 'string') return x;
    if (typeof x === 'number' && Number.isFinite(x)) return String(x);
    return '(not text)';
  }

  const idText = (x) => (isId(x) ? x : '?');
  const linkText = (a, b) => idText(a) + ' -> ' + idText(b);
  const isBlank = (s) => /^[ \n\t]*$/.test(s);

  /** Compare two ids the way words are sorted (by character code). */
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  /** Items that appear more than once in a sorted list, each reported once. */
  function repeated(sorted, same) {
    const out = [];
    for (let i = 1; i < sorted.length; i++) {
      if (same(sorted[i], sorted[i - 1]) && !(out.length && same(out[out.length - 1], sorted[i]))) out.push(sorted[i]);
    }
    return out;
  }

  function looksLikeCount(label) {
    const d = label.toLowerCase();
    return ['no. ', 'no of ', 'number of ', '# '].some((p) => d.startsWith(p));
  }

  function looksCountable(label) {
    const d = label.toLowerCase();
    const words = ['no.', 'no ', 'number', '#', 'count', '%', 'percent', 'hours', 'sessions', 'total', 'amount', 'how many'];
    return words.some((w) => d.includes(w)) || /[0-9]/.test(d);
  }

  const NO_SOURCE_HINT = {
    activity: 'no input (resource) supports this activity. Which staff, funding or partners make it possible?',
    output: 'no activity produces this output. Link it to the activity it counts.',
    short: 'nothing leads to this outcome. Which output makes it happen?',
    medium: 'nothing leads to this outcome. Which short-term outcome builds up to it?',
  };

  const DEAD_END_HINT = {
    input: 'this input is not used by any activity.',
    activity: 'this activity has no output. What countable result does it produce?',
    output: 'this output does not lead to any outcome. What change should it cause?',
    short: 'this outcome does not lead to a medium- or long-term outcome.',
    medium: 'this outcome does not lead to a long-term outcome (impact).',
  };

  // ---- 1. cleaning the data --------------------------------------------------
  /** Make cleaned copies: valid boxes, valid arrows, external factors. */
  function prepare(state) {
    const rawNodes = Array.isArray(state.nodes) ? state.nodes.filter((n) => n && typeof n === 'object') : [];
    const rawLinks = Array.isArray(state.links) ? state.links.filter((l) => l && typeof l === 'object') : [];
    const rawExternals = Array.isArray(state.externals) ? state.externals.filter((x) => x && typeof x === 'object') : [];

    // boxes: valid id and known column; the first one wins when ids repeat
    const nodes = [];
    const byId = new Map();
    for (const n of rawNodes) {
      if (!isId(n.id) || !COLUMN_BY_KEY.has(n.column) || byId.has(n.id)) continue;
      const box = { id: n.id, column: n.column, label: toText(n.label) };
      nodes.push(box);
      byId.set(box.id, box);
    }

    // arrows between two chain boxes, no repeats, no self arrows
    const edges = [];
    const seen = new Set();
    for (const l of rawLinks) {
      const a = byId.get(l.from);
      const b = byId.get(l.to);
      if (!a || !b || a === b || !isChain(a.column) || !isChain(b.column)) continue;
      const key = JSON.stringify([a.id, b.id]);
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: a.id, to: b.id });
    }

    const externals = [];
    const xIds = new Set();
    for (const x of rawExternals) {
      if (!isId(x.id) || xIds.has(x.id)) continue;
      xIds.add(x.id);
      externals.push({ id: x.id, label: toText(x.label) });
    }

    const title = state.title == null || state.title === '' ? 'Logic model' : toText(state.title);
    return { title, nodes, edges, externals, byId, rawNodes, rawLinks, toc: prepareToc(state.toc) };
  }

  /** The theory of change part: rationale and causal assumptions with a word id and text.
      A rationale assumption is for the whole programme, or for one path (arrow): { from, to }.
      A practical assumption (in "assumptions") is always for one path.
      Ids are not repeated. Returns null when the model has no theory of change. */
  function prepareToc(toc) {
    if (!toc || typeof toc !== 'object') return null;
    const ids = new Set();
    const items = (list) => (Array.isArray(list) ? list : []).filter((x) => {
      if (!x || typeof x !== 'object' || !isId(x.id) || ids.has(x.id)) return false;
      ids.add(x.id);
      return true;
    });
    const text = (x) => (typeof x.text === 'string' ? x.text : toText(x.text));
    const rationale = items(toc.rationale).map((r) => ({ id: r.id, text: text(r), ...(attachOf(r) || {}) }));
    const assumptions = [];
    for (const a of items(toc.assumptions)) {
      const where = attachOf(a);
      if (where) assumptions.push({ id: a.id, text: text(a), ...where });
    }
    return { rationale, assumptions };
  }

  /** The path (arrow) an assumption is for: { from, to }, or null. */
  function attachOf(a) {
    return isId(a.from) && isId(a.to) ? { from: a.from, to: a.to } : null;
  }

  /** The paths: arrows that can carry assumptions (left to right, between chain boxes), in a fixed order:
      by column, then by the order of the boxes. Paths with rationale or practical assumptions are numbered
      1, 2, 3 … (shown as P1, P2, P3 …); the others have num null. Used by the form and the drawing. */
  function tocPaths(clean) {
    const order = new Map(clean.nodes.map((n, i) => [n.id, i]));
    const col = (id) => orderOf(clean.byId.get(id).column);
    const assumptions = clean.toc ? clean.toc.rationale.concat(clean.toc.assumptions) : [];
    const arrows = clean.edges
      .filter((e) => col(e.to) > col(e.from))
      .sort((a, b) => col(a.from) - col(b.from) || order.get(a.from) - order.get(b.from) || order.get(a.to) - order.get(b.to))
      .map((e) => ({ from: e.from, to: e.to, num: null }));
    let k = 0;
    for (const a of arrows) if (assumptions.some((x) => x.from === a.from && x.to === a.to)) a.num = ++k;
    return arrows;
  }

  // ---- 2. which boxes can be reached, and what leads to each box ----------------
  function makeGraph(clean) {
    const sourcesOf = new Map();
    const targetsOf = new Map();
    for (const n of clean.nodes) {
      sourcesOf.set(n.id, []);
      targetsOf.set(n.id, []);
    }
    for (const e of clean.edges) {
      sourcesOf.get(e.to).push(e.from);
      targetsOf.get(e.from).push(e.to);
    }

    // Every input is available. A box is reached when it has at least one source
    // and ALL its sources are reached. Repeat until nothing new is added, so loops
    // in the model can never make this run forever.
    const achieved = new Set(clean.nodes.filter((n) => n.column === 'input').map((n) => n.id));
    for (;;) {
      const fresh = clean.nodes.filter((n) => {
        if (n.column === 'problem' || achieved.has(n.id)) return false;
        const srcs = sourcesOf.get(n.id);
        return srcs.length > 0 && srcs.every((s) => achieved.has(s));
      });
      if (!fresh.length) break;
      for (const n of fresh) achieved.add(n.id);
    }

    /** The box and every box that leads to it (following arrows backwards). */
    function path(id) {
      const seenIds = [];
      const queue = [id];
      while (queue.length) {
        const n = queue.shift();
        if (seenIds.includes(n)) continue;
        seenIds.push(n);
        queue.push(...sourcesOf.get(n));
      }
      return seenIds;
    }

    /** The sources that stop a box being achieved. */
    const blockers = (id) => sourcesOf.get(id).filter((s) => !achieved.has(s));

    /** Walk back through unreached boxes and find where the chain really breaks
        (a box with nothing leading to it). */
    function rootCauses(id) {
      const seenIds = [];
      const roots = [];
      const queue = [id];
      while (queue.length) {
        const n = queue.shift();
        if (seenIds.includes(n)) continue;
        seenIds.push(n);
        if (sourcesOf.get(n).length === 0) roots.push(n);
        else queue.push(...blockers(n));
      }
      return roots;
    }

    return { sourcesOf, targetsOf, achieved, path, blockers, rootCauses };
  }

  /** One entry for every box that is not a problem or an input. */
  function makeStatus(clean, g) {
    return clean.nodes
      .filter((n) => n.column !== 'problem' && n.column !== 'input')
      .map((n) =>
        g.achieved.has(n.id)
          ? { id: n.id, achieved: true, path: g.path(n.id) }
          : { id: n.id, achieved: false, path: g.path(n.id), blockers: g.blockers(n.id), roots: g.rootCauses(n.id) }
      );
  }

  /** Plain-English "IF ... THEN ..." sentences. */
  function makeStatements(clean, g, quoted) {
    return clean.nodes
      .filter((n) => isChain(n.column) && g.sourcesOf.get(n.id).length > 0)
      .map((n) => ({
        id: n.id,
        text: 'IF ' + g.sourcesOf.get(n.id).map(quoted).join(' AND ') + ' THEN ' + quoted(n.id),
      }));
  }

  // ---- loops (cycles) -----------------------------------------------------------
  /** Every arrow that goes left to right moves to a higher column, so a loop must
      contain an arrow that does NOT move right. For each such arrow B -> A we look
      for a path A -> ... -> B. */
  function findCycles(clean, g) {
    const col = (id) => orderOf(clean.byId.get(id).column);
    const found = [];
    for (const e of clean.edges) {
      const a = e.to;
      const b = e.from;
      if (col(a) > col(b)) continue;
      const p = shortestPath(g, a, b);
      if (p) found.push(rotateToSmallest(p));
    }
    // sort the loops and remove repeats
    const keyOf = (c) => JSON.stringify(c);
    const listCmp = (x, y) => {
      for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return cmp(x[i], y[i]);
      return x.length - y.length;
    };
    found.sort(listCmp);
    return found.filter((c, i) => i === 0 || keyOf(c) !== keyOf(found[i - 1]));
  }

  /** Breadth-first search, so each box is visited once. */
  function shortestPath(g, from, to) {
    const seenIds = new Set([from]);
    const queue = [[from]];
    while (queue.length) {
      const p = queue.shift();
      const last = p[p.length - 1];
      if (last === to) return p;
      for (const m of g.targetsOf.get(last)) {
        if (seenIds.has(m)) continue;
        seenIds.add(m);
        queue.push(p.concat(m));
      }
    }
    return null;
  }

  /** Rotate the loop so it starts at its smallest id (so each loop is reported once). */
  function rotateToSmallest(p) {
    const min = [...p].sort(cmp)[0];
    const i = p.indexOf(min);
    return p.slice(i).concat(p.slice(0, i));
  }

  // ---- 3. checking the model ------------------------------------------------------
  // Each issue: { severity, code, ids, message }
  //   error   - the logic is broken
  //   warning - probably a mistake
  //   tip     - a suggestion from good practice
  function checkModel(clean, g, quoted) {
    const errors = [];
    const warnings = [];
    const tips = [];
    const add = (list, severity, code, ids, message) => list.push({ severity, code, ids, message });

    const nodes = clean.nodes;
    const raw = clean.rawNodes;
    const links = clean.rawLinks;
    const rawExists = (id) => isId(id) && raw.some((n) => n.id === id);
    const rawIs = (id, column) => isId(id) && raw.some((n) => n.id === id && n.column === column);
    const hasBoxes = raw.length > 0;
    const inColumn = (key) => nodes.filter((n) => n.column === key);
    const nameOfCol = (id) => nameOf(clean.byId.get(id).column);
    const colOrder = (id) => orderOf(clean.byId.get(id).column);
    const notAchievedText = (id) => {
      const q = quoted(id);
      const srcs = g.sourcesOf.get(id);
      if (!srcs.length) return { roots: [], message: q + ' cannot be achieved: nothing leads to it.' };
      const missing = g.blockers(id);
      const roots = g.rootCauses(id);
      let m =
        q + (missing.length === 1
          ? ' cannot be achieved, because this box leading to it is not achieved: '
          : ' cannot be achieved, because these boxes leading to it are not achieved: ') +
        missing.map(quoted).join(', ') + '.';
      if (roots.length) m += ' The chain breaks at: ' + roots.map(quoted).join(', ') + ' (nothing leads to it).';
      return { roots, message: m };
    };

    // --- errors about the data itself ---
    if (!raw.length) {
      add(errors, 'error', 'no_boxes', [], 'The logic model has no boxes yet. Add some inputs, activities, outputs and outcomes.');
    }

    for (const n of raw) {
      if (!isId(n.id)) {
        add(errors, 'error', 'bad_id', [],
          'The box "' + toText(n.label) + '" has an id that is not a word. Use a short lowercase id such as a1.');
      }
    }

    const rawIds = raw.filter((n) => isId(n.id)).map((n) => n.id).sort(cmp);
    for (const id of repeated(rawIds, (a, b) => a === b)) {
      add(errors, 'error', 'duplicate_id', [id],
        'The id "' + id + '" is used for more than one box. Each box needs its own id. Only the first one is used.');
    }

    for (const n of raw) {
      if (isId(n.id) && !COLUMN_BY_KEY.has(n.column)) {
        add(errors, 'error', 'unknown_column', [n.id],
          'Box "' + n.id + '" is in an unknown column "' + (typeof n.column === 'string' ? n.column : '?') +
          '". Use one of: ' + COLUMN_KEYS.join(', ') + '.');
      }
    }

    for (const l of links) {
      const missing = [l.from, l.to].filter((x) => !rawExists(x));
      if (!missing.length) continue;
      add(errors, 'error', 'unknown_box', [l.from, l.to].filter((x) => isId(x) && clean.byId.has(x)),
        'The arrow ' + linkText(l.from, l.to) + ' uses an id that does not exist (' + missing.map(idText).join(', ') +
        '). Check the spelling.');
    }

    for (const l of links) {
      if (isId(l.from) && l.from === l.to && rawExists(l.from)) {
        add(errors, 'error', 'self_link', [l.from], 'The box ' + quoted(l.from) + ' has an arrow to itself. Remove it.');
      }
    }

    for (const e of clean.edges) {
      if (colOrder(e.to) < colOrder(e.from)) {
        add(errors, 'error', 'backward_link', [e.from, e.to],
          'The arrow from ' + quoted(e.from) + ' (' + nameOfCol(e.from) + ') to ' + quoted(e.to) + ' (' + nameOfCol(e.to) +
          ') goes backwards. Arrows must go from left to right: inputs -> activities -> outputs -> outcomes -> impact.');
      }
    }

    for (const cycle of findCycles(clean, g)) {
      add(errors, 'error', 'cycle', cycle,
        'These boxes form a loop: ' + cycle.concat(cycle[0]).map(quoted).join(' -> ') +
        '. A logic model must flow one way, from left to right.');
    }

    for (const n of inColumn('long')) {
      if (g.achieved.has(n.id)) continue;
      const t = notAchievedText(n.id);
      add(errors, 'error', 'not_achieved', [n.id].concat(t.roots), t.message);
    }

    if (hasBoxes && !inColumn('long').length) {
      add(errors, 'error', 'no_long_term', [],
        'There is no long-term outcome (impact) yet. What lasting change does the programme want?');
    }

    // --- warnings ---
    for (const key of ['input', 'activity', 'output']) {
      if (hasBoxes && !inColumn(key).length) {
        add(warnings, 'warning', 'missing_column', [], 'The ' + nameOf(key) + ' column is empty.');
      }
    }
    if (hasBoxes && !inColumn('short').length && !inColumn('medium').length) {
      add(warnings, 'warning', 'missing_column', [],
        'There are no short-term or medium-term outcomes. What changes for people along the way?');
    }

    for (const n of nodes) {
      if (['long', 'input', 'problem'].includes(n.column) || g.achieved.has(n.id)) continue;
      if (!g.sourcesOf.get(n.id).length) continue;
      const t = notAchievedText(n.id);
      add(warnings, 'warning', 'not_achieved', [n.id].concat(t.roots), t.message);
    }

    for (const n of nodes) {
      if (NO_SOURCE_HINT[n.column] && !g.sourcesOf.get(n.id).length) {
        add(warnings, 'warning', 'no_source', [n.id], quoted(n.id) + ': ' + NO_SOURCE_HINT[n.column]);
      }
    }

    for (const n of nodes) {
      if (DEAD_END_HINT[n.column] && !g.targetsOf.get(n.id).length) {
        add(warnings, 'warning', 'dead_end', [n.id], quoted(n.id) + ': ' + DEAD_END_HINT[n.column]);
      }
    }

    for (const e of clean.edges) {
      if (clean.byId.get(e.from).column === clean.byId.get(e.to).column) {
        add(warnings, 'warning', 'same_column', [e.from, e.to],
          'The arrow from ' + quoted(e.from) + ' to ' + quoted(e.to) + ' stays inside the ' + nameOfCol(e.from) +
          ' column. Should one of them move to the next column?');
      }
    }

    for (const l of links) {
      if (!(rawIs(l.from, 'problem') || rawIs(l.to, 'problem'))) continue;
      add(warnings, 'warning', 'problem_link', [l.from, l.to].filter((x) => rawExists(x)),
        'The arrow ' + linkText(l.from, l.to) + ' touches the Problem / Needs column, so it is ignored. ' +
        'The problem explains WHY the programme exists; the chain starts at the inputs.');
    }

    for (const n of nodes) {
      if (['short', 'medium', 'long'].includes(n.column) && looksLikeCount(n.label)) {
        add(warnings, 'warning', 'output_like_outcome', [n.id],
          quoted(n.id) + ' reads like an output (a count). Outputs count what was delivered; ' +
          'outcomes describe what changed for people, e.g. "Participants feel more confident ...".');
      }
    }

    for (const n of nodes) {
      if (isBlank(n.label)) add(warnings, 'warning', 'empty_label', [n.id], 'The box "' + n.id + '" has no text.');
    }

    // --- tips ---
    if (hasBoxes && !inColumn('problem').length) {
      add(tips, 'tip', 'no_problem', [],
        'Tip: add a Problem / Needs box. It explains the issue the programme addresses and who it is for.');
    }
    if (hasBoxes && !clean.externals.length) {
      add(tips, 'tip', 'no_external_factors', [],
        'Tip: list external factors - things outside the programme (policy, funding, community) that may affect results.');
    }

    for (const e of clean.edges) {
      const oa = colOrder(e.from);
      const ob = colOrder(e.to);
      if (ob - oa > 1) {
        const skipped = COLUMNS.filter((c) => c.order > oa && c.order < ob).map((c) => c.title);
        add(tips, 'tip', 'skip_column', [e.from, e.to],
          'The arrow from ' + quoted(e.from) + ' to ' + quoted(e.to) + ' skips: ' + skipped.join(', ') +
          '. Is a step missing? Test it: "If we do this, then ... will happen."');
      }
    }

    for (const n of inColumn('output')) {
      if (!isBlank(n.label) && !looksCountable(n.label)) {
        add(tips, 'tip', 'output_not_countable', [n.id],
          'Tip: outputs should be countable. Try writing ' + quoted(n.id) + ' as "No. of ..." so it can be measured.');
      }
    }

    // the same arrow written twice
    const pairs = links.map((l) => [l.from, l.to]).filter(([a, b]) => isId(a) && isId(b));
    pairs.sort((p, q) => cmp(p[0], q[0]) || cmp(p[1], q[1]));
    for (const [a, b] of repeated(pairs, (p, q) => p[0] === q[0] && p[1] === q[1])) {
      add(tips, 'tip', 'duplicate_link', [a, b], 'The arrow ' + linkText(a, b) + ' is written more than once.');
    }

    return errors.concat(warnings, tips);
  }

  // ---- the model, as the form shows it ---------------------------------------------
  /** The cleaned model. Arrows here include ones that touch the problem column. */
  function cleanModel(clean) {
    const seen = new Set();
    const links = [];
    for (const l of clean.rawLinks) {
      if (!isId(l.from) || !isId(l.to) || !clean.byId.has(l.from) || !clean.byId.has(l.to)) continue;
      const key = JSON.stringify([l.from, l.to]);
      if (seen.has(key)) continue;
      seen.add(key);
      links.push({ from: l.from, to: l.to });
    }
    return {
      title: clean.title,
      nodes: clean.nodes.map((n) => ({ id: n.id, column: n.column, label: n.label })),
      links,
      externals: clean.externals.map((x) => ({ id: x.id, label: x.label })),
      ...(clean.toc ? { toc: clean.toc } : {}),
    };
  }

  // ---- everything in one call --------------------------------------------------------
  function analyse(state) {
    const clean = prepare(state || {});
    const g = makeGraph(clean);
    const labelOf = (id) => (clean.byId.has(id) ? clean.byId.get(id).label : id);
    const quoted = (id) => '"' + labelOf(id) + '"';
    const ctx = {
      columns: COLUMNS,
      title: clean.title,
      nodes: clean.nodes,
      edges: clean.edges,
      externals: clean.externals,
    };
    const drawn = Layout.build(ctx);
    const tocDrawn = clean.toc ? Layout.build({ ...ctx, toc: { ...clean.toc, steps: STEPS, paths: tocPaths(clean) } }) : null;
    return {
      model: cleanModel(clean),
      issues: checkModel(clean, g, quoted),
      status: makeStatus(clean, g),
      statements: makeStatements(clean, g, quoted),
      graphXml: drawn.graphXml,
      fileXml: drawn.fileXml,
      toc: tocDrawn && { graphXml: tocDrawn.graphXml, fileXml: tocDrawn.fileXml },
    };
  }

  return { analyse, COLUMNS, COLUMN_KEYS, STEPS, tocPaths: (state) => tocPaths(prepare(state || {})) };
});
