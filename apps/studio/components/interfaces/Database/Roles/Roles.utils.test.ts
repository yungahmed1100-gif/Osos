import { describe, expect, it } from 'vitest'

import { isOsosManagedRole, isOsosRole, isTrustedPartnerRole } from './Roles.utils'

describe('isOsosRole', () => {
  it('matches exact Osos role names', () => {
    expect(isOsosRole('supabase_admin')).toBe(true)
    expect(isOsosRole('authenticated')).toBe(true)
  })

  it('matches roles with an Osos-managed prefix', () => {
    expect(isOsosRole('support_ro_1a2b3c')).toBe(true)
  })

  it('does not match user-created roles', () => {
    expect(isOsosRole('my_role')).toBe(false)
    expect(isOsosRole('support_ro')).toBe(false)
    expect(isOsosRole('my_support_ro_role')).toBe(false)
  })
})

describe('isTrustedPartnerRole', () => {
  it('matches the comment the platform sets on Trusted Partner roles', () => {
    expect(isTrustedPartnerRole('{"_supabase":{"oauth_app_id":"app"}}')).toBe(true)
  })

  it('does not match other comments', () => {
    expect(isTrustedPartnerRole(null)).toBe(false)
    expect(isTrustedPartnerRole('')).toBe(false)
    expect(isTrustedPartnerRole('Role for reporting')).toBe(false)
    expect(isTrustedPartnerRole('{"_supabase":')).toBe(false)
    expect(isTrustedPartnerRole('{"_supabase":{}}')).toBe(false)
    expect(isTrustedPartnerRole('null')).toBe(false)
  })
})

describe('isOsosManagedRole', () => {
  it('matches Osos roles by name and Trusted Partner roles by comment', () => {
    expect(isOsosManagedRole({ name: 'authenticated', comment: null })).toBe(true)
    expect(
      isOsosManagedRole({
        name: 'acme_user',
        comment: '{"_supabase":{"oauth_app_id":"app"}}',
      })
    ).toBe(true)
    expect(isOsosManagedRole({ name: 'acme_user', comment: null })).toBe(false)
  })
})
