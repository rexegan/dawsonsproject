# 1040 Client Interview

A guided client interview for U.S. federal individual returns, tax years 2020 to 2025 (2026 as a preview). Plain HTML and JavaScript, no build step: open `index.html`.

- `js/core.js`: question helpers and the per-year reference figures (`YEARS`). Update figures here.
- `js/sec-*.js`: the question bank, one `TI.add({...})` per schedule. `y: [from, to]` limits a question, group or schedule to certain tax years; `w` makes it conditional on an earlier answer; `Q.box` is a live "smart box" calculation; `flag` and `doc` feed the summary.
- `js/app.js`: storage, rendering, summary and export.

Answers are stored in the browser (`localStorage`) and can be downloaded or imported as a client `.json` file. Only the last 4 digits of tax IDs are collected. Smart boxes are interview estimates, not a tax computation.
