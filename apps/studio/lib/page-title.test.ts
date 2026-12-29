import { describe, expect, it } from 'vitest'

import {
  buildStudioPageTitle,
  STUDIO_PAGE_TITLE_SEPARATOR,
  toTelemetryPageTitle,
} from './page-title'

describe('toTelemetryPageTitle', () => {
  it('keeps the page names and drops what the customer named', () => {
    const pageTitle = buildStudioPageTitle({
      entity: 'users',
      section: 'Tables',
      surface: 'Database',
      project: 'Acme Project',
      org: 'Acme Org',
      brand: 'Osos',
    })

    expect(toTelemetryPageTitle(pageTitle)).toBe(
      `Tables${STUDIO_PAGE_TITLE_SEPARATOR}Database${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('resolves a title it did not build to the brand', () => {
    expect(toTelemetryPageTitle('users | Acme Project | Acme Org | Osos')).toBe('Osos')
  })
})

describe('buildStudioPageTitle', () => {
  it('builds a project-scoped title in most-specific-first order', () => {
    expect(
      buildStudioPageTitle({
        surface: 'Database',
        project: 'Acme Project',
        org: 'Acme Org',
        brand: 'Osos',
      })
    ).toBe(
      `Database${STUDIO_PAGE_TITLE_SEPARATOR}Acme Project${STUDIO_PAGE_TITLE_SEPARATOR}Acme Org${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('includes entity and section when provided', () => {
    expect(
      buildStudioPageTitle({
        entity: 'users',
        section: 'Tables',
        surface: 'Database',
        project: 'Acme Project',
        org: 'Acme Org',
        brand: 'Osos',
      })
    ).toBe(
      `users${STUDIO_PAGE_TITLE_SEPARATOR}Tables${STUDIO_PAGE_TITLE_SEPARATOR}Database${STUDIO_PAGE_TITLE_SEPARATOR}Acme Project${STUDIO_PAGE_TITLE_SEPARATOR}Acme Org${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('omits missing segments', () => {
    expect(
      buildStudioPageTitle({
        section: 'Authentication',
        project: 'Acme Project',
        brand: 'Osos',
      })
    ).toBe(
      `Authentication${STUDIO_PAGE_TITLE_SEPARATOR}Acme Project${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('deduplicates adjacent segments case-insensitively', () => {
    expect(
      buildStudioPageTitle({
        section: 'Database',
        surface: 'database',
        project: 'Acme Project',
        org: 'Acme Org',
        brand: 'Osos',
      })
    ).toBe(
      `Database${STUDIO_PAGE_TITLE_SEPARATOR}Acme Project${STUDIO_PAGE_TITLE_SEPARATOR}Acme Org${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('normalizes whitespace in each segment', () => {
    expect(
      buildStudioPageTitle({
        entity: '  hello   world  ',
        surface: '  Edge    Functions ',
        brand: ' Osos ',
      })
    ).toBe(
      `hello world${STUDIO_PAGE_TITLE_SEPARATOR}Edge Functions${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('truncates very long segments', () => {
    const longName = 'x'.repeat(80)

    expect(
      buildStudioPageTitle({
        entity: longName,
        surface: 'Table Editor',
        brand: 'Osos',
      })
    ).toBe(
      `${'x'.repeat(59)}…${STUDIO_PAGE_TITLE_SEPARATOR}Table Editor${STUDIO_PAGE_TITLE_SEPARATOR}Osos`
    )
  })

  it('supports custom brand titles', () => {
    expect(
      buildStudioPageTitle({
        surface: 'Settings',
        brand: 'Osos Studio',
      })
    ).toBe(`Settings${STUDIO_PAGE_TITLE_SEPARATOR}Osos Studio`)
  })
})
