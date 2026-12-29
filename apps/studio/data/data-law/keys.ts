export type DataLawConnection = { projectRef?: string; connectionString?: string | null }

export const dataLawKeys = {
  all: (projectRef: string | undefined) => ['projects', projectRef, 'data-law'] as const,
  overview: ({ projectRef, connectionString }: DataLawConnection) =>
    ['projects', projectRef, 'data-law', 'overview', connectionString] as const,
  tableChoices: ({ projectRef, connectionString }: DataLawConnection) =>
    ['projects', projectRef, 'data-law', 'table-choices', connectionString] as const,
}
