# Issue #515: Hover card / Popover CTAs

[borderux/recursica-forge#515](https://github.com/borderux/recursica-forge/issues/515): on
`/components/hover-card`, hovering "Hover me (HoverCard)" shows nothing, and the popover that
"Open Popover" shows has no drop shadow, unlike the static previews above it.

## Diagnosis

Both problems are in Forge, not in `@recursica/adapter-mantine-v8`.

### 1. "Hover me" does nothing: Forge's Button wrapper drops the hover handlers

The real adapter's `HoverCard.Target` opens the card by adding `onMouseEnter` / `onMouseLeave`
(and focus handlers) to its child through `cloneElement`. The child here is Forge's `Button`.
Forge's Mantine wrapper, `src/components/adapters/mantine/Button/Button.tsx`, passes only the props
it names (`variant`, `size`, `disabled`, `onClick`, `type`, `icon`, `title`, `mantine`) and the
ref. The hover handlers are dropped before they reach the real Button.

- Checked on localhost: the rendered "Hover me (HoverCard)" button has **no** React event
  handlers; "Open Popover" has only `onClick`.
- The upstream Button passes everything else through (`...rest` → `filterStylingProps`, which
  blocks only styling keys), so it would accept the handlers.
- "Open Popover" works because Forge controls it with `isOpen` + `onClick`, which the wrapper
  does pass.

### 2. Popover has no shadow: Forge's runtime CSS writes elevation names, not shadows

The real adapter's popover and hover card set
`box-shadow: var(--recursica_ui-kit_components_hover-card-popover_properties_elevation)`.

- In the exported token CSS, that variable resolves through
  `--recursica_brand_modes_light_elevations_elevation-1` to a full shadow
  (`x y blur spread color`).
- In Forge's runtime CSS it is the bare string `elevation-1`.
  `src/core/resolvers/uikit.ts` (the `type === 'elevation'` branch, around line 235) deliberately
  reduces `{brand.elevations.elevation-1}` to the name. Forge also defines only the per-part
  brand variables (`..._elevation-1_x-axis`, `_y-axis`, `_blur`, `_spread`, `_shadow-color`), with
  no combined shadow variable.
- `elevation-1` isn't a valid `box-shadow`, so the browser draws none. Checked on localhost: the
  open popover has `box-shadow: none`.
- The static "Without beak" / "With beak" previews look right only because
  `HoverCardPopoverPreview.tsx` reads the name and builds its own `drop-shadow` filter.

This isn't limited to this page. Every component elevation variable at runtime is a bare name,
for example menu `elevation-1`, modal and panel `elevation-3`, toast and tooltip `elevation-4`. So
any real-adapter component that draws its shadow from its elevation variable shows no shadow in
Forge. This most likely started with the switch to the real adapter in #505.

## Steps to fix

### Hover card

1. In `src/components/adapters/mantine/Button/Button.tsx`, collect the remaining props
   (`...rest`) and spread them onto the real `Button`, before the named props so those still
   win. That passes through the event handlers and `aria-*` / `data-*` attributes that
   `HoverCard.Target`, `Popover.Target` and `Tooltip` add.
2. Check other Forge wrappers that are used as a hover or popover target (for example `Chip`,
   `Badge`, `Link`, `Avatar`) for the same pattern, and fix any that drop extra props.
3. Verify: hovering "Hover me (HoverCard)" opens the card, and moving away closes it.

### Elevation shadows (Forge runtime CSS)

4. Where Forge writes the brand elevation part variables (`src/core/store/varsStore.ts`, near the
   `elevations_elevation-${i}` scope, around line 2905), also write a combined shadow variable per
   level and mode, matching the export:
   `--recursica_brand_modes_{mode}_elevations_elevation-{N}: var(..._x-axis) var(..._y-axis) var(..._blur) var(..._spread) var(..._shadow-color)`.
   Also write the theme-scoped `--recursica_brand_elevations_elevation-{N}` that points at it.
5. In `src/core/resolvers/uikit.ts`, make the elevation branch write a reference to that
   variable (`var(--recursica_brand_elevations_elevation-{N})`) instead of the bare name. Keep
   `none` for null values.
6. Audit Forge code that reads elevation variables and expects the bare name. About 36 files
   match, mostly the local adapters, `FloatingPalette.tsx`, `CardPreview.tsx` and
   `HoverCardPopoverPreview.tsx`.
   - `parseElevationValue` in `src/components/utils/brandCssVars.ts` already accepts the
     `var(--…elevations_elevation-N)` form.
   - Look for exact checks such as `=== 'elevation-0'` or `/^elevation-\d+$/` that would no
     longer match.
7. Make sure the elevation control in the toolbar writes the same reference form when someone
   changes a component's elevation, so a live edit doesn't put a bare name back.
8. Confirm the export pipeline (`src/core/export/`) is unchanged. It has its own transform, so
   the exported CSS shouldn't change.
9. Verify:
   - The open popover and the hover card show the same shadow as the static previews.
   - Changing **Elevation** in the toolbar updates them live.
   - Spot-check shadows on Menu, Modal, Toast and Tooltip.
   - Run `npx tsc -b`, `npx vitest run` and `npm run build`, and add a changeset.

## What was done

All nine steps are done on this branch. These notes cover where the work differed from the plan
above, and what was checked.

- **Button** (`src/components/adapters/mantine/Button/Button.tsx`): the remaining props are spread
  onto the real `Button`. The fix also makes the header tooltips work ("Reset all changes",
  "Import theme" and the others), since they wrap the same `Button`.
- **Other wrappers (step 2):** no other Forge wrapper is used as a hover, popover or tooltip
  target. `BaseColorsGrid` wraps a plain `div`. The other wrappers were left alone.
- **Shadow variables (step 4):** `varsStore.ts` writes
  `--recursica_brand_modes_{mode}_elevations_elevation-{N}` from the five part variables, using
  `elevationShadow()` in `cssVarBuilder.ts`. The theme-scoped
  `--recursica_brand_elevations_elevation-{N}` needed no new code: `scopedCssEngine` creates it
  automatically.
- **Resolver (step 5):** `uikit.ts` writes `var(--recursica_brand_modes_{mode}_elevations_elevation-{N})`,
  the mode-specific name, because each mode's component variable is built separately. A bare
  `elevation-N` value gets the same treatment. `null` stays `none`. The new test
  `uikit.elevation.test.ts` covers all of this.
- **Readers (step 6):** no code needed changing. Every reader finds the level with
  `/elevations?[._](elevation-\d+)/`, and every variable name is built from a number. The
  `=== 'elevation-0'` checks are in the local adapters, which read their own values.
- **Toolbar (step 7):** `PropControlContent`, `ElevationToolbar` and `ElevationControl` used to
  write a raw `{brand.modes.<mode>.elevations.elevation-N}` string into the CSS variable, which is
  not a valid `box-shadow`. They now write `var(--recursica_brand_elevations_elevation-N)` using
  `genericElevationShadow()`. That value follows the active theme. `cssVarToRef` saves it in the
  UI kit JSON as `{brand.elevations.elevation-N}`, the same form the shipped
  `recursica_ui-kit.json` uses.
- **Export (step 8):** nothing in `src/core/export/` changed, and the export tests pass.

**Verified on localhost:**

- "Hover me" opens the hover card.
- The popover and hover card shadows match the static previews (elevation 1, `0 2px 4px`).
- Moving the toolbar Elevation slider updates the live popover (elevation 4, `0 12px 24px`).
- Dark mode uses the dark brand shadow.
- Menu, Modal, Panel, Toast and Tooltip elevations all resolve to real shadows.

**Not part of this issue:** clicking the toolbar's **Reset** on this page makes the static
previews lose their card styling until the page is reloaded. The same happens on `main`.
