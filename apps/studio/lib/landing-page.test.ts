import { afterEach, describe, expect, it, vi } from 'vitest'

import { isLandingPageRequest } from './landing-page'

const request = (path: string, init?: RequestInit) =>
  new Request(`http://localhost:3000${path}`, init)

describe('isLandingPageRequest', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('matches a document request for the site root, with or without a query', () => {
    vi.stubEnv('NEXT_PUBLIC_IS_PLATFORM', 'false')
    expect(isLandingPageRequest(request('/'))).toBe(true)
    expect(isLandingPageRequest(request('/?utm_source=x'))).toBe(true)
    expect(isLandingPageRequest(request('/', { method: 'HEAD' }))).toBe(true)
  })

  it('leaves every other path and method to the app', () => {
    vi.stubEnv('NEXT_PUBLIC_IS_PLATFORM', 'false')
    expect(isLandingPageRequest(request('/project/default'))).toBe(false)
    expect(isLandingPageRequest(request('/api/mcp'))).toBe(false)
    expect(isLandingPageRequest(request('/', { method: 'POST' }))).toBe(false)
  })

  it('does not replace the app shell while it is being prerendered', () => {
    vi.stubEnv('NEXT_PUBLIC_IS_PLATFORM', 'false')
    expect(isLandingPageRequest(request('/', { headers: { 'X-TSS_SHELL': 'true' } }))).toBe(false)
  })

  it.each([
    ['NEXT_PUBLIC_IS_PLATFORM', 'true'],
    ['MAINTENANCE_MODE', 'true'],
    ['NEXT_PUBLIC_BASE_PATH', '/dashboard'],
  ])('is off when %s is %s', (key, value) => {
    vi.stubEnv('NEXT_PUBLIC_IS_PLATFORM', 'false')
    vi.stubEnv(key, value)
    expect(isLandingPageRequest(request('/'))).toBe(false)
  })
})
