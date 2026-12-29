import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { DocsButton } from './DocsButton'
import { InlineLink } from './InlineLink'
import { DOCS_URL } from '@/lib/constants'
import { customRender } from '@/tests/lib/custom-render'

vi.mock('@/lib/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/constants')>()),
  HAS_DOCS: false,
}))

describe('docs links without a docs site', () => {
  it('hides the docs button', () => {
    customRender(<DocsButton href={`${DOCS_URL}/guides/auth`} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByText('Docs')).not.toBeInTheDocument()
  })

  it('keeps the words of an inline docs link but not the link', () => {
    customRender(<InlineLink href={`${DOCS_URL}/guides/auth`}>row level security</InlineLink>)

    expect(screen.getByText('row level security')).toBeVisible()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('leaves other links alone', () => {
    customRender(<InlineLink href="https://example.com/page">another site</InlineLink>)

    expect(screen.getByRole('link', { name: 'another site' })).toHaveAttribute(
      'href',
      'https://example.com/page'
    )
  })
})
