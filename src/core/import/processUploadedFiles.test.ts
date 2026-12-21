/**
 * Upload handling: which uploaded file becomes which import document.
 *
 * Every export ships recursica_manifest.json, which repeats `brand` and `ui-kit` paths from the
 * other files. Read by content alone it looks like a brand file, and whichever of the two was read
 * last won — so importing a whole export folder could replace the real brand with the manifest.
 */

import { describe, it, expect, vi } from 'vitest'
import JSZip from 'jszip'
import { processUploadedFilesAsync } from './useJsonImport'

vi.mock('../store/varsStore', () => ({ getVarsStore: vi.fn() }))

const brand = { brand: { modes: { light: {}, dark: {} } } }
const uikit = { 'ui-kit': { globals: {}, components: {} } }
const manifest = {
  'ui-kit': { components: {} },
  brand: { 'layout-grids': {} },
  $extensions: { 'recursica.metadata': { version: '0.0.0' } },
}

const jsonFile = (name: string, json: object) =>
  new File([JSON.stringify(json)], name, { type: 'application/json' })

const fileList = (...files: File[]): FileList => {
  const transfer = new DataTransfer()
  files.forEach((file) => transfer.items.add(file))
  return transfer.files
}

describe('processUploadedFilesAsync', () => {
  it('ignores the manifest when it is uploaded alongside the brand and ui-kit files', async () => {
    const result = await processUploadedFilesAsync(
      fileList(
        jsonFile('recursica_brand.json', brand),
        jsonFile('recursica_ui-kit.json', uikit),
        jsonFile('recursica_manifest.json', manifest),
      ),
    )

    expect(result.brand).toEqual(brand)
    expect(result.uikit).toEqual(uikit)
  })

  it('ignores the manifest inside an export zip', async () => {
    const zip = new JSZip()
    zip.file('recursica-export/recursica_brand.json', JSON.stringify(brand))
    zip.file('recursica-export/recursica_manifest.json', JSON.stringify(manifest))
    const archive = new File([await zip.generateAsync({ type: 'blob' })], 'recursica-export.zip', {
      type: 'application/zip',
    })

    const result = await processUploadedFilesAsync(fileList(archive))

    expect(result.brand).toEqual(brand)
    expect(result.uikit).toBeUndefined()
  })

  it('rejects naming a file that is not valid JSON', async () => {
    const broken = new File(['{ not json'], 'recursica_brand.json', { type: 'application/json' })
    await expect(processUploadedFilesAsync(fileList(broken))).rejects.toThrow(
      'recursica_brand.json is not valid JSON',
    )
  })

  it('rejects naming a JSON file that is not a Recursica file', async () => {
    await expect(
      processUploadedFilesAsync(fileList(jsonFile('package.json', { name: 'x' }))),
    ).rejects.toThrow('package.json is not a Recursica tokens, brand or ui-kit file')
  })
})
