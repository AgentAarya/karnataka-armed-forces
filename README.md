# SENTINEL XVI — Karnataka × Indian Armed Forces
Independent school exhibition by Aarya and Isaac R D. [Live website](https://agentaarya.github.io/karnataka-armed-forces/).

Static GitHub Pages application: index.html, CSS layers, vanilla JavaScript, pinned Three.js 0.180.0, local GLB models. No backend. Chapter progress and music preferences are stored locally; PDF generation is in-browser. 8 of 11 eligible chapters are required. The carrier is an illustrative Type 004, not INS Vikrant. See [model attribution](assets/models/README.md).

## Regression checks
Run `node tests/source-check.cjs` from the repository root. Browser suite: `npm install && npx playwright install chromium firefox webkit && npm test`. Real Android/iOS verification remains separate. External image and source availability depend on the network.

Rollback point: `rollback/pre-production-stabilisation` (23fc6b8). Revert the stabilisation commit(s) on main, do not force-push.
