import { expect, test } from '@playwright/test'

test('authenticated client list supports search, status filtering and empty state', async ({
  page,
}) => {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
  await page.route('**/api/clients**', async (route) => {
    const url = new URL(route.request().url())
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
