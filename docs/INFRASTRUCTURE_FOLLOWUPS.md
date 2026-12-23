# Infrastructure branch: status and follow-ups

The `infrastructure` branch upgraded the tooling and cleared every lint error and warning. It was
meant as a refactor: the product should behave as it did on `main`. This document records what
the branch did, how it was checked, and the bugs and loose ends found along the way, so they can
be fixed later in their own branches.

The branch merged as #524. The follow-ups are being fixed in groups, each in its own pull request:
visible bugs (#528), core logic (#529), variable names (#530), coding rules (#532) and deprecated
APIs. With the last of these, lint reports no errors or warnings and `no-deprecated` is an error.
What remains is below.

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
- **Import:** the full three-file export imports. The bundled test fixtures give identical
  results on both branches.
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

All fixed on `fix/visible-bugs`:

- The typography dropdowns on Card, Modal, Panel and Transfer list crashed on repeated option
  values.
- Removing one file in the Import dialog cleared all of them.
- A fresh session, or a fresh import, reported unexported changes.
- Links built from ui-kit keys, such as compliance's, opened blank pages for `checkbox-item`,
  `radio-button-item` and four other components.

The component files in `src/components/test-exports/` hold one component each and no ui-kit
`globals`. They fail validation if uploaded through the Local tab, but they are dev-only and
are meant for the Import dialog's Test tab, which merges them into the current ui-kit first.
That is intended: partial ui-kit files are not a supported upload.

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
- **Palette on-tone writes don't stick.** `AAComplianceWatcher.updatePaletteOnTone` calls
  `updateCssVar` for `--recursica_brand_modes_<mode>_palettes_<palette>_<level>_on-tone`. The call
  validates the value and returns `true`, yet the variable reads back empty straight afterwards,
  with a made-up palette and with the real `neutral` one. Something clears it after the write;
  not yet traced. The test "should update palette on-tone when tone changes" in
  `src/core/compliance/AAComplianceWatcher.test.ts` stays `it.skip` until this is fixed, and
  should pass unchanged once it is. Likely related to the AA re-check item above.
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
- **Hyphenated variable names never match the real underscore names.** Fixed on
  `fix/var-names` for `ElementsModalDemo.tsx`, the only live copy, through `opacityTokenKey` in
  `cssVarBuilder.ts`. The other copies are in files that never run; see "Files nothing
  imports".
- **`DimensionTokenSelector` never offers font-size or border-radius tokens.** It reads
  `tokens.font.size` and `brand.dimensions.border-radius`, but the groups are `sizes` and
  `border-radii`, so those lists are always empty and the control falls back to pixels.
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
- **`SegmentedControl.componentNameForCssVars` is ignored.** The component toolbar, the shell and
  `SegmentedControlItemPreview` pass it so the control reads another component's CSS variables,
  but the local adapter discards it and the Mantine contract drops it. Those callers get
  SegmentedControl's own variables.
- **Elevation Reset after an edit does nothing.** In the Elevations panel, changing a slider and
  then pressing the panel's Reset leaves the value as it was. Reset works after a reload. Same on
  `main`.
- **Local adapter only:**
  - The local `Dropdown` dispatcher never passes `disabled`, `editIcon`, `onEditIconClick` or
    `editIconTitle` to its component; only its unreachable fallback branch used them. The text
    style toolbar, `TypeStylePanel` and `PropControlContent` pass them.
  - `TextField.editIconGap` is ignored the same way; `LabelPreview` passes it.
  - `SwitchGroup` and `SwitchItem` are not registered for the local adapter, so their pages show
    "Component not implemented".

## Decisions needed

- **Custom variants on other axes.** Custom variants can still be created on about 45 axes. Some
  look as wrong as size did: form-field `states`, `layout`, `selection-states`, SegmentedControl
  `fill-width` (true/false), and Avatar `style`, which holds the content type. Lock an axis by
  setting `"fixedOptions": true` in its `*.toolbar.json`.
- **`fallback` parameters on the CSS readers.** `readCssVar`, `readCssVarNumber` and
  `readCssVarResolved` in `src/core/css/readCssVar.ts` return a caller-supplied default when a
  variable is missing (`readCssVarNumber` defaults to `0`). Some callers rely on that for
  variables that are legitimately unset; others may be hiding a missing variable. Decide whether
  a missing variable should throw, then check each caller.

## Cleanup (low risk)

- **Type choices nobody can set.** `writeChoices` in `src/modules/type/typeChoices.ts` has had
  no caller since `TypeControls` and `TypeSample` were deleted in #533; it was the only writer of
  `recursica_type_token_choices`. `varsStore.ts` (`readTypeChoices`) and `LayerModule.tsx`
  (`readChoices`) still read and apply choices saved by older versions, and only a reset clears
  them. Both readers also drop malformed entries instead of failing. Kept as is for now
  (decided during the cleanup).
- **Props accepted but ignored:** no caller passes these. The local `FileInput` ignores
  `readOnly`, `defaultValue` and `disableTopBottomMargin` (shared props the Mantine wrapper does
  use), and the local `FileUpload` ignores `disableTopBottomMargin` and `mantine`.
- **`setKit` is a no-op.** `UiKitProvider` defines it as `() => {}`; with the shell's kit props
  gone, only the `Accordion` and `Button` integration test helpers call it.
- **Tests:**
  - Test files are type-checked through `tsconfig.test.json`, part of `npx tsc -b`.
  - The Card, Link and Breadcrumb toolbar suites run again, under the local adapter: they assert
    its own `--card-*`, `--link-*` and `--breadcrumb-*` variables. Breadcrumb's tests for
    properties the UI kit dropped (colours, icon-label gap, icon) were deleted. Panel's tests now
    assert the value that reaches the component instead of "is set".
  - Still `describe.skip`: `Button.cssVars`, `Button.toolbar`, `Loader.toolbar`,
    `SegmentedControl.toolbar`, `TransferList.toolbar` and `Tree`. Each needs the same treatment:
    run it under the right adapter and drop assertions for properties that no longer exist.
  - Breadcrumb's "updates CSS variables when layer changes" asserts nothing, and the UI kit's
    Breadcrumb no longer has per-layer properties. Its "multiple updates" test still writes the
    removed colour and icon-label-gap variables and reads them back.
  - The "match UI kit" checks in the Accordion, AccordionItem, Breadcrumb and TransferList config
    tests (`src/modules/toolbar/configs/__tests__/`) only ever compare group names, never property
    paths, so they warn and assert nothing. A real check needs a mapping from toolbar paths to UI
    kit paths; a prototype found many mismatches across 673 leaves.
- **Behaviour to watch:**
  - Components that read one variable through `useCssVar` re-render only when its value changes.
    The 58 files that call `useCssVarsRevision` re-render on every CSS variable change. Nothing
    is measurably slow; if the app starts to feel slow, `ColorTokens.colorScaleUsageMap` is the
    first suspect.
  - The layer elevation slider follows the theme JSON, not its CSS variable:
    `recomputeAndApplyAll` removes `--recursica_brand_modes_<mode>_layers_layer-<n>_properties_elevation`
    after every commit, so the variable reads back empty.
- **Dependencies:**
  - `npm audit` still reports advisories that need major upgrades: React Router 7 (open
    redirects through `<Link>` and `useNavigate` with untrusted paths, a `matchPath` ReDoS, and
    two SSR-only issues that don't apply), happy-dom 21 (test-only), and `css-what` under
    vanilla-extract, whose only suggested fix is a downgrade.
