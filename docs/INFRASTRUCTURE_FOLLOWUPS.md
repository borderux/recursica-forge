# Infrastructure branch: status and follow-ups

The `infrastructure` branch upgraded the tooling and cleared every lint error and warning. It was
meant as a refactor: the product should behave as it did on `main`. This document records what
the branch did, how it was checked, and the bugs and loose ends found along the way, so they can
be fixed later in their own branches.

Status as of 2026-12-17: 21 commits ahead of `main`. Lint reports 0 errors. The 244 warnings are
all `no-deprecated`; see "Deprecated APIs still in use" below.

## What the branch did

| Area          | Change                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| Build         | Vite 8                                                                                                       |
| CI            | GitHub Actions on Node 24, actions on their latest versions                                                  |
| Lint / format | ESLint 10 (typescript-eslint, React Hooks 7, @eslint-react, react-refresh), Prettier, eslint-config-prettier |
| TypeScript    | 6.0.3, the newest typescript-eslint supports (pinned with `~`)                                               |
| Hooks         | husky + lint-staged pre-commit: ESLint and Prettier on staged files                                          |
| Code          | Six lint batches: conditional hooks, empty catches, unused code, React rules, and every explicit `any`       |

The rules that were relaxed while the code was cleaned up are now errors again, including
`no-unused-vars` and `no-explicit-any`. A chosen set of type-aware rules is also on for non-test
files in `src`: the promise rules, `no-unsafe-*`, `no-base-to-string` and
`switch-exhaustiveness-check` as errors, and `no-deprecated` as a warning. CI runs lint and the
Prettier check on every pull request.

### Behaviour that changed on purpose

These are where a regression is most likely. Test them first.

- **Errors are visible:** storage and token errors now throw instead of being swallowed, and
  `useDebugMode` throws outside the preview page. Anything that used to fail silently now
  shows an error.
- **CSS variable updates:** one shared subscription (`src/core/css/cssVarStore.ts`) replaced
  per-component listeners. It batches a burst of writes into one re-render.
- **Card** no longer remounts on every CSS variable change.
- **Menu dividers** are drawn by CSS instead of by inserting elements.
- **Palette grid** lost an unused hover state.
- **Layer picker** in the component toolbar now lists the theme's own layers. It never read the
  theme before.
- **Panel** (Mantine) now applies its `zIndex`.
- **Avatar** (Mantine) passes custom styles through; non-ghost styles used to render as solid.
- **Button and Avatar** accept custom style names, matching `@recursica/adapter-common`.
- **Import skips the manifest:** importing a whole export folder or zip used to fail, because
  `recursica_manifest.json` was mistaken for the brand file. It is now skipped by name. The
  bug predated the branch; it was introduced in #493.
- **Sizes are fixed:** the toolbar no longer offers to create a custom size for Avatar, Button,
  Label, Loader or Stepper.

## How it was checked

All of these match `main`:

- `npx tsc -b` and `npm run build` pass.
- Unit tests: 648 pass, 6 skipped.
- Browser tests: 98 pass, 151 skipped.
- `npx tsx scripts/validate-export.ts .`: the generated CSS is unchanged.
- **Import:** the full three-file export imports. The 45 bundled test fixtures give identical
  results on both branches (see "Known problems").
- **Every page:** all 14 Tokens and Brand pages and all 43 component pages were loaded in the
  running app. None crashed. Only Card, Modal, Panel and Transfer list logged errors, which
  also happen on `main` (see "Known problems").

Not covered: most interactive behaviour. The browser tests skip 151 of 249 cases, and test files
are not type-checked.

### Where to focus manual testing

1. **Toolbar edits on component pages:** change sliders, colours, typography and layers, and
   check that the preview updates once, without flicker. This exercises the new CSS variable
   store.
2. **Palettes:** change a palette's colour family and on-tone colours, in light and dark mode.
3. **Font page:** add and remove a typeface, then export.
4. **Import and export round trip:** export, reload, import the export, and compare.
5. **Card, Menu, Panel, Avatar and Button previews**, which changed directly.
6. **Undo, redo and reset** in the header.

## Known problems that predate this branch

