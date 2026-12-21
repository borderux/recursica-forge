---
'recursica-forge': patch
---

Resetting a component no longer strips its per-layer settings. After Reset, the Card preview lost its border, background, corner radius and shadow, and the border, divider and elevation controls stopped updating it until the page was reloaded. Reset now restores the same four-layer settings the page loads with, whether it resets to the defaults or to an imported file.
