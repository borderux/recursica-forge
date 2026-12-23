/**
 * FileUpload Component Adapter
 *
 * Unified FileUpload component that manages a list of uploaded files.
 * Based on ReadOnlyField for the container look, but includes upload actions.
 */

import { Suspense, useId } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type FileUploadItem = {
  id: string
  name: string
  size?: number
  type?: string
  status?: 'success' | 'error' | 'uploading'
}

export type FileUploadProps = {
  files?: FileUploadItem[]
  onUpload?: (files: File[]) => void
  onRemove?: (fileId: string) => void
  label?: string
  helpText?: string
  errorText?: string
  layout?: string // accepts custom layout variant names
  state?: string // accepts custom state variant names
  layer?: ComponentLayer
  multiple?: boolean
  accept?: string
  required?: boolean
  optional?: boolean
  labelAlign?: 'left' | 'right'
  labelSize?: 'default' | 'small'
  id?: string
  className?: string
  style?: React.CSSProperties
  disableTopBottomMargin?: boolean
} & LibrarySpecificProps

export function FileUpload({
  files = [],
  onUpload,
  onRemove,
  label,
  helpText,
  errorText,
  layout = 'stacked',
  state = 'default',
  layer = 'layer-0',
  multiple = true,
  accept,
  required = false,
  optional = false,
  labelAlign = 'left',
  labelSize = 'default',
  id,
  className,
  style,
  disableTopBottomMargin = false,
  mantine,
}: FileUploadProps) {
  const Component = useComponent('FileUpload')

  // Generate unique ID if not provided
  const generatedId = useId()
  const fieldId = id || `file-upload-${generatedId}`
  const labelId = `${fieldId}-label`
  const helpId = helpText ? `${fieldId}-help` : undefined
  const errorId = errorText ? `${fieldId}-error` : undefined

  // Get top-bottom-margin from layout variant
  const topBottomMarginVar = buildComponentCssVarPath(
    'FileUpload',
    'variants',
    'layouts',
    layout,
    'properties',
    'top-bottom-margin',
  )

  // Render library-specific component
  return (
    <div
      style={{
        marginTop: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
        marginBottom: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
      }}
    >
      <Suspense fallback={<span />}>
        <Component
          files={files}
          onUpload={onUpload}
          onRemove={onRemove}
          label={label}
          helpText={helpText}
          errorText={errorText}
          layout={layout}
          state={state}
          layer={layer}
          multiple={multiple}
          accept={accept}
          required={required}
          optional={optional}
          labelAlign={labelAlign}
          labelSize={labelSize}
          id={fieldId}
          labelId={labelId}
          helpId={helpId}
          errorId={errorId}
          className={className}
          style={style}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
