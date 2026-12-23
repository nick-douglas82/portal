import { expect, test } from '@playwright/test'

const clientMetadata = {
  search: {
    parameter: 'search',
    label: 'Search clients',
    placeholder: 'Name, email, or contact',
  },
  page_sizes: [1, 10, 25],
  page_size: { default: 10, min: 1, max: 100 },
  columns: [
    {
      id: 'name',
      label: 'Name',
      format: 'text',
      order: 1,
      sortable: true,
      sort_labels: { asc: 'Name (A–Z)', desc: 'Name (Z–A)' },
      default_visible: true,
      hideable: false,
    },
    {
      id: 'type',
      label: 'Type',
      format: 'badge',
      order: 2,
      sortable: true,
      sort_labels: { asc: 'Type (A–Z)', desc: 'Type (Z–A)' },
      default_visible: true,
      hideable: true,
    },
    {
      id: 'email',
      label: 'Email',
      format: 'link',
      link_type: 'email',
      order: 3,
      sortable: true,
      sort_labels: { asc: 'Email (A–Z)', desc: 'Email (Z–A)' },
      default_visible: true,
      hideable: true,
    },
    {
      id: 'phone',
      label: 'Phone',
      format: 'text',
      order: 4,
      sortable: false,
      default_visible: true,
      hideable: true,
    },
    {
      id: 'created_at',
      label: 'Created',
      format: 'date',
      order: 6,
      sortable: true,
      sort_labels: { asc: 'Created (oldest)', desc: 'Created (newest)' },
      default_visible: false,
      hideable: true,
    },
    {
      id: 'status',
      label: 'Status',
      format: 'badge',
      order: 5,
      sortable: false,
      default_visible: true,
      hideable: true,
    },
  ],
  filters: [
    {
      id: 'status',
      parameter: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
        { value: 'all', label: 'All clients' },
      ],
    },
    {
      id: 'type',
      parameter: 'filter[type]',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'all', label: 'All types' },
        { value: 'company', label: 'Company' },
        { value: 'individual', label: 'Individual' },
      ],
    },
  ],
  actions: [
    { id: 'view', label: 'View', icon: 'eye', variant: 'ghost' },
    { id: 'edit', label: 'Edit', icon: 'pencil', variant: 'ghost' },
    { id: 'archive', label: 'Archive', icon: 'archive', variant: 'danger' },
    {
      id: 'restore',
      label: 'Restore',
      icon: 'archive-restore',
      variant: 'secondary',
    },
  ],
}

const authenticatedUser = {
  data: { id: 1, name: 'Taylor', email: 'taylor@example.com' },
}

function clientRecord(
  overrides: Partial<{
    id: number
    name: string
    email: string | null
    permitted_actions: string[]
    archived_at: string | null
  }> = {},
) {
  return {
    id: 1,
    type: 'company',
    name: 'Acme',
    email: 'hello@acme.test',
    phone: null,
    website: null,
    notes: null,
    archived_at: null,
    created_at: null,
    updated_at: null,
    permitted_actions: ['view', 'edit', 'archive'],
    ...overrides,
  }
}

