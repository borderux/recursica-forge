---
'recursica-forge': patch
---

Fixed crashes when a token, brand or ui-kit document contains a `null` value: resolving a global-reference conflict, reading a `null` token reference, and exporting the brand file no longer throw, and editing a token in a document without a `tokens` wrapper no longer corrupts it.
