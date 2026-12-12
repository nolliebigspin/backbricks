import { createAccount, createOrganization, createProject } from './accounts.ts';
import { expect, test } from './fixtures.ts';

test('organization and project isolation, origin settings and mobile navigation', async ({
  page,
}) => {
  await createAccount(page);
  const firstOrg = await createOrganization(page, 'First organization');
  const firstProject = await createProject(page, 'First website');
  // The E2E server enables forms, so the project navigation offers its Inbox (P2.8a).
  await expect(page.getByRole('link', { name: 'Inbox', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Allowed websites').fill('https://example.test/path');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('alert')).toContainText('without a path');
  await page.getByLabel('Allowed websites').fill('https://www.example.test\nhttp://localhost:5173');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Saved');
  await page.reload();
  await expect(page.getByLabel('Allowed websites')).toHaveValue(
    'http://localhost:5173\nhttps://www.example.test',
  );
  await page.getByLabel('Allowed websites').fill('');
  await expect(
    page.getByLabel('Allow submissions from any website.', { exact: false }),
  ).toBeVisible();
  await page.getByLabel('Allow submissions from any website.', { exact: false }).check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Saved');
  const secondOrg = await createOrganization(page, 'Second organization');
  await createProject(page, 'Second website');
  await page.goto(`/projects/${firstProject}/settings`);
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await expect(page.getByLabel('Allowed websites')).toHaveCount(0);
  await page.getByLabel('Organization', { exact: true }).selectOption(firstOrg);
  await expect(page.getByRole('link', { name: 'First website' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Second website' })).toHaveCount(0);
  await page.getByLabel('Organization', { exact: true }).selectOption(secondOrg);
  await expect(page.getByRole('link', { name: 'Second website' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'First website' })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Second website' }).click();
  // Phones reach the sidebar navigation through the menu button (docs/DESIGN.md).
  await expect(page.getByLabel('Project', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByLabel('Project', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Settings', exact: true })).toBeVisible();
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(
    true,
  );
  // Hold an earlier organization's actual response while switching again.
  let release: (() => void) | undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let captured = false;
  await page.route('**/v1/projects?*', async (route) => {
    if (route.request().headers()['x-backbricks-organization-id'] !== firstOrg) {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    captured = true;
    await held;
    await route.fulfill({ response }).catch(() => undefined);
  });
  await page.getByLabel('Organization', { exact: true }).selectOption(firstOrg);
  await expect.poll(() => captured).toBe(true);
  // Switching reloads the dashboard, which closes the menu again.
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByLabel('Organization', { exact: true }).selectOption(secondOrg);
  release?.();
  await expect(page.getByRole('link', { name: 'Second website' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'First website' })).toHaveCount(0);
});

test('project navigation keeps the shell, history and mobile menu in sync', async ({ page }) => {
  await createAccount(page);
  await createOrganization(page, 'Navigation team');
  const project = await createProject(page, 'Navigation website');
  const base = `/projects/${project}`;
  const documents: string[] = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest()) documents.push(request.url());
  });
  const nav = page.getByRole('navigation', { name: 'Project navigation' });
  await nav.getByRole('link', { name: 'Embed' }).click();
  await expect(page.getByRole('heading', { name: 'Embed', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Embed' })).toHaveAttribute('aria-current', 'page');
  expect(documents).toEqual([]);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Navigation website' })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(`${base}/embed`);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await nav.getByRole('link', { name: 'Inbox' }).click();
  await expect(page.getByRole('heading', { name: 'Inbox', exact: true })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(nav).toBeHidden();
  await expect(page.getByRole('main')).toBeFocused();
  expect(documents).toEqual([]);
});
