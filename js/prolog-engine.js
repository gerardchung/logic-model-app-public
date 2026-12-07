/*  prolog-engine.js
    Runs Prolog (Tau Prolog) for the "What if" tab only.
    The main checks do not use Prolog; they are in rules.js.

    createEngine({ pl, library }) gives:
      critical(report)            -> { ok, critical: [{ id, count, lost }] }
      lostWithout(report, boxId)  -> { ok, lost: [ids] }
    or { ok: false, error: { message } }.

    Works in the browser (window.LMPrologEngine) and in Node (require) for tests.
*/
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.LMPrologEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Prolog runs in small chunks of steps. Between chunks we check the clock,
  // so a very large model cannot freeze the page.
  const CHUNK_STEPS = 5000;
  const TIME_LIMIT_MS = 10000;

  // ---- writing the model as facts -------------------------------------------------
  function quoted(text) {
    return "'" + String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\t/g, '\\t') + "'";
  }

  /** The current model as Prolog facts. Every id is quoted, so any id is safe. */
  function factsFromReport(report) {
    const m = report.model;
    const col = new Map(m.nodes.map((n) => [n.id, n.column]));
    const reached = m.nodes.filter((n) => n.column === 'input').map((n) => n.id);
    for (const s of report.status) if (s.achieved) reached.push(s.id);
    const out = ['title(' + quoted(m.title) + ').'];
    for (const n of m.nodes) out.push('box(' + quoted(n.id) + ', ' + n.column + ', ' + quoted(n.label) + ').');
    // Only the arrows drawn in the diagram (none to or from the problem column).
    for (const l of m.links) {
      if (col.get(l.from) === 'problem' || col.get(l.to) === 'problem') continue;
      out.push('arrow(' + quoted(l.from) + ', ' + quoted(l.to) + ').');
    }
    for (const x of m.externals) out.push('external(' + quoted(x.id) + ', ' + quoted(x.label) + ').');
    for (const id of reached) out.push('reached(' + quoted(id) + ').');
    return out.join('\n') + '\n';
  }

  // ---- Tau Prolog helpers ----------------------------------------------------------
  /** atom -> string, number -> number, list -> array, f(a,b) -> { f, args } */
  function toJS(pl, term) {
    if (term instanceof pl.type.Num) return term.value;
    if (term instanceof pl.type.Var) return null;
    if (term instanceof pl.type.Term) {
      if (term.indicator === './2' || term.indicator === '[|]/2') {
        const out = [];
        let t = term;
        while (t instanceof pl.type.Term && (t.indicator === './2' || t.indicator === '[|]/2')) {
          out.push(toJS(pl, t.args[0]));
          t = t.args[1];
        }
        return out;
      }
      if (term.indicator === '[]/0') return [];
      if (term.args.length === 0) return term.id;
      return { f: term.id, args: term.args.map((a) => toJS(pl, a)) };
    }
    return String(term);
  }

  function plainText(pl, term) {
    if (!term) return '';
    if (term.args && term.args.length === 0) return term.id;
    if (term.id === '/' && term.args && term.args.length === 2) {
      return plainText(pl, term.args[0]) + '/' + plainText(pl, term.args[1]);
    }
    if (term instanceof pl.type.Num) return String(term.value);
    try { return pl.format_answer(term).replace(/^.*? = /, ''); } catch (e) { return String(term); }
  }

  /** Turn a Prolog error into { message, line, column } in plain words. */
  function describeError(pl, err) {
    const info = { message: '', line: null, column: null };
    let raw = '';
    try { raw = pl.format_answer(err); } catch (e) { raw = String(err); }
    let t = err;
    if (t && t.id === 'throw' && t.args) t = t.args[0];
    if (t && t.id === 'error' && t.args) {
      const kind = t.args[0];
      const ctx = t.args[1];
      if (kind && kind.id === 'syntax_error') {
        info.message = 'The what-if question could not be worked out (syntax error).';
        const list = toJS(pl, ctx);
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item && item.f === 'line') info.line = item.args[0];
            if (item && item.f === 'column') info.column = item.args[0];
          }
        }
      } else if (kind && kind.id === 'existence_error') {
        info.message = 'The what-if question could not be worked out (unknown step: ' + plainText(pl, kind.args[1]) + ').';
      } else {
        info.message = 'The what-if question could not be worked out (' + raw + ').';
      }
    } else {
      info.message = 'The what-if question could not be worked out (' + raw + ').';
    }
    return info;
  }

  function consult(pl, session, text) {
    return new Promise((resolve, reject) => {
      try {
        session.consult(text, {
          success: () => resolve(),
          error: (err) => reject(describeError(pl, err)),
        });
      } catch (e) {
        reject({ message: 'The what-if question could not be worked out: ' + (e && e.message ? e.message : e) });
      }
    });
  }

  /** Ask one question and return the first answer's bindings as JS (null if none). */
  function queryOnce(pl, session, goal, timeLimitMs) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const crash = (e) => reject({ message: 'The what-if question could not be worked out: ' + (e && e.message ? e.message : e) });
      const callbacks = {
        success: (answer) => {
          const out = {};
          for (const name in answer.links) out[name] = toJS(pl, answer.links[name]);
          resolve(out);
        },
        fail: () => resolve(null),
        error: (err) => reject(describeError(pl, err)),
        limit: () => {
          if (Date.now() - started > timeLimitMs) {
            reject({ message: 'The what-if question took too long, so it was stopped.', timeout: true });
            return;
          }
          try { session.answer(callbacks); } catch (e) { crash(e); }
        },
      };
      try {
        session.query(goal, {
          success: () => { try { session.answer(callbacks); } catch (e) { crash(e); } },
          error: (err) => reject(describeError(pl, err)),
        });
      } catch (e) {
        crash(e);
      }
    });
  }

  // ---- the engine ------------------------------------------------------------------------
  function createEngine(options) {
    const pl = options.pl;
    const library = options.library;
    const timeLimitMs = options.timeLimitMs || TIME_LIMIT_MS;


    async function ask(report, goal) {
      try {
        const s = pl.create(CHUNK_STEPS);
        await consult(pl, s, library);
        await consult(pl, s, factsFromReport(report));
        const ans = await queryOnce(pl, s, goal, timeLimitMs);
        return { ok: true, answer: ans };
      } catch (err) {
        return { ok: false, error: err };
      }
    }

    /** Boxes ranked by how many outcomes depend on them. */
    async function critical(report) {
      const r = await ask(report, 'critical(C).');
      if (!r.ok) return r;
      if (!r.answer) return { ok: false, error: { message: 'The what-if question could not be answered.' } };
      return { ok: true, critical: r.answer.C.map((c) => ({ id: c.args[0], count: c.args[1], lost: c.args[2] })) };
    }

    /** Outcomes that can no longer be reached if one box is lost. */
    async function lostWithout(report, boxId) {
      const r = await ask(report, 'lost_without(' + quoted(boxId) + ', L).');
      if (!r.ok) return r;
      return { ok: true, lost: r.answer ? r.answer.L : [] };
    }

    return { critical, lostWithout };
  }

  return { createEngine, factsFromReport };
});
