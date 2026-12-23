/**
 * Mantine FileInput Adapter
 *
 * Forge's FileInput models its value the way a native `<input type="file">` would — a plain
 * `File | File[] | null`, set via `value`/`defaultValue` and reported via `onChange(files)`.
 * The real adapter's FileInput has no such prop at all: it is a CONTROLLED LIST
 * (`files: RecursicaFileUploadItem[]`, i.e. `{file, id?}[]`) that reports changes through
 * `onFilesAdded(files: File[])` / `onFileRemove(id: string)` and never mutates `files`
 * itself — the caller (this wrapper) owns merging those reports back into what it renders.
 * This file is the one place that bridges the two models.
 *
 * Also fixed here, not just renamed (verified against RecursicaFileInputProps in
 * node_modules/@recursica/adapter-mantine-v8/dist/index.d.ts):
 *   - `leadingIcon` -> the real prop is a plain `icon` slot, NOT `leftSection`/`rightSection`
 *     — those don't exist on this component at all. FIELD_CONTRACT's generic leading/
 *     trailing-icon renames (built for TextField-shaped fields) are wrong here, which is why
 *     this component no longer goes through that central table (see adapterPropContract.ts).
 *   - `trailingIcon` -> `clearIcon` (2026-08, corrected — previously dropped on the claim "no
 *     second icon slot exists"; that was true of raw Mantine's `leftSection`/`rightSection`
 *     pair the upstream ask #6 was about, but missed that the real 0.47.0 component grew its
 *     own bespoke `clearIcon` prop for exactly this purpose — its own doc comment: "giving
 *     Forge's `leading-icon`/`trailing-icon` token pair a matching pair of override props."
 *     Rendered on the trailing clear-all button once a file is selected, defaulting to the
 *     adapter's own X icon when not overridden.
 *   - `state` — unlike DatePicker (whose Recursica-specific additions are a genuinely empty
 *     interface), this component's real props DO include a real `disabled?: boolean`, so
 *     `state === 'disabled'` is wired to it for real rather than dropped.
 *   - `name` — dropped: the real props extend `HTMLAttributes<HTMLDivElement>`, which has no
 *     `name` attribute at all.
 *   - `verticalPadding` / `iconSize` — dropped: no real sizing hook of either kind.
 */

import React, { useState } from 'react'
import {
  FileInput as MantineFileInput,
  type RecursicaFileUploadItem,
} from '@recursica/adapter-mantine-v8'
import { fileIdentity, type FileInputAdapterProps } from '../../common/FileInput'
import type { AssertWired } from '../../common/wiringCheck'

function toItems(value: File | File[] | null | undefined): RecursicaFileUploadItem[] {
  if (!value) return []
  return (Array.isArray(value) ? value : [value]).map((file) => ({ file, id: fileIdentity(file) }))
}

function toValue(items: RecursicaFileUploadItem[], multiple: boolean): File | File[] | null {
  if (multiple) return items.map((item) => item.file)
  return items[items.length - 1]?.file ?? null
}

export default React.forwardRef<HTMLDivElement, FileInputAdapterProps>(function FileInput(
  {
    value,
    defaultValue,
    onChange,
    placeholder,
    label,
    helpText,
    errorText,
    leadingIcon,
    trailingIcon,
    state,
    layout,
    required,
    optional,
    labelAlign,
    labelSize,
    id,
    name: _name,
    readOnly,
    multiple = false,
    accept,
    verticalPadding: _verticalPadding,
    iconSize: _iconSize,
    labelId: _labelId,
    helpId: _helpId,
    errorId: _errorId,
    mantine,
  },
  ref,
) {
  // Uncontrolled fallback — only used while the caller never supplies `value`. Once `value`
  // is provided it drives everything; this wrapper never mutates it.
  const [internalItems, setInternalItems] = useState<RecursicaFileUploadItem[]>(() =>
    toItems(defaultValue),
  )
  const controlled = value !== undefined
  const items = controlled ? toItems(value) : internalItems

  const commit = (next: RecursicaFileUploadItem[]) => {
    if (!controlled) setInternalItems(next)
    onChange?.(toValue(next, multiple))
  }

  return (
    <MantineFileInput
      files={items}
      onFilesAdded={(added) => {
        const addedItems = added.map((file) => ({ file, id: fileIdentity(file) }))
        if (!multiple) {
          commit(addedItems.slice(-1))
          return
        }
        // A file already in the list is not added again.
        const known = new Set(items.map((item) => item.id))
        const newItems = addedItems.filter((item) => {
          if (known.has(item.id)) return false
          known.add(item.id)
          return true
        })
        if (newItems.length > 0) commit([...items, ...newItems])
      }}
      onFileRemove={(removedId) => {
        commit(items.filter((item) => item.id !== removedId))
      }}
      placeholder={placeholder}
      label={label}
      assistiveText={helpText}
      error={errorText}
      icon={leadingIcon}
      clearIcon={trailingIcon}
      formLayout={layout === 'side-by-side' ? 'side-by-side' : 'stacked'}
      required={required}
      labelOptionalText={optional}
      labelAlignment={labelAlign}
      labelSize={labelSize}
      id={id}
      readOnly={readOnly}
      multiple={multiple}
      accept={accept}
      disabled={state === 'disabled'}
      {...mantine}
      ref={ref}
    />
  )
})

// `value`/`defaultValue`/`onChange` are excluded: adapted above into the real controlled-list
// model (`files`/`onFilesAdded`/`onFileRemove`), which has no shape in common with Forge's
// single-value model, so checking it here would be a false positive. `state` is excluded:
// translated into the literal `disabled` attribute above. `layout` is excluded: Forge types
// it as an open `string` for custom variant names, wider than the real `formLayout` union —
// the ternary above is the real translation. `name`/`verticalPadding`/`iconSize` are excluded:
// confirmed above to have no real destination at all. `labelId`/`helpId`/`errorId` are
// excluded: the real component wires its own aria relationships, same as every other field
// component.
type _Wiring = AssertWired<
  FileInputAdapterProps,
  typeof MantineFileInput,
  | 'layer'
  | 'disableTopBottomMargin'
  | 'mantine'
  | 'className'
  | 'style'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'state'
  | 'layout'
  | 'name'
  | 'verticalPadding'
  | 'iconSize'
  | 'labelId'
  | 'helpId'
  | 'errorId',
  {
    helpText: 'assistiveText'
    errorText: 'error'
    leadingIcon: 'icon'
    trailingIcon: 'clearIcon'
    optional: 'labelOptionalText'
    labelAlign: 'labelAlignment'
  }
>
void (true satisfies _Wiring)