test('authenticated client list supports search, status filtering and empty state', async ({
  page,
}) => {
  let requestedStatus = ''
  let requestedType = ''
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    requestedStatus = url.searchParams.get('status') ?? ''
    requestedType = url.searchParams.get('filter[type]') ?? ''
    if (url.searchParams.get('search') === 'missing')
      return route.fulfill({
        json: {
          data: [],
          meta: { current_page: 1, last_page: 1, total: 0 },
          links: {},
        },
      })
    return route.fulfill({
      json: {
        data: [
          {
            id: 1,
            type: 'company',
            name: 'Acme',
            email: 'hello@acme.test',
            phone: null,
            website: null,
            notes: null,
            archived_at: null,
            created_at: null,
            updated_at: null,
            permitted_actions: ['view', 'edit', 'archive'],
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.route('**/api/clients/metadata', async (route) =>
    route.fulfill({ json: clientMetadata }),
  )
  await page.goto('/clients')
  await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible()
  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.getByRole('table')).toHaveAttribute('data-slot', 'table')
  await expect(
    page.getByRole('link', { name: 'Acme', exact: true }),
  ).toBeVisible()
  await expect.poll(() => requestedType).toBe('')
  await expect(page.getByLabel('Type', { exact: true })).toHaveText('All types')
  await page.getByLabel('Status', { exact: true }).click()
  await page.getByRole('option', { name: 'Archived' }).click()
  await expect.poll(() => requestedStatus).toBe('archived')
  await page.getByLabel('Search clients').fill('missing')
  await expect(
    page.getByRole('heading', { name: 'No clients found' }),
  ).toBeVisible()
})

test('metadata failures have an explicit retry path', async ({ page }) => {
  let metadataRequests = 0
  let recordRequests = 0
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients**', async (route) => {
    if (route.request().url().endsWith('/metadata')) {
      metadataRequests += 1
      if (metadataRequests === 1)
        return route.fulfill({ status: 500, json: { message: 'Unavailable' } })
      return route.fulfill({ json: clientMetadata })
    }
    recordRequests += 1
    return route.fulfill({
      json: {
        data: [clientRecord()],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await expect(
    page.getByText('Unable to load table configuration. Please try again.'),
  ).toBeVisible()
  expect(recordRequests).toBe(0)
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible()
  await expect.poll(() => metadataRequests).toBe(2)
})

test('record failures do not render an empty state and can be retried', async ({
  page,
}) => {
  let recordRequests = 0
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    recordRequests += 1
    if (recordRequests <= 4)
      return route.fulfill({ status: 500, json: { message: 'Unavailable' } })
    return route.fulfill({
      json: {
        data: [clientRecord()],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })

  await page.goto('/clients')
  await expect(
    page.getByText('Unable to load clients. Please try again.'),
  ).toBeVisible({ timeout: 15000 })
  await expect(page.getByTestId('data-table-empty')).toHaveCount(0)
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(
    page.getByRole('link', { name: 'Acme', exact: true }),
  ).toBeVisible()
})

test('client status presentation follows archived_at', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    return route.fulfill({
      json: {
        data: [clientRecord({ archived_at: '2026-01-01T00:00:00Z' })],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients?status=all')
  await expect(page.getByRole('columnheader', { name: 'Status' })).toBeVisible()
  await expect(page.getByText('archived', { exact: true })).toBeVisible()
})

test('URL columns retain non-hideable metadata columns', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    return route.fulfill({
      json: {
        data: [clientRecord()],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients?columns=email,email,unknown')
  await expect(page.getByRole('columnheader', { name: 'Name' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Email' })).toBeVisible()
  await expect(page).toHaveURL(/columns=name%2Cemail$/)
})

test('metadata controls standard renderers and rejects invalid web links', async ({
  page,
}) => {
  const customMetadata = structuredClone(clientMetadata)
  customMetadata.columns.push(
    {
      id: 'website',
      label: 'Website',
      format: 'link',
      link_type: 'web',
      order: 7,
      sortable: false,
      default_visible: true,
      hideable: true,
    },
    {
      id: 'balance',
      label: 'Balance',
      format: 'currency',
      currency: 'EUR',
      order: 8,
      sortable: false,
      default_visible: true,
      hideable: true,
    },
  )
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients/metadata', async (route) =>
    route.fulfill({ json: customMetadata }),
  )
  await page.route('**/api/clients**', async (route) =>
    route.request().url().endsWith('/metadata')
      ? route.fulfill({ json: customMetadata })
      : route.fulfill({
          json: {
            data: [
              clientRecord({ website: 'javascript:alert(1)' } as never),
            ].map((record) => ({ ...record, balance: 1234.5 })),
            meta: { current_page: 1, last_page: 1, total: 1 },
            links: {},
          },
        }),
  )
  await page.goto('/clients')
  await expect(
    page.getByRole('columnheader', { name: 'Website' }),
  ).toBeVisible()
  await expect(page.getByText('javascript:alert(1)')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'javascript:alert(1)' }),
  ).toHaveCount(0)
  await expect(page.getByText('€1,234.50')).toBeVisible()
})

test('client list uses metadata, server-side params, and restores URL state', async ({
  page,
}) => {
  const recordRequests: URL[] = []
  let metadataRequests = 0
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients/metadata', async (route) => {
    metadataRequests += 1
    await route.fulfill({ json: clientMetadata })
  })
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata')) {
      metadataRequests += 1
      return route.fulfill({ json: clientMetadata })
    }
    recordRequests.push(url)
    await route.fulfill({
      json: {
        data: [clientRecord()],
        meta: { current_page: 2, last_page: 3, total: 3 },
        links: {},
      },
    })
  })

  await page.goto(
    '/clients?status=archived&search=acme&page=2&pageSize=1&type=company&sort=-name&columns=name,email',
  )
  const typeFilter = page.getByLabel('Type', { exact: true })
  await expect(
    page.getByRole('link', { name: 'Acme', exact: true }),
  ).toBeVisible()
  await expect(page.getByTestId('client-avatar')).toHaveText('A')
  await expect(
    page.getByRole('link', { name: 'hello@acme.test', exact: true }),
  ).toBeVisible()
  await expect.poll(() => metadataRequests).toBe(1)
  await expect.poll(() => recordRequests.length).toBeGreaterThan(0)
  const initialRequest = recordRequests.at(-1)
  expect(initialRequest?.searchParams.get('status')).toBe('archived')
  expect(initialRequest?.searchParams.get('search')).toBe('acme')
  expect(initialRequest?.searchParams.get('page')).toBe('2')
  expect(initialRequest?.searchParams.get('per_page')).toBe('1')
  expect(initialRequest?.searchParams.get('filter[type]')).toBe('company')
  expect(initialRequest?.searchParams.get('sort')).toBe('-name')
  await expect(page.getByLabel('Status', { exact: true })).toHaveText(
    'Archived',
  )
  await expect(typeFilter).toHaveText('Company')
  await expect(page.getByLabel('Sort by')).toHaveText('Name (Z–A)')
  await expect(page.getByLabel('Search clients')).toHaveValue('acme')

  await page.getByLabel('Status', { exact: true }).click()
  await page.getByRole('option', { name: 'Active' }).click()
  await typeFilter.click()
  await page.getByRole('option', { name: 'Individual' }).click()
  await page.getByLabel('Sort by').click()
  await page.getByRole('option', { name: 'Email (Z–A)' }).click()
  await page.getByLabel('Search clients').fill('updated')
  await expect(page).toHaveURL(
    /status=active.*search=updated.*page=1.*type=individual.*sort=-email.*columns=name%2Cemail/,
  )
  await expect(page.getByRole('columnheader', { name: 'Email' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Type' })).toHaveCount(0)

  await page.reload()
  await expect(page.getByLabel('Status', { exact: true })).toHaveText('Active')
  await expect(typeFilter).toHaveText('Individual')
  await expect(page.getByLabel('Sort by')).toHaveText('Email (Z–A)')
  await expect(page.getByLabel('Search clients')).toHaveValue('updated')
  await page.getByRole('button', { name: 'Visible columns' }).click()
  const emailColumn = page.getByRole('menuitemcheckbox', { name: 'Email' })
  const typeColumn = page.getByRole('menuitemcheckbox', { name: 'Type' })
  await expect(emailColumn).toBeChecked()
  await expect(typeColumn).not.toBeChecked()
  await expect(
    page.getByRole('menuitemcheckbox', { name: 'Actions' }),
  ).toBeDisabled()
  await typeColumn.press('Enter')
  await expect(typeColumn).toBeChecked()
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(page).toHaveURL(
    /status=active&search=updated&page=1&pageSize=1&type=individual&sort=-email&columns=name%2Ctype%2Cemail$/,
  )
  await emailColumn.press('Enter')
  await expect(emailColumn).not.toBeChecked()
  await expect(page).toHaveURL(
    /status=active&search=updated&page=1&pageSize=1&type=individual&sort=-email&columns=name%2Ctype$/,
  )
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.reload()
  await page.getByRole('button', { name: 'Visible columns' }).click()
  await expect(
    page.getByRole('menuitemcheckbox', { name: 'Type' }),
  ).toBeChecked()
  await expect(
    page.getByRole('menuitemcheckbox', { name: 'Email' }),
  ).not.toBeChecked()
  await expect
    .poll(() => recordRequests.at(-1)?.searchParams.get('sort'))
    .toBe('-email')
})

test('invalid URL sort values normalize before loading clients', async ({
  page,
}) => {
  const recordRequests: URL[] = []
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    recordRequests.push(url)
    return route.fulfill({
      json: {
        data: [],
        meta: { current_page: 1, last_page: 1, total: 0 },
        links: {},
      },
    })
  })

  await page.goto('/clients?sort=invalid')
  await expect(page.getByLabel('Sort by')).toHaveText('Name (A–Z)')
  await expect(page).toHaveURL(/sort=name/)
  await expect
    .poll(() => recordRequests.at(-1)?.searchParams.get('sort'))
    .toBe('name')
})

test('client list only shows permitted actions in its dropdown', async ({
  page,
}) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients/metadata', async (route) =>
    route.fulfill({ json: clientMetadata }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    return route.fulfill({
      json: {
        data: [clientRecord({ permitted_actions: ['view', 'archive'] })],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })

  await page.goto('/clients')
  await page.getByRole('button', { name: 'Open actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'View' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveCount(0)
  await expect(page.getByRole('menuitem', { name: 'Restore' })).toHaveCount(0)
})

test('archiving the final client on a later page returns to the preceding page', async ({
  page,
}) => {
  let archived = false
  await page.route('**/api/user', async (route) =>
    route.fulfill({ json: authenticatedUser }),
  )
  await page.route('**/api/clients/metadata', async (route) =>
    route.fulfill({ json: clientMetadata }),
  )
  await page.route('**/api/clients**', async (route) => {
    const requestUrl = new URL(route.request().url())
    if (requestUrl.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    if (route.request().method() === 'DELETE') {
      archived = true
      return route.fulfill({ status: 204 })
    }
    const url = new URL(route.request().url())
    const pageNumber = url.searchParams.get('page')
    const records =
      archived && pageNumber === '2'
        ? []
        : [
            clientRecord({
              id: pageNumber === '2' ? 2 : 1,
              name: pageNumber === '2' ? 'Second Client' : 'First Client',
            }),
          ]
    await route.fulfill({
      json: {
        data: records,
        meta: {
          current_page: Number(pageNumber ?? 1),
          last_page: archived ? 1 : 2,
          total: archived ? 1 : 2,
        },
        links: {},
      },
    })
  })

  await page.goto('/clients?page=2&pageSize=1')
  await expect(page.getByRole('link', { name: 'Second Client' })).toBeVisible()
  await page.getByRole('button', { name: 'Open actions' }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await expect(page).toHaveURL(/page=1/)
  await expect(page.getByRole('link', { name: 'First Client' })).toBeVisible()
})

test('client form shows required validation without sending a request', async ({
  page,
}) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.goto('/clients/new')
  await page.getByRole('button', { name: 'Create client' }).click()
  await expect(page.getByRole('alert')).toHaveText('Name is required.')
})

test('client form maps server validation errors to fields', async ({
  page,
}) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients', async (route) =>
    route.fulfill({
      status: 422,
      json: {
        message: 'The given data was invalid.',
        errors: { name: ['The name has already been taken.'] },
      },
    }),
  )
  await page.goto('/clients/new')
  await page.getByLabel('Name').fill('Acme')
  await page.getByRole('button', { name: 'Create client' }).click()
  await expect(page.getByText('The name has already been taken.')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true')
})

test('archived clients do not expose contact mutations', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients/1', async (route) =>
    route.fulfill({
      json: {
        data: {
          id: 1,
          type: 'company',
          name: 'Archived Co',
          email: null,
          phone: null,
          website: null,
          notes: null,
          archived_at: '2026-01-01T00:00:00.000000Z',
          created_at: null,
          updated_at: null,
          contacts: [],
        },
      },
    }),
  )
  await page.goto('/clients/1')
  await expect(page.getByText('Restore it to manage contacts.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add contact' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Restore' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit client' })).toHaveCount(0)
})

test('detail page archives an active client and shows failures', async ({
  page,
}) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients/1', async (route) =>
    route.fulfill({
      json: {
        data: {
          id: 1,
          type: 'company',
          name: 'Acme',
          email: null,
          phone: null,
          website: null,
          notes: null,
          archived_at: null,
          contacts: [],
        },
      },
    }),
  )
  await page.route('**/api/clients/1/contacts', async (route) =>
    route.fulfill({ json: { data: [], meta: {}, links: {} } }),
  )
  await page.route('**/api/clients/1', async (route) => {
    if (route.request().method() === 'DELETE')
      return route.fulfill({ status: 500, json: { message: 'Server error' } })
    return route.fulfill({
      json: {
        data: {
          id: 1,
          type: 'company',
          name: 'Acme',
          archived_at: null,
          contacts: [],
        },
      },
    })
  })
  await page.goto('/clients/1')
  await page.getByRole('button', { name: 'Archive' }).click()
  await expect(
    page.getByText('Unable to archive this client. Please try again.'),
  ).toBeVisible()
})

test('creating a client sends the typed payload', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  let requestBody: Record<string, unknown> | undefined
  await page.route('**/api/clients', async (route) => {
    if (route.request().method() === 'POST') {
      requestBody = route.request().postDataJSON() as Record<string, unknown>
      return route.fulfill({
        status: 201,
        json: {
          data: {
            id: 2,
            type: 'individual',
            name: 'Taylor Client',
            email: 'client@example.com',
            phone: null,
            website: null,
            notes: null,
            archived_at: null,
            created_at: null,
            updated_at: null,
            permitted_actions: ['view', 'edit', 'archive'],
          },
        },
      })
    }
    return route.fulfill({ json: { data: [], meta: {}, links: {} } })
  })
  await page.goto('/clients/new')
  await page.getByLabel('Client type').click()
  await page.getByRole('option', { name: 'Individual' }).click()
  await page.getByLabel('Name').fill('Taylor Client')
  await page.getByLabel('Email').fill('client@example.com')
  await page.getByRole('button', { name: 'Create client' }).click()
  await expect(page).toHaveURL(/\/clients$/)
  expect(requestBody).toMatchObject({
    type: 'individual',
    name: 'Taylor Client',
    email: 'client@example.com',
  })
})

test('archive failures are visible and actionable', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    if (route.request().method() === 'DELETE')
      return route.fulfill({ status: 500, json: { message: 'Server error' } })
    return route.fulfill({
      json: {
        data: [
          {
            id: 1,
            type: 'company',
            name: 'Acme',
            email: null,
            phone: null,
            website: null,
            notes: null,
            archived_at: null,
            created_at: null,
            updated_at: null,
            permitted_actions: ['view', 'edit', 'archive'],
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await page.getByRole('button', { name: 'Open actions' }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await expect(
    page.getByText('Unable to archive this client. Please try again.'),
  ).toBeVisible()
})

test('archive and restore succeed from the client list', async ({ page }) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  let archived = false
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/metadata'))
      return route.fulfill({ json: clientMetadata })
    if (route.request().method() === 'DELETE') {
      archived = true
      return route.fulfill({ status: 204 })
    }
    if (
      route.request().method() === 'POST' &&
      route.request().url().endsWith('/restore')
    ) {
      archived = false
      return route.fulfill({
        status: 200,
        json: {
          data: { id: 1, name: 'Acme', type: 'company', archived_at: null },
        },
      })
    }
    return route.fulfill({
      json: {
        data: [
          {
            id: 1,
            type: 'company',
            name: 'Acme',
            email: null,
            archived_at: archived ? '2026-01-01T00:00:00Z' : null,
            permitted_actions: archived
              ? ['view', 'restore']
              : ['view', 'archive'],
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await page.getByRole('button', { name: 'Open actions' }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await page.getByRole('button', { name: 'Open actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Restore' })).toBeVisible()
  await page.getByRole('menuitem', { name: 'Restore' }).click()
  await page.getByRole('button', { name: 'Open actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeVisible()
})

test('active client supports contact create, edit, and delete', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.confirm = () => true
  })
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  let contacts = [
    {
      id: 1,
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: null,
      job_title: 'Manager',
    },
  ]
  await page.route('**/api/clients/1', async (route) =>
    route.fulfill({
      json: {
        data: {
          id: 1,
          type: 'company',
          name: 'Acme',
          email: null,
          phone: null,
          website: null,
          notes: null,
          archived_at: null,
          contacts,
        },
      },
    }),
  )
  await page.route('**/api/clients/1/contacts', async (route) => {
    if (route.request().method() === 'POST') {
      contacts = [
        ...contacts,
        {
          id: 2,
          name: 'John Smith',
          email: null,
          phone: null,
          job_title: null,
        },
      ]
      return route.fulfill({ status: 201, json: { data: contacts[1] } })
    }
    return route.fulfill({ json: { data: contacts, meta: {}, links: {} } })
  })
  await page.route('**/api/clients/1/contacts/**', async (route) => {
    if (route.request().method() === 'PUT') {
      contacts[0] = { ...contacts[0], job_title: 'Director' }
      return route.fulfill({ json: { data: contacts[0] } })
    }
    if (route.request().method() === 'DELETE') {
      contacts = contacts.filter((contact) => contact.id !== 2)
      return route.fulfill({ status: 200, json: {} })
    }
    return route.fulfill({ json: { data: contacts[0] } })
  })
  await page.goto('/clients/1')
  await expect(page.getByText('Jane Doe')).toBeVisible()
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Name').last().fill('John Smith')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('John Smith')).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await page.getByLabel('Job title').fill('Director')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.request().method() === 'DELETE' &&
        response.url().includes('/api/clients/1/contacts/'),
    ),
    page
      .getByText('John Smith')
      .locator('../..')
      .getByRole('button', { name: 'Delete' })
      .click(),
  ])
  await expect(page.getByText('John Smith')).toHaveCount(0)
})
