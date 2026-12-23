# Infrastructure branch: status and follow-ups

The `infrastructure` branch upgraded the tooling and cleared every lint error and warning. It was
meant as a refactor: the product should behave as it did on `main`. This document records what
the branch did, how it was checked, and the bugs and loose ends found along the way, so they can
be fixed later in their own branches.

The branch merged as #524. The follow-ups were then fixed in groups, each in its own pull request:
visible bugs (#528), core logic (#529), variable names (#530), coding rules (#532), deprecated
APIs (#533), decisions and dead code (#537) and cleanup (#540). Lint reports no errors or
warnings. What remains is below.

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

- **Toolbar code reads the bundled ui-kit instead of the live one.** The toolbar lists props from
  the store's ui-kit, which an import replaces, but these read `recursica_ui-kit.json` as
  bundled: `getComponentDefaultValues` in `src/modules/toolbar/utils/componentToolbarUtils.ts`,
  the `uikitRoot` lookup in `PropControlContent.tsx` (~1284), `ComponentsSidebar.tsx` and
  `src/modules/preview/componentCssVars.ts`. With an imported ui-kit that differs from the
  bundled one they give the bundled answer. The dimension classifier had the same problem and
  was fixed on `fix/wrong-data`.
- **Toolbar props that name nothing in the UI kit.** 33 of the 673 props in the 52
  `*.toolbar.json` files name a property that isn't under their component in
  `recursica_ui-kit.json` (by name, anywhere under the component). Some may be read from another
  component on purpose (the item toolbars); confirm each before changing it:
  - `CheckboxItem` and `RadioButtonItem` (7 each): `size`, `border-radius`, `border-size`,
    `icon-size`, and the `background-color`, `border-color` and `icon-color` colours.
  - `SwitchItem` (12): the `thumb-*` and `track-*` dimensions, elevations and colours, and
    `icon-color`.
  - `Stepper` (3): `completed-`, `current-` and `upcoming-indicator-background`.
  - `Card` (2): `header-background`, `footer-background`. `Label`: `asterisk`. `Slider`:
    `input-background`.

  The four config tests that check this (Accordion, AccordionItem, Breadcrumb, TransferList)
  use `propsMissingFromUiKit` in `src/modules/toolbar/configs/__tests__/toolbarConfigShape.ts`;
  adding the same assertion to a config test for each of the others fails until it is resolved.

- **Local adapter only** (the default Mantine adapter is correct in both cases; left as is):
  - `SwitchGroup` and `SwitchItem` are not registered for the local adapter, so their pages show
    "Component not implemented".
  - Slider ignores its `input-padding-right` token. The local `TextField` and `NumberInput` apply
    one horizontal padding inline to both sides, so the Slider can only pass the left value.
  - Loader reads `Loader.properties.track-color`, which the UI kit doesn't have, so it is always
    empty. It also falls back to its own `FALLBACK_SIZES` and `FALLBACK_STROKE` when a size
    token is missing.
  - TransferList writes every token as `var(<token>, <hard-coded value>)` (12px, 8px, 200px,
    `transparent`…), and `TransferList.css` repeats those fallbacks, so a missing token shows a
    plausible default instead of failing.
  - `Breadcrumb.css` reads `--breadcrumb-interactive-color`, `--breadcrumb-read-only-color`, the
    `--breadcrumb-font-*` set, `--breadcrumb-icon-label-gap`, `--breadcrumb-separator-color` and
    `--breadcrumb-icon-size`. Nothing sets them (the component sets only padding and item gap,
    and the UI kit's Breadcrumb has only those two), so those rules fall back to their defaults
    or to nothing.

## Decisions needed

- **Custom variants on other axes.** Custom variants can still be created on about 45 axes. Some
  look as wrong as size did: form-field `states`, `layout`, `selection-states`, SegmentedControl
  `fill-width` (true/false), and Avatar `style`, which holds the content type. Lock an axis by
  setting `"fixedOptions": true` in its `*.toolbar.json`.
- **Export validation filters schema errors.** `validateBrandJson`, `validateTokensJson` and
  `validateUIKitJson` in `src/core/utils/validateJsonSchemas.ts` drop whole classes of schema
  error (`filterCriticalErrors`: every `additionalProperties` error, `$type` enum errors,
  anything under typography or grids…) before deciding an export is valid. The shipped files now
  validate against the schemas with no errors, and the tests check that without a filter. Decide
  whether exports should be held to the same standard; removing the filter can make an export
  of a user-edited file fail where it passes today.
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
- **Props the local adapter ignores:** no caller passes these. The local `FileInput` ignores
  `readOnly` and `defaultValue`, and the local `FileUpload` ignores `mantine`; the dispatchers
  pass them on and the Mantine wrapper uses them. Left as is (decided in the dead-code group).
- **Tests:**
  - Test files are type-checked through `tsconfig.test.json`, part of `npx tsc -b`.
  - The Card, Link and Breadcrumb toolbar suites run again, under the local adapter: they assert
    its own `--card-*`, `--link-*` and `--breadcrumb-*` variables. Breadcrumb's tests for
    properties the UI kit dropped (colours, icon-label gap, icon) were deleted. Panel's tests now
    assert the value that reaches the component instead of "is set".
  - The Button, SegmentedControl, Loader, TransferList, Tree and Breadcrumb suites and the config
    "match UI kit" checks were repaired on `fix/tests`. Each case now changes a token and checks
    the computed style of the element it styles, after first checking that the style doesn't
    already have the test value. Button and SegmentedControl run against the real adapter
    through `renderWithForge`; the others run under the local adapter.
  - Ten single tests are still `it.skip`, with no reason given: four in
    `src/core/export/exportValidation.test.ts` plus its comprehensive test, "renders with
    children" and "handles onClick events" in `Button.test.tsx`, Accordion's "multiple
    simultaneous updates", AssistiveElement's icon-text gap, and Card's `layer-1` border colour.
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
