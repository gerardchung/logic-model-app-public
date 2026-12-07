/*  diagram.js
    Shows the draw.io XML with mxGraph (the drawing engine inside draw.io),
    highlights boxes, and exports SVG / PNG.
*/
(function (root) {
  'use strict';

  function create(container) {
    const graph = new mxGraph(container);
    graph.setEnabled(false); // view only; editing happens in the form or in draw.io
    graph.setHtmlLabels(true);
    graph.setTooltips(false);
    graph.foldingEnabled = false;
    // Show a hand cursor over boxes: they can be clicked to see their pathway.
    graph.getCursorForCell = (cell) => (cell && cell.id && cell.id.startsWith('node-') ? 'pointer' : null);
    container.style.background = '#ffffff';

    let originalStyles = new Map();
    let userZoomed = false;
    let enlarged = false; // large view: the CSS sets the height

    /** Draw a <mxGraphModel> XML string. Returns the number of cells read. */
    function render(xml) {
      const doc = mxUtils.parseXml(xml);
      const codec = new mxCodec(doc);
      const model = graph.getModel();
      model.beginUpdate();
      try {
        model.clear();
        codec.decode(doc.documentElement, model);
      } finally {
        model.endUpdate();
      }
      originalStyles = new Map();
      for (const id in model.cells) originalStyles.set(id, model.cells[id].style);
      sizeContainer();
      if (!userZoomed) fit();
      return Object.keys(model.cells).length;
    }

    /** Make the preview box about as tall as the diagram needs. */
    function sizeContainer() {
      if (enlarged) {
        container.style.height = '';
        return;
      }
      const b = graph.getGraphBounds();
      const s = graph.view.scale || 1;
      if (!b.width) return;
      const ratio = (b.height / s) / (b.width / s);
      const wanted = container.clientWidth * ratio + 30;
      // Not taller than about 70% of the window, so the panels below stay reachable.
      const max = Math.max(300, Math.min(1000, Math.round(window.innerHeight * 0.7)));
      container.style.height = Math.round(Math.max(240, Math.min(max, wanted))) + 'px';
    }

    function fit() {
      userZoomed = false;
      graph.fit(12, false, 0, true, false, false);
      if (graph.view.scale > 1) graph.zoomTo(1);
      graph.center(true, enlarged); // in the large view, also centre top to bottom
    }

    /** Switch the large view on or off, then fit the diagram to its new size. */
    function setEnlarged(on) {
      enlarged = on;
      sizeContainer();
      fit();
    }

    function zoomIn() {
      userZoomed = true;
      graph.zoomIn();
    }

    function zoomOut() {
      userZoomed = true;
      graph.zoomOut();
    }

    /** Highlight the boxes with these logic model ids; fade the rest.
     *  Pass null to clear. */
    function highlight(ids) {
      const model = graph.getModel();
      const keep = ids ? new Set(ids.map((id) => 'node-' + id)) : null;
      model.beginUpdate();
      try {
        for (const [cellId, style] of originalStyles) {
          const cell = model.getCell(cellId);
          if (!cell || cellId === '0' || cellId === '1') continue;
          let s = style || '';
          if (keep) {
            const isNode = cellId.startsWith('node-');
            const isEdge = model.isEdge(cell);
            if (isNode && keep.has(cellId)) {
              s += ';strokeWidth=3;strokeColor=#8E5E48;';
            } else if (isEdge) {
              const on = keep.has(cell.source && cell.source.id) && keep.has(cell.target && cell.target.id);
              s += on ? ';strokeWidth=3;strokeColor=#8E5E48;' : ';opacity=15;';
            } else if (isNode) {
              s += ';opacity=25;textOpacity=40;';
            }
          }
          model.setStyle(cell, s);
        }
      } finally {
        model.endUpdate();
      }
    }

    /** Make an SVG document of the whole diagram (scale 1). */
    function toSvg() {
      const border = 16;
      const bounds = graph.getGraphBounds();
      const vs = graph.view.scale;
      const width = Math.ceil(bounds.width / vs + 2 * border);
      const height = Math.ceil(bounds.height / vs + 2 * border);
      const doc = mxUtils.createXmlDocument();
      const svg = doc.createElementNS(mxConstants.NS_SVG, 'svg');
      svg.setAttribute('xmlns', mxConstants.NS_SVG);
      svg.setAttribute('xmlns:xlink', mxConstants.NS_XLINK);
      svg.setAttribute('version', '1.1');
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      const bg = doc.createElementNS(mxConstants.NS_SVG, 'rect');
      bg.setAttribute('x', 0);
      bg.setAttribute('y', 0);
      bg.setAttribute('width', width);
      bg.setAttribute('height', height);
      bg.setAttribute('fill', '#ffffff');
      svg.appendChild(bg);
      const group = doc.createElementNS(mxConstants.NS_SVG, 'g');
      svg.appendChild(group);
      doc.appendChild(svg);
      const canvas = new mxSvgCanvas2D(group);
      canvas.translate(Math.floor(border - bounds.x / vs), Math.floor(border - bounds.y / vs));
      canvas.scale(1 / vs);
      const exporter = new mxImageExport();
      exporter.drawState(graph.getView().getState(graph.model.root), canvas);
      return { text: '<?xml version="1.0" encoding="UTF-8"?>\n' + mxUtils.getXml(svg), width, height };
    }

    /** PNG as a Blob (2x for sharp printing). */
    function toPng() {
      const { text, width, height } = toSvg();
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const scale = 2;
          const canvas = document.createElement('canvas');
          canvas.width = width * scale;
          canvas.height = height * scale;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
          try {
            canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG could not be made'))), 'image/png');
          } catch (e) {
            reject(e);
          }
        };
        img.onerror = () => reject(new Error('The SVG could not be drawn'));
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
      });
    }

    /** Call fn(boxId) when a box is clicked, fn(null) for empty space. */
    function onBoxClick(fn) {
      graph.addListener(mxEvent.CLICK, (sender, evt) => {
        const cell = evt.getProperty('cell');
        const id = cell && cell.id && cell.id.startsWith('node-') ? cell.id.slice(5) : null;
        fn(id);
      });
    }

    function cellCount() {
      return Object.keys(graph.getModel().cells).length;
    }

    window.addEventListener('resize', () => {
      sizeContainer();
      if (!userZoomed) fit();
    });

    return { graph, render, fit, setEnlarged, zoomIn, zoomOut, highlight, toSvg, toPng, cellCount, onBoxClick };
  }

  root.LMDiagram = { create };
})(window);
