import { OSOS_ROLE_PREFIXES, OSOS_ROLES } from './Roles.constants'
import type { PgRole } from '@/data/database-roles/database-roles-query'

const OSOS_ROLE_NAMES = new Set<string>(OSOS_ROLES)

export function hasOsosRolePrefix(name: string) {
  return OSOS_ROLE_PREFIXES.some((prefix) => name.startsWith(prefix))
}

export function isOsosRole(name: string) {
  return OSOS_ROLE_NAMES.has(name) || hasOsosRolePrefix(name)
}

// The platform comments each Trusted Partner role with {"_supabase":{"oauth_app_id":...}}
export function isTrustedPartnerRole(comment: string | null) {
  if (!comment) return false
  try {
    return typeof JSON.parse(comment)?._supabase?.oauth_app_id === 'string'
  } catch {
    return false
  }
}

export function isOsosManagedRole(role: Pick<PgRole, 'name' | 'comment'>) {
  return isOsosRole(role.name) || isTrustedPartnerRole(role.comment)
}
