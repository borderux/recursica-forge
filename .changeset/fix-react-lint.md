---
'recursica-forge': patch
---

Toolbar sliders, pickers and component previews now follow CSS variable changes without polling, timers or remounts, so they no longer flicker, lose focus or show stale values; Tabs no longer calls an outdated `onChange`, and Menu dividers are drawn in CSS.
