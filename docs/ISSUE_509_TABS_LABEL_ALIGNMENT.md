# Issue #509: Tokens sidebar tab labels are centered

[borderux/recursica-forge#509](https://github.com/borderux/recursica-forge/issues/509): the
vertical tab labels in the Tokens sidebar (Color, Font, Opacity & Size) are centered, while the
Brand and Components sidebars look left-aligned.

## Diagnosis

The bug is in the adapter, not a missing prop in Forge.

- Forge is configured correctly. `recursica_ui-kit.json` sets the vertical
  `tab-content-alignment` token to `left`, and the running app resolves it to `left` on each tab.
- `@recursica/adapter-mantine-v8` (1.8.1 in Forge) applies that token as `justify-content` on
  each tab. But `@mantine/core` gives the tab label `flex: 1; text-align: center`, so the label
  fills the tab and centers its own text. `justify-content` has no free space to act on.
- Forge's `tabContentAlignment` prop doesn't help. The Mantine adapter turns it into `justify` on
  `Tabs.List`, which in a vertical list only arranges the tabs top to bottom.
- Brand and Components look correct by accident. `ThemeSidebar.tsx` wraps each label in a
  `display: flex` span (for the compliance badge), and a flex child ignores `text-align`. The
  Tokens sidebar (`Sidebar.tsx`) passes plain text, which shows the bug.

Measured in the running app: the Tokens labels start 58 / 61 / 25px in from where they should.
With the adapter fix applied, all three are at 0px.

## Fix

The fix belongs in the adapter:
[borderux/recursica-adapter-mantine-v8#89](https://github.com/borderux/recursica-adapter-mantine-v8/pull/89)
adds `.root .tabLabel { flex: 0 1 auto; }`, so the label is only as wide as its text and the
token decides where it sits. Center and right keep working. Patching `Sidebar.tsx` with a flex
span like `ThemeSidebar.tsx` would only hide the bug, which the coding standards rule out.

## Steps to finish in Forge

1. Merge borderux/recursica-adapter-mantine-v8#89, then merge the adapter's "Version Packages"
   PR so the fix is published to npm (likely 1.9.1).
2. On this branch, bump `@recursica/adapter-mantine-v8` in `package.json` and
   `package-lock.json` to that version, and add a changeset.
3. The bump also brings in 1.9.0's Text/Heading changes (Forge is on 1.8.1), so check Forge pages
   for text layout changes.
4. Verify: on `/tokens`, the sidebar labels are left-aligned like Brand and Components. Then run
   `npx tsc -b`, `npx vitest run` and `npm run build`.

The same adapter bump is needed for #512 (Tabs item content alignment).