- **Removing one file in the Import dialog clears all of them.** `onRemove` in `ImportModal.tsx`
  calls `onClearFiles()`, so the Import button disables while the other file chips stay on
  screen. The user has to start the selection again.
- **A fresh session reports unexported changes.** On a new origin with no edits, importing still
  asked to discard unsaved changes. Check `detectDirtyData`.
- **Typography dropdown crashes on Card, Modal, Panel and Transfer list.** The toolbar configs
  give three options the same value: "Subtitle", "Subtitle (small)" and "Body" all point to
  `{brand.typography.body}`. Mantine rejects duplicate option values and throws. This was
  introduced in #485 when the `subtitle` styles were removed. Fix the four `*.toolbar.json` files.
- **29 of the 45 import test fixtures fail validation.** They hold a single component and no
  ui-kit `globals`, which the schema requires. Either the fixtures should be complete
  documents, or a single-component import should merge into the current ui-kit before
  validation. A failed import is reported through `alert()`.
- **`/components/checkbox-item` and `/components/radio-button-item` render a blank page.** The
  sidebar treats them as aliases, but the real routes are `checkbox-group-item` and
  `radio-button-group-item`.

## Bugs found during the cleanup

Each was left alone because fixing it changes behaviour. Check each item still applies before
fixing it, because line numbers drift.

### Wrong results

- **Exporting tokens mutates the store.** `src/core/export/jsonExport.ts` (~408) puts the
  store's typeface `$extensions` object into the export, then writes `variants` into it. Copy
  it first. A regression test was drafted: export with a typeface that has `$extensions` plus
  a `fontVariants` entry, and assert the store's object is unchanged.
- **AA re-check never saves on-tone colours.** `recheckAACompliance` in
  `src/modules/palettes/PaletteColorSelector.tsx` looks for palettes under `brand.<mode>`, but
  the brand file nests modes under `brand.modes`. It finds nothing and skips the save. Use
  `brandModes()` from `src/core/types/brand.ts`. `updatePaletteForFamily` in the same file
  still carries a fallback for the old shape.
- **Nearest-size-token snapping is dead and should be deleted.** `pickSizeTokenByNumeric` in
  `src/core/resolvers/layers.ts` reads `tokens.size`; the file uses `sizes`, so it never
  matches. Correcting the path would snap a raw value to the _nearest_ token, so 13px would
  become the 12px token. Delete the helper and keep raw values; the output does not change.
- **`componentElevation` is always `undefined`.** `ComponentDetailPage` passes it to about 35
  previews, but its setter was removed in `e2779d90` when elevation moved into the toolbar's
  CSS variables. Remove the prop from the page and the previews. Adapters have their own local
  `componentElevation` variable, which is separate and stays.
- **Palette fallbacks never resolve.** `buildPaletteVars` in `src/core/resolvers/palettes.ts`
  calls `resolveThemeRef` with an object that has no `$value`, so it recurses to the depth
  limit and returns nothing. The same file has an empty `else if` block in the tone step.
- **Unused `overrides` argument:** no caller passes it to `buildLayerVars` or
  `buildTypographyVars`.
- **Hyphenated variable names never match the real underscore names:**
  - `extractTokenFromCssVar` in `OpacityPicker.tsx` and `ElementsModalDemo.tsx`.
  - `BrandSpacerSlider.tsx` (`general-${spacerName}`).
  - `OpacityPickerOverlay.tsx`, whose selected checkmark probably never shows.
- **Two components both assign `window.openOpacityPicker`:** `OpacityPicker.tsx` and
  `OpacityPickerOverlay.tsx`. The last one mounted wins.
- **Smaller bugs:**
  - The local DatePicker fallback ignores `dateFormat`.
  - Slider's `input-padding-right` token has no effect.
  - The components sidebar never uses `onDebugModeChange`, so it can't toggle debug mode.
- **Old elevation size-token code never runs.** It lives in `varsStore.ts`, in the
  `recomputeAndApplyAll` branch. Confirm elevation tokens belong in the brand file, then delete it.
