import { fileURLToPath } from 'node:url';

import { expect, test } from './fixtures.ts';
import { serveStaticBuild } from './static-build.ts';

test('production docs expose the API reference and the canonical artifacts', async ({
  browser,
}) => {
  const site = await serveStaticBuild(fileURLToPath(new URL('../apps/www/dist', import.meta.url)));
  const context = await browser.newContext({ extraHTTPHeaders: {} });
  try {
    const page = await context.newPage();
    const cspViolations: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('Content Security Policy'))
        cspViolations.push(message.text());
    });
    await page.goto(`${site.url}/docs`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Get started with Backbricks');
    const meta = page.locator('meta[http-equiv="content-security-policy" i]');
    await expect(meta).toHaveAttribute('content', /default-src 'self'/);
    await expect(meta).not.toHaveAttribute('content', /'unsafe-inline'/);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.locator('dialog input').fill('CLI');
    await expect(
      page.getByRole('dialog').getByRole('link', { name: 'CLI and MCP' }).first(),
    ).toBeVisible();
    expect(cspViolations).toEqual([]);
    await page.keyboard.press('Escape');
    const sidebar = page.getByRole('navigation', { name: 'Main' });
    await sidebar.getByRole('link', { name: 'API reference', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('API reference');
    await expect(page.getByText('Download OpenAPI JSON')).toBeVisible();
    await expect(page.locator('#api-reference')).toContainText('Backbricks', { timeout: 15_000 });
    const reference = page.locator('#api-reference main');
    async function checkReferenceTheme(mode: 'dark' | 'light') {
      await page.locator('header select').selectOption(mode);
      await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
      const background = await page.evaluate<string>(
        'getComputedStyle(document.body).backgroundColor',
      );
      await expect(reference).toHaveCSS('background-color', background);
    }
    await checkReferenceTheme('dark');
    await checkReferenceTheme('light');
    expect(cspViolations).toEqual([]);
    await sidebar.getByRole('link', { name: 'API errors', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('API errors');
    await page.getByRole('link', { name: 'validation_failed', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Validation failed');
    await page.goto(`${site.url}/errors/validation_failed`);
    await expect(page).toHaveURL(/\/docs\/errors\/validation_failed(?:\.html)?$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Validation failed');
    const schema = await context.request.get(`${site.url}/schema/config.v1.json`);
    expect(schema.status()).toBe(200);
    expect(await schema.json()).toMatchObject({
      $id: 'https://backbricks.app/schema/config.v1.json',
    });
    const agents = await context.request.get(`${site.url}/llms-full.txt`);
    expect(await agents.text()).toContain('backbricks doctor');
  } finally {
    await context.close();
    await site.close();
  }
});

test('docs follow the site palette, support manual themes and contain long examples', async ({
  browser,
}) => {
  const site = await serveStaticBuild(fileURLToPath(new URL('../apps/www/dist', import.meta.url)));
  const page = await browser.newPage({ colorScheme: 'light' });
  try {
    await page.goto(site.url);
    const palette = () =>
      page.evaluate(`({
        background: getComputedStyle(document.body).backgroundColor,
        text: getComputedStyle(document.body).color,
        brand: getComputedStyle(document.querySelector('header a svg')).color,
        font: getComputedStyle(document.body).fontFamily.split(',')[0],
        heading: getComputedStyle(document.querySelector('h1')).fontFamily.split(',')[0]
      })`);
    const light = await palette();
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await palette();
    expect(light).not.toEqual(dark);
    await page.goto(site.url + '/docs/forms');
    await expect.poll(palette).toEqual(dark);
    const theme = page.locator('header select');
    await theme.selectOption('light');
    await expect.poll(palette).toEqual(light);
    await theme.selectOption('auto');
    await expect.poll(palette).toEqual(dark);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate('document.fonts.ready');
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(360);
    expect(
      await page
        .locator('pre')
        .first()
        .evaluate((el) => el.scrollWidth > el.clientWidth),
    ).toBe(true);
  } finally {
    await page.close();
    await site.close();
  }
});
