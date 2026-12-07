/*  layout.js
    Places the boxes and writes the draw.io XML.
    Plain JavaScript version of the layout and XML part of the old rules file.
    Works in the browser (window.LMLayout) and in Node (require) for tests.

    build(ctx) needs:
      ctx.columns   [{ key, order, title, fill, stroke }]   in column order
      ctx.title     text
      ctx.nodes     [{ id, column, label }]                 clean boxes
      ctx.edges     [{ from, to }]                          clean arrows
      ctx.externals [{ id, label }]
      ctx.toc       optional: { rationale, assumptions, steps } for the theory of change diagram
    and returns { graphXml, fileXml }.
    With ctx.toc the same logic model is drawn, with the assumptions in a row under the columns:
    the rationale for the whole programme under Problem / Needs, and one box for each step, under the gap
    between its two columns, listing the rationale and practical assumptions of each path (arrow) under a
    marker (P1, P2 …) that is also drawn on the arrow.
*/
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.LMLayout = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Sizes (pixels)
  const COL_WIDTH = 200;
  const COL_GAP = 40;
  const MARGIN = 20;
  const TITLE_Y = 20;
  const BAND_Y = 70;
  const LANE_Y = 104;
  const HEADER_H = 44;
  const BOX_GAP = 18;
  const BOX_PAD = 12;
  const CHARS_PER_LINE = 24;
  const TOTAL_WIDTH = 2 * MARGIN + 7 * COL_WIDTH + 6 * COL_GAP;

  // ---- escaping --------------------------------------------------------------
  // Text shown inside a draw.io box (html=1): escape HTML, keep line breaks,
  // then escape again for the XML attribute.
  function htmlEscape(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  }

  function xmlEscape(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/\n/g, '&#10;')
      .replace(/\t/g, '&#9;');
  }

  const value = (s) => xmlEscape(htmlEscape(s));

  // ---- sizes -------------------------------------------------------------------
  /** Estimated height of a box from the length of its text. */
  function boxHeight(label) {
    const len = Array.from(label).length;
    const newlines = (label.match(/\n/g) || []).length;
    const lines = Math.max(1, Math.ceil(len / CHARS_PER_LINE)) + newlines;
    return Math.max(50, lines * 17 + 20);
  }

  /** Estimated height of a text block that wraps inside `width` (font size 11). */
  function textHeight(lines, width) {
    const perLine = Math.max(10, Math.floor((width - 16) / 5.6));
    let n = 0;
    for (const t of lines) n += Math.max(1, Math.ceil(Array.from(t).length / perLine)) + (t.match(/\n/g) || []).length;
    return n * 15 + 16;
  }

  // ---- layout ------------------------------------------------------------------
  function colX(col) {
    return MARGIN + col.order * (COL_WIDTH + COL_GAP);
  }

  /** Place every box and external factor. Boxes keep the order they were written in. */
  function layout(ctx) {
    const top = LANE_Y + HEADER_H + 8;
    const boxes = []; // { id, column, label, x, y, w, h }
    const bottoms = [];
    const perColumn = new Map();

    for (const col of ctx.columns) {
      const x = colX(col) + BOX_PAD;
      const w = COL_WIDTH - 2 * BOX_PAD;
      let y = top;
      const placed = [];
      for (const n of ctx.nodes) {
        if (n.column !== col.key) continue;
        const h = boxHeight(n.label);
        placed.push({ id: n.id, column: col.key, label: n.label, x, y, w, h });
        y += h + BOX_GAP;
      }
      bottoms.push(y);
      perColumn.set(col.key, placed);
    }

    const bottom = Math.max(top + 60, ...bottoms);

    // Move a short column down so its boxes sit in the middle. Columns that move
    // are written after the others, as in the earlier version.
    const unmoved = [];
    const moved = [];
    for (const col of ctx.columns) {
      const placed = perColumn.get(col.key);
      if (!placed.length) continue;
      const end = Math.max(...placed.map((b) => b.y + b.h));
      const shift = Math.floor((bottom - BOX_GAP - end) / 2);
      if (shift > 0) {
        for (const b of placed) b.y += shift;
        moved.push(...placed);
      } else {
        unmoved.push(...placed);
      }
    }
    boxes.push(...unmoved, ...moved);

    const laneH = bottom - LANE_Y + 8;
    // The theory of change row (assumptions) sits between the columns and the external factors.
    const tocTop = LANE_Y + laneH + 24;
    const tocH = ctx.tocRowH || 0;
    const extTop = tocTop + (tocH ? tocH + 24 : 0);

    // External factors: rows of boxes inside a strip under the columns.
    const factors = [];
    const x0 = MARGIN + 12;
    const xMax = TOTAL_WIDTH - MARGIN - 12;
    const fw = 220;
    const gap = 16;
    let x = x0;
    let y = extTop + 36;
    let rowH = 0;
    for (const f of ctx.externals) {
      const h = Math.max(40, boxHeight(f.label) - 10);
      if (x + fw > xMax && x > x0) {
        x = x0;
        y = y + rowH + gap;
        rowH = 0;
      }
      rowH = Math.max(rowH, h);
      factors.push({ id: f.id, label: f.label, x, y, w: fw, h });
      x += fw + gap;
    }
    const stripH = ctx.externals.length ? y + rowH - extTop + 12 : 0;
    const legendY = stripH === 0 ? extTop : extTop + stripH + 16;
    const pageH = legendY + 60;

    return { boxes, factors, laneH, tocTop, tocH, extTop, stripH, legendY, pageH };
  }

  // ---- XML -----------------------------------------------------------------------
  function vertex(id, val, style, x, y, w, h) {
    return (
      '    <mxCell id="' + id + '" value="' + val + '" style="' + style + '" vertex="1" parent="1">' +
      '<mxGeometry x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" as="geometry"/></mxCell>'
    );
  }

  function edge(id, style, src, tgt, label) {
    return (
      '    <mxCell id="' + id + '" value="' + (label || '') + '" style="' + style + '" edge="1" parent="1" source="' + src +
      '" target="' + tgt + '"><mxGeometry relative="1" as="geometry"/></mxCell>'
    );
  }

  const cellId = (id) => xmlEscape('node-' + id);

  // ---- theory of change -------------------------------------------------------------
  const RATIONALE_STYLE =
    'rounded=1;arcSize=6;whiteSpace=wrap;html=1;fontSize=11;fontColor=#2D2F2A;align=left;verticalAlign=top;' +
    'spacingLeft=8;spacingRight=8;spacingTop=4;fillColor=#F1E6DE;strokeColor=#B5876E;dashed=1;';

  /** A numbered list as draw.io HTML: a bold heading, a line in italics, then 1. 2. 3. */
  function listHtml(heading, sub, items, empty) {
    const parts = ['<b>' + htmlEscape(heading) + '</b>'];
    if (sub) parts.push('<i>' + htmlEscape(sub) + '</i>');
    if (!items.length) parts.push('<i>' + htmlEscape(empty) + '</i>');
    items.forEach((t, i) => parts.push((i + 1) + '. ' + htmlEscape(t)));
    return parts.join('<br>');
  }

  const listLines = (heading, sub, items, empty) =>
    [heading].concat(sub ? [sub] : [], items.length ? items.map((t, i) => (i + 1) + '. ' + t) : [empty]);

  const STEP_STYLE =
    'rounded=1;arcSize=6;whiteSpace=wrap;html=1;fontSize=11;fontColor=#2D2F2A;align=left;verticalAlign=top;' +
    'spacingLeft=8;spacingRight=8;spacingTop=4;fillColor=#E4E9E0;strokeColor=#56654F;dashed=1;';
  const EMPTY_STEP_STYLE = STEP_STYLE.replace('fontColor=#2D2F2A', 'fontColor=#5F625B').replace('fillColor=#E4E9E0', 'fillColor=#FAF8F3');
  // The P1, P2 … marker in the middle of an arrow.
  const MARKER_STYLE =
    'fontSize=10;fontStyle=1;fontColor=#3F4C3A;labelBackgroundColor=#E4E9E0;labelBorderColor=#56654F;spacing=1;';

  const short = (t, n) => (Array.from(t).length > n ? Array.from(t).slice(0, n - 1).join('') + '…' : t);

  /** What the theory of change adds to the drawing:
      - the rationale box under the Problem / Needs column, for the whole programme;
      - one box for each step, under the gap between its two columns, listing each numbered path (P1, P2 …)
        that starts in that step, with its rationale and practical assumptions; the arrow gets the same marker. */
  function planToc(ctx) {
    const toc = ctx.toc;
    const colByKey = new Map(ctx.columns.map((c) => [c.key, c]));
    const labelOf = new Map(ctx.nodes.map((n) => [n.id, n.label.trim() || '(empty box)']));
    const columnOf = new Map(ctx.nodes.map((n) => [n.id, n.column]));
    const [cProblem, cInput] = ctx.columns;

    const ratW = colX(cInput) + COL_WIDTH / 2 - colX(cProblem) - 12;
    const whole = toc.rationale.filter((r) => !r.from).map((r) => r.text.trim() || '(empty)');
    const ratArgs = ['Rationale for the whole programme', 'Why this programme should work', whole, 'None yet.'];
    const ratH = Math.max(60, textHeight(listLines(...ratArgs), ratW));

    const stepW = COL_WIDTH + COL_GAP - 12;
    const numbered = toc.paths.filter((p) => p.num);
    const on = (p) => (x) => x.from === p.from && x.to === p.to;
    const steps = toc.steps.map((st) => {
      // Numbered paths that start in this step's first column.
      const paths = numbered.filter((p) => columnOf.get(p.from) === st.from);
      const title = colByKey.get(st.from).title + ' → ' + colByKey.get(st.to).title;
      const html = ['<b>' + htmlEscape(title) + '</b>'];
      const plain = [title];
      if (!paths.length) {
        html.push('<i>No assumptions yet.</i>');
        plain.push('No assumptions yet.');
      }
      for (const p of paths) {
        const head = short(labelOf.get(p.from), 30) + ' → ' + short(labelOf.get(p.to), 30);
        html.push('', '<b>P' + p.num + '</b>  ' + htmlEscape(head));
        plain.push('', 'P' + p.num + '  ' + head);
        for (const [kind, list] of [['Rationale', toc.rationale], ['Practical', toc.assumptions]]) {
          for (const x of list.filter(on(p))) {
            html.push('<i>' + kind + ':</i> ' + htmlEscape(x.text.trim() || '(empty)'));
            plain.push(kind + ': ' + (x.text.trim() || '(empty)'));
          }
        }
      }
      return { st, filled: paths.length > 0, html: html.join('<br>'),
        x: colX(colByKey.get(st.from)) + COL_WIDTH / 2 + 6, h: Math.max(60, textHeight(plain, stepW)) };
    });

    return {
      rowH: Math.max(ratH, ...steps.map((s) => s.h)),
      edgeLabel(e) {
        const p = numbered.find((x) => x.from === e.from && x.to === e.to);
        return p ? 'P' + p.num : null;
      },
      cells(L) {
        const out = [vertex('toc-rationale', xmlEscape(listHtml(...ratArgs)), RATIONALE_STYLE, colX(cProblem), L.tocTop, ratW, ratH)];
        for (const s of steps) {
          out.push(vertex(xmlEscape('toc-step-' + s.st.key), xmlEscape(s.html),
            s.filled ? STEP_STYLE : EMPTY_STEP_STYLE, s.x, L.tocTop, stepW, s.h));
        }
        return out;
      },
    };
  }

  function build(ctx) {
    const plan = ctx.toc ? planToc(ctx) : null;
    if (plan) ctx = { ...ctx, tocRowH: plan.rowH };
    const L = layout(ctx);
    const colByKey = new Map(ctx.columns.map((c) => [c.key, c]));
    const nodeById = new Map(ctx.nodes.map((n) => [n.id, n]));
    const boxById = new Map(L.boxes.map((b) => [b.id, b]));
    const order = (id) => colByKey.get(nodeById.get(id).column).order;
    const lines = [];

    lines.push(
      '<mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="' +
        TOTAL_WIDTH + '" pageHeight="' + L.pageH + '" math="0" shadow="0">'
    );
    lines.push('  <root>');
    lines.push('    <mxCell id="0"/>');
    lines.push('    <mxCell id="1" parent="0"/>');

    // title
    lines.push(
      vertex('lm-title', value(plan ? ctx.title + ': theory of change' : ctx.title),
        'text;html=1;fontSize=22;fontStyle=1;fontColor=#1a1a1a;align=left;verticalAlign=middle;strokeColor=none;fillColor=none;',
        MARGIN, TITLE_Y, TOTAL_WIDTH - 2 * MARGIN, 40)
    );

    // bands over the columns
    const [cProblem, cInput, , cOutput, , , cLong] = ctx.columns;
    const bandStyle =
      'rounded=1;arcSize=30;whiteSpace=wrap;html=1;fontSize=11;fontStyle=1;fillColor=#eeeeee;strokeColor=none;fontColor=#333333;';
    const x1 = colX(cInput);
    const x3 = colX(cOutput);
    lines.push(vertex('band-why', 'WHY: the need', bandStyle, colX(cProblem), BAND_Y, COL_WIDTH, 26));
    lines.push(vertex('band-plan', 'PLANNED WORK: what we use and do', bandStyle, x1, BAND_Y, x3 - x1 - 8, 26));
    lines.push(
      vertex('band-results', 'INTENDED RESULTS: what we produce and the change we want', bandStyle, x3, BAND_Y,
        colX(cLong) + COL_WIDTH - x3, 26)
    );

    // lanes (behind the boxes)
    for (const col of ctx.columns) {
      const style =
        'rounded=1;arcSize=4;whiteSpace=wrap;html=1;verticalAlign=top;fontStyle=1;fontSize=13;fontColor=#1a1a1a;spacingTop=8;fillColor=#f7f7f7;strokeColor=' +
        col.stroke + ';dashed=1;dashPattern=1 3;';
      lines.push(vertex('lane-' + col.key, value(col.title), style, colX(col), LANE_Y, COL_WIDTH, L.laneH));
    }

    // boxes
    for (const b of L.boxes) {
      const col = colByKey.get(b.column);
      const style =
        'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fontSize=12;fontColor=#1a1a1a;fillColor=' + col.fill +
        ';strokeColor=' + col.stroke + ';' + (b.column === 'long' ? 'fontStyle=1;' : '');
      lines.push(vertex(cellId(b.id), value(b.label), style, b.x, b.y, b.w, b.h));
    }

    // arrows
    const forward = ctx.edges.filter((e) => order(e.to) > order(e.from));
    const centre = (id) => 2 * boxById.get(id).y + boxById.get(id).h;
    const compare = (a, b) => (a.key - b.key) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    // Where on the side of a box the arrow to or from `other` is attached (0 = top, 1 = bottom).
    // Arrows are ordered by the height of the box at the other end, so they do not cross.
    function port(boxId, dir, other) {
      const pairs = (dir === 'in' ? forward.filter((e) => e.to === boxId) : forward.filter((e) => e.from === boxId))
        .map((e) => { const id = dir === 'in' ? e.from : e.to; return { key: centre(id), id }; })
        .sort(compare);
      const i = pairs.findIndex((p) => p.id === other);
      return Math.round((100 * (i + 1)) / (pairs.length + 1)) / 100;
    }
    for (const e of ctx.edges) {
      const oa = order(e.from);
      const ob = order(e.to);
      let ports = '';
      if (ob > oa) {
        ports =
          'exitX=1;exitY=' + port(e.from, 'out', e.to) + ';exitDx=0;exitDy=0;' +
          'entryX=0;entryY=' + port(e.to, 'in', e.from) + ';entryDx=0;entryDy=0;';
      } else if (ob === oa) {
        ports = 'exitX=0.5;exitY=1;exitDx=0;exitDy=0;entryX=0.5;entryY=0;entryDx=0;entryDy=0;';
      }
      const marker = plan && plan.edgeLabel(e);
      const style =
        'edgeStyle=none;rounded=0;html=1;endArrow=block;endFill=1;endSize=7;strokeWidth=1.5;' +
        (ob < oa ? 'strokeColor=#9B4436;' : 'strokeColor=#555555;') + ports + (marker ? MARKER_STYLE : '');
      lines.push(edge(xmlEscape('edge-' + e.from + '-' + e.to), style, cellId(e.from), cellId(e.to), marker || ''));
    }

    if (plan) lines.push(...plan.cells(L));

    // external factors
    if (L.stripH !== 0) {
      lines.push(
        vertex('lm-external', 'External factors (outside the programme&#39;s control)',
          'rounded=1;arcSize=4;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=12;spacingTop=6;fontStyle=1;fontSize=13;fontColor=#1a1a1a;fillColor=#f5f5f5;strokeColor=#666666;',
          MARGIN, L.extTop, TOTAL_WIDTH - 2 * MARGIN, L.stripH)
      );
      for (const f of L.factors) {
        lines.push(
          vertex(xmlEscape('ext-' + f.id), value(f.label),
            'rounded=1;whiteSpace=wrap;html=1;fontSize=11;fontColor=#1a1a1a;fillColor=#ffffff;strokeColor=#999999;dashed=1;',
            f.x, f.y, f.w, f.h)
        );
      }
    }

    // legend
    lines.push(
      vertex('lm-legend',
        '&lt;b&gt;How to read:&lt;/b&gt; follow the arrows from left to right. Read each arrow as &quot;IF ... THEN ...&quot;.' +
          (plan ? ' The dashed boxes are the assumptions: what must also be true for the change to happen.' +
            ' P1, P2 … mark a path (arrow); its rationale and practical assumptions are in the box for its step.' : ''),
        'text;html=1;fontSize=11;align=left;verticalAlign=middle;strokeColor=none;fillColor=none;fontColor=#555555;',
        MARGIN, L.legendY, TOTAL_WIDTH - 2 * MARGIN, 30)
    );
    lines.push('  </root>');
    lines.push('</mxGraphModel>');

    const graphXml = lines.join('\n');
    // The .drawio file: the graph model wrapped in <mxfile><diagram>.
    const fileXml =
      '<mxfile host="Logic Model Builder" type="device">\n' +
      '  <diagram id="' + (plan ? 'theory-of-change' : 'logic-model') + '" name="' +
      xmlEscape(plan ? ctx.title + ': theory of change' : ctx.title) + '">\n' +
      graphXml + '\n  </diagram>\n</mxfile>\n';
    return { graphXml, fileXml, layout: L };
  }

  return { build, layout, boxHeight, htmlEscape, xmlEscape, TOTAL_WIDTH };
});
