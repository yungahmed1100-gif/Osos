import { renderHook } from '@testing-library/react'
import { useDocsSearch } from 'common'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('useDocsSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {}))
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('drops a delayed search when the component closes first', () => {
    const { result, unmount } = renderHook(() => useDocsSearch())

    result.current.handleDocsSearchDebounced('backup')
    unmount()
    vi.advanceTimersByTime(1000)

    expect(fetch).not.toHaveBeenCalled()
  })
})
