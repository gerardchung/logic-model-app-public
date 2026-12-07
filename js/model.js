/*  model.js
    The form's data ("state") and how it is saved as a .json file.

      {
        title: 'Programme name',
        nodes: [{ id, column, label }],
        links: [{ from, to }],
        externals: [{ id, label }],
        toc: {                          // only when the theory of change is used
          rationale: [{ id, text }],
          assumptions: [{ id, text, ... }]
        }
      }
*/
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.LMModel = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COLUMNS = [
    { key: 'problem', title: 'Problem / Needs', prefix: 'p',
      help: 'The issue the programme addresses and who it is for.' },
    { key: 'input', title: 'Inputs', prefix: 'i',
      help: 'Resources needed: funding, staff, volunteers, equipment, partners.' },
    { key: 'activity', title: 'Activities', prefix: 'a',
      help: 'What the programme does: services, workshops, events, campaigns.' },
    { key: 'output', title: 'Outputs', prefix: 'o',
      help: 'Countable results of the activities, e.g. "No. of sessions held".' },
    { key: 'short', title: 'Short-term outcomes', prefix: 's',
      help: 'Early changes in people: knowledge, skills, awareness.' },
    { key: 'medium', title: 'Medium-term outcomes', prefix: 'm',
      help: 'Later changes in people: behaviour, practice, relationships.' },
    { key: 'long', title: 'Long-term outcomes / Impact', prefix: 'l',
      help: 'Lasting change: well-being, reduced unemployment, and so on.' },
  ];

  const COLUMN_KEYS = COLUMNS.map((c) => c.key);

  /** The steps of the chain, from one column to the next (the problem column is not part of the chain). */
  const STEPS = COLUMNS.slice(2).map((c, i) => ({
    key: COLUMNS[i + 1].key + '>' + c.key,
    from: COLUMNS[i + 1].key,
    to: c.key,
    title: COLUMNS[i + 1].title + ' → ' + c.title,
  }));

  function emptyState() {
    return { title: 'My programme', nodes: [], links: [], externals: [] };
  }

  /** A new id for a box in a column, e.g. a3. */
  function newId(state, column) {
    const col = COLUMNS.find((c) => c.key === column);
    const prefix = col ? col.prefix : column === 'external' ? 'e' : 'x';
    const used = new Set(state.nodes.map((n) => n.id).concat(state.externals.map((x) => x.id)));
    let k = 1;
    while (used.has(prefix + k)) k++;
    return prefix + k;
  }

  /** A new id for a theory of change item: r1, r2 … for rationale, c1, c2 … for causal assumptions. */
  function newTocId(state, prefix) {
    const toc = state.toc || {};
    const used = new Set((toc.rationale || []).concat(toc.assumptions || []).map((x) => x.id));
    let k = 1;
    while (used.has(prefix + k)) k++;
    return prefix + k;
  }

  /** The theory of change part, made when it is first used. */
  function tocOf(state) {
    if (!state.toc) state.toc = { rationale: [], assumptions: [] };
    return state.toc;
  }

  /** True when the theory of change has something written in it. */
  function hasToc(state) {
    return !!state.toc && (state.toc.rationale.length > 0 || state.toc.assumptions.length > 0);
  }

  function sourcesOf(state, id) {
    return state.links.filter((l) => l.to === id).map((l) => l.from);
  }

  /** The text of the .json file. */
  function toJSON(state) {
    const data = { title: state.title, nodes: state.nodes, links: state.links, externals: state.externals };
    if (hasToc(state)) data.toc = state.toc;
    return JSON.stringify(data, null, 2) + '\n';
  }

  /** Read the text of a .json file. Throws an Error with a plain message when it is not a logic model. */
  function fromJSON(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('This file is not valid JSON, so it cannot be opened. (' + e.message + ')');
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('This file does not look like a logic model. It should be an object with "nodes" and "links".');
    }
    const list = (name) => {
      if (data[name] == null) return [];
      if (!Array.isArray(data[name])) throw new Error('"' + name + '" should be a list.');
      return data[name];
    };
    if (!Array.isArray(data.nodes)) throw new Error('This file does not look like a logic model: "nodes" is missing.');
    const state = {
      title: typeof data.title === 'string' ? data.title : '',
      nodes: list('nodes'),
      links: list('links'),
      externals: list('externals'),
    };
    if (data.toc != null) {
      if (typeof data.toc !== 'object' || Array.isArray(data.toc)) throw new Error('"toc" should be an object.');
      const part = (name) => {
        if (data.toc[name] == null) return [];
        if (!Array.isArray(data.toc[name])) throw new Error('"toc.' + name + '" should be a list.');
        return data.toc[name];
      };
      state.toc = { rationale: part('rationale'), assumptions: part('assumptions') };
    }
    return state;
  }

  /** Clean state from the model that analyse() returns. */
  function fromModel(model) {
    const state = {
      title: model.title,
      nodes: model.nodes.map((n) => ({ id: n.id, column: n.column, label: n.label })),
      links: model.links.map((l) => ({ from: l.from, to: l.to })),
      externals: model.externals.map((x) => ({ id: x.id, label: x.label })),
    };
    if (model.toc) {
      state.toc = {
        rationale: model.toc.rationale.map((r) => ({ ...r })),
        assumptions: model.toc.assumptions.map((a) => ({ ...a })),
      };
    }
    return state;
  }

  return { COLUMNS, COLUMN_KEYS, STEPS, emptyState, newId, newTocId, tocOf, hasToc, sourcesOf, toJSON, fromJSON, fromModel };
});