- **Schema or fixture mismatch:** `src/vars/validateSchemas.test.ts` (~470, ~512) only asserts
  `toBeDefined()`. Asserting validity fails because the brand schema rejects the DTCG elevation
  fixture.
- **Circular-reference check can't fire:** `src/core/utils/auditCssVars.ts` (~1283) builds
  `chain` from a Set, so it can never contain a duplicate.

## Deprecated APIs still in use

These are the 244 `no-deprecated` warnings. Fix them, then make the rule an error.

- **Generated icon names (212):** `src/modules/components/iconLibrary.ts` imports Phosphor icons by
  their old names (`DiamondsFour` rather than `DiamondsFourIcon`). The file is written by
  `scripts/watch-icon-mapping.mjs` (`kebabToPascal`), so fix the generator to add the `Icon`
  suffix, then regenerate.
- **Overrides API (20):** `readOverrides` (14), `writeOverrides` (3) and `setOverride` (3).
  `readOverrides` always returns `{}`, so these are dead paths to remove.
- **The deprecated `getComponentCssVar` (12):** in `getComponentColorVars.ts`, `layerStyles.ts`, `MantineShell.tsx`
  and `ButtonPreview.tsx`. Replace with `buildComponentCssVarPath`. The old function guesses
  variant names, so check each call's output while replacing it.

## Decisions needed

- **Custom variants on other axes.** Custom variants can still be created on about 45 axes. Some
  look as wrong as size did: form-field `states`, `layout`, `selection-states`, SegmentedControl
  `fill-width` (true/false), and Avatar `style`, which holds the content type. Lock an axis by
  setting `"fixedOptions": true` in its `*.toolbar.json`.
- **Button section CSS.** `.recursica-button-left-section` and `-right-section` in `Button.css`
  never match, because Mantine's Button has no such parts. Retarget them to `section` or delete
  them.
- **Compliance link for component text:** in `ThemeCompliance.tsx` `getIssueHref`, a
  `component-text` issue links to `/theme/core-properties`. Should it link to the component's
  own page?
- **Focus border on local fallback inputs:** DatePicker, NumberInput and Textarea have none.
  This needs a design call.
- **Clearing saved data from the error screen.** When saved state is corrupt, the fatal error
  screen offers only Report bug and Reload, and Reload hits the same error. Add a "Clear saved
  data and reload" button, or leave recovery to the browser's own storage tools?
- **`fallback` parameters on the CSS readers.** `readCssVar`, `readCssVarNumber` and
  `readCssVarResolved` in `src/core/css/readCssVar.ts` return a caller-supplied default when a
  variable is missing (`readCssVarNumber` defaults to `0`). Some callers rely on that for
  variables that are legitimately unset; others may be hiding a missing variable. Decide whether
  a missing variable should throw, then check each caller.
- **Files nothing imports.** Delete them?
  - `src/modules/type/TypeSample.tsx` and `TypeControls.tsx`, plus `typeTokenValues.ts` and
    `typeChoices.ts` if then unused, and update README.md ~33–34.
  - `src/modules/components/TypeStyleSelector.tsx`.
  - `src/modules/toolbar/menu/floating-palette/ElevationControl.tsx` and
    `floating-palette/index.ts`, which only re-exports it.
  - `src/components/utils/layerStyles.ts`.
  - `src/components/adapters/local/Button/Button.css.ts`.
  - `src/modules/pickers/InteractiveHoverModal.tsx`.
  - `src/modules/tokens/font/Switch.tsx`.

  `TypeStyleSelector` and `ElevationControl` contain `findIndex(...) || 0`, which yields -1 when
  nothing matches. That bug goes away when the files do.

- **Preview examples that never render.** `ComponentDetailPage.tsx` has its own preview for
  Checkbox group item, Checkbox group and Radio button group item, so the `render` callbacks for
  those sections in `componentSections.tsx`, and `CheckboxItemExamples`, `CheckboxGroupExample`
  and `RadioButtonItemExamples` in `componentExamples.tsx`, are never used. Delete them?

## Cleanup (low risk)

