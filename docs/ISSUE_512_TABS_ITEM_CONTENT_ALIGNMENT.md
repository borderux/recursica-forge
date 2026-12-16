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

| Orientation | Setting | Token / `justify-content` | Label text offset in tab |
| --- | --- | --- | --- |
| Horizontal | center → right | updates to `right` live | 0 → 0 (no room) |
| Vertical | left → right | updates to `right` live | "Active tab": 0 → 10px |
| Horizontal, tab forced to 200px wide | right | `right` | "Active tab": 94px, flush right |

Without the #89 fix, the label stays centered in every row above (see #509's measurements).

## Steps to fix

1. **Adapter (blocks the rest).** Merge borderux/recursica-adapter-mantine-v8#89, then merge
   the "Version Packages" PR so the fix is published to npm (likely 1.9.1).
2. **Forge: update the adapter.** On this branch, bump `@recursica/adapter-mantine-v8` in
   `package.json` and `package-lock.json` to the new version. The bump also brings in 1.9.0's
   Text/Heading changes, so check Forge pages afterwards. This also closes #509.
3. **Forge: give the preview a row with room to align.** In
   `src/modules/components/TabsItemPreview.tsx`, add a fourth group whose tabs are wider than
   their content. Use a token-driven width, not a hard-coded px value:
   - Horizontal: give the group's tabs equal, wider widths (for example `flex: 1` on each
     `Tabs.Tab` inside a full-width list, through the existing `style` prop), so all three
     options are visibly different.
   - Vertical: give the list a fixed width from a brand dimension token, so each tab is wider
     than its label.
   - Label the group (for example "Fixed width") so it's clear this row demonstrates alignment.
4. **Forge: tell users when the setting has no effect.** Add a short hint under **Content
   alignment** in the Tabs item toolbar: it applies when a tab is wider than its content, such as
   when **Min width** is larger than the label.
5. **Verify.** On `/components/tabs-item`, switch left / center / right in both orientations and
   confirm the new row moves each time. Then run `npx tsc -b`, `npx vitest run` and
   `npm run build`, and add a changeset.

## Related observation (not part of this fix)

`TabsPreview.tsx` and `MantineShell.tsx` also pass the tab item's `tab-content-alignment` to
`Tabs` as `tabContentAlignment`. The Mantine adapter turns that into `justify` on `Tabs.List`,
which moves the whole group of tabs as well as the content inside each tab. Worth confirming
that's intended.
