# Issue #512: Tabs › Item content alignment shows no change

[borderux/recursica-forge#512](https://github.com/borderux/recursica-forge/issues/512): on
`/components/tabs-item`, choosing left, center or right under **Dimensions › Content alignment**
changes nothing in the preview, in horizontal or vertical orientation.

## Diagnosis

Both the adapter and Forge contribute. Forge's wiring is correct: the control updates the
token in real time.

### 1. Adapter: labels are always centered (the main cause)

Same root cause as [#509](https://github.com/borderux/recursica-forge/issues/509).
`@recursica/adapter-mantine-v8` (1.8.1 in Forge) applies the token as `justify-content` on each
tab. But `@mantine/core` gives the tab label `flex: 1; text-align: center`, so the label fills
the tab and centers its own text. `justify-content` has no free space to act on, and every
option looks centered.

Fixed in [borderux/recursica-adapter-mantine-v8#89](https://github.com/borderux/recursica-adapter-mantine-v8/pull/89)
(`.root .tabLabel { flex: 0 1 auto; }`), not yet released.

### 2. Forge: the preview gives the tabs no room to align in

Content alignment only shows when a tab is wider than its content. `TabsItemPreview.tsx` renders
three tab groups (plain, icon, badge) that are all sized to their content:

- **Horizontal:** each tab is exactly as wide as its content plus padding. Measured with the
  #89 fix applied: inner width 72 / 83 / 104 / 115 / 113 / 116px, equal to the content width
  every time. Left, center and right look identical.
- **Vertical:** tabs stretch to the widest label in their group, so only the shorter label
  moves, by 3–11px. Easy to miss.

With the default Min width (60px) the setting can't make a visible difference.

### What was checked (localhost, adapter patched with #89)

| Orientation                          | Setting        | Token / `justify-content` | Label text offset in tab        |
| ------------------------------------ | -------------- | ------------------------- | ------------------------------- |
| Horizontal                           | center → right | updates to `right` live   | 0 → 0 (no room)                 |
| Vertical                             | left → right   | updates to `right` live   | "Active tab": 0 → 10px          |
| Horizontal, tab forced to 200px wide | right          | `right`                   | "Active tab": 94px, flush right |

Without the #89 fix, the label stays centered in every row above (see #509's measurements).

## Steps to fix

1. **Adapter (blocks the rest).** Merge borderux/recursica-adapter-mantine-v8#89, then merge
   the "Version Packages" PR so the fix is published to npm (likely 1.9.1).
2. **Forge: update the adapter.** On this branch, bump `@recursica/adapter-mantine-v8` in
   `package.json` and `package-lock.json` to the new version. The bump also brings in 1.9.0's
   Text/Heading changes, so check Forge pages afterwards. This also closes #509.
3. **Forge: give the preview a row with room to align.** Done on this branch.
   `src/modules/components/TabsItemPreview.tsx` adds a fourth, full-width group: each tab grows
   (`flex: 1`) in horizontal orientation, and the list spans the preview in vertical
   orientation. Each tab is then as wide as **Max width** allows. No hard-coded sizes.
4. **Forge: tell users when the setting has no effect.** Not done. The toolbar config
   (`TabsItem.toolbar.json`) has no hint or description field, so this needs a small toolbar
   feature first. Optional now that the preview shows alignment.
5. **Verify.** Done on this branch, with the #89 adapter fix applied locally to
   `node_modules`. In the full-width row, each 200px tab's label text measured (gap left / gap
   right):

   | Orientation               | Left   | Center  | Right  |
   | ------------------------- | ------ | ------- | ------ |
   | Horizontal ("Active tab") | 0 / 96 | 48 / 48 | 96 / 0 |
   | Vertical ("Active tab")   | 0 / 94 | 47 / 47 | 94 / 0 |

   `npx tsc -b`, `npx vitest run` (645 passed, 6 skipped) and `npm run build` pass. Without the
   adapter fix (step 1) the new row still shows every option centered, so this branch shouldn't
   ship before the adapter bump in step 2.

## Related observation (not part of this fix)

`TabsPreview.tsx` and `MantineShell.tsx` also pass the tab item's `tab-content-alignment` to
`Tabs` as `tabContentAlignment`. The Mantine adapter turns that into `justify` on `Tabs.List`,
which moves the whole group of tabs as well as the content inside each tab. Worth confirming
that's intended.
