---
'recursica-forge': patch
---

Values that are objects no longer show up as "[object Object]": the global reference modal and the randomizer results show them as JSON, and resolvers skip them instead of writing them into CSS variables.
