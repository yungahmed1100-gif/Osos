import { describe, expect, it } from 'vitest'

import { groupNavigationRoutes } from './NavigationGroups.utils'

const route = (key: string) => ({ key, label: key, icon: null })

describe('groupNavigationRoutes', () => {
  it('never drops a link, and puts unknown ones under Manage', () => {
    const keys = ['editor', 'sql', 'database', 'auth', 'storage', 'functions', 'realtime', 'logs']
    const groups = groupNavigationRoutes([...keys, 'something-new'].map(route))

    expect(groups.map((group) => [group.label, group.routes.map((r) => r.key)])).toEqual([
      ['Build', ['editor', 'sql', 'functions', 'realtime']],
      ['Data', ['database', 'auth', 'storage']],
      ['Manage', ['logs', 'something-new']],
    ])
  })

  it('leaves out a group when none of its features are enabled', () => {
    expect(groupNavigationRoutes([route('settings')]).map((group) => group.label)).toEqual([
      'Manage',
    ])
  })
})
