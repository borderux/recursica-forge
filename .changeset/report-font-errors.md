---
'recursica-forge': patch
---

Font loading failures now show as an error toast instead of failing silently, and corrupt saved font lists stop the app instead of being replaced with the defaults. The app also no longer requests nonexistent Google Fonts named after unresolved aliases such as `{brand.fonts.primary}` on a fresh start.
