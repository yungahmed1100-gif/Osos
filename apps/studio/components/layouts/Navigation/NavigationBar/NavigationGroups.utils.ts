import type { Route } from '@/components/ui/ui.types'

const GROUPS = [
  {
    key: 'build',
    label: 'Build',
    routeKeys: ['editor', 'sql', 'explorer', 'functions', 'compute', 'realtime'],
  },
  { key: 'data', label: 'Data', routeKeys: ['database', 'auth', 'storage'] },
] as const

export interface NavigationGroup {
  key: string
  label: string
  routes: Route[]
}

/** Sorts the project's main links into named groups. Links without a group of their own go to "Manage". */
export const groupNavigationRoutes = (routes: readonly Route[]): NavigationGroup[] => {
  const groups: NavigationGroup[] = GROUPS.map(({ key, label, routeKeys }) => ({
    key,
    label,
    routes: routeKeys.flatMap((routeKey) => routes.filter((route) => route.key === routeKey)),
  }))
  const grouped = new Set(groups.flatMap((group) => group.routes))
  const manage = {
    key: 'manage',
    label: 'Manage',
    routes: routes.filter((route) => !grouped.has(route)),
  }

  return [...groups, manage].filter((group) => group.routes.length > 0)
}
