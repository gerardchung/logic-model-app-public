# Logic Model Builder

A web app that helps you build a **logic model** for a social work programme or social intervention.
A tool by [SWAT:Lab](https://swatlab.netlify.app/).

- You design the programme in a simple form. The app **draws the logic model** and **checks the logic**
  (what leads to what).
- The **What if** tab shows what happens to your outcomes if part of the programme fails.
- The diagram is made in **draw.io** format, so you can keep editing it in draw.io, or save it as a picture.
- Everything runs in your web browser. Nothing is sent to a server. Your work is saved as a file on your own
  computer.

**Use it online:** https://gerardchung.github.io/logic-model-app-public/

## How to use it

1. **Open the app.** It starts with an example, the *Senior Befriending Programme*. To start your own, choose
   **Start from › Blank logic model**.
2. **Logic model tab:** type the programme name, then add boxes to each column:
   **Problem / Needs → Inputs → Activities → Outputs → Short-term → Medium-term → Long-term outcomes / Impact**,
   plus **External factors**. Use **+**, **−** and **Fit** to zoom, and
   **Enlarge** to show the diagram across the whole window (press **Esc** to close it).
3. **Tick what leads to each box.** Each tick becomes an arrow in the diagram. Every arrow into a box is
   needed: a box is reached only when all the boxes that lead to it are reached.
4. **Pathways panel:** press **Show path** next to an outcome, or click any box in the diagram, to light up
   every box that leads to it. ✓ means the outcome can be reached; ✗ means the chain is broken, and **Why?**
   shows where.
5. **Checks panel:** the app lists
   - **errors**: the logic is broken (arrows going backwards, loops, a long-term outcome that cannot be reached, …);
   - **warnings**: probably a mistake (an activity with no output, an outcome written like a count, …);
   - **tips**: good practice from the NVPC guide (outputs should be countable, add external factors, …);
   - and the whole model as **"IF … THEN …"** sentences.
6. **Theory of change tab (optional):** a logic model describes *what* happens; a theory of change explains
   *why* each step should lead to the next. Each arrow is a **path**. Add **rationale assumptions** (why we
   believe the step works: research, theory or experience) and **practical assumptions** (what must be in place
   or happen in real life for the step to work) to any path, plus rationale for the whole programme. Paths with
   assumptions are numbered **P1, P2 …** on the diagram. Use the **Logic model / Theory of change** switch above
   the diagram to see either drawing.
7. **What if tab:**
   - **What if we lose one box?** Choose a box (for example a grant or an activity). The app shows how many
     outcomes could no longer be reached, lists them, and lights them up on the diagram.
   - **Which boxes matter most?** Boxes ranked by how many outcomes depend on them. Click a row to see it on
     the diagram.
8. **Get your diagram:**
   - **Copy draw.io code** → in [draw.io](https://app.diagrams.net/) choose **Extras › Edit Diagram…**,
     select all, paste, press **OK**.
   - **Download .drawio** → open the file in draw.io with **File › Open**.
   - **Download PNG / SVG** → a picture for reports and slides.
   - **Open in draw.io** → opens the diagram in draw.io in a new tab.
9. **Help tab:** what a logic model is, how arrows and pathways work, how to save, and how to put the diagram
   into draw.io.

## Save your work and come back later

1. Press **Save .json file** (top right) and give the file a name. The app suggests the programme name and
   today's date, such as `my-programme-2026-09-30.json`, so a new save does not replace an older one.
   In Chrome and Edge you also choose the folder; in other browsers the file goes to your Downloads folder.
2. To carry on later, open the app, press **Open .json file** and choose that file.

The file is saved on your own computer; it is not uploaded anywhere. The app also remembers your latest model in
the same browser, but that copy is lost if you clear your browser data or use another computer, so always save a
file too. You can send the file to a colleague to open.

## Set it up yourself

You do not need to install anything. Choose one way:

- **On your own computer:** download this repository (**Code › Download ZIP**), unzip it, and open
  `index.html` in your browser (double-click it).
- **On your own website:** copy these files and folders to any web host: `index.html`, `css/`, `js/`,
  `vendor/` and `brand/`. No server code or database is needed.
- **On your own GitHub Pages:** copy this repository to your GitHub account. Then go to
  **Settings › Pages › Source** and choose **GitHub Actions**. Every push to `main` publishes the app
  (see `.github/workflows/pages.yml`). You can also publish by hand from the **Actions** tab:
  choose **Publish › Run workflow**.

| Path | What it is |
|---|---|
| `index.html`, `css/style.css` | The web page |
| `js/` | The app: the checks, the diagram, saving and exports, the What if tab, and the examples |
| `vendor/` | Libraries the app uses (mxGraph and Tau Prolog), with their licences |
| `brand/logos/` | SWAT Lab logos (see the licence section below) |

## How to cite

If you use Logic Model Builder in research, teaching or a report, please cite it:

> Chung, G. (2026). *Logic Model Builder* (Version 1.0.0) [Computer software]. SWAT Lab.
> https://github.com/gerardchung/logic-model-app-public

## Source

The logic model steps, the columns and the good-practice tips follow *"Guide to Impact Measurement: From Intent
to Impact for Non-Profits"*, NVPC (in collaboration with Tote Board), Chapter 2. The Senior Befriending example
is adapted from the guide's case study.

Libraries: [mxGraph](https://github.com/jgraph/mxgraph) (Apache-2.0) and
[Tau Prolog](https://github.com/tau-prolog/tau-prolog) (BSD-3-Clause). Their licences are in `vendor/`.

## Licence

Logic Model Builder is open source under the [Apache License 2.0](LICENSE). You may use, change, share and
sell it, for any purpose. If you share it, or something built from it, you must:

- keep the [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE) files with it, and
- say which files you changed.

The **SWAT Lab name and logos** (in `brand/`) are not covered by the licence. Please do not use them for your
own version without permission.

The app comes with no warranty: check its results yourself before you rely on them.
