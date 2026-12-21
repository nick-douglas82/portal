import { expect, test } from '@playwright/test'

test('authenticated client list supports search, status filtering and empty state', async ({
  page,
}) => {
  let requestedStatus = ''
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
    requestedStatus = url.searchParams.get('status') ?? ''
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
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Acme' })).toBeVisible()
  await page.getByLabel('Client status').selectOption('archived')
  await expect.poll(() => requestedStatus).toBe('archived')
  await page.getByLabel('Search clients').fill('missing')
  await expect(
    page.getByRole('heading', { name: 'No clients found' }),
  ).toBeVisible()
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
          },
        },
      })
    }
    return route.fulfill({ json: { data: [], meta: {}, links: {} } })
  })
  await page.goto('/clients/new')
  await page.getByLabel('Client type').selectOption('individual')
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
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await page.getByRole('button', { name: 'Archive' }).click()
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
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
        links: {},
      },
    })
  })
  await page.goto('/clients')
  await page.getByRole('button', { name: 'Archive' }).click()
  await expect(page.getByRole('button', { name: 'Restore' })).toBeVisible()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('button', { name: 'Archive' })).toBeVisible()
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