- **Dead code:**
  - `apiService` in `src/core/export/auth.ts` has no callers.
  - `migrateImportedJson.ts` keeps its own `ensureObject` next to the shared one in `json.ts`.
  - About 38 dispatchers keep `if (!Component)` checks that can no longer fail.
  - `readOverrides()` always returns `{}`.
  - `AAComplianceWatcher.fixLayerElementColorsInMap` is a no-op that `varsStore.ts` still calls.
- **Duplicated code:**
  - The helper that lists a component's CSS variables, copied in `ComponentCssVarsPanel.tsx` and
    `ComponentDebugTable.tsx`.
  - Two ntc colour-name loaders: `PaletteColorSelector.tsx` and `colorNaming.ts`.
  - `DimensionTokenSelector.tsx` repeats one block four times.
- **Casts and types:**
  - The type-choices storage is parsed twice: `readTypeChoices` in `varsStore.ts` and
    `readChoices` in `src/modules/type/typeChoices.ts`. `toTypographyChoices` in
    `src/core/resolvers/typography.ts` can serve both.
  - `storeCustomFont` in `fontUtils.ts` still casts what it reads; `getStoredCustomFonts` now
    guards it.
  - Window events (`cssVarsUpdated` and others) are cast to `CustomEvent<...>` at each listener.
    Declaring them once on `WindowEventMap` would type every listener.
  - About 55 `as React.CSSProperties` casts in local adapters could use `CssVarStyle`.
  - `MantineShell.tsx` types `importFiles` as `any`; `ImportFiles` exists.
  - `fontUtils.ts` reads `(window as any).__fontUrlMap` instead of `getWindowFontUrlMap()`.
  - `ComponentToolbar` `onLayerChange` is typed `(layer: string)`.
- **Props accepted but ignored:**
  - `ColorPickerOverlay.displayFamilyName`.
  - Local `CheckboxGroup` and `RadioButtonGroup`: `itemGap` and `padding`.
  - Local `FileInput`: `readOnly`, `defaultValue` and `disableTopBottomMargin`.
  - Local `FileUpload`: `disableTopBottomMargin` and `mantine`.
  - `PaddingGroupToolbar`: `selectedLayer` and `prop`. `BorderGroupToolbar`: `prop`.
  - `ElevationStylePanel`: `availableSizeTokens`, `shadowColorControl` and the direction setters.
  - `PaletteColorSelector.primaryLevel` and `PaletteScaleHeader.headerLevels`.
  - `MantineShell`: `kit` and `onKitChange`.
  - `SegmentedControl.componentNameForCssVars`.
- **Tests:**
  - Test files aren't type-checked. A test tsconfig would have caught an always-true check at
    `vitest.setup.ts:119`.
  - The Link, Breadcrumb and Panel toolbar tests assert little.
  - `Card.toolbar.test.tsx` is `describe.skip`, and one `AAComplianceWatcher` test is `it.skip`.
- **Behaviour to watch:**
  - Every CSS variable subscriber re-renders on any change. If the app feels slow,
    `ColorTokens.colorScaleUsageMap` is the first suspect.
  - `LayerStylePanel`'s elevation slider keeps an un-cleared `setTimeout`.
  - `TextStyleToolbar` still mirrors CSS variables into state.
  - Timeline, Breadcrumb, Stepper and FileInput use content-based keys.
- **Docs and dependencies:**
  - `COMPONENT_DEVELOPMENT_GUIDE.md` (~2821, ~2964) imports `UiKitProvider` from the wrong
    module.
  - `@changesets/changelog-github` is unused.
  - `npm audit` reports findings.
  - `@recursica/adapter-mantine-v8` 1.9.0 is available; it only changes Text and Heading.

## Waiting on upstream

- **Toast buttons do not render with the Mantine adapter.** Mantine's `Notification` has no slot
  for an action, so `src/components/adapters/mantine/Toast/Toast.tsx` drops `action`. The
  shell's Upgrade, Export and Report bug buttons are missing as a result. Requested in
  [recursica-adapter-mantine-v8#91](https://github.com/borderux/recursica-adapter-mantine-v8/issues/91).
  Once a release has the slot, upgrade `@recursica/adapter-mantine-v8`, pass `action` through
  in the Forge adapter, and remove `'action'` from its `AssertWired` exclusions.
