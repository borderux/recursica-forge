---
'recursica-forge': patch
---

Errors that were silently ignored now surface. Inputs keep a stable id, so their labels and styles stay linked as they re-render, and toolbar sliders and font modals no longer reset or flicker when unrelated parts of the page update.
