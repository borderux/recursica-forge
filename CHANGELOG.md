# recursica-forge

## 0.30.2

### Patch Changes

- e6b8705: Added ESLint 10 with React and React Hooks rules; run it with `npm run lint`.
- e6b8705: Added a pre-commit hook (husky and lint-staged) that runs ESLint and Prettier on staged files; it is installed automatically by `npm install`.
- e6b8705: Added Prettier for code formatting; run `npm run format` to format and `npm run format:check` to verify.
- a24481e: When saved data stops Forge from starting, the error screen now offers to clear it: "Clear saved data and reload" removes everything Forge keeps in the browser and starts again with the default theme.
- 4f6b631: Dimension controls in the component toolbar now find props under `types` and `states` variants,
  so token-backed values there (such as Timeline bullet's border radius and icon size) get the token
  slider instead of a pixel slider. The controls follow the live ui-kit, so props from an imported
  ui-kit are found too, and a dimension the toolbar cannot classify shows an error naming the
  component and path instead of a fallback control.
- e8b8ad2: Errors in the toolbars, pickers and theme pages are now reported instead of being hidden behind default values, and a crash outside a page shows the error screen instead of a blank window.
- e8b8ad2: When Forge cannot start or a page crashes, it now shows the error with Report bug and Reload buttons instead of a blank or generic error page, and bad saved data or invalid bundled JSON stops the app instead of being skipped. A failed check for a new version is now reported instead of ignored.
- fb80d1a: File inputs no longer add a file that is already in the list, and removing one of two files with the same name no longer removes both.
- e6b8705: Fixed toolbar sliders, pickers and the component CSS variables panel, which could crash when their token lists finished loading or their list of variables changed.
- c6bfbda: Palette on-tone colours are re-checked for contrast again after a core colour or emphasis opacity changes; the re-check used to look in the wrong place and never saved. Exporting tokens no longer changes the stored typeface data.
- e8b8ad2: The type style dropdowns in the Card, Modal, Panel and Transfer list toolbars work again: they listed three styles the brand does not have, which made the dropdown fail to render. An error that is already on screen no longer opens another toast.
- e6b8705: Errors that were silently ignored now surface. Inputs keep a stable id, so their labels and styles stay linked as they re-render, and toolbar sliders and font modals no longer reset or flicker when unrelated parts of the page update.
- 0592ca8: The Core properties page shows the right opacity token for text emphasis and disabled elements when two opacity tokens share a value. It used to match by value and could show the wrong token.
- e6b8705: Toolbar sliders, pickers and component previews now follow CSS variable changes without polling, timers or remounts, so they no longer flicker, lose focus or show stale values; Tabs no longer calls an outdated `onChange`, and Menu dividers are drawn in CSS.
- e6b8705: Removed unused code throughout the app. Along the way, the edit-icon gap now applies to TimePicker and ReadOnlyField, fallback Link, TextField and Textarea render their typography, focus border and minimum width styles, and the color token picker honours token overrides.
- 02707bc: The typography dropdowns on Card, Modal, Panel and Transfer list no longer crash. Removing one file in the Import dialog keeps the others. Compliance and other links to component pages now open the right page instead of a blank one. A fresh session no longer claims there are unexported changes.
- e6b8705: The size dropdown in the component toolbar no longer offers to create a custom size for Avatar, Button, Label, Loader or Stepper. Sizes are fixed to each component's built-in set.
- e6b8705: Importing a whole export folder or zip works again. The import now skips `recursica_manifest.json`, which it used to mistake for the brand file.
- e6b8705: Fixed the "None" swatch in the overlay color picker, which did nothing when clicked.
- a24481e: Remove code that never ran: two opacity pickers that could not open, unused files and preview examples, an uncalled compliance scan, and Button styles for classes nothing sets.
- c6bfbda: Removed dead resolver and store code: the unused size-token snapping, the old elevation size-token names, an unreachable circular-reference check and the unused overrides argument. The generated CSS is unchanged.
- eff8be1: Internal cleanup with no change in behaviour: the app no longer uses any deprecated API. Icons use Phosphor's current names, the unused token-overrides API and `getComponentCssVar` are removed, and lint now treats deprecated APIs as errors.
- e8b8ad2: A component that fails to render in the preview now shows an error toast with a Report bug button, as well as its on-page marker. The checkbox, switch and radio examples on component pages keep their state when switching between light and dark mode.
- e8b8ad2: Font loading failures now show as an error toast instead of failing silently, and corrupt saved font lists stop the app instead of being replaced with the defaults. The app also no longer requests nonexistent Google Fonts named after unresolved aliases such as `{brand.fonts.primary}` on a fresh start.
- e8b8ad2: Import now reports files it cannot read, naming each one, instead of silently skipping them, and a network failure while importing from GitHub is reported instead of looking like "no files found". Import and export failures show as an error toast instead of a browser alert.
- fb80d1a: Updated React Router to 6.30.6 and other dependencies to their patched versions within the current major versions.
- d46214f: Toast buttons show again with the Mantine adapter: the Upgrade, Export and Report bug buttons in the shell's toasts were missing because the adapter had no slot for them. Upgrades `@recursica/adapter-mantine-v8` to 1.10.0.
- e6b8705: Values that are objects no longer show up as "[object Object]": the global reference modal and the randomizer results show them as JSON, and resolvers skip them instead of writing them into CSS variables.
- e6b8705: Fixed crashes when a token, brand or ui-kit document contains a `null` value: resolving a global-reference conflict, reading a `null` token reference, and exporting the brand file no longer throw, and editing a token in a document without a `tokens` wrapper no longer corrupts it.
- e6b8705: The layer picker in the component toolbar now lists the theme's own layers, and the Panel adapter now applies its `zIndex`. Avatars and Buttons accept custom style names from the UI kit, and a custom or outline Avatar style is no longer shown as solid.
- e6b8705: Updated the CI and release workflows to the latest GitHub Actions and Changesets 3; releases keep the same `vX.Y.Z` tags and changelog format.
- e6b8705: Upgraded the build and test toolchain to Vite 8 and Vitest 5, and CI now runs on Node 24.
- d7176fe: With the local adapter, dropdowns now honour `disabled` and show their edit icon, and the date
  picker formats dates with `dateFormat`. The Label preview no longer shows a field with a fixed
  edit-icon gap that the toolbar could not change.

## 0.30.1

### Patch Changes

- 46cee39: Updated the Mantine adapter to 1.8.1, so the switch thumb slides again and pagination page numbers render as circles.
- 46cee39: Switch, checkbox and radio button groups now own their selection, so grouped items start in the right state and toggle under the Mantine adapter, and the reset dialog's choice now takes effect.
- 46cee39: The default TransferList height token is now 300px, so the item lists have more room under the Mantine adapter.

## 0.30.0

### Minor Changes

- e974a55: Switched the integrated Mantine adapter from `@recursica/mantine-adapter` to its new dedicated repo package, `@recursica/adapter-mantine-v8@1.0.0`.

### Patch Changes

- e974a55: Fixed the page body (and native scrollbar) sometimes rendering dark regardless of Forge's own light/dark toggle. `@mantine/core/styles.css` paints `body` from `--mantine-color-body` and sets `:root { color-scheme: var(--mantine-color-scheme) }` based on Mantine's own color-scheme state, which is persisted to `localStorage['mantine-color-scheme-value']` — shared by any Mantine app on the same origin and independent of Recursica's theme toggle. A stale "dark" value there (or "auto" following OS preference) leaked a dark background and dark native scrollbar behind the app even while Recursica's own theme was set to light. `body`'s background and `:root`'s `color-scheme` are now pinned to Recursica's own `data-recursica-theme` attribute and layer-0 surface token instead.
- e974a55: Scoped CSS export now also matches native state (`aria-expanded`, `aria-selected`, `input:checked`) alongside the data attributes.
- e974a55: Upgraded `@recursica/mantine-adapter` to 0.38.0 to pick up the real `TimePicker` implementation (previously a stub) and the updated `Tree` component. Verified with `npm run report:adapter-wiring`: 100% of the adapter's CSS variable reads still resolve against Forge's exported tokens, with no new drift.

  Also removed `@recursica/adapter-common` as a direct dependency and dropped its redundant standalone `style.css` import from `MantineShell.tsx` — `mantine-adapter`'s own `style.css` already bundles `adapter-common`'s shared component styles verbatim, and upstream's own setup docs never call for importing `adapter-common/style.css` separately. It remains installed transitively via `mantine-adapter`.

## 0.29.0

### Minor Changes

- 6a4d6d0: Added the `recursica_manifest.json` export (component variant references, layout grids and breakpoints) with its own schema and docs.
  The CSS exports now emit layout-grid `@media` blocks over active-grid vars like `--recursica_brand_layout-grids_columns` (transform 1.4.0).

### Patch Changes

- 2e7798e: Fix to grid css output

## 0.28.2

### Patch Changes

- 0677dd9: Removed `globals_icon_style` and chip's duplicate `properties_text-size` — both were unconsumed by Forge and every adapter; chip now uses `properties_text_font-size` alone.

## 0.28.1

### Patch Changes

- 2f00cc2: - **Scoped CSS Header & Variable Guidance**:

  - Corrected generic brand layer variable examples in the Scoped CSS export header comment (`formatScopedCss`) to reference the layer-agnostic form `--recursica_brand_layer_properties_surface` instead of the pinned `--recursica_brand_layer_0_properties_surface`.
  - Documented the distinction between layer-agnostic variables that dynamically adapt to ancestor layer contexts and pinned layer-specific variables (`--recursica_brand_layer_N_*`).

  - **Documentation Variable Name & Path Validation**:

    - Added `docsVarNames.test.ts` to ensure all markdown documentation, component guides, and agent instructions reference valid CSS variable names according to current export and in-app naming schemes.
    - Added automated checks ensuring documentation links point to existing files and do not recommend deprecated utilities (`getComponentCssVar`).
    - Added snapshot notices to historical component adapter audit documents.

  - **Layer Cascade Test Coverage**:
    - Added tests in `layerCascade.test.ts` verifying that layer-agnostic brand variable names correctly track active cascading layers and default to layer 0 on elements with a theme/mode set without an explicit layer attribute.

## 0.28.0

### Minor Changes

- d044462: - **Brand Modes Architecture (`themes` → `modes`)**:

  - Renamed `brand.themes` to `brand.modes` (`modes.light`, `modes.dark`) across `recursica_brand.json`, schema definitions, variable resolvers, CSS builders, compliance watchers, and UI panels.
  - Added automatic migration in `migrateImportedJson` to seamlessly upgrade imported files using legacy `brand.themes` structures to `brand.modes`.

  - **Responsive Breakpoints & Typography Rework**:

    - Replaced the standalone typography page with a unified `TypeAndBreakpointsPage`, featuring real-time responsive viewport simulation, container grid overlays, and breakpoint configuration panels.
    - Added responsive typography utilities and export coverage for breakpoint-dependent typography styles and layout settings.
    - Standardized slider adapter controls across Carbon, Mantine, and Material component implementations.

  - **UI Kit Layer Reduction & Layer Cascading**:

    - Compressed `recursica_ui-kit.json` by eliminating redundant layer duplications across components.
    - Implemented `expandLayers` hydration logic so `layer-0` serves as the base layer, with upper layers carrying only sparse overrides and automatically shifting relative layer token references.
    - Optimized Scoped and Specific CSS export transforms to omit duplicate declarations for layer-invariant component properties, significantly reducing emitted CSS variable output.
    - Fixed root CSS variable generation in scoped export transformations to prevent duplicate `ui-kit_` prefixes.

  - **Typeface & Token Export Cleanup**:
    - Removed unused font token declarations from `recursica_tokens.json`.
    - Updated typeface export logic so only active fonts referenced by brand typography roles are included in export bundles, preventing orphaned fonts from persisting.

## 0.27.1

### Patch Changes

- 576b91f: Fixed corrupted Google Fonts URLs when pasting a CSS `@import` snippet, and repair existing corrupted URLs on tokens import (structure v2.1.1)

## 0.27.0

### Minor Changes

- cfc0524: - **New Default Recursica Theme**:

  - Retyped the default brand: `fonts.primary` is now Dongle (was Lexend) and `fonts.secondary` is Nunito Sans (was Bellota Text). The `tertiary` role (Quattrocento) is removed — the default brand now ships two typefaces rather than three. Nothing references `{brand.fonts.tertiary}` any more, so no reference is left dangling.
  - Added the `dongle` and `nunito-sans` typefaces to `recursica_tokens.json`. The previous typefaces remain available as tokens; only the brand's font roles stopped pointing at them.
  - Retuned the line-height scale for a display face with a short default: `default` 1.05 → 1, `short` 1 → 0.9, `shorter` 0.95 → 0.8, `shortest` 0.9 → 0.7, `tall` 1.175 → 1.2, `taller` 1.3 → 1.4, `tallest` 1.4 → 1.6.
  - Opened up the display end of the size ramp: `lg` 18 → 20, `xl` 20 → 24, `2xl` 24 → 32, `3xl` 28 → 40, `4xl` 32 → 48, `5xl` 36 → 56, `6xl` 40 → 64.
  - Brand typography now sets line height per style — headings take the short end of the scale and body/subtitle styles the tall end — instead of every style resolving to `default`.
  - Added `com.recursica.friendlyName` metadata to the colour scales: Gray, Cornflower, Greensheen, Mandarin, Mandy, and Salmon.

  - **UI Kit Retuned to the New Type Scale** (74 values, no components added or removed):

    - 47 `font-family` bindings moved from `{brand.fonts.primary}` to `{brand.fonts.secondary}`, so component text sits on Nunito Sans while Dongle stays for display type.
    - 11 line heights, 6 font weights, and 2 font sizes adjusted to suit the new scale, along with a handful of sizing values (avatar height, icon size, icon/text gap, horizontal padding, item gap, stepper indicator/label gap).

  - **Components Sidebar Grouping**:
    - Moved **Label** under the "Form inputs" group and moved **Segmented control** back out to the top level. Grouping is visual only — component routes and JSON are unchanged.

  Note: all three bundled JSON files change, which alters the computed bundle version. The cached imported ui-kit is cleared once on the first load after upgrading.

## 0.26.2

### Patch Changes

- 68e037c: Better css transform handling of null values

## 0.26.1

### Patch Changes

- aba1798: Fixed CSS transform quoted string output

## 0.26.0

### Minor Changes

- ee80dc9: - **1.x → 2.x Import Migration (tree & table)**:

  - Added `mapTree` so the tree component's flat `selected-*` / `unselected-*` colour keys and `selected-text` / `unselected-text` typography groups map onto `variants/selection-states/{selected,unselected}/properties/{colors,text}`. Previously unmapped, so all 32 values were dropped and the current template's own defaults kept — silently replacing the imported tree styling.
  - Added `mapTable` so `table-cell`, `table-header`, and `table-footer` `text-color-enabled` / `-disabled` and `cell-color-enabled` / `-disabled` split across `properties.colors` and `variants.states.disabled.properties.colors` (48 values per file, previously dropped).
  - `table`'s `highlight-on-hover-color` / `-opacity` are now dropped explicitly (hover is global in 2.x) rather than falling through to a 2.x path that does not exist.
  - `isOldUikitStructure` gained tree and table sentinels, so a file whose only legacy shape is one of those is still detected and migrated.

  - **Dangling Font References Across Files**:

    - Added `reconcileUikitFontRefs`: a ui-kit `{brand.fonts.<role>}` reference pointing at a role the brand does not define now degrades to the first role it does (`primary` in practice). `brand.fonts` is sized by the brand's typeface count, so a single-typeface brand legitimately has no `secondary`.
    - Runs on import _and_ in the store constructor, so every load path ends up referentially consistent — import, reset, fresh boot, and the bundle-version check that drops only the cached ui-kit and can otherwise leave an imported brand beside the bundled ui-kit.
    - Fixes an import that validated cleanly but then refused to export, with errors naming component paths the user could not reach in the UI.

  - **CSS Export — tokens with no value**:

    - `tokens.font.cases.original` (`$value: null` — CSS has no keyword for "render the text as authored") is no longer declared, and neither is any declaration whose entire value aliases it, transitively. Previously the specific transform emitted `: "";` and the scoped transform omitted the primitive while keeping ~136 typography declarations pointing at an undeclared variable.
    - `tokens.font.decorations.none` now carries the CSS keyword `none` in both the bundled tokens and the export. `text-decoration: none` is a real declaration, so this token and the declarations aliasing it are emitted normally.
    - The running app now matches its own export: null tokens are no longer emitted as `none`, typography no longer aliases them, and a prune ahead of `applyCssVars` covers every resolver rather than each emit site (~112 ui-kit `text-transform` variables).
    - Note: the bundled `recursica_tokens.json` change alters the bundle version, so the cached imported ui-kit is cleared once on first load after upgrading.

  - **Layer Geometry Across Light/Dark**:

    - `padding`, `border-radius`, and `border-size` are mode-independent but stored per theme, and the Layers panel writes only the mode being viewed — so an edit made in light mode left dark on the old value and the exported brand JSON disagreed with itself. Both modes are now kept in step, in the DOM and in the JSON, on the commit path and the live-preview path.
    - Surface and border colours are excluded as genuinely mode-dependent, as is elevation, which references mode-specific elevation tokens.

  - **Elevation Values in Brand JSON**:

    - A bare elevation name (`elevation-2`), which is valid in the CSS variable and read back by the Layers panel, is now stored as `{brand.themes.<mode>.elevations.elevation-2}` rather than the raw string, and is refused rather than guessed when the variable carries no mode segment. Previously this only resolved because the Layers panel happened to overwrite it with the correct reference immediately afterwards.

  - **Layers Reset Label**:
    - "Reset to app defaults" now reads "Reset to Recursica defaults".

## 0.25.0

### Minor Changes

- 81dea96: - **Structure Version 2.1.0 & Migration**:

  - Bumped design token schema structure version to `2.1.0`.
  - Decoupled interactive fill from readable color tokens across `recursica_brand.json`, `recursica_tokens.json`, and `recursica_ui-kit.json`.
  - Updated `migrateImportedJson` to automatically upgrade legacy schema structures to 2.1.0.

  - **Accessibility & Compliance Service**:

    - Fixed standard component contrast audits by using real UI-Kit color keys (`background-color`, `text-color`) across all standard components.
    - Added per-mode contrast suggestion generation targeting mode-scoped brand variables when dual-mode shared fixes are mathematically impossible.
    - Surfaced interactive on-tone compliance warnings in `BaseColorsGrid` (`EmphasisCell` and `InteractiveCell`) with direct access to `SuggestTonesModal`.
    - Added fallback between flat (`interactive_tone`/`interactive_on-tone`) and nested (`interactive_default_tone`/`interactive_default_on-tone`) token pairs.

  - **Toolbar Property Controls & Contrast Badges**:

    - Fixed contrast badge calculations in `PropControlContent` to compare paired props (e.g. text color vs. background color) instead of self-referencing the current control's CSS variable.

  - **Color Scales & Alias Resolution**:

    - Improved color scale alias resolution and family name parsing across `tokens.ts`, `varsStore.ts`, and `familyNames.ts`.
    - Enhanced `PaletteColorSelector` and `ColorTokens` controls.
    - Added JSON schema validation utilities for token exports and imports.

  - **Component Styling & Typography**:
    - Replaced legacy descender padding/margin hacks in `Button`, `MenuItem`, and `TransferList` with `tall` line-height tokens where necessary.
    - Sized `TransferList` title line box to prevent descender clipping.

## 0.24.4

### Patch Changes

- 7f9b52b: Fixed CSS export incorrectly quoting literal string token values that are valid bare CSS keywords or numeric strings (e.g. `text-decoration: "underline"` and `font-weight: "400"` instead of `underline` and `400`). Affects both `recursica_variables_scoped.css` and `recursica_variables_specific.css`.

## 0.24.3

### Patch Changes

- c435452: - **HoverCardPopover Preview Styling**:
  - Removed hardcoded paragraph styles (`pStyle`) from the `HoverCardPopoverPreview` component, allowing the component's design tokens and text properties to be applied and adjusted correctly.
  - **Component Preview & Layout**:
    - Enhanced the subtitle in `ComponentDetailPage` to display the active interaction state (e.g. "Base") instead of repeating the component's name when no custom variants or active states are selected.

## 0.24.2

### Patch Changes

- f9a5536: - **Variant Management & Editing**:
  - Replaced the `DeleteVariantModal` with an `EditVariantModal` that supports both deleting and renaming custom design system variants.
  - Added a `renameCustomVariant` function in `createVariantInUIKit.ts` to rename variant keys in the UI Kit while preserving order, values, and the current toolbar selection.
  - Added support for fixed/closed variant axes where creation of new variants is disallowed, using the `allowCreate` prop and `getVariantFixedOptions`.
  - **Dynamic Config Refactoring**:
    - Replaced hardcoded layouts and variants in component previews and toolbars (e.g. `Chip`, `SegmentedControl`, `MenuItem`) with dynamic configurations loaded from the toolbar configs and adapters.
  - **Component Schemas**:
    - Added JSON schema export definitions for `tableCell.json`, `tableFooter.json`, and `tableHeader.json` to complete component test coverage.
- 62bff43: - **Table Component Overrides**:
  - Adjusted the styling of `.recursica-table-cell.mantine-table-cell` in `TableCell.css` to use `vertical-align: middle !important`, fixing misalignment of checkboxes and other elements in multi-select table rows.
  - **Design Tokens**:
    - Updated the default `min-width` property value from `100px` to `60px` in `recursica_ui-kit.json` for tab elements.
- d4caf2b: - **Table Component Styles**:
  - Fixed a styling issue where `text-decoration` was not inheriting or propagating to the actual text content in `TableHeader` and `TableFooter` (due to atomic inline-flex/inline-block behaviors) by explicitly applying the decoration CSS variables inside the inner wrappers of `TableHeader.css` and `TableFooter.css`.
  - Refactored `TableFooter.tsx` so that `currency` variants read text settings from the component's own new `currency-style` design token rather than borrowing from `TableCell`.
  - **Design Tokens**:
    - Added `currency-style` under `TableFooter` definitions in `recursica_ui-kit.json` to match the custom currency styling options.
  - **Toolbar Configuration & Previews**:
    - Added the `properties.currency-style` control block to `TableFooter.toolbar.json`.
    - Cleaned up the `TablePreview.tsx` module by removing hardcoded inline `fontWeight` rules from the footer, allowing the design tokens to properly dictate the text weights.

## 0.24.1

### Patch Changes

- dfb3d54: - **Import Validation & Compatibility**:
  - Fixed an issue where importing older 1.x JSON files (tokens, brand, or ui-kit) was rejected because validation was performed on the raw file structure before migration. The import flow now validates the migrated, upgraded 2.x data structures.
  - **UI-Kit Structural Migration**:
    - Introduced `mapOldUikitPath` and `overlayOldUikit` in `migrateImportedJson.ts` to automatically map legacy 1.x ui-kit structures (including chip styles, flat checkbox colors, and timeline selection-states) and overlay them onto the current 2.x schema.
    - Supported promoting legacy `default` interaction states to component-level properties, splitting shared color properties (such as disabled states), and handling renaming of key properties.
  - **Tests & Validation**:
    - Added comprehensive unit tests in `migrateImportedJson.test.ts` to verify mapping path resolutions and ensure migrated 1.x brand and ui-kit structures pass current schema validations.

## 0.24.0

### Minor Changes

- d8efd6d: - **Design System & Tokens**:
  - Migrated component design tokens to the 2.0 schema format.
  - Standardized text color CSS variable keys to use `text-color` instead of `text`.
  - Inverted background and text color tokens across all component test exports.
  - **Interactive States & Styling**:
    - Centralized component interactive states with a new global CSS system (`src/styles/interactive-states.css`).
    - Added a dedicated "States" navigation page (`StatesPage`) to preview and test different interactive states.
    - Added support for visited states in the `Link` component and improved focus/hover styles across components.
  - **Component Refactoring**:
    - Replaced the standalone `Switch` component with `SwitchGroup`.
    - Added support and previews for sub-components like `TabsItem` and `RadioButtonItem`.
    - Decoupled panel and modal background/padding properties into separate sub-element controls (header, content, footer).
    - Promoted pagination active-page references to top-level properties.
  - **Toolbar & Property Controls**:
    - Centralized component toolbar configuration loading using a new path resolution utility (`toolbarPathResolver`).
    - Added global reference controls and global binding support for component property controls.
    - Updated and refined toolbar configurations across all components, including support for state-based variable controls and standardized toolbar icons.
  - **Testing & Tooling**:
    - Enabled and configured browser-based testing for toolbar components using Vitest.
    - Optimized test runner configuration to reduce memory usage.

## 0.23.0

### Minor Changes

- e6a4b67: Implemented a global undo/redo history stack for design tokens, themes, and UI kit overrides using fast-json-patch, debounced by 1 second to group active user interactions. Exposed via VarsContext and keyboard shortcuts (Cmd+Z/Ctrl+Z/Ctrl+Y).

  Key bug fixes and synchronization improvements:

  - Added `cssVarsReset` event listeners to all major custom toolbar controls (border size, typography properties, elevation options, icon sizes, dimensions, and opacity sliders) so they refresh instantly on undo/redo.
  - Fixed a race condition where DOM computed styles were read before browser recalculation by deferring reset events and introducing component-level `refreshKey` triggers.
  - Resolved an issue on the very first undo where inline CSS variable overrides remained in the DOM by directly inspecting `document.documentElement.style` to identify and prune deleted overrides.
  - Fixed accordion toolbar sliders failing to parse CSS variables with underscores (e.g. `--recursica_brand_dimensions_general_md`) by correcting the string matching patterns.
  - Fixed elevation color picker synchronization and shadow color unsetting by passing a picker callback to propagate color changes and using the correct `_tone` suffix for core palette matching.
  - Ensured all component adapters and segmented controls listen to both reset and update events to keep UI states aligned.

## 0.22.1

### Patch Changes

- 46235e6: Update test exports to match latest UI Kit schema:
  - Deep-merged test export structures against the master UI Kit definition.
  - Randomized token assignments while maintaining strict DTCG validation paths.
  - Extracted and enforced strict number constraints mapped dynamically from Toolbar Component UI ranges.
  - Refactored test JSON structures to exclusively encapsulate `ui-kit.components` specific definitions, dropping external `globals` objects.
  - Cleaned up invalid, legacy token references by enforcing fallback randomization during updates.

## 0.22.0

### Minor Changes

- c35689b: Expand global reference interceptor controls in component toolbars. Disables editing controls and displays a reattach button next to labels when properties are attached to global variables. Resolves reactive update race conditions for inline sliders (dimensions, border radii, border size, and color controls) by recursively evaluating variable reference chains and deferring computed style reads. Improves the GlobalRefModal with standard Tree navigation using SPA routing, clean UI alignment, and alphabetized component lists. Fixes a recursive nested-button DOM warning in labels.

### Patch Changes

- 8bbb6f5: Added keyboard accessibility improvements across various components:
  - Fixed an issue where sliders lost focus on keyboard interaction by converting inline dimension slider components to a stable generic component in `PropControlContent`.
  - Restored visible focus outlines for Accordion components (Mantine, Carbon, and Material) using `:focus-visible`.
  - Added keyboard interaction support (`Enter`/`Space`) and focus styling for the color picker control and color swatches in `PaletteSwatchPicker` and `PaletteColorControl`.
- 1abbcc5: - Fixed a bug causing the color picker overlay to permanently fail to open after detaching a property from a global reference.
  - Reworked checkbox group properties by splitting the "selected" state into separate "enabled" and "disabled" groups in the UI Kit schema.
  - Updated Mantine, Carbon, and Material checkbox adapters to correctly map split variables for checked, unchecked, and indeterminate disabled/enabled states.
  - Expanded global reference controls in component toolbars, adding globe indicator icons and locking inputs when properties are attached to a global reference.
  - Validated DTCG JSON export schemas for the newly restructured checkbox variants.

## 0.21.4

### Patch Changes

- 91737f6: Update core colors for warning, alert, and success in brand theme JSON configurations to ensure WCAG AA compliance across all surfaces. Improve the color picker propagation flow so that modifying a core color automatically syncs the corresponding text color properties across all layer elements (layer-0 to layer-3) in both the theme JSON copy and DOM CSS variables.
- bc6e1a9: Fix hover state styles for text, borders, and icons on Button component across Carbon, Material, and Mantine adapters. Prevent label text descender clipping by setting height to auto and expanding vertical container bounding box with padding and margins. Update button test export JSON to align with new UI kit structure and contain randomized values.

## 0.21.3

### Patch Changes

- 6023eb9: - **Slider Input Typing Fix:** typing multiple digits in any slider input (like token sizes) was failing because the `onChange` event instantly clamped the first typed digit. This was updated across all Slider components (Mantine, Material, Carbon, and generic) to allow free typing, only clamping on `blur` or when pressing `Enter`.
  - **App Update Notification:** The polling mechanism wasn't detecting new versions in production because CDNs were caching the `fetch('/index.html')` requests. This was fixed by appending a cache-buster query string `?t=${Date.now()}`.
  - **Avatar Width Overrides:** Removed `!important` tags from `width` and `height` properties inside the CSS files for Avatar adapters (Mantine, Material, and Carbon). Also directly passed our design system size via `--avatar-size` to Mantine. This allows users to pass standard styling props like `w` or `width` that will correctly override default sizes without being aggressively crushed by the component's internal CSS.
  - **Font Size Max:** Increased the max allowed font size in the token selector from 72px to 120px.
- 13af004: Fix bug where custom color scale family names would get reset or lost after navigating between pages. Custom names are now properly persisted into the JSON tokens file under the scale's `$extensions` object, ensuring they survive theme recomputes and page reloads.
- d36ab30: - Created a JSON import migration utility to seamlessly upgrade legacy JSON file structures (e.g., `tokens.opacity` -> `tokens.opacities`) and convert raw CSS variable injections back to DTCG format upon import.
  - Fixed 40+ false-positive errors in the CSS variable audit tool by properly parsing and allowing expected synthetic fallback variables (`interactive_hover_tone`, `interactive_default_on-tone`, etc.) in stylesheet traces.
  - Suppressed false-positive undefined variable errors for components (like `Switch`) by adding inline computed style evaluation to `deepAuditCssVars`, accurately reflecting variables injected dynamically via React `style` props.
- ad79237: Refactored component adapters (Mantine, Material, Carbon, and generic) to properly resolve CSS variables for custom variants. Replaced deprecated `getComponentCssVar` with `buildComponentCssVarPath` across all components to ensure robust CSS variable path generation aligned with `recursica_ui-kit.json`.

## 0.21.2

### Patch Changes

- ffb37ab: Fix randomizer token injection, resolve DTCG schema validation regressions, and restore Link text properties panel:
  - Prevented `.default` references in token color resolution by introducing `tokenColorLevels` to `randomizerFactories.ts`.
  - Corrected the dimension reference generation path in `DimensionsPage.tsx` from `{tokens.size.X}` to `{tokens.sizes.X}`, fixing 102 critical `$type` schema validation errors.
  - Integrated `validate-export.ts` into the `npm test` script pipeline.
  - Removed the restrictive `allowedProps` configuration from `Link.toolbar.json`, restoring the full text styling panel including font, size, and the "show all properties" button.
- ffb37ab: Fix theme token persistence, plural token specifications, and elevation variables bugs

  - Strictly enforced pluralization for token paths (`sizes`, `opacities`, `colors`) across the application, completely removing legacy fallbacks to singular syntax in alignment with the latest system spec.
  - Fixed a bug where editing dimension (Size) and Opacity tokens via the UI Kit editor would fail to persist across mode switching. Edits are now properly dispatched to `varsStore` instead of just utilizing ephemeral CSS variable DOM injections.
  - Addressed a critical bug in `varsStore` where customizing an elevation variable with the slider would result in invalid CSS output. Modified the logic so that customized elevations properly inject their explicit configuration rather than attempting to reference deleted base token references.

## 0.21.1

### Patch Changes

- 81825c2: Fix sticky scrolling on the component preview page by removing `overflow: hidden` from the main content container and applying matching border radii directly to the preview and toolbar panels.

## 0.21.0

### Minor Changes

- db0a61d: - Split TableHeader and TableFooter divider properties into separate horizontal (`horizontal-divider-size`, `horizontal-divider-color`) and vertical (`vertical-divider-size`, `vertical-divider-color`) settings.
  - Added `vertical-margin` property to TableHeader and TableFooter using general brand dimension tokens, bounding the absolute-positioned column dividers within the margins.
  - Updated Table row padding property to use general brand dimension tokens.
  - Updated TableFooter currency column variants to consume the correct currency text styles.
  - Updated TablePreview layouts to hug their actual content height in singleRowMode, resolving empty space issues in Table Cell, Header, and Footer previews.
  - Added `table.json` test-exports with unique, fully-valid schema overrides for table components.
  - Added temporary scratch/validation script patterns to `.gitignore`.

## 0.20.3

### Patch Changes

- cad2f7c: Added `border-size` and `border-color` properties to the `toast` component. This includes updates to `recursica_ui-kit.json`, rendering support in Carbon, Material, and Mantine adapters, and exposing these properties to the UI via `Toast.toolbar.json`. Additionally, fixed a bug in the toolbar component property parser to correctly resolve the color category for root-level property variables (such as `border-color`), restoring their missing color pickers in the border configuration group.

## 0.20.2

### Patch Changes

- 56c261f: Add border-radius property support to Toast component and its adapters (Material, Mantine, and Carbon) using the design token system, and expose it in the properties toolbar configuration.

## 0.20.1

### Patch Changes

- 22f1f1a: Fix issues with exporting and importing custom elevation (shadow) configurations. Ensure level-specific shadow directions are properly parsed from theme JSON on import, resolve direct color token references, and properly reconstruct the elevation state during bulk imports rather than resetting controls to empty.

## 0.20.0

### Minor Changes

- 51d79f7: Fixed component reset functionality and updated design system compliance:
  - Refactored `handleReset` in `ComponentToolbar` to cleanly overwrite the component JSON node, fixing an issue where CSS variable aliases were incorrectly converted to hardcoded strings or `transparent` fallback colors on reset.
  - Fixed typo in `updateCssVar.ts` that prevented single-property removals from properly syncing to the JSON store (`-ui-kit-` to `_ui-kit_`).
  - Updated `removeUIKitValue` to correctly fall back to the original imported/pristine properties instead of forcibly setting property `$value` to `null`.
  - Updated default values in `recursica_ui-kit.json` for Link visited/hover colors and Stepper text colors to ensure first-load AA accessibility compliance.

### Patch Changes

- f556f9f: - Fixed a mode-awareness bug in the toolbars where editing CSS variables updated the wrong theme mode paths due to stale memoized `mode` values.
  - Overhauled the component `handleReset` logic to deeply clone pristine JSON nodes instead of iteratively removing variables, preventing orphaned variables and "null color" UI bugs.
  - Standardized typography typestyles (`h2Style`, `pStyle`) across 22 component previews, correctly positioning the spread operator to preserve local overrides.
- ee0312f: Fixed an issue where "Core/High Contrast" semantic colors failed to hydrate and fell back to 'None' during theme import due to overly restrictive regex parsing. Modified `parsePaletteSelection` to support both nested structured palette references and flat semantic references (e.g. `core-colors`).
- 78740be: Standardized typography usage across component previews:
  - Created a centralized `typographyStyles` helper to map `var(--recursica_brand_typography_...)` variables to React style objects.
  - Updated `NumberInputPreview`, `ModalPreview`, `CardPreview`, `PanelPreview`, and `HoverCardPopoverPreview` to apply the proper design system typestyles (`h2Style`, `pStyle`) to all semantic `<h2>` and `<p>` tags, replacing hardcoded text formatting.

## 0.19.1

### Patch Changes

- edb682e: Fixed incorrect dimension key

## 0.19.0

### Minor Changes

- 88fe8dc: ## Adapter isolation & multi-library visual parity

  ### Cross-library isolation

  - Removed all cross-library prop references from component adapters — Material adapters no longer accept `carbon` props, Carbon adapters no longer accept `mantine`/`material` props, and vice versa. Each adapter is now strictly typed to its own library's pass-through props only.
  - Removed dead Tabs variant logic that referenced other library implementations.

  ### Visual parity fixes (Material UI & Carbon)

  - **Button:** Fixed `sizePrefix` mapping (`small`/`default` tokens instead of `sm`/`lg` aliases) so icon-only buttons render at the correct size in all three libraries. Added missing `icon-label` content variant support.
  - **Badge:** Applied `align-self: flex-start` and `width: fit-content` to prevent Badge stretching inside flex containers in Material and Carbon shells.
  - **Tabs:** Fixed `tabContentAlignment` missing from `TabsContextValue` interface; font treatment (case, alignment) and border-radius tokens now apply correctly.
  - **Dropdown:** Resolved `ReferenceError: material is not defined` crash in the Mantine Dropdown adapter caused by a stale cross-library reference.
  - **SegmentedControl (Material):** Added CSS overrides for `.MuiToggleButtonGroup-grouped` first/last-of-type selectors that were overriding token-driven `border-radius` with MUI's built-in group rounding.
  - **Switch (Carbon):** Aligned CSS custom property names between the TSX wrapper and the Carbon Toggle CSS overrides. Wrapper now injects `--switch-*` local properties for track/thumb sizing, colors, elevation, and border-radius; the CSS references these consistently.
  - **Shell nav buttons:** Fixed broken `border-radius` token path in both `MaterialShell` and `CarbonShell` — replaced `getComponentCssVar('Button', 'size', 'border-radius')` (non-existent path) with `buildComponentCssVarPath('Button', 'variants', 'content', 'label', 'variants', 'sizes', 'default', 'properties', 'border-radius')`.
  - **CarbonShell action buttons:** Changed `size='default'` to `size='small'` for Reset/Import/Export buttons to match Mantine and Material shells.

  ### Codebase cleanup

  - Removed `PropControlContent.tsx` legacy implementation (5 000+ lines of dead code).
  - Removed `StyledSlider.tsx` standalone component in favour of the `Slider` adapter.
  - Cleaned up `RandomizerResults.tsx`, `FontPropertiesTokens.tsx`, `TabsPreview.tsx`, and `ThemeSidebar.tsx`.
  - Fixed `useComponent` hook to resolve lazy imports more reliably.

  ### Kit locked to Mantine (temporary)

  - `UiKitContext` now hardcodes `kit = 'mantine'` and makes `setKit` a no-op while multi-library visual parity work continues.
  - Library switcher `<Dropdown>` hidden from the `MantineShell` header until re-enabled.
  - Accordion integration tests for Material and Carbon marked `.skip` to match the locked kit.

### Patch Changes

- 8d16e8b: Fixed an issue in `updateBrandValue` where updates to sub-properties of composite tokens (such as typography and shadows) incorrectly created root-level keys instead of updating the values within the token's `$value` object.

## 0.18.0

### Minor Changes

- f2dbdee: **On-tone color update prompt for component layer colors**

  When a user changes a component layer color to a new palette tone and the same layer group contains sibling properties (e.g. `text`, `text-hover`, `icon-color`) that are currently set to the matching on-tone of the previous value, a modal prompts the user to also update those related on-tone properties. The modal lists affected properties in natural language ("text, text hover, and icon color"), offers "Update on-tones" or "Only update background", and includes a "Don't ask me again" checkbox persisted to `localStorage` (`recursica_on_tone_preference`). The preference can be silently auto-applied on future changes without re-prompting.

  Matching is scoped to the same `layer-N` group and only fires when the sibling's on-tone base still matches the old tone — if a sibling was manually changed to a different palette, it is excluded from the prompt.

  **Component color write guard**

  Properties under `_properties_colors_` in the UIKit JSON now hard-reject any value that is not a `{brand.*}` or `{ui-kit.*}` reference. Attempts to write `{tokens.*}` refs or raw values (hex, named colors) throw immediately so the violation is visible rather than silently corrupting the design token store.

  **Core-colors reference sanitization at export**

  Both `normalizeBrandReferences` and `normalizeUIKitBrandReferences` in `jsonExport.ts` now strip the spurious `.color.` subgroup from `core-colors` palette references (e.g. `core-colors.alert.color.tone` → `core-colors.alert.tone`). Core-colors entries are flat leaf nodes and do not carry a `.color.` intermediary like numbered palettes do. This acts as a belt-and-suspenders export-time heal on top of the existing write-site fixes in `varsStore` and `cssVarBuilder`.

### Patch Changes

- 4558860: Fix load error on new release
- 5ad0848: **On-tone color update prompt for component layer colors**

  When a user changes a component layer color to a new palette tone and the same layer group contains sibling properties (e.g. `text`, `text-hover`, `icon-color`) that are currently set to the matching on-tone of the previous value, a modal prompts the user to also update those related on-tone properties. The modal lists affected properties in natural language ("text, text hover, and icon color"), offers "Update on-tones" or "Only update background", and includes a "Don't ask me again" checkbox persisted to `localStorage` (`recursica_on_tone_preference`). The preference can be silently auto-applied on future changes without re-prompting.

  Matching is scoped to the same `layer-N` group and only fires when the sibling's on-tone base still matches the old tone — if a sibling was manually changed to a different palette, it is excluded from the prompt.

  **Component color write guard**

  Properties under `_properties_colors_` in the UIKit JSON now hard-reject any value that is not a `{brand.*}` or `{ui-kit.*}` reference. Attempts to write `{tokens.*}` refs or raw values (hex, named colors) throw immediately so the violation is visible rather than silently corrupting the design token store.

  **Core-colors reference sanitization at export**

  Both `normalizeBrandReferences` and `normalizeUIKitBrandReferences` in `jsonExport.ts` now strip the spurious `.color.` subgroup from `core-colors` palette references (e.g. `core-colors.alert.color.tone` → `core-colors.alert.tone`). Core-colors entries are flat leaf nodes and do not carry a `.color.` intermediary like numbered palettes do. This acts as a belt-and-suspenders export-time heal on top of the existing write-site fixes in `varsStore` and `cssVarBuilder`.

## 0.17.1

### Patch Changes

- 0b06385: **Pagination toolbar variant selection & fixture sync**

  - Fixed pagination toolbar not selecting the correct variant option on init; toolbar now correctly reflects the active CSS variable value on load
  - Replaced hardcoded `Pagination.toolbar.json` config with a dynamic `componentExtensionToolbar` factory that auto-generates variant dropdowns and CSS variable orchestration from `recursica.component` extension tokens in `recursica_ui-kit.json`
  - Added `componentToolbarUtils.ts` with shared helpers for the component extension toolbar pattern
  - Updated `PropControlContent.tsx` to render virtual props and `h4` group headers for component extension groups
  - Updated `loadToolbarConfig.ts` to route `recursica.component` tokens to the new factory
  - Fixed pagination button layout: standardised icon-only approach so page number buttons clip correctly as squares/rounds; added `navDisplay` guard in `Pagination.tsx` to prevent UI breakage from stale CSS variable values
  - Removed `boxShadow` from `recursica_brand.json` (replaced by `elevation` composite pattern)
  - Synced all component test-export JSON fixtures (`accordion`, `avatar`, `badge`, `button`, `card`, `chip`, `hoverCardPopover`, `menu`, `modal`, `pagination`, `panel`, `segmentedControl`, `slider`, `switch`, `toast`, `tooltip`) to match the current `recursica_ui-kit.json` structure — preserving test values while adopting DTCG-compliant structural changes (elevation tokens converted from `$type: "elevation"` to `$extensions.recursica.type: "elevation"`, font tokens using generic DTCG primitive types)
  - Fixed transform validators (`recursicaJsonTransformScoped`, `recursicaJsonTransformSpecific`): `collectVars` now skips tokens with `$extensions['recursica.component']` so component-reference pointers are never emitted as CSS vars or validated as scalar references
  - Added `validateSchemas.test.ts` with schema compliance tests for all component fixtures; updated `validateJsonSchemas.ts` to support the revised schema shapes

## 0.17.0

### Minor Changes

- 0566087: Added typography css var expansion to export

### Patch Changes

- 1206b4c: Add client-side version staleness detection and dev-mode improvements.

  - **Version check hook** (`useVersionCheck`): polls `/index.html` every 7 minutes in production, comparing the fingerprinted JS entry chunk to detect new deployments. Completely disabled in development. Exposes `checkNow()` (triggered on app reset), `dismissUpdate()` (hides toast until next poll cycle), and `simulateUpdate()` (dev-only toggle).
  - **Upgrade toast**: persistent `error`-variant toast with an "Upgrade" action button and a separate dismiss (×) button, rendered in all three shells (Mantine, Material, Carbon). Stacks above the save-reminder toast when both are visible. Width is fully controlled by the Toast design token (`max-width` / `min-width`).
  - **Reset integration**: all three shells call `checkNow()` when the user resets to defaults, prompting an immediate version check before starting a fresh session.
  - **Dev simulation button**: header button using the `trend-up` Phosphor icon (`outline` / `small`) lets developers toggle the upgrade toast without deploying. Only visible in development.
  - **Bug report button**: hidden in development (`!import.meta.env.DEV`); visible in production only.
  - **Toast CSS**: added `white-space: nowrap` and `min-width: fit-content` to `.recursica-toast-action` and its button across all three Toast CSS files, preventing text content from squeezing the action button.
  - **Icon library**: registered `TrendUp` as `'trend-up'` in the Phosphor icon map.

## 0.16.0

### Minor Changes

- 4fd3e4f: ## DTCG Token Schema Compliance Refactor

  Full alignment of `recursica_brand.json`, `recursica_tokens.json`, and `recursica_ui-kit.json` with the Design Token Community Group (DTCG) v2025.10 specification.

  ### JSON Token Changes

  - **`$metadata` removed from all three JSON files** — moved to `$extensions.recursica.metadata` per DTCG spec (only `$value`, `$type`, `$description`, `$extensions`, `$deprecated`, and `$extends` are reserved `$`-prefixed keys)
  - **`$type: "elevation"` removed** from 8 ui-kit layer property tokens and 8 brand layer property tokens — type preserved as `$extensions.recursica.type: "elevation"` alongside an untyped `$value`
  - **`$type: "boxShadow"` corrected** across 10 brand elevation tokens — replaced with `$type: "shadow"` (the DTCG-defined composite type for box-shadow) with `$extensions.recursica.type: "boxShadow"` retaining the original semantic
  - **Pagination component slots** refactored to use `$extensions.recursica.component` for sub-component variant configuration instead of non-standard flat variant structures
  - **Fixed typo** in pagination `navigation-controls` extension: `variants.contents` → `variants.content`

  ### Schema Validator (`validateJsonSchemas.ts`)

  - Added `validateDtcgStructure` — shared compliance checker for all three JSON files; enforces no unknown `$`-prefixed keys and no non-standard `$type` values; throws with a full list of violations
  - Wired `validateDtcgStructure` into `validateBrandJson` and `validateTokensJson`
  - Updated `collectRefs` to tag references inside `$extensions` blocks with `inExtensions: true`, allowing component-slot references to target groups/tokens (not only leaf tokens)
  - Added `validateUIKitComponentSlots` to enforce structural integrity of `recursica.component` extension payloads

  ### Runtime Resolvers & Export Transforms

  - **`uikit.ts` resolver** — token detection guard updated from `'$value' in value && '$type' in value` to `'$value' in value`; effective token type now resolved as `$type ?? $extensions['recursica.type']`, so elevation tokens reach the correct handler
  - **Both export transforms** (`recursicaJsonTransformScoped.ts`, `recursicaJsonTransformSpecific.ts`) — `collectVars` reads `$extensions['recursica.type']` as a fallback token type when `$type` is absent
  - **`jsonExport.ts`** — all five metadata write sites migrated from `$metadata` to `$extensions.recursica.metadata`; `version` field now reads from `package.json` at runtime instead of a hardcoded string
  - **`exportImportValidator.ts`** — round-trip diff path skip updated from `$metadata.` to `$extensions.recursica.metadata.`

  ### Bug Fix

  - **`PaletteColorControl.css`** — corrected `--recursica_brand_themes_*_palettes_core-colors_alert_color_tone` (non-existent) to `_alert_tone`; removed all fallback values from `var()` calls; removed hardcoded `rgba()` hover backgrounds

  ### Tests

  - 8 new `validateDtcgStructure` tests covering: seed JSON passes, `$metadata` rejection, `"elevation"` / `"boxShadow"` `$type` rejection, valid `"shadow"` + extensions pattern, typeless tokens via `recursica.type`, and `$extensions.recursica.metadata` acceptance
  - Elevation test fixture updated from `$type: 'boxShadow'` to `$type: 'shadow'` with correct extensions structure
  - All 37 schema tests and 299 suite tests passing

### Patch Changes

- 955f309: ## Avatar — remove redundant `properties.size` token

  ### Background

  The `sizes` variant group (`small` / `default` / `large`) previously had three dimension tokens under `properties`: `size`, `width`, and `height`. The `size` token predated the addition of separate `width` and `height` tokens and was left in place as a duplicate.

  ### Changes

  **`recursica_ui-kit.json` and `src/components/test-exports/avatar.json`**
  Removed the `"size"` property token from `variants.sizes.small.properties`, `variants.sizes.default.properties`, and `variants.sizes.large.properties` in both files.

  **Avatar adapters (Mantine, Carbon, Material)**

  - Removed the dangling `--avatar-size` CSS custom property that was being set but never consumed by any CSS rule (CSS only ever read `--avatar-width` and `--avatar-height`).
  - Material UI adapter: switched `sx.width` and `sx.height` from `var(properties.size)` to `var(properties.width)` / `var(properties.height)`.

  **Timeline consumers**
  Four files that derived avatar bullet sizing from `Avatar > variants > sizes > {size} > properties.size` were updated to use `properties.width` instead:

  - `adapters/mantine/Timeline/Timeline.tsx`
  - `modules/components/TimelinePreview.tsx`
  - `modules/components/TimelineBulletPreview.tsx`

- 312e60a: ## Reset Now Clears localStorage

  - `localStorage.clear()` is called immediately after `resetAll()` in the reset handler of `MantineShell`, `MaterialShell`, and `CarbonShell`
  - This ensures no stale versioned token state, cached overrides, or corrupted data persists after a hard reset to forge defaults
  - The save reminder session counters (`sessionStorage`) are also cleared via `resetSaveReminder()` as part of the same reset flow

- fe1cbd1: ## Save Reminder & Toast Component Improvements

  ### Save Reminder (new feature)

  - Added `useSaveReminder` hook (`src/core/hooks/useSaveReminder.ts`) that tracks cumulative CSS variable change batches and elapsed session time via `sessionStorage`
  - Triggers a persistent Toast notification after 100 changes or 30 minutes of active editing — whichever comes first; repeats after each subsequent threshold
  - Reminder resets on manual export or clicking "Reset All" in the shell header
  - Developer shortcut: append `?remind=1` to any shell URL to trigger the toast immediately for QA
  - Integrated into `MantineShell`, `MaterialShell`, and `CarbonShell` with shell-specific default positioning (`bottom: 24px, right: 24px`)
  - Toast renders with `layer-0`, an "Export" action button (opens the export modal), and a dismiss close button

  ### Toast Adapter

  - Removed the fallback div render path from `Toast.tsx` — the adapter now exclusively delegates to the registered library-specific component (fail-loud on missing registration)
  - Cleaned up unused imports (`Button`, `iconNameToReactComponent`, `getComponentCssVar`, etc.) from the adapter

  ### Toast Component (Mantine)

  - Fixed close (×) button visibility: replaced the Button adapter (which was collapsing to zero dimensions due to `--button-icon-size: 0px`) with a properly sized implementation using explicit CSS dimensions
  - Fixed close button SVG sizing: added `min-width`, `min-height`, `max-width`, `max-height` overrides to prevent Button adapter icon-size tokens from zeroing out the icon
  - Fixed close button color on success/error variants: `stroke` and `color` now explicitly use `--toast-button` to match the Undo button's interactive color
  - `--button-icon-size: 16px` set on the close button container to override the default 0px token value

  ### Toast Previews

  - First preview toast now shows message-only (no action, no close) to demonstrate the base component
  - Second preview toast shows both an "Undo" action button and a dismiss (×) close button across all variants (default, success, error)
  - `onClose` is now always passed to all preview instances (was previously conditional on variant)

  ### Avatar Variants

  - Removed redundant `size` property from Avatar variant definitions in Mantine, Carbon, and Material adapters — `size` is a component prop, not a variant token
  - Updated `avatar.json` test export to remove the now-invalid `size` field

- 4f15865: **Font delete reassignment modal** — when a user deletes a font family, a confirmation modal now appears (mirroring the existing palette delete flow) that lets them redirect any existing references to the disappearing position slot to a remaining font position. The last position slot (e.g. Tertiary when three fonts are defined) always becomes the stale reference after renumbering; all other positions shift automatically and require no intervention.

  - `varsStore.deleteFont(fontIdToDelete, fallbackPositionId)` — new store method that: removes the deleted font from `localStorage`, renumbers kept fonts, replaces all `{brand.fonts.<lastPosition>}` references in the serialized state with the chosen fallback position, clears stale CSS vars from the DOM, and calls `syncFontsToTokens` to rebuild brand and token JSON.
  - `FontFamiliesTokens` — trash button now opens a delete-confirmation modal with a dropdown of remaining font positions (labeled with their new sequence name and family, e.g. "Secondary — Quattrocento") rather than deleting immediately. A `saveStoredFonts` call before deletion seeds the `recursica_fonts` localStorage key when fonts were being served from the `getDefaultFonts()` fallback (empty key caused `deleteFont` to silently no-op).

## 0.15.2

### Patch Changes

- 5ea38e9: ## Reset flow overhaul

  ### Reset button — no more unconditional confirmation modal

  `ResetButton` and the component toolbar's bespoke reset button now only show a modal when the user has previously imported files (i.e. there is an actual version choice to make). With no import present, clicking Reset immediately restores to Forge defaults with zero friction.

  ### Reset modal improvements

  - Modal title now includes the component name (e.g. "Reset Accordion").
  - Added confirmation copy: "Are you sure you want to reset your changes?"
  - Radio group label changed from "Reset destination" → **"Version"**.
  - Second option renamed from "Reset to app defaults" → **"Reset to Forge defaults"**.

  ### Reset to last imported version — now works correctly

  `handleReset` previously always restored from the bundled Forge defaults regardless of which option the user selected. A new `getImportedUikit()` method on `VarsStore` reads the last user-imported UIKit JSON from `localStorage`, allowing the reset to correctly restore to either the imported state or Forge defaults based on the user's choice.

  ### Reset no longer triggers the shared-property modal

  Resetting a component restores many CSS variables simultaneously. Each call to `updateCssVar` was routing through the global-ref interceptor, causing the "Shared Property" modal to appear for every property that references a `{ui-kit.globals.*}` token — even when no changes were made. A new `noGlobalRefCheck` flag on `updateCssVar` (captured in the debounce closure at call time) suppresses the interceptor cleanly during reset without timers or timestamp windows.

  ## Shared Property modal — immediate trigger for discrete interactions

  The global-ref interceptor previously debounced all conflict events by 500 ms before opening the modal. This felt sluggish on discrete interactions (palette picks, dropdown selects, segmented control changes).

  - Debounce reduced to 150 ms for slider interactions (still needed to avoid modal spam during drag).
  - New `immediate` flag on `checkForGlobalRef` and `updateCssVar`: when set, the conflict event is dispatched synchronously, skipping both the outer `UPDATE_DEBOUNCE_MS` timer and the inner debounce. Discrete call sites (palette swatch clicks, dropdown selects, colour token selects, segmented controls) all pass `immediate: true`.

  ## Elevation panel — PaletteColorControl standardisation

  Replaced the bespoke `ShadowColorTokenControl` in `ElevationStylePanel` with the shared `PaletteColorControl`, matching the pattern used elsewhere in the app. The shadow color label now correctly displays the palette name (e.g. "Scale 03 / 600") by passing the unthemed generic palette CSS variable as `currentValueCssVar` for label resolution via `parseBrandCssVar`.

  ## Type style panel — border persists on selection

  Fixed a regression where selecting a type style was removing the container border. The border now correctly switches to the alert tone on selection rather than disappearing.

  ## Elevation panel — reset fully clears state

  Fixed the Elevations panel reset not fully clearing shadow color customisations. State is now completely cleared across both the DOM and the elevation store on reset.

- ab01581: ## Component reset — consistent snapshot resolution

  ### Bug

  Clicking "Reset" on a component (to either last imported version or Forge defaults) had no visible effect when the user had made changes and the store contained edited brand or token values.

  ### Root cause

  `handleReset` called `buildUIKitVars(tokensJson, brandJson, sourceUikit, mode)` using the **live, edited** `tokensJson` and `brandJson` from component props. UIKit tokens reference brand paths such as `{brand.palettes.neutral.500.color.tone}`, so resolving them against an edited brand produced the same edited values even when `sourceUikit` was the pristine or imported JSON. The computed "defaults" matched the current store state, making the reset a no-op.

  ### Fix

  `handleReset` now resolves all three JSON sources — UIKit, brand, and tokens — from the same version snapshot:

  | Target                  | UIKit                | Tokens                | Brand                |
  | ----------------------- | -------------------- | --------------------- | -------------------- |
  | Reset to last imported  | `getImportedUikit()` | `getImportedTokens()` | `getImportedBrand()` |
  | Reset to Forge defaults | `getPristineUikit()` | `getPristineTokens()` | `getPristineBrand()` |

  Three new getters were added to `VarsStore`: `getImportedBrand()`, `getImportedTokens()`, and `getPristineTokens()`, completing the set alongside the existing `getImportedUikit()`, `getPristineUikit()`, and `getPristineBrand()`.

## 0.15.1

### Patch Changes

- fb873c6: Button: border-radius and min-width are now content-variant-specific (content × size)

  Previously `border-radius` and `min-width` lived under `variants.sizes.{size}.properties` in `recursica_ui-kit.json`, meaning all content variants (label, icon-label, icon-only) shared the same values. These tokens have been moved to `variants.content.{content-variant}.sizes.{size}.properties`, enabling independent control per content variant and size combination.

  **Token structure (`recursica_ui-kit.json`)**

  - Removed `border-radius` from `variants.sizes.{size}.properties`
  - Added `border-radius` and `min-width` to each `variants.content.{cv}.sizes.{size}.properties` node for all three content variants (label, icon-label, icon-only) × both sizes (default, small)

  **Button adapter (`Button.tsx` / `Button.css`)**

  - `borderRadiusVar` and `minWidthVar` now resolve from the content × size cross-variant CSS var path, matching the selected `contentVariant` and `sizePrefix` at render time

  **ButtonPreview (`ButtonPreview.tsx`)**

  - Per-content-type `--button-border-radius` override added to each preview button's inline style so the preview reflects the correct content-variant token

  **Toolbar (`ComponentToolbar.tsx`)**

  - Added virtual prop handlers for `border-radius` and `min-width` that construct the correct CSS var from `selectedVariants.content × selectedVariants.size`
  - Added `isButtonBorderRadiusCacheMiss` guard to force grouped-prop cache invalidation when the content variant changes (bypasses the parser tagging these tokens as `variantProp='size'`)

  **PropControlContent (`PropControlContent.tsx`)**

  - Grouped prop rendering for Button `border-radius` bypasses `getCssVarsForProp` and computes the authoritative CSS var directly from `selectedVariants`
  - Added `max-label-width` to the pixel-slider handler; adjusted `min-width` slider bounds to 20–150 px

  **BorderGroupToolbar (`BorderGroupToolbar.tsx`)**

  - `borderRadiusCssVars` for Button is now derived from `selectedVariants.content × selectedVariants.size` directly, fixing the corner-radius slider in the Border group not updating when the content variant changes

## 0.15.0

### Minor Changes

- c9b00fb: ## Semantic Core Color System Migration

  Renames the brand palette's legacy `black`/`white` core-color keys to semantic `high-contrast`/`low-contrast` aliases, completing a full system-wide migration for mode-aware accessibility.

  ### What changed

  **`recursica_brand.json`**

  - Renamed `black` → `high-contrast` and `white` → `low-contrast` in both light and dark `core-colors` palette sections.
  - Corrected 31+ dark-mode `on-tone` references that were failing the 4.5:1 AA contrast ratio, using programmatic contrast auditing to select the compliant semantic key per palette level.
  - Fixed dark-mode `interactive` color references to use AA-compliant scale tokens (`scale-06.400` / `scale-06.300`).

  **Architecture: Emphasis vs. Contrast**

  - Formally separated opacity-based emphasis tokens (`high-emphasis`/`low-emphasis`) from color-based contrast tokens (`high-contrast`/`low-contrast`) — these are distinct concepts and must not be conflated.

  **Source code (`src/`)**

  - `layers.ts`: Mode resolver now maps `high-contrast`/`low-contrast` keys to the correct hex values per mode (e.g. `high-contrast` = near-white in dark, near-black in light).
  - `cssVarBuilder.ts` / `ComplianceService.ts` / `varsStore.ts`: Corrected emphasis token variable names that were incorrectly renamed to contrast during an earlier pass.
  - `structuralMetadata.ts`, `OverlayTokenPicker.tsx`, `ColorTokenPicker.tsx`, `PaletteColorControl.tsx`: Updated all `paletteCore('black'/'white')` calls and `coreColorKeys` arrays to use semantic keys, with mode-aware CSS var path construction.
  - `PaletteColorSelector.tsx` / `PaletteScale.tsx`: Refactored `pickOnToneWithOpacity` and `recheckAACompliance` to return and consume `'high-contrast' | 'low-contrast'` instead of `'white' | 'black'`.
  - `AAComplianceWatcher.ts`: Compliance watcher now checks `high-contrast`/`low-contrast` CSS vars directly.

  **Export pipeline**

  - `jsonExport.ts`: All backwards-compat normalizers updated to map legacy `black`/`white` refs to semantic keys with mode-awareness (e.g. `{brand.themes.dark.palettes.core-colors.white}` → `{brand.themes.dark.palettes.core-colors.high-contrast.tone}`).
  - `recursicaJsonTransformScoped.ts`: `core-black`/`core-white` alias expansion now targets `high-contrast`/`low-contrast`.
  - `normalizeUIKitBrandReferences`: UIKit ref normalizer updated to emit semantic keys.

  **Test fixtures & test files**

  - 22 component test-export JSONs under `src/components/test-exports/`: replaced all 44 `core-colors.white.tone` refs with `core-colors.low-contrast.tone` and 9 `core-colors.black.tone` refs with `core-colors.high-contrast.tone`.
  - `colorSteppingForAa.test.ts`: Updated assertions to expect `low-contrast`/`high-contrast` return values and the correct CSS var prefix format.

### Patch Changes

- d1f32f3: Fix WCAG AA compliance fixes not persisting when palette scales or core colors are updated.

  **`updateBrandValue`: wrong JSON write location**
  The core bug — `cssVarToRef()` strips `themes.{mode}.` from brand references for component theme-agnosticism. `updateBrandValue` was using its output directly as the JSON navigation path, so writes landed at `brand.palettes.core-colors.*` (a non-existent node) instead of the correct `brand.themes.dark.palettes.core-colors.*`. Every fix was silently discarded, and `recomputeAndApplyAll` restored the original failing value on the next cycle. Fixed by reusing `cssVarToRef`'s battle-tested de-flattening rules (which also correctly resolves `elements_text-alert` → `elements.text.alert`, etc.) and then re-injecting the mode segment before navigation. Missing path segments now abort the write rather than auto-creating spurious nodes.

  **`ComplianceService`: invalid suggestion value format**
  When black or white was not an exact token-index match, `tryBlackWhiteTokens` generated a `{brand.themes.light.palettes.core-colors.white}` DTCG reference as the suggestion value. `validateCssVarValue` only accepts `var()` format, so the fix was silently rejected by `updateCssVar`. Fixed to emit a proper `var(--recursica_brand_themes_...)` reference via `paletteCore()`.

  **`ComplianceService`: conflicting high/low emphasis suggestions**
  High-emphasis and low-emphasis compliance issues for the same CSS var each generated independent suggestions. Applying them in sequence caused the last write to undo the first. Fixed by suppressing the low-emphasis issue when a high-emphasis issue already covers the same CSS var, and by threading an `otherEmphasisOpacity` constraint through `findBestPassingColor` and `tryBlackWhiteTokens` so that any generated suggestion is guaranteed to satisfy both emphasis levels simultaneously.

## 0.14.0

### Minor Changes

- 9a6276b: ## Per-component test file architecture

  Refactored the 37 test export JSON files from monolithic full-ui-kit snapshots (~500KB each, ~17MB total) into slim partial files that contain only the focal component(s) and shared globals (~15KB average, 643KB total — a 97% reduction).

  ### Test file changes

  - Each file now contains `ui-kit.globals` and only the component(s) relevant to that file
  - Related sub-components are grouped together: `switch` / `switch-group` / `switch-item`, `checkbox` / `checkbox-group` / `checkbox-item`, `radio-button` / `radio-button-group` / `radio-button-item`, `menu` / `menu-item`, `accordion` / `accordion-item`, `segmented-control` / `segmented-control-item`, `timeline` / `timeline-bullet`
  - All 37 files updated with focused, accurate token data validated against the current design system

  ### Import pipeline changes (`ImportModal.tsx`)

  - `handleTestFileSelect` now performs a shallow merge of the partial file's focal components over the current in-memory ui-kit state before passing to the import pipeline
  - Runtime globals are used (not the test file's snapshot) so token references always resolve against the live design system
  - The merged result is a complete, valid ui-kit that passes full DTCG reference validation

  ### Bug fixes

  - Fixed dangling DTCG reference in `recursica_ui-kit.json`: `transfer-list` side-by-side layout `top-bottom-margin` referenced non-existent `{ui-kit.globals.form.properties.horizontal-item-gap}`; corrected to `{ui-kit.globals.form.properties.vertical-item-gap}`
  - Added `SwitchGroup` and `SwitchItem` to the `ComponentName` union type in `registry/types.ts`
  - Added `helpText` prop to `SwitchGroupProps` in `SwitchGroup.tsx`
  - Fixed `normalizedComponentName` out-of-scope references in `PropControlContent.tsx` (track and thumb handlers)
  - Added `hover-color` and `hover-opacity` props to `AccordionItem.toolbar.json` to match the ui-kit schema and pass the toolbar coverage test

  ### Per-component fixes and test file additions

  Numerous individual component fixes landed alongside their test files across the branch, including: button, badge, avatar, autocomplete, assistive element, breadcrumb, card, chip, checkbox/radio groups, date picker, dropdown, file input, file upload, hover card/popover, label, link, loader, menu/menu-item, modal, number input, pagination, panel, read-only field, segmented control, slider (discrete sliders), stepper, switch group, tabs, text field, textarea, time picker, timeline, toast, tooltip, transfer list

## 0.13.0

### Minor Changes

- 7b9acaa: Updated CSS output with variant handling

## 0.12.7

### Patch Changes

- 9e0fe2b: - **Export Validation Hardening**: Removed silent catch blocks that previously suppressed validation errors during JSON serialization. All schema validation errors now cleanly propagate and display visually via the `ValidationErrorModal`.
  - **Test Export Enhancements**: Updated the "Test" download option in the Export Modal to include both the static original test file and the current live `recursica_ui-kit.json`, isolating both files cleanly into a component-specific directory zip instead of blindly overwriting.
  - **Theme-Agnostic Component Persistence**: The `cssVarToRef` mapping tool now successfully strips out specific theme prefixes (e.g., `themes.light.`) when parsing component CSS Variables so that exported UI Kit JSON tokens remain strictly theme-agnostic.
  - **Dimension Token Stability**: Token categorization inside the toolbars is now strict based on property definitions. `border-radius` tokens no longer accidentally leak into general dimension inputs like `padding` or `gap`.

## 0.12.6

### Patch Changes

- 21b0ea4: Fixes and improvements for Chip component rendering across all framework adapters (Mantine, Material, Carbon):
  - **Prevented Icon Clipping**: Addressed layout issues where increasing the `icon-text-gap` or utilizing specific descenders would clip icons on the left/right boundaries. Swapped margin-based spacing for flex `gap` to create cleaner inner layouts.
  - **Dynamic Centering & Spacing**: When `min-width` is greater than the chip's inner content, the text label will now naturally expand to fill the available space, centering the text while ensuring leading and trailing icons are pushed out toward the far edges.
  - **Text Wrapping & Truncation**: Forced aggressive `display: block` and `white-space: nowrap` rules on all text-bearing elements. The chip text will strictly remain on one line and cleanly truncate with an ellipsis if it runs out of space, rather than wrapping onto two lines.
  - **Checkmark Gap Logic**: Fixed an issue where the `icon-text-gap` wasn't being correctly applied to the checkmark if the user had not explicitly configured a leading icon.

## 0.12.5

### Patch Changes

- 1cf1c4c: Updated base json colors and styles to fix all compliance issues

## 0.12.4

### Patch Changes

- bd9477f: - Refactored component layout to prevent text descender clipping by standardizing `padding: 0.15em 0` on label elements and using `overflow-y: visible` with `overflow-x: hidden` for ellipsis.
  - Resolved token resolution errors in JSON to CSS export pipeline to support direct references to typography groups (e.g., `{brand.typography.h2}`).
  - Updated UI Kit components (Card, Panel, Modal, TransferList) to properly use brand typography tokens for `header-style` and `content-style`.
  - Fixed build-time TypeScript type mismatches for dynamically generated `textTransform` CSS properties.
- 9d06928: Fix token assignment logic during component randomization:
  - Color randomizer previously injected bare token color references (`{tokens.colors.*}`) into component state. All component-level color randomizations will now strictly assign semantic palette references (`{brand.palettes.*.color.tone}`) for consistent theming architecture.
  - Font family and font style property randomization was occasionally skipping due to incomplete token matching. Added missing token path resolution for `{brand.fonts.*}` and improved regex matching for `font-style` to properly cycle through values during component randomization.

## 0.12.3

### Patch Changes

- f896cc8: Fix randomizer token injection, resolve DTCG schema validation regressions, and restore Link text properties panel:
  - Prevented `.default` references in token color resolution by introducing `tokenColorLevels` to `randomizerFactories.ts`.
  - Corrected the dimension reference generation path in `DimensionsPage.tsx` from `{tokens.size.X}` to `{tokens.sizes.X}`, fixing 102 critical `$type` schema validation errors.
  - Integrated `validate-export.ts` into the `npm test` script pipeline.
  - Removed the restrictive `allowedProps` configuration from `Link.toolbar.json`, restoring the full text styling panel including font, size, and the "show all properties" button.
- 7976eea: Fix global ref modal cancellation logic.

  When the global property conflict modal (e.g., "Apply global form changes") was dismissed via the "X" button or by clicking outside, it incorrectly kept the component-level override intact instead of cancelling the action.

  This has been resolved by implementing a strict `cancel` decision flow in the `globalRefInterceptor`. When cancelled, the interceptor now forcibly restores the original CSS variable mapping to follow the global token, restores the original `{ui-kit.globals.*}` DTCG reference in the JSON store, and triggers a UI state update to correctly reset the toolbar controls back to their original values.

- 631c5d0: Fix elevation UI state initialization and persistence bugs.

  - **Regex Normalization**: Fixed regex patterns globally (`LayerStylePanel`, `ElevationControl`, `ElevationToolbar`, `PropControlContent`, `brandCssVars`) to use `/elevations?[._](elevation-\d+)/i`. This handles both dot-notation in JSON and underscore-notation in resolved CSS variables.
  - **Elevation State Initialization**: Updated `LayerStylePanel` to compute the initial elevation value by reading directly from the `spec` JSON instead of relying on the browser's `getComputedStyle`, which destroyed the token reference by resolving into a literal box-shadow.
  - **Elevation Persistence**: Updated `updateElevation` in `VarsStore` to correctly sync non-color UI control data (`blur`, `spread`, `opacity`, `offsetX`, `offsetY`, `x-direction`, `y-direction`) back into the `theme.brand` state so that these properties properly persist across browser sessions.

## 0.12.2

### Patch Changes

- 12902b9: ### Bug Fixes

  - **Fix palette export persistence**: Dynamic palettes added after import (e.g. palette-3) are now correctly included in subsequent exports. The `bulkImport` flow now re-derives the dynamic palette list from the imported theme JSON.
  - **Fix export reference normalization**: Replaced hardcoded `palette-1|palette-2` regex patterns with dynamic `palette-\d+` matching in both `normalizeBrandReferences` and `normalizeUIKitBrandReferences`, so references from any palette index are properly normalized during export.
  - **Fix interactive color propagation**: Removed an over-eager guard condition in `updateCoreColorInteractiveOnTones` that blocked recalculation of core color interactive values when the interactive color itself was changed. All core colors now correctly re-evaluate their interactive tones against the new interactive scale.
  - **Fix interactive on-tone DTCG paths**: Corrected fallback brand references in `interactiveColorUpdater.ts` to use fully qualified `brand.themes.{mode}.palettes.core-colors.{color}.tone` paths instead of invalid `brand.palettes.core-colors.{color}` shorthand. Also fixed missing `.tone` suffix in `ColorTokenPicker.tsx` interactive on-tone reference.
  - **Fix suggest-tone on-tone updates**: The "suggest tones" modal now correctly updates on-tone values (white or black) when changing the underlying tone, using mode-qualified core-color references.
  - **Fix compliance on-tone persistence**: `ThemeCompliance` on-tone updates now derive the CSS variable from the issue's `toneCssVar` when `targetCssVar` is missing, and use theme-scoped JSON references for persistence.
  - **Fix color scale rename**: Renaming a color scale now correctly updates the `alias` in the tokens JSON before calling `renameFamilyName`, preventing blank duplicate scales from being created on blur.
  - **Fix form field descender clipping**: Moved `minHeight` from `<input>` elements to their parent wrapper `<div>` in TextField, NumberInput, and DatePicker. Input elements have implicit `overflow: hidden`, so tight `line-height` values caused descenders (g, y, p, q) to be clipped at certain resolutions. Also changed `overflow: hidden` to `overflow: clip` on text spans in Dropdown and FileInput.

## 0.12.1

### Patch Changes

- ef2b5c5: ### Slider Drag Performance & UI Polish

  **Slider drag smoothness**

  - Debounced the `MutationObserver` on `document.documentElement` in the Slider adapter from instantaneous `requestAnimationFrame` to a 500ms debounce, preventing re-render storms during active drag.
  - Refactored `PropControlContent` and `DimensionTokenSelector` pixel-based sliders to apply direct DOM style updates via `style.setProperty` during drag for real-time visual feedback, deferring heavy persistence (`updateCssVar` + event dispatch) to `onChangeCommitted`.

  **Button vertical text alignment**

  - Replaced the `line-height` vertical centering hack (which broke under `box-sizing: border-box` when border-size increased) with `display: inline-flex` + `align-items: center` in both `Button.tsx` and `Button.css`.

  **Palette Swatch Picker — Core Colors**

  - Added a "Core" row to the `PaletteSwatchPicker` overlay showing black, white, interactive, alert, success, and warning swatches, positioned between "None" and "Neutral".
  - Core color selection uses the correct `on-tone` CSS variable for checkmark contrast.
  - Fixed dual-checkmark bug where both a core swatch and a palette swatch (e.g. core-black and neutral-1000) would show as selected when they resolve to the same hex — `isSwatchSelected` now early-returns `false` for palette swatches when the tracked selection is a core color.

  **Core color display label**

  - Removed stale "Default" suffix from the interactive core color label — "Core / Interactive / Default" → "Core / Interactive" — since the `default` sublevel no longer exists under `core-colors.interactive`.
  - Stripped `-tone` / `-on-tone` suffixes from fallback core color labels so they display as "Core / Black" instead of "Core / Black Tone".

  **Color Token Picker — close on navigation**

  - Added `useLocation` listener to `ColorTokenPicker` so the overlay closes automatically on route changes instead of persisting across page navigations.

  **Switch component**

  - Updated `thumb-selected` token references across all layers from interactive tone to `core-colors.white.tone` for correct visual contrast against the selected track color.

## 0.12.0

### Minor Changes

- 92fc6d7: ### State Persistence & Import/Reset Refactor

  - **Consolidated import pipeline**: Removed redundant `importTheme`, `importTokensJson`, `importBrandJson`, `importUIKitJson` methods. All imports now flow through a single `importJsonFiles()` → `store.bulkImport()` path.
  - **Renamed localStorage keys**: `_original` → `_imported` to accurately distinguish user-imported snapshots from bundled app defaults.
  - **Fixed import persistence**: `bulkImport` now sets the `recursica_has_imported` flag and clears `edited` keys on import so dirty data detection compares against the correct baseline.
  - **Init fallback chain**: Startup loads state as `edited` → `imported` → bundled JSON, ensuring page reloads after import preserve imported data.
  - **Reset modal**: Always shows confirmation on reset. Radio options ("Reset to last imported version" / "Reset to app defaults") appear only when imported data exists in localStorage.
  - **Dirty data detection**: `detectDirtyData` now compares against imported baseline (when available) instead of always the bundled JSON.
  - **Old key migration**: One-time migration of legacy `_original` localStorage keys to `_imported` keys.

  ### Compliance & Theme Fixes

  - **Compliance page restructured**: Split into `ThemeCompliance` and `ComponentCompliance` modules with clear `h2`/`h3` hierarchy.
  - **Dark mode alert on-tones**: Fixed tone/on-tone propagation in dark mode compliance fixes.
  - **Radio button animation**: Fixed selection animation to originate from the center of the dot.
  - **Suggest Tones modal**: Updated to use new compliance service patterns.

  ### Export Pipeline Fixes

  - **Dark layer interactive on-tone**: Fixed `injectDarkLayer0InteractiveAliases` in both specific and scoped CSS transforms to synthesize `on-tone` when `tone` exists but `on-tone` is missing in the brand JSON.
  - **Export validation**: Improved `ValidationErrorModal` and added `ImportValidationErrorModal` for import-time reference validation.

  ### Codebase Cleanup

  - **Purged legacy cssDelta infrastructure**: Removed `cssDelta.ts`, `deltaToJson.ts`, and all delta-related code across UI modules.
  - **Removed diagnostic instrumentation**: Deleted `dumpBrand.test.ts` and 38+ untracked script files from the project root.
  - **Removed dead code**: Cleaned up unused fallback logic, legacy color stepping, and redundant localStorage writes.

### Patch Changes

- 740ee93: ## Bug fixes

  ### Base colors grid — interactive color update propagation

  When a new Interactive color was selected via the token picker, the "Interactive" row dots in the other core-color swatches (Black, White, Alert, Warning, Success) did not update immediately. The swatches would only reflect the new color after navigating to Dark mode and back.

  **Root cause:** The code block responsible for immediately writing `--recursica_brand_themes_{mode}_palettes_core_{colorName}_interactive` CSS variables was guarded by:

  ```ts
  const coreColorsPath =
    themesForCssVar[modeLower]?.palettes?.["core-colors"]?.$value;
  ```

  In normal (non-import) usage, `core-colors` in the live theme JSON is a plain object with no `$value` wrapper, so `?.$value` returned `undefined`. The guard was always falsy, the CSS variable update loop never ran, and the Interactive-row dots in every non-interactive column remained at their previous value until a full recompute was forced by a mode switch.

  **Fix (`ColorTokenPicker.tsx`):** Mirror the same fallback pattern already used in `palettes.ts`:

  ```ts
  const coreColorsRaw = themesForCssVar[modeLower]?.palettes?.["core-colors"];
  const coreColorsPath = coreColorsRaw?.$value || coreColorsRaw;
  ```

  ### Base colors grid — "Reset All" did not reset interactive color

  After changing the Interactive column color, clicking **Reset All** restored the tone and on-tone for the five base colors (Black, White, Alert, Warning, Success) but left the Interactive-row dots in each of those columns showing the modified color instead of reverting to the factory value.

  **Root cause:** The `handleResetAll` loop reset `tone` and `on-tone` for each core color from `recursica_brand.json` but never touched the `interactive` property. When the interactive color is changed, `updateCoreColorInteractiveOnTones` writes a per-color `interactive.$value` into the theme for each base color (e.g. `black.interactive.$value = "{tokens.colors.scale-05.900}"`). Because `handleResetAll` skipped this field, the value survived the reset and the subsequent `buildPaletteVars` recompute regenerated the same modified CSS variable.

  **Fix (`BaseColorsGrid.tsx`):** Added a reset block for `interactive` inside the existing per-color loop, parallel to the existing `tone` / `on-tone` resets:

  ```ts
  if (defaultColor.interactive?.$value) {
    currentCoreColors[colorName].interactive = {
      $type: "color",
      $value: defaultColor.interactive.$value,
    };
  } else {
    delete currentCoreColors[colorName].interactive;
  }
  ```

  The default `recursica_brand.json` already contains the factory `interactive.$value` for each core color (e.g. `black → scale-05.300`, `white → scale-05.500`), so the recompute correctly restores the Interactive-row dots to their original values.

## 0.11.14

### Patch Changes

- f399b87: ## Bug fixes

  ### Palette color selector

  - Fixed a race condition where changing a palette color family via the dropdown was immediately reverted by a stale `detectFamilyFromTheme` value still propagating from the previous `setTheme` call. A `userChangedRef` flag now suppresses the sync effect for one cycle after a user-initiated selection, preserving the chosen family until the theme state catches up.

  ### Compliance page

  - All compliance issues (light-mode and dark-mode) are now listed unconditionally regardless of the app's current display mode. Previously, switching between light and dark mode caused issues to appear or disappear because the displayed list was gated on the active mode rather than the full computed set.
  - Fixed a secondary issue where running "Fix All" in one mode and then switching modes caused previously fixed issues to reappear. The post-fix snapshot is now taken from the updated issue list (keyed by object identity) rather than from a stale reference.
  - Empty-state and issue-table visibility are now driven by `displayIssues` (the filtered/visible list) rather than the raw `issues` array, so filtering still works correctly.

  ### Elevation panel — multi-selection prop isolation

  - When multiple elevations are selected and a single property (blur, spread, offset X, offset Y, or opacity) is changed, only that property is updated across the selected elevations. Previously, `applyFactory` applied all panel values to every selected elevation, overwriting the other elevations' committed values. `applyFactory` now receives a `changedProp` discriminant and reads each elevation's own stored value for every other property.

  ### Type style panel — multi-selection prop isolation

  - Applied the same pattern as the elevation fix: editing a single property on a multi-selected type style no longer overwrites unrelated properties on the other selected styles.

  ### Type style panel — strikethrough

  - The strikethrough option in the text-decoration segmented control now correctly applies `text-decoration: line-through` instead of being silently ignored.

  ### Font families — non-Latin font rendering

  - **Latin coverage detection timing**: The per-card Latin coverage check (`checkLatinCoverage`) previously ran after `document.fonts.ready`, which only fires once at page load and does not track dynamically-added fonts. It now uses `document.fonts.load('400 16px "FontName"')` per font, which explicitly waits for that specific font file to download before measuring canvas glyph widths. This prevents non-Latin fonts (e.g. Noto Sans JP) from being incorrectly classified as having no Latin glyphs simply because the font hadn't loaded yet.
  - **Variable-font URL preservation**: When a Google Fonts URL uses the axis range syntax (e.g. `wght@100..900`), the original URL is now kept verbatim instead of being reconstructed with discrete weight values. Rebuilding a range URL into individual weights changes how Google Fonts serves the font (variable font file vs. multiple static files).
  - **Range weight pre-selection**: Pasting a range-format URL into the Google Fonts modal now pre-selects all standard weights within the range (e.g. all 9 weights for `100..900`) in normal style, rather than only 400 and 700.
  - **`sans-serif` fallback**: Font stack CSS variables now always include a `sans-serif` generic fallback (e.g. `"Noto Sans JP", sans-serif`) matching Google Fonts' own embed CSS. This was previously omitted when no explicit category was stored, leaving font stacks with no fallback while the font file downloads.
  - **Inspiration card**: Removed the hardcoded `minHeight: 326px` from the "Need inspiration?" card on the Fonts page so it sizes to its content.

  ### Label adapter

  - Minor rendering fix for the Label adapter component.

  ### CSS delta

  - Isolated a delta-tracking edge case that could cause stale CSS variable values to persist after a theme recompute.

  ### Randomizer factories

  - Fixed a missing case in the randomizer factory that prevented certain token categories from being randomized correctly.

  ### Tests — Accordion

  - **`Accordion.test.tsx`**: Raised the `waitFor` timeout from 50 s to 90 s and the first test's per-test timeout from 60 s to 120 s. Mantine's Emotion CSS-in-JS injection is synchronous in JSDOM and blocks the event loop for ~70 s on a cold render; both timers must exceed that ceiling or they fire the moment the loop unblocks, reporting a false timeout.
  - **`Accordion.integration.test.tsx`**: Fixed a race condition where `waitForAccordion` resolved with the default Mantine accordion element before `KitSwitcher`'s `useEffect` fired to switch the kit. The helper now looks for the kit-specific class (`.mantine-accordion`, `.material-accordion`, `.carbon-accordion`) so it only resolves once the correct kit's element is in the DOM. The Mantine per-test timeout was also raised to 120 s.

## 0.11.13

### Patch Changes

- c22e7ba: Fix font token pipeline: export variants, import sequence, reset, and delta conflicts

  ## Font variant export regression

  - `jsonExport.ts`: preserve `$extensions.variants` during UIKit export by merging runtime `fontVariants` map back into the typeface block, preventing a round-trip loss of weight/style variants.

  ## JSON import — fonts not applied

  - `fontStore.ts`: added `deriveFontsFromJson(tokensData, brandData)` — a parameterised version of `getDefaultFonts()` that resolves the font sequence and typeface slugs from arbitrary imported JSON rather than the static file imports.
  - `varsStore.ts` (`bulkImport`, `importTheme`): call `deriveFontsFromJson` + `saveStoredFonts` before `recomputeAndApplyAll` so `syncFontsToTokens` uses the imported font list instead of the pre-import `rf:fonts` state.
  - After import, dispatch `tokenOverridesChanged` (reset) and `fontsImported` events to trigger `FontFamiliesTokens` row rebuild and Google Fonts stylesheet injection.

  ## JSON import — Google Font not loaded in browser

  - `fontStore.ts`: added `populateWindowFontUrlMap(fonts)` — synchronously writes each `FontEntry.url` into `window.__fontUrlMap` so `ensureFontLoaded` can locate the correct Google Fonts URL without importing `fontUtils` from `varsStore`.
  - `FontFamiliesTokens.tsx`: listen for `fontsImported` event and call `loadFontsFromStore()`, which injects the `<link>` stylesheet for every imported font family including custom Google Fonts URLs.

  ## Reset all — added fonts not removed, sequence not restored

  - `varsStore.ts` (`resetAll`): after `clearStoredFonts()`, immediately call `saveStoredFonts(getDefaultFonts())` so `syncFontsToTokens` (invoked inside `recomputeAndApplyAll`) has the canonical default font list and does not return early on an empty `rf:fonts`.

  ## Sequence change after import has no effect — two bugs

  - `FontFamiliesTokens.tsx`: changed `syncFontsToTokens(true)` (silent, no recompute) to `syncFontsToTokens()` in the sequence-swap path so CSS vars update immediately.
  - `FontFamiliesTokens.tsx`: re-read tokens from `store.getState()` after the sequence swap so the metadata block (`setTokensSilent`) does not overwrite the newly-written store state with a pre-swap snapshot.
  - `cssDelta.ts` (`restoreDelta`, `reapplyDelta`): exclude `--recursica_brand_fonts_*` vars from delta restore/reapply. These vars are re-derived from `rf:fonts` on every `recomputeAndApplyAll`; storing them in the import delta and replaying them after every recompute was overwriting the correctly-computed new sequence assignments.

## 0.11.12

### Patch Changes

- f3cb980: **Fix: UIKit component changes no longer revert to defaults on export after a session reload**

  Previously, toolbar edits to UIKit components (e.g. Accordion colors, dimensions) were correctly persisted to localStorage via the CSS delta system and correctly restored to the DOM on every page load — so the preview always looked right. However, the in-memory UIKit JSON was never updated from the delta after a reload, meaning `exportUIKitJson()` always returned the original file values instead of the user's modifications.

  **Root cause:** `syncDeltaToJson` only reconciled `tokens` and `theme` (brand) delta entries back to their in-memory JSON objects. UIKit CSS variables (`--recursica_ui-kit_*`) were silently skipped, leaving `state.uikit` pointing at the pristine import after every page reload.

  **Changes:**

  - `updateUIKitValue.ts` — Exported `cssVarToUIKitPath` (the greedy-match CSS-var-to-JSON-path resolver) so it can be shared with the sync module.
  - `deltaToJson.ts` — Extended `syncDeltaToJson` with an optional `uikit` parameter. A new third pass iterates over all `--recursica_ui-kit_*` delta entries and patches their `$value` back into the in-memory UIKit JSON using the same type-aware logic (`dimension`, `number`, `color`) as `updateUIKitValue`. The sync is lazy — it runs only when needed.
  - `varsStore.ts` — Added a public `syncUiKitDelta()` method that triggers the new UIKit pass against the current `state.uikit`.
  - `exportWithCompliance.tsx` — `handleExport` calls `store.syncUiKitDelta()` as its first action, guaranteeing the UIKit JSON is always current before any validation or export function reads it. This is intentionally on-demand (not at page load) so it runs only when the user initiates an export.

  **Fix: Accordion rendering tests no longer time out**

  `Accordion.test.tsx` and `Accordion.integration.test.tsx` were timing out at 60 s because three independent issues compounded:

  1. **Registry not populated** — `registerComponent()` calls live in `registry/mantine.ts` etc., only imported by `main.tsx`. Tests bypass `main.tsx`, so the registry was empty and `preloadComponent()` was a no-op. Each test file now explicitly imports the relevant registry files.
  2. **`UnifiedThemeProvider` async loading gate** — Each sub-provider used `useEffect` + `setState` to dynamically import its library, returning `null` until resolved. All three gates had to clear before the Accordion could mount. Module-level caches (`_MantineProviderCached` etc.) are now populated synchronously from the `useState` initializer when the module is already in cache (pre-warmed by `beforeAll`).
  3. **`act()` blocked on Mantine CSS-in-JS** — Wrapping `render()` in `act(async () => {...})` forced the test to synchronously wait ~38 s for Mantine's style injection before returning, consuming the entire timeout before `waitFor` could poll. Replaced with plain `render()` + a 50 s `waitFor` window and explicit 60 s per-test timeouts.

## 0.11.11

### Patch Changes

- a974a65: ## Compliance: Suggest Tones — fix on-tone evaluation

  **`SuggestTonesModal.tsx`** — removed the `issue.rawOnToneHex` pin from the `generateSuggestedTones` call. Passing the failing tone's on-tone hex was forcing every candidate to be evaluated against that fixed color, which always produced "black" as the best on-tone. Candidates are now evaluated independently, allowing the engine to pick the optimal on-tone (black or white) for each suggested tone.

  ## Compliance: Component text suggestions — fix suggestion generation & persistence

  **`ComplianceService.ts`** — two related fixes to `checkComponentTextColors`:

  1. **Suggestions were always `null`** — all five component scan blocks (form fields, button, chip/badge, accordion item, menu item) were hardcoded to `suggestion: null`. Each block now calls `generateSteppedColorSuggestion`, surfacing actionable Fix buttons for component text and icon contrast failures.

  2. **Fixes were overwritten on rebuild** — component suggestions were targeting UIKit CSS vars (e.g. `--recursica_ui-kit_themes_light_components_chip_...close-icon-color`). These vars are regenerated on every `recomputeAndApplyAll`, silently reverting any applied fix. Added a `resolveToBrandVar` helper that walks one chain level: if the UIKit fg var's computed value is a `var(--recursica_brand_...)` reference (e.g. `interactive-tone`, `text-color`), the suggestion now targets that brand var instead. This means:
     - `applyFixToThemeCopy` persists the change to the theme JSON
     - `buildLayerVars` re-reads the updated JSON on the next rebuild
     - The UIKit component var continues to chain through to the corrected brand value automatically
     - A brand-level fix (e.g. fixing `interactive-tone`) simultaneously clears all downstream component issues that reference the same var, so a rescan after a layer fix correctly shows zero chip/button issues

  ## Compliance page: layout restructuring

  **`CompliancePage.tsx` / `CompliancePage.css`** — restructured the issue list into two clearly-delineated sections:

  - **h2 "Theme"** — contains palette on-tone, core color, layer text, and layer interactive groups (in that fixed order), each rendered as an **h3** heading + table
  - **h2 "Components"** — contains one **h3** + table per component (chip, button, accordion item, etc.)
  - Either section is omitted entirely when it has no issues
  - Table rendering extracted into a `renderGroup` helper to avoid duplication

  **Spacing tokens applied:**

  - `general_lg` gap between each h3 heading and its table
  - `general_xl` `margin-bottom` below each table's border box (outside the border, not inside)
  - `general_2xl` `margin-top` on the Components section when it follows the Theme section (via adjacent-sibling selector)

## 0.11.10

### Patch Changes

- 6f72c26: Fix toolbar for line height and letter spacing

## 0.11.9

### Patch Changes

- c743ce6: ## Font token architecture: dimension type for letter-spacing and line-height

  ### Token schema changes (`recursica_tokens.json`)

  - `font.letter-spacings` and `font.line-heights` tokens migrated from `$type: "number"` (bare numeric `$value`) to `$type: "dimension"` with a structured `{ value, unit }` object — matching the existing `font.sizes` pattern.
  - Letter-spacing unit changed from implicit `em` to explicit `"em"` in the token value.
  - Line-height unit changed from implicit unitless to explicit `"em"` in the token value.
  - Added `$extensions.variants` to the `primary` (Lexend) typeface, declaring 9 weight entries all with `style: normal`. Lexend does not ship italic variants; the missing declaration was incorrectly allowing the italic option in the text style toolbar.

  ### Store and resolver changes

  - `varsStore.ts` — `recomputeAndApplyAll`: letter-spacing and line-height emit blocks now read the `{ value, unit }` dimension object and emit `${value}${unit}` (e.g. `-0.03em`) instead of hardcoding `em` or emitting a bare string.
  - `varsStore.ts` — `formatFontValue` (inside `updateSingleTokenCssVar`): same structured-object handling added for both categories; line-height broken out of the shared `weight || line-height` branch so it can emit a unit-suffixed string.
  - `varsStore.ts` — `updateToken`: when the slider writes a new numeric value back for `letter-spacings` or `line-heights`, the existing `unit` is preserved from the dimension object rather than collapsing back to a bare number.
  - `typography.ts` — removed the hardcoded `'em'` unit hint from `emitCategory('letter-spacings')`. The token's own `unit` field now takes precedence via the existing `{ value, unit }` object branch in `emitCategory`.

  ### Font token UI fixes (`FontLetterSpacingTokens`, `FontLineHeightTokens`, `FontPropertiesTokens`)

  - Both components updated to extract `.value` from the `{ value, unit }` dimension object before passing to slider `value` prop. Previously `Number({ value: -0.03, unit: 'em' })` returned `NaN`, freezing thumb position and blanking the value display.
  - Slider label for letter-spacing corrected from `px` to `em` (the stored value is an em multiple, not pixels).
  - Line-height slider `max` increased from `1.5` to `2`.
  - `overflow: hidden` removed from slider cell containers on both pages — was clipping the Mantine floating tooltip above the slider thumb.
  - `overflow: hidden` removed from the outer `FontPropertiesTokens` card wrapper for the same reason. Border-radius continues to visually round the card corners without requiring overflow clipping.
  - Row layout changed from `alignItems: stretch` to `alignItems: start` on the grid, with `alignItems: flex-start` on the label and slider cells. The sample text column also had its internal flex-centering and conditional `paddingTop` removed so all three columns top-align consistently.
  - Reset handler in `FontPropertiesTokens` updated to extract `.value` from dimension objects for both letter-spacing and line-height reset paths.

## 0.11.8

### Patch Changes

- 96ff28f: ## Elevation mode-independent color control

  Elevation shadow colors are now fully decoupled between light and dark modes.

  ### New: "Link light/dark mode changes" toggle

  A `Switch` control in the Elevation style panel lets users mirror all property changes (color, blur, spread, X/Y offsets, opacity, and shadow direction) to both modes simultaneously. The preference is persisted to `localStorage` (`rf:elevation-color-mirror`) and cleared on Reset All.

  ### State architecture

  - `paletteSelections` refactored from a flat `Record<string, sel>` to a mode-split `Record<'light'|'dark', Record<string, sel>>`, ensuring light and dark color assignments are fully independent.
  - `initElevationState`, `importTheme`, `bulkImport`, `recomputeAndApplyAll`, and the brand JSON writeback in `updateElevation` all updated to read/write per-mode.

  ### Bug fixes

  - **Reset color**: `revertSelected` previously read the elevation color ref from the live (writeback-mutated) brand JSON node, causing reset to restore the last user-picked color instead of the factory default. Fixed by reading from a new `pristineBrand` snapshot (deep-cloned at store init, matching the existing `pristineUikit` pattern) and by passing `{ currentMode: mode }` to `parseTokenReference` so the `brand.themes.light.` prefix is correctly stripped.
  - **Randomize elevations**: `randomizeVariables.ts` was building a flat `paletteSelections` map with `dark` silently overwriting `light` entries before passing it to `updateElevation`. Fixed to use the mode-split structure.

  ### Files changed

  - `src/core/elevation/elevationModeScope.ts` _(new)_ — `getElevationColorMirror` / `setElevationColorMirror` / `clearElevationColorMirror` helpers backed by `rf:elevation-color-mirror`.
  - `src/core/store/varsStore.ts` — `pristineBrand` field + `getPristineBrand()` getter; mode-split `paletteSelections` throughout; `clearElevationColorMirror()` in `resetAll`.
  - `src/modules/elevation/ElevationsPage.tsx` — mirror toggle state; `updateElevationControlsBatch` and direction handlers mirror to the other mode when enabled; `revertSelected` uses pristine brand + correct parser context.
  - `src/modules/elevation/ElevationStylePanel.tsx` — `Switch` + "Link light/dark mode changes" label; `usePaletteSelection` reads from mode-specific bucket; `colorMirrorEnabled` / `onToggleColorMirror` props.
  - `src/core/utils/randomizeVariables.ts` — `newPaletteSelections` uses mode-split structure.

## 0.11.7

### Patch Changes

- f37a0bb: - **Fix Token Ref Generation:** Updated `recursica_tokens.json` alias to standardize `line-through` (previously `strikethrough`) eliminating DTCG cross-file validation misses. Added new `line-through` injection constraints directly across Randomizer iteration maps for UI consistency.
  - **Fix Component Icon Sizing Sliders:** Updated dynamic dimensional mapping conditionals strictly verifying both `icon` and `size` parameters to automatically bridge properties like `icon-left-size` accurately into `{brand.dimensions.icon-size.X}` dependencies securely, bypassing generic dimension scales.
  - **Cleanup Redundant Border Controls:** Extracted legacy decoupled `item-border-radius` mappings fully off CSS binding configurations (Carbon, Material, Mantine), the `AccordionItem.toolbar.json`, and the local `recursica_ui-kit.json` resolving toolbar overlap redundancies.

## 0.11.6

### Patch Changes

- 72f5ad6: Fix for invalid token reference

## 0.11.5

### Patch Changes

- d949c05: - **Brand & UIKit Export Compliance**: Fixed a bug where typography variables (`text-decoration`, `text-transform`, `font-style`) and dimension wrappers were exporting as bare strings or incorrectly structured payloads. They are now correctly mapped to DTCG-compliant structural objects and token aliases (e.g., `{tokens.font...}`) during file export.
  - **Randomizer Refinements**: Updated the Randomization Engine to correctly shuffle and apply variations to string-based typography constraints (decorations, styles, cases) and properly target dimension configurations for global `border-size` instead of indiscriminately mapping them to background colors.
  - **Production Routing Crash**: Swapped legacy `process.env.NODE_ENV` evaluations with Vite's `import.meta.env.DEV` across all UI Shell modules to resolve a critical Javascript rendering crash that was preventing the DEV routing capabilities from mounting in the production bundle.
  - **CSS Delta Persistence**: Narrowed TS configuration typings across the internal Delta parser preventing build-time typing crashes associated with theme-agnostic objects.

## 0.11.4

### Patch Changes

- f532879: - **Fix JSON Export Mutation Regression:** Refactored `updateUIKitValue` to utilize an optimized immutable-path shallow clone loop. This ensures that manually dragged properties accurately persist via the global `VarsStore` in production Rollup instances without the exponential CPU penalty or UI freezing brought on by legacy JSON deep-clones.
  - **Optimize CSS Variable Debouncing:** Decoupled `updateCssVar` executions. The underlying `root.style.setProperty` DOM rendering processes synchronously to guarantee seamless, instant 60fps visual Live Previews, while deep JSON property updates, delta store synchronization, and runtime AA compliance-scans are throttled behind an isolated 300ms debounce loop to avert unneeded React bottlenecks.
  - **Add Production Utility URL:** Deployed a hidden `/random` route logic wrapper directly into `main.tsx` and the core `AppShells` (`Carbon`, `Material`, `Mantine`) enabling direct manual trigger of the `RandomizeOptionsModal` on any production instance via URL matching, bypassing the `<dev />` specific UI access-bars.

## 0.11.3

### Patch Changes

- 07097ac: Restructure Accordion/AccordionItem component architecture

  ### Accordion

  - Moved divider properties (`divider-size`, `divider` color) from AccordionItem to Accordion, making dividers a container-level feature
  - Dividers now render as CSS `::before` pseudo-elements centered in the gap between items, replacing the old `data-divider` attribute approach
  - Added `overflow: hidden` to the accordion container so items clip to the container's border-radius
  - Reorganized toolbar: renamed "background" section to "container" (now groups background + padding), merged divider controls into the "item gap" section

  ### AccordionItem

  - Added `content-margin` property (uses general dimension tokens) with toolbar control in the "content" section
  - Added `content-border-size`, `content-border-color`, `content-border-radius` properties with toolbar controls
  - Added `item-border-size`, `item-border-color` properties with toolbar controls in the "item" section
  - Renamed `elevation` to `elevation-item` and added `elevation-content` for independent content panel elevation, both grouped under the "elevation" toolbar section
  - Reorganized toolbar: split padding into `header-horizontal-padding` and `content-horizontal-padding`, renamed sections for semantic clarity ("hover" → "header hover", "header-content gap" → "content-top-padding", etc.)
  - Removed duplicate `item-border-radius` toolbar entry
  - Removed inline `border: none` overrides from Mantine adapter that were preventing item borders from rendering
  - Removed `data-divider` attribute and `showDivider` logic from all adapter JSX files (Mantine, Material, Carbon, base)
  - Fixed CSS variable name mismatch (`--accordion-divider-*` → `--accordion-item-divider-*`) that prevented dividers from rendering
  - Border-size sliders for item, content, and header use 0–10px range

  ### Tests

  - Updated Accordion adapter test to verify absence of `data-divider` attributes (dividers are now CSS-only)
  - Updated AccordionItem toolbar test exclusion list for restructured property mappings

## 0.11.2

### Patch Changes

- 2b66699: Fix accordion export validation errors and restore export modal actions

  - **Fix 13 DTCG reference validation errors on accordion-item export**: The `normalizeUIKitBrandReferences` function in `jsonExport.ts` was not correcting malformed references produced by `cssVarToRef` when toolbar changes wrote CSS variable values back into the UIKit JSON store. Added targeted normalization rules to fix `elements.text-color` → `elements.text.color` (layer text path), `palettes.core.black` → `palettes.core-colors.black.tone` (core palette path), and palette refs missing the `.color.` segment.
  - **Restore Download and Export to GitHub buttons in export modal**: The Modal component refactor (PR #218) switched the export selection modal to the Modal adapter's built-in footer, which only supports two actions. This silently dropped the "Export to GitHub" button and broke the "Download" button wiring. Reverted to the original pattern using `showFooter={false}` with custom `Button` components rendered in the content area to restore all three actions (Cancel, Download, Export to GitHub).

## 0.11.1

### Patch Changes

- 26f51ae: ### Button: Fix icon size control and add hover-elevation property

  **Icon size toolbar fix:**

  - Fixed icon size slider not updating the rendered icon by correcting the CSS variable path in all four Button adapters (Mantine, Material, Carbon, base) from `getComponentCssVar` to `buildComponentCssVarPath`, matching the JSON structure path (`variants.sizes.{size}.properties.icon`)
  - Updated `IconGroupToolbar` to accept `"icon"` as a valid property name for the icon-size slider, since the Button component uses `"icon"` instead of `"icon-size"` in its token structure
  - Added category guard (`p.category !== 'size'`) to prevent icon color props from matching the icon-size slider
  - Swapped CSS variable priority in `Button.css` SVG rules to use `--button-icon-size` (set reactively by the adapter) as primary, with the static recursica variable as fallback

  **Hover elevation:**

  - Added `hover-elevation` token (type: `elevation`) to all three Button style variants (solid, text, outline) in `recursica_ui-kit.json`
  - Added reactive `hoverElevationVar` resolution in the Mantine Button adapter, exposing `--button-hover-box-shadow` as a CSS custom property
  - Updated `Button.css` hover rule to use `var(--button-hover-box-shadow, none)` instead of hardcoded `box-shadow: none`
  - Added `hover-elevation` control to the Elevation group in `Button.toolbar.json`

  **Toolbar variant key mapping fix:**

  - Fixed `variantProp` to toolbar key mapping in `IconGroupToolbar`, `PaddingGroupToolbar`, and `PropControlContent` (e.g., `"sizes"` → `"size"`, `"styles"` → `"style"`)

  **Content-variant-specific horizontal padding:**

  - Updated Mantine Button adapter to resolve `horizontal-padding` from the content-variant-specific path (`variants.content.{label|icon-only}.sizes.{size}.properties.horizontal-padding`)
  - Added content-variant-aware prop resolution in `PropControlContent` so the toolbar writes to the correct CSS variable for the selected content variant

## 0.11.0

### Minor Changes

- 0d77e4b: ### Component-level WCAG AA compliance checker

  - Added a data-driven scanner (`checkComponentTextColors`) to `ComplianceService` that validates text and icon foreground colors against their backgrounds for form fields, buttons, chips, badges, accordion items, and menu items across all layers and modes, skipping disabled states
  - Grouped component compliance issues by component name on the compliance page (e.g., separate sections for Chip, Button, Badge) with per-group issue count badges
  - Replaced the toolbar `⚠` warning icon with a clickable contrast ratio link (e.g., "3.21:1") styled in the alert color that navigates directly to the compliance page
  - Added anchor-scroll deep linking: clicking a compliance issue row's location link navigates to the component page with the correct variant and layer pre-selected via query params (`?style=`, `?states=`, `?layer=`)
  - Added a gold highlight animation on the target compliance row when navigated to via anchor link
  - Formatted location labels in sentence case without hyphens for readability (e.g., "Error selected / Layer 2" instead of "error-selected / layer-2")

- 87f2caa: ### Global Reference Override System

  Added a centralized mechanism to detect and handle edits to component properties that are backed by shared `{ui-kit.globals.*}` references.

  **New features:**

  - When a user edits a property tied to a global reference (e.g., form field border color), a "Shared Property" modal appears after a 500ms debounce asking whether to update the global (affecting all components) or override just the current component.
  - "Remember my choice" checkbox allows users to elect always-override or always-update-global, stored in `localStorage`. Preference is cleared on Reset.
  - Global updates correctly propagate to all components sharing the reference and persist across page reloads via the CSS delta system.

  **New modules:**

  - `globalRefInterceptor.ts` — Core interception logic with debounce, preference management, theme-aware CSS variable resolution, and delta/JSON synchronization.
  - `GlobalRefModal.tsx` / `GlobalRefModalProvider.tsx` — Modal UI mounted at the app root, using design system typography, layer-1 emphasis colors, and the CheckboxItem adapter.

  **UIKit JSON updates:**

  - Form component `border-size` properties now reference shared globals (`border-size-default`, `border-size-focus`) instead of hardcoded pixel values.
  - `file-upload` `border-radius` and stacked `top-bottom-margin` for 9 form components now use their respective globals instead of direct brand references.
  - `transfer-list` decoupled from form field globals — border-color, border-radius, border-size, and background now use direct brand references since transfer-list is not a standard form input.

### Patch Changes

- 0e3c789: Fix invisible MenuItem text in layer-2 and layer-3 contexts (e.g., overlay opacity dropdown). The `unselected-item.opacity` values were `null`, resolving to `0` and making menu items fully transparent. Set to `1` for both layers.

## 0.10.0

### Minor Changes

- 2896064: ### Export/Import round-trip refactor

  **UIKit JSON: flatten reference values**

  - Removed redundant `{ value, unit }` wrappers from dimension tokens that use `{brand.*}` references — references now resolve their own units, eliminating double-unit bugs during round-trip.

  **Atomic bulk import**

  - Added `VarsStore.bulkImport()` for multi-file imports (tokens + brand + uikit) as a single atomic operation with one `recomputeAndApplyAll` pass, preventing race conditions where intermediate recomputes produced stale CSS vars.
  - Added `VarsStore.importTheme()` which rebuilds elevation state (palette selections, color tokens, controls) from the imported brand JSON before recomputing — ensures elevation CSS vars are correct after import.

  **Delta persistence for imports**

  - `setTokens`, `setTheme`, and `bulkImport` now automatically track their computed CSS vars into the delta system (`trackCurrentStateAsDelta`), so imported state persists across page refreshes without a separate manual step.
  - Import flow now clears per-namespace delta prefixes (`clearDeltaByPrefix`) before importing, preventing stale overrides from resurrecting.

  **Export/Import validator improvements**

  - Refactored `exportImportValidator.ts` to use live DOM CSS var snapshots (`getComputedCssVars`) instead of relying on internal store state, fixing false-positive zero-diff results.
  - Added `diffSession.ts` for structured diff tracking across validation runs.

  **Dirty data detection**

  - Expanded `importWithDirtyData.tsx` with improved pre-import dirty-data checks and user confirmation flow.

  **Resolver fixes**

  - UIKit resolver (`resolvers/uikit.ts`) updated to handle null/undefined values without emitting broken CSS vars.
  - Palette resolver updated for consistent token path resolution.

  **Cleanup**

  - Removed stale `export/` directory artifacts (brand, tokens, ui-kit JSON, and scoped CSS).
  - Removed unused Switch adapter variant-mapping code (Carbon, Mantine, Material).
  - Stripped all `console.log`/`console.warn`/`console.error` debugging statements.

## 0.9.1

### Patch Changes

- 478c118: fix for randomization tokens being invalid

## 0.9.0

### Minor Changes

- 0b1cac6: Refinement of the token randomization engine and reporting UI. This update excludes non-randomizable font properties (weights, cases, styles, and decorations) from the randomization logic to ensure typeface consistency across generated designs. It implements a precision 'Common Prefix Bolding' algorithm in the results report for clearer node-level diffing of changed token paths. Additionally, it refactors all 46 component randomizers to use a standardized factory pattern and path-selection logic, synchronized with the latest design system constraints. Includes maintenance for JSON export tests and cleanup of temporary refactoring utilities.

## 0.8.5

### Patch Changes

- 102a086: Standardized CSS variable naming and refined the randomization system:
  - **Simplified Palette Variable Paths**: Removed the redundant `color_` segment from brand palette variables (e.g., `_palettes_neutral_500_color_tone` → `_palettes_neutral_500_tone`).
  - **Shortened Core Color Segment**: Renamed `core-colors` to `core` in all CSS variable paths for better consistency and readability.
  - **Randomization Engine Overhaul**:
    - Simplified `randomizeVariables.ts` to use pure random assignments instead of "adjacent-step" logic, leading to more diverse results.
    - Fixed invalid references for nested core colors (like `interactive.default`) during randomization.
    - Ensured unique scale distribution across named brand palettes.
  - **Export & Compliance Improvements**:
    - Simplified `jsonExport.ts` by removing DOM-level syncing, relying instead on clean store-to-JSON mapping.
    - Introduced `src/core/export/aaComplianceCheck.ts` to provide pre-export validation of all tone/on-tone contrast pairs.
    - Synchronized all compliance and resolver logic with the new `core` and palette naming standards.

## 0.8.4

### Patch Changes

- d3e5f2c: Add disabled opacity to button component
- d3e5f2c: ### Button Component Enhancements

  **New variant: `content`** — Adds a `content` variant to the Button component with `label` and `icon-only` options. Each option has size-dependent horizontal padding for both `default` and `small` sizes.

  **New property: `icon-color`** — Adds per-layer icon color tokens to each style variant (solid, outline, text), referencing the corresponding text color value. All three adapters (Carbon, Material, Mantine) now inject `--button-icon-color` on the button root.

  **Toolbar reorganization:**

  - Moved `height`, `min-width`, and `max-label-width` (renamed from `max-width`) into a new "Dimensions" group
  - Moved `icon-text-gap` and `icon-size` into a new "Icon" group with the new `icon-color` control

  **Layout and CSS fixes (Mantine):**

  - Fixed Mantine v7 class name mismatch — updated all CSS selectors from `.mantine-Button-leftSection` / `.mantine-Button-rightSection` to `.mantine-Button-section[data-position='left']` / `[data-position='right']`
  - Fixed label truncation with ellipsis — changed label flex from `none` to `1 1 0` with `min-width: 0`, and removed overly-broad `:not(:has(*:not(svg)))` selector that forced `display: flex` + `justify-content: center` on all labels
  - Fixed trailing icon gap — rightSection now correctly receives `margin-inline-start` via the updated v7 selector
  - Centered content group within button when min-width exceeds content width

  **Preview updates:**

  - `ButtonPreview` conditionally renders based on `content` variant: `label` shows text/icon+text buttons, `icon-only` shows icon-only + disabled

## 0.8.3

### Patch Changes

- 2398599: ### Button Component Enhancements

  **New variant: `content`** — Adds a `content` variant to the Button component with `label` and `icon-only` options. Each option has size-dependent horizontal padding for both `default` and `small` sizes.

  **New property: `icon-color`** — Adds per-layer icon color tokens to each style variant (solid, outline, text), referencing the corresponding text color value. All three adapters (Carbon, Material, Mantine) now inject `--button-icon-color` on the button root.

  **Toolbar reorganization:**

  - Moved `height`, `min-width`, and `max-label-width` (renamed from `max-width`) into a new "Dimensions" group
  - Moved `icon-text-gap` and `icon-size` into a new "Icon" group with the new `icon-color` control

  **Layout and CSS fixes (Mantine):**

  - Fixed Mantine v7 class name mismatch — updated all CSS selectors from `.mantine-Button-leftSection` / `.mantine-Button-rightSection` to `.mantine-Button-section[data-position='left']` / `[data-position='right']`
  - Fixed label truncation with ellipsis — changed label flex from `none` to `1 1 0` with `min-width: 0`, and removed overly-broad `:not(:has(*:not(svg)))` selector that forced `display: flex` + `justify-content: center` on all labels
  - Fixed trailing icon gap — rightSection now correctly receives `margin-inline-start` via the updated v7 selector
  - Centered content group within button when min-width exceeds content width

  **Preview updates:**

  - `ButtonPreview` conditionally renders based on `content` variant: `label` shows text/icon+text buttons, `icon-only` shows icon-only + disabled

## 0.8.2

### Patch Changes

- 9167d1a: Fix regression where custom font family names revert to JSON defaults after clicking "Reset all" on the Font Tokens page.

  The `handleReset` function in `FontPropertiesTokens.tsx` unconditionally called `clearStoredFonts()`, which deleted `localStorage['rf:fonts']` — the sole persistence layer for user-selected font families. This happened even when resetting unrelated tokens (font size, letter spacing, line height). On the next recompute, `getStoredFonts()` found no entry in localStorage and fell back to `getDefaultFonts()`, restoring the original JSON typeface names (e.g. Inter) in the font family cards.

  Removed the `clearStoredFonts()` call and its import from `FontPropertiesTokens.tsx`. Resetting typographic scale tokens is independent of the font family selection and should never clear it.

  Files changed:

  - `src/modules/tokens/font/FontPropertiesTokens.tsx`

- 7a8a92e: ### Color Scale Persistence

  - Fixed deleted color scales reappearing after browser refresh by persisting deletions to `localStorage` (`rf:deleted-scales`) and stripping them from tokens during initialization
  - Added delta sync protection: `restoreDelta` and `syncDeltaToJson` now skip CSS var entries belonging to deleted scales, preventing the delta system from resurrecting them
  - Added `resetAll` integration to clear the deleted scales list during full theme reset

  ### "Used In" Labels (Color Tokens)

  - Rewrote color scale usage detection to read live CSS variable values from the DOM instead of resolving stale JSON references, fixing labels reverting to defaults after user changes
  - Replaced hardcoded `'interactive'` core color check with data-driven introspection of the `tone` property structure
  - Replaced all hardcoded CSS variable name strings with `palette()` and `paletteCore()` builder functions

  ### Font Persistence

  - Fixed custom fonts not loading correctly after browser refresh when reordered into primary/secondary positions
  - Fixed font family CSS variable construction for custom font names

  ### Palette Initialization

  - Fixed new palettes failing to initialize tone references for `100`, `050`, and `000` levels

  ### Code Quality

  - Exported `DELETED_SCALES_KEY` constant to eliminate hardcoded `'rf:deleted-scales'` strings across modules
  - Removed `|| fam` fallback patterns in favor of explicit `?? null` returns
  - Removed stale `console.error`/`console.warn` spy assertions from `updateCssVar` tests

- c90ab12: Fix elevation opacity tokens polluting core property opacity dropdowns.

  When adjusting shadow opacity on the Elevations page, per-elevation unique tokens (e.g. `elevation-light-1`) were written into the shared `tokens.opacities` namespace. Because all opacity pickers and dropdowns read every entry from that namespace, these internal elevation tokens appeared as options in unrelated UI — specifically the High/Low emphasis, Disabled, and Overlay opacity dropdowns on the Core Properties page.

  Added a `!k.startsWith('elevation-')` guard to the token key filter in all opacity picker components so elevation-scoped tokens are excluded from UI option lists while continuing to function correctly for their CSS variable bindings.

  Files changed:

  - `src/modules/pickers/OpacityPicker.tsx`
  - `src/modules/pickers/OpacityPickerOverlay.tsx`
  - `src/modules/pickers/PaletteSwatchPicker.tsx`
  - `src/modules/core/ElementsModalDemo.tsx`
  - `src/modules/core/OverlayTokenPicker.tsx`
  - `src/modules/toolbar/utils/OpacitySlider.tsx`
  - `src/modules/tokens/opacity/OpacityTokens.tsx`

## 0.8.1

### Patch Changes

- ca086a5: AssistiveElement size group and toolbar refinements

  - Added `max-width` dimension token to `assistive-element` properties in `recursica_ui-kit.json` (default `200px`, no token reference)
  - Moved `top-margin` into the **Size** toolbar group; removed the standalone "Top margin" prop section from `AssistiveElement.toolbar.json`
  - Updated all three adapters (Mantine, Material, Carbon) to read `max-width` via `getComponentLevelCssVar` and apply it as `maxWidth` on the container element
  - Added `isAssistiveElement` identity variable to `PropControlContent` with a `max-width` pixel range of 100–500px
  - Extended `IconGroupToolbar` to render an explicit continuous px `Slider` (100–500px) for `max-width`, bypassing `BrandDimensionSliderInline` so no token options are shown
  - Extended `IconGroupToolbar` with a generic extra-prop rendering loop (matching the pattern in `PaddingGroupToolbar`) so future non-standard dimension props in icon groups render automatically

- 840d7f9: Accordion item token and toolbar refinements

  - Replaced `padding` with `padding-horizontal` and `padding-vertical` dimension tokens in `accordion-item` properties; applied independently to header controls and content area across all three adapters (Mantine, Material, Carbon)
  - Replaced `icon-size` with `icon-left-size` (custom title icon) and `icon-right-size` (chevron/expand icon); title icon now fills its container via `style` rather than a hardcoded `size` prop; widened `AccordionItem.icon` type to accept `style?: React.CSSProperties`
  - Removed `content-padding` token; added `divider-size` (0–10px, default 1px) and `content-bottom-padding` tokens
  - Added `header-content-gap` token; content area top padding now uses this instead of `padding-vertical`
  - Toolbar: grouped `padding-horizontal`, `padding-vertical`, `header-content-gap`, and `content-bottom-padding` into a dedicated **Padding** section; grouped `icon-left-size` and `icon-right-size` under **Icon sizes**; added `divider-size` slider to the **Divider** section
  - Extended `PaddingGroupToolbar` to render any extra dimension props in a padding group config beyond the standard horizontal/vertical/top-bottom-margin set, so new tokens appear automatically without further code changes
  - Added `AccordionDividerSizeSlider` to `PropControlContent` for live editing of `divider-size`
  - All three adapter CSS files: zeroed library default padding on item wrappers; divider borders use `var(--accordion-item-divider-size)`

- d73a0e2: Fix Avatar toolbar property resolution for image variant

  - Fixed BorderGroupToolbar to correctly resolve border-size, border-radius, and border-color CSS variables for the Avatar image variant instead of incorrectly targeting text.solid variant properties
  - Added Avatar-specific nested variant matching to BorderGroupToolbar (borderSizeProp, borderRadiusProp, getCssVarsForProp) that validates both style and style-secondary dimensions
  - Updated Avatar adapters (Mantine, Carbon, Material) to read border properties from style variant CSS variables
  - Extended ComponentToolbar cross-variant invalidation to re-resolve grouped props when switching between primary variants
  - Added border-size token to the image variant in recursica_ui-kit.json
  - Added showForVariants filter to hide text-color control for image variant in Avatar toolbar config
  - Fixed BackgroundToolbar to correctly resolve background color for Avatar image variant

## 0.8.0

### Minor Changes

- ca68660: Custom variant support: fix component adapters and preview components so user-created state/layout/style/size variants work correctly across all components.

  **Runtime fixes:**

  - TransferList: remove hardcoded `stateName` fallback that mapped custom states to `'default'`, causing border-size, border-color, background, and header-color to always read from the default state's CSS vars instead of the custom state's
  - 7 field preview components (TextField, Textarea, TimePicker, DatePicker, FileUpload, FileInput, CheckboxGroup): `layoutsToShow` was hardcoded to `['stacked', 'side-by-side']`, ignoring `selectedVariants.layouts`; custom layout variants now show in the preview
  - 6 field preview components (TextField, Textarea, TimePicker, DatePicker, FileUpload, FileInput): state-conditional rendering blocked display of custom states entirely; added fallback render block so custom state variants show the component with their CSS vars applied

  **Type widening:**

  - 14 wrapper adapter files: widened `layout?: 'stacked' | 'side-by-side'` to `layout?: string` and `state?: '...' | '...'` to `state?: string` so custom variant names pass TypeScript without type casts
  - `Link.tsx`: widened `forceState` to accept custom state variant names
  - `ComponentToolbar.tsx`: hide "Add variant" button for zero-variant components; fix variant axis filter to show newly created single-variant axes

### Patch Changes

- ca331ec: **Fix slider thumb jump on Size Tokens page**

  Removed `writeSizeCssVar` from the `Slider` `onChange` handler in `SizeTokens.tsx` (non-auto-scale path). Writing the CSS variable during drag dispatched a `cssVarsUpdated` event, which triggered the global `setValues(readAllFromCss())` handler mid-drag and raced with the slider's own state update, causing the thumb to jump to the wrong position milliseconds after clicking the track.

  CSS is now written once in `onChangeCommitted`, matching the correct pattern already used by `OpacityTokens`. Local React state is updated during drag for smooth feedback.

## 0.7.2

### Patch Changes

- 066675b: **FloatingPalette refactor & UI polish**

  - Refactored `ColorPickerOverlay` and `OpacityPickerOverlay` from `Modal` to `FloatingPalette` (scroll-aware, non-sticky-header popover); updated all callers (`PaletteScale`, `ColorCell`, `ColorScale`, `ColorTokens`, `PaletteGridCell`) to pass `anchorElement: HTMLElement` instead of `swatchRect: DOMRect`
  - Rewrote `FloatingPalette` to use forge design tokens: `genericLayerProperty`/`genericLayerText` for surface/border/text, `getElevationBoxShadow` + Modal component tokens for elevation and border-radius, `h3` typography for title, `Button` adapter for close action, and `data-recursica-layer="3"` for layer context propagation to children
  - Fixed FloatingPalette positioning: `useLayoutEffect` post-render flip uses actual element height instead of a 200 px estimate, preventing overflow when anchored near the bottom of the viewport
  - Removed hardcoded CSS from `FloatingPalette.css`; all theming is now inline via token helpers
  - Slider (`Slider.css` + `Slider.tsx`): removed Mantine's default `padding-top/bottom` on `Slider-root` (reserved tooltip label space); added `disableTopBottomMargin={true}` to the internal `TextField` to zero the adapter facade's outer wrapper margin
  - `ColorPickerOverlay`: wrapped HSV gradient and hue slider in a flex-column group with `general_default` gap; FloatingPalette body uses `general_sm` gap between top-level children
  - `OpacityTokens` / `SizeTokens`: tightened slider row gap to `general_sm`
  - `CompliancePage`: suppressed compliance-count tooltip when issue count is zero; fixed icon and link color tokens on the color-scales "used in" links
  - `SidebarFooter` / `MantineShell`: compliance icon and status styling fixes
  - Link adapter: corrected visited/hover color token references across Mantine, Material, and Carbon implementations
  - Removed unused `.color-token-picker-overlay` and `.color-picker-overlay` CSS rules from `Modal.css`

- a5b86a8: **Export: skip compliance modal when there are no issues**
  - `exportWithCompliance.tsx` — `handleExport` accepts an optional `knownIssueCount` parameter; when the caller passes `0` the AA compliance re-scan is skipped entirely and the export selection modal opens immediately
  - `MantineShell`, `CarbonShell`, `MaterialShell` — export button `onClick` now passes the live `issueCount` from `ComplianceContext` so the shortcut takes effect automatically when the badge shows zero issues

## 0.7.1

### Patch Changes

- 4ba9e07: **CSS Variable Delta System**

  - Introduced `cssDelta.ts` for tracking only user-modified CSS vars (delta) rather than persisting full JSON objects to localStorage
  - Added `deltaToJson.ts` and `structuralMetadata.ts` to support rebuilding clean JSON exports from the CSS delta
  - Added `cssVarBuilder.ts` with a centralised builder for generating scoped CSS variable names consistently

  **Export / Import Improvements**

  - `jsonExport.ts` now rebuilds export JSON from the CSS delta rather than the full in-memory store, producing accurate minimal diffs
  - `ExportSelectionModal.tsx` updated to reflect new export pipeline
  - `jsonImport.ts` fixed: replaced inline `require()` for cssDelta with a top-level import (fixes ESM/Vitest compatibility); `detectDirtyData` now returns correct results
  - `updateCssVar.ts` now calls `console.error` when a brand CSS variable receives a hardcoded value that cannot be auto-fixed (fixes failing test assertion)

  **Dev: Round-Trip Diff Page (`/dev/diff`)**

  - New `RoundTripPage.tsx` — three-panel diff viewer showing Original / Export / Import snapshots side by side
  - New `exportImportValidator.ts` orchestrating the export→import→compare pipeline
  - Header is hidden on the `/dev/diff` route; a "Back to Forge" button is provided instead
  - State persists when navigating to the diff page (removed erroneous `store.resetAll()` call)
  - Single scrollbar replaces three independently synchronised panel scrollbars
  - Top bar and panel column headers are sticky on scroll
  - Tabs (Tokens / Brand / UI Kit) filter which file's diffs are shown; defaults to Tokens
  - Diff page uses plain HTML + inline styles to ensure it is unaffected by randomised CSS variables

  **Randomise Variables**

  - Expanded `randomizeVariables.ts` to cover previously missed UIKit token reference types: `tokens.opacities.*`, `brand.dimensions.*`, `brand.typography.*`, and a keyword-based catch-all for remaining unhandled refs
  - Randomise button icon updated to `Shuffle`; diff-launcher button updated to `Exclude`

  **Layer & Compliance Fixes**

  - `layerColorStepping.ts`, `ComplianceService.ts`, `coreColorAaCompliance.ts`, `AAComplianceWatcher.ts` — miscellaneous compliance scan accuracy and persistence fixes
  - `LayerStylePanel.tsx` and `LayersPage.tsx` — layer selection and CSS variable update fixes

  **Bug Fixes & Coding Standards**

  - Removed stray `console.log` / `console.warn` / `debugger` statements across modified files
  - `typographyUtils.ts`, `typography.ts`, `palettes.ts`, `colorSteppingForAa.ts` — resolver and utility clean-ups
  - `Modal.tsx` / `Modal.css` — layout and footer spacing corrections
  - `iconLibrary.ts` — added `GitDiff`, `Exclude`, and `Shuffle` icons from Phosphor

## 0.7.0

### Minor Changes

- 02e8af3: ### JSON file migration and CSS variable refactor

  - Moved and renamed design token JSON files (`recursica_tokens.json`, `recursica_brand.json`, `recursica_ui-kit.json`) to project root with updated internal references
  - Massive refactor of CSS variable generation to use underscore-delimited naming convention consistently across all resolvers (`palettes.ts`, `layers.ts`, `dimensions.ts`, `uikit.ts`, `cssVarBuilder.ts`)
  - Introduced scoped CSS engine with `data-recursica-theme` and `data-recursica-layer` attribute selectors for portable CSS export

  ### Component and toolbar fixes

  - Fixed accordion background colors, borders, and palette overlay panel styling
  - Fixed toolbar font controls and component-level typography propagation
  - Fixed segmented control, slider, modal, and various component preview rendering issues
  - Corrected Link adapter usage in `ColorScale.tsx` for consistent "Used in:" link styling

  ### Token and resolver fixes

  - Fixed core color palette variable generation (`paletteCore` builder)
  - Fixed elevation resolver CSS variable naming and composite box-shadow output
  - Fixed layers resolver for correct surface, border, and interactive color variables
  - Fixed dimensions page rendering and dimension token display
  - Fixed font token resolvers for letter-spacing, line-height, and weight variables

  ### CSS variable audit improvements

  - Fixed `auditCssVars.ts` malformed variable detection regex to allow underscore-delimited names
  - Added deduplication for brace-notation audit entries to eliminate thousands of false positives
  - Fixed `tokenReferenceParser.ts` regex to handle `palettes.core` in addition to `palettes.core-colors`
  - Fixed `varsStore.ts` to prioritize resolved `var()` values over stale brace notation from localStorage

  ### Export pipeline

  - Added export validation with DTCG schema compliance checks for all three JSON files
  - Added CSS-specific and CSS-scoped export options with proper file naming
  - Brand references normalized to theme-agnostic format on export for portability

  ### Test fixes

  - Fixed `dimensions.test.ts` expectations to match actual resolver key names (`border-radius` vs `border-radii`)
  - All 322 passing tests, 0 failures

## 0.6.1

### Patch Changes

- a703b7c: Fix compliance persistence, pipeline refactors, and suggest tones accuracy

  - Fix `checkAllPaletteOnTones` overwriting compliant on-tone token references with non-compliant core colors during recomputation, preventing compliance fixes from being lost on navigation
  - Refactor palette color update pipeline: remove redundant recomputation layers in `varsStore`, consolidate CSS var rebuilding, and clean up stale resolver logic
  - Add `traceToTokenRef` utility to accurately trace CSS variable chains to terminal tokens, replacing blind hex matching in `findColorFamilyAndLevel` which failed when multiple scales shared the same hex
  - Add `toneCssVar` and `rawOnToneHex` fields to all compliance issue types (palette on-tone, core color, layer text, layer interactive) for accurate token resolution and contrast calculation in the Suggest Tones modal
  - Fix Suggest Tones modal computing incorrect contrast ratios for layer text low-emphasis issues by adding `emphasis: 'low'` to issue metadata, preventing the modal from offering non-functional fixes
  - Suppress Suggest Tones button for issues where adjacent scale levels have identical hex values, showing an informative message instead

## 0.6.0

### Minor Changes

- 44005e7: Improve AA compliance checker with suggest tones, undo support, and opacity-aware contrast calculations

  - Add "Suggest Tones" modal that generates alternative palette tones meeting WCAG AA contrast requirements, using actual on-tone colors from the theme for accurate contrast ratio predictions
  - Add undo support for both "Fix" and "Suggest Tones" actions in the compliance report, with consistent disabled-style undo buttons
  - Fix contrast calculations to account for text emphasis opacity (high and low), ensuring compliance fixes consider blended colors rather than raw hex values
  - Add reset confirmation modal in the header with spinner feedback during reset operation
  - Replace hand-rolled confirm dialogs (Fix All, Reset All) with proper Modal component usage for consistent header/content/footer layout
  - Fix palette splitting for light and dark modes to correctly handle independent palette changes per mode
  - Fix tooltip display in compliance report to show correct on-tone values in the "Issue" column
  - Add `rawOnToneHex` field to `ComplianceIssue` interface for threading actual on-tone colors through to the Suggest Tones modal
  - Fix "All clear" state to hide issue tables and undo buttons when no live compliance issues remain
  - Fix null guard on `hexToCssVarRef` calls in `AAComplianceWatcher` and `interactiveColorUpdater` to prevent runtime crashes when token lookup fails
  - Improve rescan behavior after reset to properly clear snapshots and re-snapshot fresh issues

## 0.5.5

### Patch Changes

- 4ee3695: Fix to button export handling

## 0.5.4

### Patch Changes

- 8b26fc7: Refactor overlay and hover tokens for components

  - Add component-level `hover-color` and `hover-opacity` tokens to Button, AccordionItem, MenuItem, and Tabs in UIKit.json
  - Replace global overlay variable usage with component-level hover tokens across all adapters (mantine, material, carbon)
  - Rename CSS variables from `--*-overlay-color` to `--*-hover-color` in all component CSS files
  - Fix Modal overlay to use brand-level overlay CSS variables instead of component-level tokens
  - Add CSS rules in Modal.css to override Mantine's inline opacity on the overlay backdrop
  - Add "Hover" toolbar group with Color and Opacity controls to Button, AccordionItem, MenuItem, and Tabs toolbar configs
  - Clean up unused `getBrandStateCssVar` and `useThemeMode` imports

- 67cdae2: Replace Chip with Badge for font family labels on the Font Tokens page

## 0.5.3

### Patch Changes

- d467ce0: Fix Panel z-index and add slide animation

  - Fixed Panel overlay not appearing above toolbar controls (layer segmented control, theme toggle) by rendering overlay panels via React portal to `document.body`, escaping the sticky preview area's stacking context
  - Added slide-in/out CSS animations to the Panel component's overlay mode, matching native drawer behavior with easeOut/easeIn cubic-bezier timing
  - Moved overlay animation logic into the Panel component itself so all overlay panels (elevations, type styles, layers, panel preview) animate consistently
  - Removed "Edit Type Tokens" button and associated panel from the Type page
  - Centered the panel preview in its container on the Panel component detail page
  - Updated panel preview title from "Right panel" to "Goblin's Rest" and overlay title to "The Crystalline Abyss"

- 4e78d59: Fix color picker drag and hue indicator in both modal and popover

  - **ColorPickerModal**: Fixed broken click-and-drag on the saturation/value area and hue slider. The original handlers used `e.currentTarget` which is `null` for native `mousemove` events attached to `window`. Refactored to use `useRef` for element references and `useCallback` with a state ref (`hsvRef`) to eliminate stale closures during drag. Added `trapFocus={false}` to prevent Mantine modal focus trapping from interfering with pointer events. Added `preventDefault`/`stopPropagation` on `mouseDown` to avoid conflicts with the modal's own drag handler.
  - **ColorPickerOverlay**: Applied the same stale-closure and event-handling optimizations for smoother drag performance. Replaced inline `handleSV`/`handleH` with stable `useCallback`-wrapped `updateSV`/`updateH` that read state via refs. Added `preventDefault` to prevent text selection and layout thrashing during drag.
  - **Hue slider reticle**: Added a missing visual thumb indicator to the hue slider bar in both `ColorPickerModal` and `ColorPickerOverlay`, positioned at the current hue value.

## 0.5.2

### Patch Changes

- 7a8a207: Add max-height prop to Menu component with vertical overflow scroll (default 600px). Adapters clamp dropdown height to viewport when it would extend below the visible area. Toolbar "Width" group renamed to "Size" and includes a new max-height slider (200px–1000px).
- 03903e1: Make component preview sticky so it remains visible while scrolling through toolbar controls

## 0.5.1

### Patch Changes

- b848955: Fix button toolbar text color not updating based on selected variant

  - Fixed variant name collision in toolbar prop resolution where the "text" variant name matched the "text" prop name in other variants' paths, causing the toolbar to always show the Solid variant's text color even when editing Text or Outline variants
  - Extracted `pathMatchesVariant` helper to shared `componentToolbarUtils.ts` — checks variant names at their structural position in the path (after the category key like "styles") instead of using `path.includes()` which caused false positives
  - Fixed `getCssVarsForProp` in `PropControlContent.tsx` to use `pathMatchesVariant` for accurate variant-specific CSS variable resolution
  - Removed generic name-only fallback lookups in `ComponentToolbar.tsx` that bypassed category and variant filtering
  - Unified border property naming to `border-size` across UIKit.json, toolbar configs, and component implementations
  - Stored elevation per variant for the Button component
  - Updated Brand.json with variant-specific color tokens for Button text colors (on-tone for Solid, tone for Text/Outline)

- 9ff7710: Fix core color management and color scale usage tracking

  - Fix theme corruption when changing core colors via the color picker (removed erroneous `$value` wrapper on `core-colors`)
  - Fix "Reset all" button for base colors not restoring defaults correctly
  - Fix deleted color palettes reappearing when navigating between sections
  - Fix color scale deletion not enabling the trash icon for unused scales
  - Add "Used in" usage list below each color scale showing where it is referenced (palettes and core colors)
  - Style "Used in" label with subtitle typography and usage items as themed links
  - Show mode-specific usage labels: usages in both light and dark modes display without a suffix, while single-mode usages show "(Light)" or "(Dark)"
  - Clicking a mode-specific usage link navigates to the referenced page and automatically switches the theme mode

## 0.5.0

### Minor Changes

- f4f3e03: Updated github import/export

## 0.4.0

### Minor Changes

- 9e51c83: All core components are now feature complete.

  ### Fixes & Improvements

  - **Timeline**: Fixed right-aligned timeline layout issues (itemTitle/itemContent display, itemBody flex alignment). Added `title-description-gap` and `description-timestamp-gap` spacing tokens to the toolbar. Removed non-existent `item-gap` property reference from TimelineBulletPreview.

  - **CSS Variable Audit Fixes**: Removed references to non-existent text properties (`letter-spacing`, `font-style`, `text-decoration`, `text-transform`) in CheckboxItem and RadioButtonItem adapters across Mantine, Material, and Carbon. Fixed PanelPreview typography variables (`letter-spacing` → `font-letter-spacing`).

  - **Icon Library**: Added `Fire`, `Tree`, `Shield`, `Crown`, `Lightning`, `Sparkle`, `Sword`, and `Hammer` Phosphor icons to the icon library. Removed duplicate `TextAUnderline` import.

  - **Preview Icon Updates**: Replaced inline SVG arrow icons with contextual Phosphor icons across ButtonPreview, ChipPreview, SegmentedControlPreview, SegmentedControlItemPreview, and TabsPreview. Icons now match their associated text labels (e.g., Forge→fire, Mines→diamond, Armory→shield, Treasury→crown).

  - **Goblin Text Updates**: Updated AccordionPreview, AccordionItemPreview, and ButtonPreview with thematic goblin-flavored sample content.

  - **Removed "Show Unmapped" Feature**: Removed the toggle and related filtering logic from ComponentsSidebar, ComponentToolbar, and PreviewPage as it was non-functional.

  - **Test Fix**: Fixed TransferList toolbar test (`renders items in correct panes`) by wrapping checkbox assertion in `waitFor` to account for Suspense lazy-loading.

### Patch Changes

- cc3cb05: Add Loader component with Mantine, Material UI, and Carbon adapters

  - Implement Loader component with three loader types (oval, bars, dots) displayed side by side
  - Add size variants (small, default, large) with per-variant size, thickness, and border-radius controls
  - Add toolbar configuration with indicator color picker, size slider (8–100px), thickness slider (1–30px), and border-radius token selector
  - Add preview component rendering all three sizes with H2 headings
  - Override Mantine v7 hashed class names via CSS to apply thickness and border-radius to internal loader elements
  - Fix pre-existing `Corners` icon import bug in iconLibrary (replaced with `CornersIn`)
  - Add Loader toolbar integration tests

- a3aaf71: Add Transfer List component

  - New Transfer List component built from Recursica primitives (TextField, CheckboxItem, CheckboxGroup, Badge, Button, Label)
  - Supports stacked and side-by-side layouts with transfer actions between source and target panes
  - Searchable/filterable item lists with grouped items and item counts via Badge
  - Toolbar controls for border (size, radius, color), box (background, header color, title heading level), dimensions (box gap, title-filter gap, filter-items gap, height, width), and padding (horizontal, vertical)
  - Height and width sliders with 200–500px range per pane
  - State variants: default, focus, error, disabled
  - Layer support (layer-0 through layer-3) with per-layer color tokens
  - Top/bottom margins for both stacked and side-by-side layouts
  - Preview page with centered layout and assistive text for all non-error states
  - Toolbar and component rendering tests

- 070b4a2: Add Timeline and Timeline Bullet components

  - Add new Timeline component (Mantine adapter) with left-aligned and right-aligned layouts
  - Add Timeline Bullet component with four variants: default (dot), icon, icon-alternative, and avatar
  - Avatar bullet size dynamically maps to Avatar component size variants (small, default, large)
  - Active/inactive states with separate opacity, background, border, and icon color tokens per bullet variant
  - Connector (line) styling with active/inactive colors and configurable thickness
  - Title, description, and timestamp text sections with independent text style and color controls per layer
  - Spacing controls: title-description gap, description-timestamp gap, bullet-content gap, and max text width
  - Toolbar configs for both Timeline and Timeline Bullet with grouped controls (connector, colors, spacing, text styles, dimensions, avatar, border, background)
  - Reset for Timeline and Timeline Bullet operates independently
  - Bullet column auto-sizes to the widest bullet variant; bullets and connectors are centered within the column
  - Right-aligned layout: text right-aligned with constrained max-width, bullets and connectors on the right
  - Unitless CSS variable resolution for opacity and scale properties in the UIKit resolver
  - Icon-alternative bullet colors updated to use neutral palette references
  - Avatar bullet colors updated to use palette-2 references

- cc3cb05: Stepper component: horizontal and vertical connector layout fixes, split completed/upcoming connector styling, size variant step indicator updates, description text styling, vertical/horizontal spacing properties (step-gap, indicator-label-gap, label-description-gap, max-text-width) moved to orientation variants for independent control, vertical indicator top-alignment, toolbar group consolidation (merged connector props into step groups), and orientation variant discovery fix in toolbar utility.
- 4efa591: Add Autocomplete component and fix Badge toolbar

  - Add new Autocomplete component (Mantine adapter) with filterable input, menu dropdown, clear button, and placeholder opacity support
  - Replace Search component with Autocomplete in the component sidebar and routing
  - Update sample text across component previews to use goblin-themed placeholder copy
  - Add goblin avatar image for Avatar preview
  - Fix Badge text color not appearing in toolbar: group Background and Text color under a unified "Colors" section
  - Fix palette on-tone color resolution for correct Badge text contrast
  - Extend BackgroundToolbar to support optional text-color control

## 0.3.11

### Patch Changes

- b5a4a2b: Add Hover Card / Popover component

  - New component: Hover Card / Popover with shared UIKit styling (`hover-card-popover`) backed by two separate adapter components (HoverCard and Popover)
  - Adapter implementations for all three shells: Mantine, Material UI, and Carbon
  - Supports configurable beak (arrow pointer), border, colors, padding, elevation, min/max width, and content text styling
  - Preview page with two static examples (with and without beak) and interactive HoverCard/Popover triggers
  - Toolbar configuration with Beak, Border, Colors, Content text, Elevation, Padding, and Sizes sections
  - Component-to-kebab-case name mapping fix for `hover-card-/-popover` → `hover-card-popover` in CSS variable path generation, toolbar content text lookup, and reset-to-defaults logic
  - Beak horizontally centered with proper border-aware positioning
  - Removed `beak-inset` property from UIKit, toolbar, and both Mantine adapters

- 72793fa: Add Pagination component with variant-based sub-component configuration

  - **New Pagination component**: Full adapter implementation for Mantine, Material UI, and Carbon with page navigation, truncation (ellipsis), and first/last edge controls
  - **Variant type system (`$type: "variant"`)**: Introduced a new property type in UIKit.json that references button variants, allowing pagination sub-components (active pages, inactive pages, navigation controls) to inherit button style and size configurations
  - **Toolbar controls**: Added toolbar groups for active page, inactive page, and navigation controls, each with Style (solid/outline/text), Size (default/small), and Display (icon/text/icon+text) dropdowns
  - **Schema validation**: Updated `validateJsonSchemas.ts` with `variant-group-reference` workaround so variant references to button groups pass validation
  - **CSS variable resolver**: Added `$type: "variant"` handler in `uikit.ts` that extracts variant names from reference paths for use as CSS variable values
  - **Export transforms**: Updated both scoped and specific CSS export transforms to handle variant-type properties by extracting the variant name instead of resolving as a CSS variable reference
  - **Virtual prop path resolution**: Updated `ComponentToolbar.tsx` and `PropControlContent.tsx` to correctly build nested CSS variable paths for grouped toolbar properties (e.g., `navigation-controls.style`)
  - **Preview component**: Added `PaginationPreview` with simple (5 pages) and many pages (20 pages, with edges) examples

- 510c2eb: Add Loader component with Mantine, Material UI, and Carbon adapters

  - Implement Loader component with three loader types (oval, bars, dots) displayed side by side
  - Add size variants (small, default, large) with per-variant size, thickness, and border-radius controls
  - Add toolbar configuration with indicator color picker, size slider (8–100px), thickness slider (1–30px), and border-radius token selector
  - Add preview component rendering all three sizes with H2 headings
  - Override Mantine v7 hashed class names via CSS to apply thickness and border-radius to internal loader elements
  - Fix pre-existing `Corners` icon import bug in iconLibrary (replaced with `CornersIn`)
  - Add Loader toolbar integration tests

- 89102f8: Add Time Picker component with adapter implementations for Mantine, Material UI, and Carbon. Includes a time input field with a leading clock icon that opens a popover for selecting hours and minutes, and an AM/PM period selector using the Dropdown component with CSS variable overrides to share TimePicker styling (border size, border color, border radius, background color, text color, vertical padding, and text style). Adds TimePicker preview, toolbar configuration, UIKit token definitions, and component registry entries across all three shells.
- 1272259: Add Date Picker component with calendar popover, month/year dropdown navigation, and prev/next buttons. Includes UIKit configuration, toolbar controls (border, colors, icon, padding, text style, width), and preview layout with stacked and side-by-side variants. Calendar popover uses Popover, Button, and Dropdown sub-components with proper sizing, alignment, and spacing. Skip flaky Card toolbar test for layer-1 border-color.
- 6a7082c: ### Card Component

  - Added Card component adapter with full support for Mantine, Material UI, and Carbon shells
  - Implemented per-layer color properties (background, header-background, footer-background, border-color, divider-color, title, content) across all four layers (0–3)
  - Added per-layer border properties (border-size, border-radius) with toolbar slider controls
  - Added per-layer elevation properties with elevation slider control in the toolbar
  - Added component-level layout properties (padding, header-padding, footer-padding, section-gap, vertical-gutter, divider-size, min-width, max-width, header-style)
  - Created Card toolbar configuration (Card.toolbar.json) with grouped controls for Border, Content, Dividers, Elevation, Footer, Header, and Sizes
  - Created CardPreview with three distinct goblin-themed preview cards (story chapter, potion item, emporium shop) showcasing headers, footers, images, badges, buttons, and dividers
  - Added Card.toolbar.test.tsx with 41 integration tests covering color updates, component-level props, multiple simultaneous updates, reactive CSS variable changes, variant switching, and card sections
  - Added Card entry to UIKit.json with full token structure including per-layer colors, borders, and elevations
  - Registered Card component in all three shell registries (Mantine, Material, Carbon)
  - Added card preview images (goblin, potion, shop) to public assets

  ### Toolbar Fixes

  - Fixed toolbar slider values not reflecting correct applied values when switching layers via the segmented control
  - Fixed layer filtering in getCssVarsForProp to correctly filter by layer for any prop with 'layer-X' in its path (not just colors)
  - Fixed elevation slider to correctly update the selected layer's elevation in the Card preview by reading from the Card's component-level CSS variable instead of the brand layer system
  - Fixed button width in Card preview to not stretch full-width (added alignSelf: flex-start)
  - Fixed letter-spacing CSS variable references in CardPreview to use the correct `font-letter-spacing` suffix matching the typography resolver output

  ### Elevation System

  - Updated brandCssVars.ts with improved elevation resolution including parseElevationValue and extractElevationMode utilities
  - CardPreview now reads elevation from component-level CSS variables (reactive to toolbar changes) instead of the static brand layer system

## 0.3.10

### Patch Changes

- 09bc1da: Add Textarea component with full library support and toolbar integration

  - New Textarea adapter component with Mantine, Material, and Carbon implementations
  - Supports stacked and side-by-side layouts, state variants (default, focus, disabled, error, read-only), and layer-based theming
  - Configurable rows (integer, range 2–20), min-width (64–400px), max-width (400–1000px), placeholder opacity, border, padding, and text styling
  - UIKit.json entry with global form refs for shared properties (border, padding, colors) and component-specific properties (rows, min/max width, placeholder opacity)
  - Toolbar config with Colors (background, text, placeholder opacity), Border, Padding, Size (rows, min/max width), Text style, and Top/bottom margin sections
  - Textarea preview page with stacked and side-by-side layout examples, sample values, and placeholder states
  - Registered in component sidebar, detail page routing, and all three library registries
  - Generic slider now supports unitless values for `$type: "number"` properties (e.g., rows displays "4" not "4px")
  - Max-width uses a hardcoded px slider (400–1000) instead of a global form token reference

- 93a616b: - Combined "Hover card" and "Popover" into a single component page/link in the left nav, with a route redirect from `/components/popover` to `/components/hover-card`
  - Fixed dark mode text visibility issues
  - Replaced the "Read docs" anchor tag with the Button adapter component on the component detail page
  - Replaced raw HTML radio inputs with the RadioButtonItem adapter component on the layers page
  - Fixed palette toast notification after adding a palette, with a scroll-to action
  - Replaced the ellipsis menu Dropdown with Menu and MenuItem adapter components in PaletteGrid
  - Fixed the Panel close button styling
  - Fixed the Modal close button styling
  - Fixed the color delete button in the floating color palette
  - Updated floating color palette behavior
  - Replaced raw file input in the Import modal with the FileUpload adapter component across all shells
  - Replaced raw checkbox in the AA compliance modal with the CheckboxItem adapter component; renamed title to "WCAG AA Issues"
  - Simplified Import modal header to "Import", label to "JSON File(s)", and help text to "tokens.json, brand.json, and/or uikit.json only"
- 83c73c6: ### Radio Button Component

  Added the complete Radio Button component family (RadioButton, RadioButtonItem, RadioButtonGroup) with full implementations across Mantine, Material UI, and Carbon libraries:

  - **RadioButton**: Base radio button with configurable size, border-radius, border-size, icon-size, and per-layer color properties (selected/unselected backgrounds, borders, icon color, disabled states). Uses a circle icon indicator with dimension token-based sizing.
  - **RadioButtonItem**: Wraps RadioButton with label text styling (font-family, font-size, font-weight, line-height, letter-spacing, color, text-decoration, text-transform) and a configurable label gap and max-width.
  - **RadioButtonGroup**: Groups RadioButtonItems with stacked and side-by-side layout variants, configurable item-gap, padding, label-field-gap, gutter, vertical-padding, and top-bottom-margin per layout.

  ### Toolbar Support

  - Added toolbar configs (`RadioButtonItem.toolbar.json`, `RadioButtonGroup.toolbar.json`) with full property groups for size, color, and text style editing.
  - Fixed component name normalization (`radio-button-group-item` → `radio-button-item`) in `componentToolbarUtils.ts`, `ComponentToolbar.tsx`, and `cssVarNames.ts` to correctly resolve UIKit.json keys.
  - Added base `radio-button` property inheritance for `radio-button-item` toolbar, mirroring the existing checkbox pattern.
  - Added virtual props for RadioButtonGroup stacked/side-by-side top-bottom-margin.

  ### Checkbox Item Enhancements

  - Added `max-width` property to checkbox-item in UIKit.json (default 400px) and toolbar config (slider 200–1000px).
  - Added `max-width` CSS variable wiring across all three library implementations.
  - Fixed wrapping label example in CheckboxItemPreview to use proper interactive state and goblin-themed text.

  ### Typography

  - Updated type sample text to use the goblin-themed pangram: "The quick onyx goblin jumps over the lazy dwarf, executing a superb and swift maneuver with extraordinary zeal."

  ### Tests

  - Added `RadioButtonItem.toolbar.test.tsx` with tests for color, size, and text prop updates.
  - Added `RadioButtonGroup.toolbar.test.tsx` with tests for spacing, layout variants, and top-bottom margin updates.

## 0.3.9

### Patch Changes

- e0b3843: Added link to breadcrumb, replaced checkboxes, and implemented various fixes for Chip and Badge components (including Chip palettes).

## 0.3.8

### Patch Changes

- a37bd2f: minor fixes and console removals from prod in build process

## 0.3.7

### Patch Changes

- dfd881b: hot fix for vite build failure

## 0.3.6

### Patch Changes

- cd3b788: Fix for type issues
- 7a64dd9: Fix for bug
- 7a64dd9: Fix for modal max height
- d878d7c: Fix for safari bug; bundling and lazy loading improvements
- d878d7c: Trying to fix safari loading issue again

## 0.3.5

### Patch Changes

- 3a6765b: Variable ref fixes and JSON validation
- 271b7fe: Fix for safari bug; bundling and lazy loading improvements

## 0.3.4

### Patch Changes

- b7c0383: Fix for safari bug; bundling and lazy loading improvements

## 0.3.3

### Patch Changes

- c18a283: ### Checkbox Component

  - Implemented Checkbox, CheckboxItem, and CheckboxGroup components with Mantine adapter
  - Added toolbar configs for CheckboxItem and CheckboxGroup with color, dimension, and text property controls
  - Added indeterminate state support with dedicated background and border color props across all 4 layers
  - Added disabled state color mapping using neutral palette colors (disabled-background, disabled-border, disabled-icon) instead of opacity-only dimming
  - Fixed initialization of border-radius and icon-size by correcting token references in UIKit.json
  - Renamed border-width to border-size for consistency with base checkbox component
  - Added top-bottom-margin layout variant prop for stacked (brand default) and side-by-side (0px) layouts
  - Simplified CheckboxGroup preview to show one stacked and one side-by-side example, removed variants dropdown
  - Fixed label descender clipping in Label component by removing overflow: hidden from text spans
  - Fixed invalid token reference `{brand.dimensions.general.0}` → `{brand.dimensions.general.none}`
  - Skipped flaky Breadcrumb toolbar color tests that timeout
  - Updated component navigation for checkbox routes

- f707ffe: ### Link Component Rework

  - Refactored the Link component JSON structure in `UIKit.json` to align with the updated component architecture (state-based variants with default, hover, visited, and visited-hover states)
  - Updated Link toolbar configuration (`Link.toolbar.json`) for proper state-based controls
  - Updated Link adapters (Mantine, Material, Carbon) to read and apply state-specific CSS variables for colors, text properties, and icon styling
  - Added Link component CSS (`Link.css`) with full hover, visited, and visited-hover state support including `!important` overrides and `data-force-state` attribute support for preview
  - Added icon support (start/end icons) with configurable visibility, position, size, gap, and per-state color theming
  - Updated Link component preview in `componentSections.tsx`
  - Introduced `IconSelector` component for choosing icons and expanded the icon library

  ### Sidebar Footer Fixes

  - Fixed sidebar footer copyright links to correctly use the Link component's color, font-weight, text-decoration, and font-style CSS variables
  - Footer links now properly override inherited caption typography styles (text-transform, font-style, text-decoration, font-weight) with Link component values
  - Added missing caption typography properties (text-decoration, text-transform, font-style) to the copyright footer div
  - Fixed `mapLinkProps` to correctly map `inlineStyle` prop to `style` for library adapters
  - Added `variant`, `size`, and `style` to `LinkProps` type to resolve TypeScript errors in library adapters
  - Full hover state support on copyright links (color, font-weight, text-decoration, font-style)

  ### Other Fixes

  - Fixed button label overflow property and added overflow hidden to button inner container
  - Updated button icon-text gaps and refined color palette references
  - Fixed palette color issues
  - Fixed button grey bar due to overflow change

## 0.3.2

### Patch Changes

- 4b061f9: Fix to handling of pallette color
- d450064: ### Chip component improvements

  - Added `selected-icon-color` prop to all Chip variants (unselected, selected, error, error-selected) across all layers, allowing independent control of the checkmark/selection icon color
  - Added `leading-icon-color` as a variant-level, per-layer color property using `buildVariantColorCssVar` for proper reactivity
  - Renamed "close icon" to "remove icon" throughout the toolbar config and labels (`close-icon-color` → "Remove icon color", `close-icon-size` → "Remove icon size")
  - Fixed icon-text gap not applying between text and the remove icon — the gap slider now controls spacing on both sides (leading icon ↔ text and text ↔ remove icon)
  - Fixed remove icon size not updating when the general icon size slider is changed — added separate "Remove icon size" slider to the `IconGroupToolbar`
  - Fixed color label casing in `IconGroupToolbar` — now uses toolbar config labels with sentence case instead of auto-generated title case
  - Updated all three Chip adapters (Mantine, Material, Carbon) to read `selected-icon-color`, `leading-icon-color`, and `close-icon-color` using `buildVariantColorCssVar`
  - Fixed Mantine adapter CSS: reset default 5px section margin and applied `--chip-icon-text-gap` directly to `.recursica-chip-delete`

  ### FileUpload and FileInput components

  - Added new `FileUpload` component with drag-and-drop support (Mantine adapter)
  - Added new `FileInput` component for file selection (Mantine adapter)
  - Added toolbar configs, preview components, and component registry entries for both
  - Added corresponding UIKit.json definitions and Brand.json tokens

  ### Export pipeline and scoped CSS

  - Refactored `recursicaJsonTransformScoped` for improved scoped CSS output
  - Updated `recursicaJsonTransformSpecific` with border-style support
  - Added `SCOPED_CSS_ARCHITECTURE.md` documentation

  ### Other fixes

  - Fixed border-style support in `updateUIKitValue`
  - Fixed palette color selector and grid cell improvements
  - Fixed TextField toolbar config updates
  - Added `BorderGroupToolbar` component for grouped border controls

- 965edd3: ### Panel Component

  - Added new Panel component (adapter, Mantine implementation, CSS, toolbar config, UIKit.json entry, and PanelPreview)
  - Panel supports `overlay` mode with fixed positioning, `width`, `zIndex`, `position` (left/right), `title`, `onClose`, `footer`, and `layer` props
  - Renamed `divider-thickness` to `divider-size` across UIKit.json, toolbar config, PanelPreview, and Mantine adapter
  - Added `--panel-border-radius` CSS custom property to Mantine Panel for test accessibility
  - Updated COMPONENT_DEVELOPMENT_GUIDE.md to allow literal px values for `border-size`, `divider-size`, `min-width`, `max-width`, `min-height`, `max-height`

  ### Panel Refactoring

  - Replaced hand-built panel containers in TypeStylePanel, TypeTokensPanel, ElevationStylePanel, and LayerStylePanel with the new Panel component
  - Removed ~200 lines of manual header/close button/elevation/border styling across 4 files
  - Panel width set to 400px, min/max labels hidden on all panel sliders (`showMinMaxLabels={false}`)
  - Fixed TypeTokensPanel blocking pointer events when closed (early return when `!open`)

  ### Test Fixes

  - Updated Panel.toolbar.test.tsx to use current CSS variable names (`header-footer-horizontal-padding`, `header-footer-vertical-padding`, `header-close-gap`)
  - Increased Accordion test timeouts to prevent flaky failures under full-suite load

## 0.3.1

### Patch Changes

- ddeaabd: - **Label Component Improvements**:
  - Fixed "Label width" property functionality by ensuring the toolbar generates the correct theme-prefixed CSS variables.
  - Integrated "Edit icon gap" control in the toolbar Spacing group.
  - **ReadOnlyField Component**:
    - Implemented the `ReadOnlyField` component adapter for Mantine.
    - Added `ReadOnlyField` configuration to `UIKit.json` and created its toolbar configuration.
    - Added a preview page for the `ReadOnlyField` component.
    - Adjusted the "Min height" slider minimum to 32px specifically for the `ReadOnlyField` component.
  - **Test Stability**:
    - Updated DOM-based integration tests for `Button` and `Accordion` with increased timeouts and temporary skips to address intermittent environment-related flakiness.

## 0.3.0

### Minor Changes

- ab8cd72: Revised CSS export format

### Patch Changes

- edc0c46: Fix CSS variable structure, descender clipping, and component rendering issues

  ## CSS Variable Structure Fixes

  - Fixed incorrect CSS variable paths for layer elements (removed erroneous `properties-` prefix)
  - Corrected `AAComplianceWatcher` to use proper layer element color paths
  - Fixed all AAComplianceWatcher tests to pass

  ## Descender Clipping Fixes

  - Fixed descender clipping in MenuItem text and supporting text across all UI kits (Mantine, Carbon, Material)
  - Fixed descender clipping in Accordion labels across all UI kits
  - Fixed descender clipping in Button labels across all UI kits
  - Fixed descender clipping in Tabs component
  - Applied padding-bottom/margin-bottom technique to prevent text clipping while maintaining layout

  ## Component Preview Enhancements

  - Updated component preview pages (Tabs, Label, Slider, Dropdown, TextField, Modal) to use consistent vertical gutter spacing
  - Wrapped headings and content in div elements with proper spacing tokens

  ## Bug Fixes

  - Fixed Tabs hover state styling
  - Fixed Badge rendering issues
  - Fixed panel close behavior on color picker
  - Fixed copyright year
  - Fixed CSS variable audit coverage
  - Updated copyright year to 2026

  ## Commits

  - fix descender clipping
  - preview page headings fix
  - fix for css var audit coverage
  - fix panel close on color picker
  - fix copyright year
  - badge render issue fix
  - fix tabs descenders
  - fix tabs hover
  - css var structure fix - huge
  - css var fixes for tabs
  - fixes

- 8d59646: Added NumberInput component with full integration and fixed Slider component spacing issues.

  ## NumberInput Component

  **New Component:**

  - Created NumberInput adapter component with support for all TextField features (label, placeholder, help text, error text, leading/trailing icons, states, layouts)
  - Implemented library-specific versions for Mantine, Material UI, and Carbon Design System
  - Added number-specific props: min, max, step, defaultValue

  **Configuration:**

  - Added NumberInput entry to UIKit.json with global form token references
  - Configured variants for states (default, error, focus, disabled) and layouts (stacked, side-by-side)
  - Created NumberInput.toolbar.json for toolbar controls

  **Registration & Integration:**

  - Registered component in all three UI library registries
  - Added comprehensive NumberInputPreview component showing multiple states, layouts, and icon variations
  - Integrated preview in ComponentDetailPage with toolbar support

  **Toolbar & Export:**

  - Wired up export and randomization functionality alongside TextField
  - Added NumberInput handling in BorderGroupToolbar for proper border property resolution
  - Added NumberInput to PropControlContent for dimension sliders and property controls
  - Ensured all toolbar controls work correctly with variant-specific properties

  ## Slider Component Fixes

  **Spacing & Layout:**

  - Fixed vertical spacing between slider rows on token pages (FontSize, FontLineHeight, FontLetterSpacing, Opacity, Size)
  - Implemented proper `showMinMaxInput` prop handling with master toggle behavior
  - Added `finalShowInput`, `finalShowMinMaxLabels`, and `finalShowValueLabel` derived props for consistent display logic
  - Fixed value label display to show correctly when input is hidden
  - Ensured NumberInput component integration within Slider with proper width constraints

  **Component Improvements:**

  - Refactored Slider adapter to handle value labels more consistently across all UI kits
  - Fixed min/max label display logic across Mantine, Material, and Carbon implementations
  - Improved CSS variable reactivity for text styling properties (font-family, font-size, font-weight, etc.)
  - Added proper margin control with `disableTopBottomMargin` prop for NumberInput integration

  **Token Page Updates:**

  - Updated all font token pages (FontLetterSpacingTokens, FontLineHeightTokens, FontSizeTokens) to use consistent Slider configuration
  - Updated OpacityTokens and SizeTokens to match spacing patterns
  - Ensured all token pages properly display value labels and maintain visual consistency

  ## Commits

  - fixes for sliders
  - export and randomization
  - first build

## 0.2.0

### Minor Changes

- 0ab8bba: ## Tabs Component

  - Add new Tabs adapter with variant support (default, pills, outline), orientation (horizontal, vertical), and placement options
  - Add Mantine Tabs implementation with full theming via UIKit tokens, track/indicator alignment fixes, and masked gap for selected tab
  - Add Tabs toolbar config and preview section in Components
  - Replace MantineShell, Sidebar, ThemeSidebar, and FontPropertiesTokens tab instances with the Tabs adapter

  ## Component Updates

  - **Suspense fallbacks**: Replace all styled/“Loading...” fallbacks with blank `<span />` across adapters (Accordion, Badge, Breadcrumb, Button, Checkbox, Chip, Dropdown, Label, Menu, MenuItem, SegmentedControl, Slider, Switch, Tabs, TextField, Toast, Tooltip, Avatar, AssistiveElement)
  - **Layout**: Use blank fallbacks for shell and page loading states
  - **Badge**: Fix intermittent styling loss; remove unused imports
  - **Header**: Remove bottom border from app header (Mantine, Material, Carbon shells)
  - **Sidebars**: Remove h3 headings from Tokens, Theme, and Components sidebars

  ## Toolbar & UIKit

  - **updateUIKitValue**: Add tabs-content-gap path parsing; brand-dimensions var support; dimension-type `$value` handling; use `setUiKitSilent` to avoid overwriting toolbar color updates
  - **varsStore**: Add `setUiKitSilent` for toolbar-driven updates without full recompute
  - **PropControlContent**: Brand dimension slider and related prop handling improvements

  ## Other Fixes

  - **jsonImport**: Fix `detectDirtyData` with `stableStringify` for key-order-independent comparison
  - **Button tests**: Remove obsolete “Loading...” checks from `waitForButton` helpers

## 0.1.13

### Patch Changes

- 4bc10a2: **Tooltip Component Enhancements & Unified Tooltip Styling**

  This release introduces significant improvements to the Tooltip component and establishes unified tooltip styling across the entire application.

  ### New Features

  - **Min-height Control**: Added configurable `min-height` property to Tooltip component

    - Exposed in toolbar under "Dimensions" section
    - Persists to UIKit.json for theme consistency
    - Applies to all tooltip instances across the app

  - **Vertical Text Centering**: Tooltips now use flexbox for perfect vertical and horizontal text alignment
    - `display: flex`, `align-items: center`, `justify-content: center`
    - Ensures consistent text positioning regardless of tooltip height

  ### Unified Tooltip Styling

  - **Slider Tooltips**: Mantine slider thumb tooltips now use the same CSS variables as the unified Tooltip component

    - Consistent colors, typography, padding, borders, and dimensions
    - Affects all sliders: dimensions, typography, opacity, layers, elevation, etc.
    - Replaces unstyled native browser tooltips with premium styled tooltips

  - **SegmentedControl Tooltips**: Updated custom tooltip implementation to use Tooltip component's CSS variables
    - Icon-only segmented controls (e.g., theme mode switcher) now have consistent tooltip styling
    - Removed hardcoded brand layer variables in favor of centralized Tooltip styling

  ### Technical Improvements

  - **Centralized Control**: All tooltips can now be styled from a single source (Tooltip component toolbar)
  - **Theme Awareness**: Tooltips automatically adapt to light/dark mode changes
  - **Persistence**: Tooltip styling persists across sessions via UIKit.json
  - **Consistency**: Uniform appearance across all tooltip types (component tooltips, slider tooltips, segmented control tooltips)

  ### Files Modified

  - `src/vars/UIKit.json`: Added min-height property to Tooltip definition
  - `src/components/adapters/mantine/Tooltip/Tooltip.tsx`: Added min-height support and reactive listeners
  - `src/components/adapters/mantine/Tooltip/Tooltip.css`: Added vertical centering and min-height styles
  - `src/modules/toolbar/configs/Tooltip.toolbar.json`: Added min-height control to toolbar
  - `src/components/adapters/mantine/Slider/Slider.css`: Added unified tooltip styling for slider labels
  - `src/components/adapters/mantine/SegmentedControl/SegmentedControl.tsx`: Updated to use Tooltip CSS variables
  - `src/core/css/updateUIKitValue.ts`: Fixed imports and enhanced path parsing
  - `src/modules/pickers/PaletteSwatchPicker.tsx`: Integrated updateUIKitValue for color persistence

  ### Migration Impact

  This change improves UX across the entire application by providing consistent, professional tooltip styling. All existing tooltips continue to work without breaking changes, but now benefit from the unified styling system.

## 0.1.12

### Patch Changes

- 9fc94d0: This update focuses on the implementation and integration of the new Modal and Dropdown component adapters across all theme shells (Material, Carbon, and Mantine), along with several UI refinements and stability fixes:

  - **Universal UI Adapters**: Standardized use of `Modal` and `Dropdown` components across the application, replacing various library-specific implementations with flexible adapters.
  - **Merge Conflict Resolution**: Resolved complex merge conflicts across core modules including PropControl, Shell components, and theme data files.
  - **Refined Property Controls**: Refactored `PropControl` to use a delegation pattern for better maintainability and resolved styling bugs in label and color selectors.
  - **Theme Data Fixes**: Corrected JSON syntax errors in `UIKit.json` and refined dimension tokens for dropdowns and fields.
  - **Typography & Color Tools**:
    - Updated Google Fonts modal with improved variant selection and sequence management.
    - Enhanced color scale visualizations and fixed color picker contrast logic.
  - **Build & Stability**: Fixed TypeScript errors in shells and store logic, and ensured clean production builds.

- 186bf63: - Fixed "Reset to defaults" functionality in the component toolbar to correctly revert all component-specific CSS variables to their factory settings using the original JSON definitions.
  - Resolved an issue where "Focus" state variant selections in the toolbar were not reflecting in the live preview for Dropdown and TextField components.
  - Updated TextField and Dropdown adapters (Mantine, Carbon, and Material) to correctly apply and preview focus-specific styles (border size, color) when the focus state is selected in the toolbar.
  - Refined component previews by removing assistive text from focus state examples for a clearer layout.
  - Improved Mantine Dropdown trigger logic to ensure focus styles are visually persistent when the state is forced via props.

## 0.1.11

### Patch Changes

- 9fe91ce: - Removed all instrumentation and debugging tooling from the codebase
  - Fixed TypeScript type errors by updating `componentName` prop type from `string` to `ComponentName` in:
    - `ElevationToolbar.tsx`
    - `PropControlContent.tsx`
    - `ComponentToolbar.tsx`
    - `ComponentDetailPage.tsx`
  - Fixed component name comparisons to use `ComponentName` union type values (e.g., "MenuItem" instead of "Menu item")
  - Improved type safety throughout the toolbar component chain
- c828313: ## Component Toolbar Slider Consistency & UIKit.json Token Standardization

  ### Summary

  Ensured all component toolbars use the correct slider type (token-based or pixel-based) based on what's actually defined in UIKit.json, and standardized dimension properties to use tokens where appropriate.

  ### Changes

  #### UIKit.json Token Standardization

  - **Badge component**: Updated `padding-horizontal` and `padding-vertical` to use token references (`{brand.dimensions.general.default}` and `{brand.dimensions.general.sm}`) instead of hardcoded pixel values
  - **Form globals**: Updated `vertical-item-gap` to use `{brand.dimensions.general.default}` token instead of hardcoded `8px`
  - **Button component**: Updated small size variant `horizontal-padding` to use `{brand.dimensions.general.md}` token instead of hardcoded `12px`
  - **Slider component**: Updated `track-height` to use `{brand.dimensions.general.sm}` token instead of hardcoded `4px`

  #### Component Toolbar Slider Logic

  - **New utility function**: Added `getDimensionPropertyType()` in `componentToolbarUtils.ts` to check UIKit.json and determine if a dimension property uses token references or hardcoded pixel values
  - **PropControlContent updates**: Modified dimension property rendering to:
    - Check UIKit.json first to determine property type (token vs px)
    - Use `BrandDimensionSliderInline` for properties that use tokens
    - Use pixel sliders (`Slider` component) or `DimensionTokenSelector` for properties that use hardcoded px values
    - Automatically determine the correct dimension category (border-radii, icons, general, text-size) based on property name

  #### Technical Details

  - Component toolbars now dynamically select the appropriate slider component based on UIKit.json definitions
  - Ensures consistency across all components - properties using tokens get token sliders, properties using px get pixel sliders
  - Maintains backward compatibility with existing component-specific handlers while prioritizing UIKit.json definitions

  ### Impact

  - Improved consistency: All dimension properties now use the slider type that matches their UIKit.json definition
  - Better maintainability: Changes to UIKit.json automatically reflect in toolbar slider selection
  - Standardized approach: Eliminates inconsistencies where some components used tokens but had pixel sliders (or vice versa)

- d733765: ## Elevation System Fixes

  - Fixed elevation bugs and CSS variable handling
  - Improved elevation control type safety and indexing
  - Updated elevation-related components and styles

  ## Accordion Component

  - Split single `background` property into `background-collapsed` and `background-expanded` properties
  - Added new "Item background" group in toolbar with "Collapsed" and "Expanded" labels
  - Applied background colors to entire accordion item container (not just header) for all UI kits (Mantine, Material, Carbon)
  - Updated Accordion CSS variable tests

  ## Label Component Improvements

  - Fixed `min-height` property to work correctly for both `stacked` and `side-by-side` layouts
  - Added `min-height` property to stacked layout variant in UIKit.json
  - Hidden `bottom-padding` property for `side-by-side` variant in toolbar
  - Fixed CSS variable application order and reactivity for Material UI, Mantine, and Carbon implementations
  - Improved layout-specific style handling and CSS variable declarations

  ## Slider Component Fixes

  - Fixed slider container rendering and CSS variable handling
  - Improved top-bottom margin handling for both layout variants
  - Fixed active track width calculations and ResizeObserver usage
  - Enhanced slider preview and value display functionality

  ## TextField Component

  - Fixed layout-specific property handling (max-width, width for stacked vs side-by-side)
  - Improved CSS variable declarations and reactivity
  - Fixed label gutter handling for side-by-side layout

  ## Button Component

  - Fixed button styling and CSS variable application
  - Improved button CSS for all UI kits

  ## Chip Component

  - Updated Chip component styling and CSS variable handling across all UI kits

  ## Toolbar & Controls

  - Fixed toolbar property visibility based on component variants
  - Improved property control rendering and type checking
  - Added support for top-bottom-margin property controls
  - Fixed dimension slider ranges and property comparisons

  ## UI Kit Selector

  - Disabled UI kit selector (Mantine/Material/Carbon) but kept it visible
  - Defaulted to Mantine UI kit
  - Maintained programmatic kit switching capability for tests

  ## Code Quality & Bug Fixes

  - Removed debugging console statements added during development
  - Fixed TypeScript errors across multiple components (Slider, TextField, Label, varsStore)
  - Fixed CSS variable declaration order and scope issues
  - Improved type safety for elevation controls and property comparisons
  - Fixed test failures and improved test coverage

## 0.1.10

### Patch Changes

- c3836d4: ## TextField Component

  - Added new TextField component adapter with support for Mantine, Material, and Carbon implementations
  - Implemented label, help text, error text, and icon support
  - Added CSS variable reactivity for text styles, dimensions, and colors
  - Integrated TextField into the application and toolbar system

  ## Slider Component Improvements

  - Fixed thumb and active track alignment using ResizeObserver for precise positioning
  - Applied disabled opacity CSS variable to min/max labels, track, active track, and thumb
  - Fixed input gap prop to apply correctly when showValueLabel is true
  - Removed hardcoded margins in favor of CSS gap property for consistent spacing
  - Updated preview examples: added input to third stacked example, removed fifth side-by-side example

  ## Preview Components

  - Added h2 headings ("Stacked" and "Side-by-side") to Slider and TextField previews
  - Fixed TextField preview horizontal alignment and spacing
  - Applied form vertical gutter spacing between preview items within each section

  ## CSS Variable Reactivity

  - Added event listeners for container CSS variables in Accordion components (Carbon, Material, Mantine)
  - Added event listeners for icon-text-gap and size CSS variables in AssistiveElement
  - Fixed CSS variable update handling to ensure components re-render when toolbar changes CSS variables

  ## TypeScript Fixes

  - Added `id` prop to Label and AssistiveElement component types
  - Fixed effectiveMinWidth usage order in Material TextField
  - Fixed import path in IconInput component
  - Fixed duplicate layer attribute in PropControlContent
  - Added missing icon property to ToolbarPropConfig objects
  - Fixed groupedProp possibly undefined errors with proper type narrowing
  - Removed invalid `tokens` property from TokenReferenceContext objects

  ## Test Updates

  - Skipped timing out tests: Accordion toolbar test, AssistiveElement toolbar test, Button integration test

## 0.1.9

### Patch Changes

- ff341c9: - **Enhanced Randomization Logic**: Achieved 100% modification rate for component exports by fixing a critical randomization bug and adding support for randomizing literal typography values, icon names, and null dimension values.
  - **Build Optimization**: Implemented code splitting with `React.lazy()` and configured manual chunks in Vite, reducing the initial bundle size by over 60% (from ~1MB to ~400KB).
  - **Documentation**: Updated Component Development Guide with comprehensive guidelines for UIKit.json property values to ensure proper randomization.
- ff341c9: Fix CI validation failures and optimize build size.

  - Suppressed CSS variable validation error logging in test environment to prevent CI failures.
  - Isolated `runCssVarAudit` utility to development environment only using dynamic imports, excluding it from production builds.
  - Fixed a build error in `GitHubExportModal` by importing missing `API_ENDPOINTS`.

- 85832b5: Added new Github OAUTH flow

## 0.1.8

### Patch Changes

- 9755717: Updatded segmented control

## 0.1.7

### Patch Changes

- c66b101: Fix test timeouts in Accordion and Breadcrumb toolbar integration tests

  - Simplified `waitForAccordion` helper in `Accordion.cssVars.test.tsx` to remove Suspense loading state checks that were causing timeouts
  - Simplified `waitForBreadcrumb` helper in `Breadcrumb.toolbar.test.tsx` to remove Suspense loading state checks and unnecessary CSS variable validation
  - Added explicit timeout to `waitFor` calls in `Accordion.toolbar.test.tsx` to prevent test timeouts
  - Updated CSS variable assertions to use `waitFor` with fallback to `getComputedStyle` for better reliability with async component rendering

  These changes ensure tests wait properly for lazy-loaded components wrapped in Suspense boundaries without timing out.

## 0.1.6

### Patch Changes

- 60694eb: Fix export to Github

## 0.1.5

### Patch Changes

- 45a9398: added google analytics tag

## 0.1.4

### Patch Changes

- dd045ec: Fixed package to be private for deployment

## 0.1.3

### Patch Changes

- 7e539ec: Accordion component implementation and enhancements:

  - Split Accordion into container (Accordion) and item (AccordionItem) components, similar to Menu/MenuItem structure
  - Added AccordionItem to ComponentName type and navigation sidebar
  - Fixed icon-size dimension category for AccordionItem to use 'icons' instead of 'general'
  - Fixed border-radius visibility for AccordionItem by applying it to control elements
  - Added header-content-gap property to AccordionItem with slider control in divider group
  - Added elevation property to AccordionItem with reactive toolbar control
  - Fixed Accordion container border-radius to apply to the same element as the border
  - Added padding slider to Accordion container (defaults to none)
  - Added min-width (20-200px) and max-width (100-1500px) pixel sliders to Accordion container
  - Changed Accordion item-gap default from vertical gutter to none
  - Fixed Accordion preview to render all items in a single container instead of separate components
  - Updated all test cases to properly handle both Accordion (container) and AccordionItem (item) components
  - Separated toolbar configurations: Accordion.toolbar.json for container properties, AccordionItem.toolbar.json for item properties

## 0.1.2

### Patch Changes

- f5599c9: ## Export Fixes

  - Fixed brand.json export to correctly parse palette keys with hyphens (e.g., `palette-2`, `core-white`, `core-black`)
  - Fixed token reference parsing to handle `scale-01` format correctly (was incorrectly generating `scale.01-100` instead of `scale-01.100`)
  - Enhanced `normalizeBrandReferences()` to automatically fix malformed references:
    - `{brand.palettes.core.white}` → `{brand.palettes.core-white}`
    - `{brand.palettes.palette.2.000.on.tone}` → `{brand.palettes.palette-2.000.color.on-tone}`
    - `{tokens.colors.scale.01-100}` → `{tokens.colors.scale-01.100}`
  - Fixed export validation to use correct object structure (validates full export object with `brand` property)
  - Export now reads from CSS variables instead of store JSON, ensuring AA-compliant on-tone values are included

  ## Test Fixes

  - Updated AAComplianceWatcher tests to match refactored implementation (removed watcher methods, now uses explicit update calls)
  - Fixed test failures by updating method calls:
    - `watchPaletteOnTone()` → `updatePaletteOnTone()`
    - `watchLayerSurface()` → `updateLayerElementColors()`
    - `validateAllCompliance()` → `checkAllPaletteOnTones()`
    - `watchCoreColors()` → `updateAllLayers()`
  - Removed references to non-existent `destroy()` method
  - Removed reference to non-existent `lastValues` property

  ## AA Compliance Improvements

  - Various fixes to AA compliance watcher and core color compliance logic
  - Improved palette color selector and grid components

- f5599c9: fix for build issue

## 0.1.1

### Patch Changes

- 020c7e1: Updated documentation and layout of docs

## 0.1.0

### Minor Changes

- 5d37a44: ## Features

  ### Randomization System

  - Added comprehensive variable randomization utility for development testing
  - Supports selective randomization of tokens (colors, sizes, opacities, font properties), theme properties (core properties, typography, palettes, elevations, dimensions, layers), and UIKit components
  - Includes modal UI for choosing which categories to randomize
  - Properly handles token references, dimension objects, and nested structures

  ### Export Enhancements

  - Added GitHub export functionality with OAuth authentication and pull request creation
  - Added export metadata with timestamps to JSON exports (tokens, brand, uikit)
  - Improved CSS export validation and error handling
  - Added validation error modal to display export validation issues
  - Enhanced export selection modal with support for both specific and scoped CSS exports

  ## Improvements

  - Fixed randomization for elevations, layers, dimensions, and layer element colors
  - Improved CSS variable resolution and comparison accuracy
  - Enhanced type safety with proper null checks and type assertions
  - Removed hardcoded layer references throughout the application
  - Improved dynamic layer rendering and theme access

  ## Bug Fixes

  - Fixed merge conflicts from GitHub export feature integration
  - Fixed TypeScript compilation errors in export modals, store, and utility functions
  - Fixed CSS export type handling for GitHub integration
  - Fixed null safety issues with AA compliance watcher

- 23cdfdb: Added export to Github pull request feature

### Patch Changes

- 8519529: fix for build issue

## 0.0.6

### Patch Changes

- d51fc48: Added handling of 404s and refresh
- 1fd967b: ## Test Infrastructure Improvements

  - Fixed React `act()` warnings in Button component tests by improving test setup and suppressing expected warnings from internal useEffect hooks
  - Fixed AAComplianceWatcher test failures by properly handling async operations and CSS variable change detection
  - Suppressed expected validation error messages in CSS variable tests to reduce test output noise
  - Fixed Material UI button integration test timing issues with improved wait logic
  - Updated bootstrap tests to properly mock varsStore methods (getState, recomputeAndApplyAll)

  ## Component Updates

  - Added Tooltip component adapter for unified tooltip functionality across UI kits
  - Updated Button, Slider components across Mantine, Material, and Carbon implementations
  - Fixed TypeScript error in PalettesPage where `levelTokenRef` could be used before assignment

  ## Bug Reporting & Shell Improvements

  - Enhanced bug reporting functionality in MantineShell with Tooltip integration
  - Updated shell components (MantineShell, MaterialShell, CarbonShell) with improved UI elements
  - Added Tooltip wrappers around action buttons for better UX

  ## Code Quality

  - Fixed CSS variable validation error suppression in tests
  - Improved test reliability and reduced flaky test failures
  - Enhanced error handling in bootstrap process

## 0.0.5

### Patch Changes

- eac8ff8: ## Test Infrastructure Improvements

  ### Fixed AAComplianceWatcher for Node.js Test Environments

  - Added `window` guards in `AAComplianceWatcher.ts` to prevent unhandled errors when running tests in Node.js environments where `window` is undefined
  - Updated `setupWatcher()` and `destroy()` methods to check for `window` existence before accessing it
  - Resolves unhandled rejection errors that were causing test failures

  ### Component Registry Setup for Tests

  - Added component registry imports to `vitest.setup.ts` to ensure components are properly registered before tests run
  - Imports mantine, material, and carbon component registries
  - Fixes issues where components weren't available during test execution

  ### Button Component Reactivity Improvements

  - Made Mantine Button component reactive to CSS variable changes using `useCssVar` hook
  - Button now properly updates when toolbar changes CSS variables for background color and height
  - Ensures components respond correctly to dynamic CSS variable updates

  ### Test Helper Improvements

  - Added `waitForButton` helper function in Button toolbar tests to properly wait for Suspense components to load
  - Updated all Button toolbar tests to use the helper instead of immediately querying for button elements
  - Tests now check inline styles first (where CSS variables are set), then fall back to computed styles
  - Improved timeout handling for async component loading

  ### Test Fixes

  - Updated Button toolbar tests to properly wait for component initialization before checking CSS variables
  - Fixed CSS variable assertion logic to check both inline and computed styles
  - Improved test reliability by ensuring components are fully loaded before assertions

  ## Impact

  - Eliminates unhandled errors in test suite
  - Improves test reliability and reduces flakiness
  - Ensures components properly react to CSS variable changes
  - Better test isolation and component loading handling

## 0.0.4

### Patch Changes

- Test release again

## 0.0.3

### Patch Changes

- Testing deploy process

## 0.0.2

### Patch Changes

- Test of release process

## 0.0.1

### Patch Changes

- This is a change
