---
'recursica-forge': patch
---

Dimension controls in the component toolbar now find props under `types` and `states` variants,
so token-backed values there (such as Timeline bullet's border radius and icon size) get the token
slider instead of a pixel slider. The controls follow the live ui-kit, so props from an imported
ui-kit are found too, and a dimension the toolbar cannot classify shows an error naming the
component and path instead of a fallback control.
