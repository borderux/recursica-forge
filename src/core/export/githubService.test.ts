import { afterEach, describe, expect, it, vi } from 'vitest'
import { getFileContent } from './githubService'

afterEach(() => vi.unstubAllGlobals())

const respond = (status: number, body: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status }))),
  )

describe('getFileContent', () => {
  it('returns null when the file does not exist', async () => {
    respond(404, { message: 'Not Found' })
    await expect(getFileContent('t', 'o', 'r', 'tokens.json', 'main')).resolves.toBeNull()
  })

  it('decodes base64 content', async () => {
    respond(200, { content: btoa('{"tokens":{}}'), encoding: 'base64' })
    await expect(getFileContent('t', 'o', 'r', 'tokens.json', 'main')).resolves.toBe(
      '{"tokens":{}}',
    )
  })

  it('rejects on a network failure instead of reporting the file missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    await expect(getFileContent('t', 'o', 'r', 'tokens.json', 'main')).rejects.toThrow(
      'Failed to fetch',
    )
  })

  it('rejects when GitHub returns no content, as for files over 1 MB', async () => {
    respond(200, { content: '', encoding: 'none' })
    await expect(getFileContent('t', 'o', 'r', 'ui-kit.json', 'main')).rejects.toThrow(
      'GitHub returned no content for ui-kit.json (encoding: none)',
    )
  })
})
