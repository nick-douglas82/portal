import { expect, test, type Page } from '@playwright/test'

async function mockAuthenticatedUser(page: Page) {
  await page.route('**/api/user', async (route) =>
    route.fulfill({
      json: { data: { id: 1, name: 'Taylor', email: 'taylor@example.com' } },
    }),
  )
}

test('authenticated navigation renders the sidebar and keeps nested client routes active', async ({
  page,
}) => {
  await mockAuthenticatedUser(page)
  await page.goto('/clients/new')

  await expect(page.getByRole('link', { name: 'Portal' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Dashboard' }).first(),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Add client' })).toBeVisible()
  await expect(
    page.getByText('Create a new client record.', { exact: true }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('navigation', { name: 'Breadcrumb' })
      .getByRole('link', { name: 'Clients' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.getByRole('main')).toHaveAttribute(
    'data-slot',
    'sidebar-inset',
  )
  await expect(
    page.getByRole('link', { name: 'Clients' }).first(),
  ).toHaveAttribute('data-active', 'true')
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()

  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Dashboard' }).first(),
  ).toHaveAttribute('data-active', 'true')
})

test('sidebar opens from the mobile navigation trigger', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockAuthenticatedUser(page)
  await page.goto('/dashboard')

  await expect(page.getByRole('link', { name: 'Clients' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await expect(page.getByRole('link', { name: 'Clients' })).toBeVisible()
})

test('login remains outside the authenticated sidebar shell', async ({
  page,
}) => {
  await page.goto('/login')

  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page.locator('main')).toHaveCount(1)
  await expect(
    page.getByRole('main').getByRole('heading', { name: 'Sign in' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Toggle navigation' }),
  ).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
})
