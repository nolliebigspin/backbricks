import { randomUUID } from 'node:crypto';

import { receivedMail } from '../scripts/test/mailpit.ts';
import {
  acceptInvitation,
  createAccount,
  createOrganization,
  createProject,
  messages,
} from './accounts.ts';
import { expect, test, testHeaders } from './fixtures.ts';

for (const language of ['en', 'de'] as const) {
  test(`complete M1 owner journey (${language})`, async ({ browser, request }) => {
    const copy = messages(language);
    const context = await browser.newContext({
      locale: language === 'de' ? 'de-DE' : 'en-US',
      extraHTTPHeaders: testHeaders(),
    });
    const page = await context.newPage();
    const email = await createAccount(page, language);
    const orgId = await createOrganization(page, `Owner team ${language}`, undefined, language);
    const projectId = await createProject(page, `Owner website ${language}`, language);
    await page.getByRole('link', { name: copy.dashboard.embed, exact: true }).click();
    await page.locator('summary').filter({ hasText: copy.keys.create }).click();
    await page.getByLabel(copy.common.name, { exact: true }).fill('Owner key');
    await page.getByLabel(copy.keys.kind).selectOption('secret');
    await page.getByLabel(copy.keys.noExpiry, { exact: true }).check();
    await page.getByRole('button', { name: copy.keys.create, exact: true }).click();
    const token = await page.getByRole('dialog').getByLabel(copy.keys.revealTitle).inputValue();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: copy.common.close, exact: true })
      .click();
    await page.getByLabel(copy.common.name, { exact: true }).fill('Website key');
    await page.getByLabel(copy.keys.kind).selectOption('publishable');
    await page.getByRole('button', { name: copy.keys.create, exact: true }).click();
    const publicToken = await page
      .getByRole('dialog')
      .getByLabel(copy.keys.revealTitle)
      .inputValue();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: copy.common.close, exact: true })
      .click();
    const panel = page.getByRole('tabpanel');
    await expect(panel.locator('code')).toContainText(publicToken);
    await expect(panel.locator('code')).not.toContainText(token);
    await page.evaluate(
      'Object.defineProperty(navigator, "clipboard", { value: {writeText: async (text) => { globalThis.copiedCode = text; }}, configurable: true })',
    );
    await panel.getByRole('button', { name: copy.keys.setup.copy }).click();
    await expect(panel.getByRole('status')).toContainText(copy.common.copied);
    expect(await page.evaluate('globalThis.copiedCode')).toBe(
      await panel.locator('code').textContent(),
    );
    await page.setViewportSize({ width: 360, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    async function checkCommand(tab: 'cli' | 'mcp') {
      await page.getByRole('tab', { name: copy.keys.setup[tab] }).click();
      await expect(panel.locator('code')).toContainText(projectId);
      await expect(panel.locator('code')).toContainText(
        tab === 'cli' ? 'backbricks init' : 'backbricks mcp',
      );
      await expect(panel.locator('code')).not.toContainText('bb_sk_');
      expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(
        true,
      );
    }
    await checkCommand('cli');
    await checkCommand('mcp');
    await page.evaluate('Object.defineProperty(navigator, "clipboard", { value: undefined })');
    await panel.getByRole('button', { name: copy.keys.setup.copy }).click();
    await expect(panel.getByRole('alert')).toContainText(copy.keys.setup.blocked);
    await page.getByRole('tab', { name: copy.keys.setup.sdk }).click();
    await page.setViewportSize({ width: 1280, height: 900 });
    const publicHeaders = {
      authorization: `Bearer ${publicToken}`,
      origin: 'https://example.test',
    };
    const challenge = await request.get('/v1/public/challenge', { headers: publicHeaders });
    expect(challenge.status()).toBe(200);
    const challengeText = await challenge.text();
    expect(challengeText).not.toContain(projectId);
    expect(challengeText).not.toContain(orgId);
    expect(
      (
        await request.get('/v1/public/challenge', {
          headers: { ...publicHeaders, origin: 'https://foreign.example.test' },
        })
      ).status(),
    ).toBe(403);
    expect(
      (await request.get(`/v1/projects/${projectId}`, { headers: publicHeaders })).status(),
    ).toBe(403);
    const publicRow = page.getByRole('listitem').filter({ hasText: 'Website key' });
    await publicRow.getByRole('button', { name: copy.keys.revoke }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: copy.keys.revoke }).click();
    await expect(publicRow).toContainText(copy.keys.revoked);
    await expect(panel).toContainText(copy.keys.setup.createFirst);
    await expect(panel.getByRole('button', { name: copy.keys.setup.copy })).toHaveCount(0);
    expect((await request.get('/v1/public/challenge', { headers: publicHeaders })).status()).toBe(
      404,
    );
    const foreign = await request.get(`/v1/projects/${projectId}`, {
      headers: { authorization: `Bearer ${token}`, origin: 'https://foreign.example.test' },
    });
    expect(foreign.status()).toBe(403);
    expect(await foreign.json()).toMatchObject({ code: 'secret_key_exposed' });
    const unchanged = await request.get(`/v1/projects/${projectId}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(unchanged.status()).toBe(200);
    expect(await unchanged.json()).toMatchObject({ name: `Owner website ${language}` });
    await page.getByRole('link', { name: copy.dashboard.members, exact: true }).click();
    const invited = `journey-${randomUUID()}@example.test`;
    await page.getByLabel(copy.auth.email).fill(invited);
    await page.getByRole('button', { name: copy.members.invite, exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: invited })).toContainText(
      copy.members.status.pending,
    );
    let link = '';
    await expect
      .poll(async () => {
        const mail = await receivedMail(invited).catch(() => null);
        link = mail?.Text.match(/https?:\/\/\S+/)?.[0] ?? '';
        return link;
      })
      .toContain('/accept-invitation');
    const { context: invitedContext, page: member } = await acceptInvitation(
      browser,
      link,
      invited,
      orgId,
      language,
    );
    await expect(member.getByRole('link', { name: `Owner website ${language}` })).toBeVisible();
    await page.getByRole('link', { name: copy.dashboard.projects, exact: true }).click();
    await page.getByRole('link', { name: `Owner website ${language}` }).click();
    await page.getByRole('link', { name: copy.dashboard.embed, exact: true }).click();
    await page
      .getByRole('listitem')
      .filter({ hasText: 'Owner key' })
      .getByRole('button', { name: copy.keys.revoke })
      .click();
    await page.getByRole('alertdialog').getByRole('button', { name: copy.keys.revoke }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Owner key' })).toContainText(
      copy.keys.revoked,
    );
    expect(
      (
        await request.get(`/v1/projects/${projectId}`, {
          headers: { authorization: `Bearer ${token}` },
        })
      ).status(),
    ).toBe(401);
    await page.getByRole('link', { name: copy.dashboard.activity, exact: true }).click();
    for (const action of [
      copy.activity.actions.keyCreated,
      copy.activity.actions.keyRevoked,
      copy.activity.actions.invitationCreated,
      copy.activity.actions.memberJoined,
      copy.activity.actions.secretExposed,
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- Each localized audit action must be visible in the same owner view.
      await expect(page.getByText(action, { exact: true }).first()).toBeVisible();
    }
    const activity = await page.locator('main').textContent();
    expect(activity).not.toContain(email);
    expect(activity).not.toContain(invited);
    expect(activity).not.toContain(token);
    // Exercise actual activity pagination, without UI fixtures or a parallel audit data source.
    for (let index = 0; index < 22; index++) {
      // oxlint-disable-next-line no-await-in-loop -- The API serializes administrative project writes under the tenant boundary.
      const response = await page.request.post('/v1/projects', {
        headers: {
          origin: new URL(page.url()).origin,
          'x-backbricks-csrf': '1',
          'x-backbricks-organization-id': orgId,
        },
        data: { name: `Pagination ${index}`, slug: `pagination-${index}` },
      });
      expect(response.status()).toBe(201);
    }
    await page.reload();
    await page.getByRole('button', { name: copy.common.more }).click();
    await expect(
      page.getByText(copy.activity.actions.organizationCreated, { exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: `.turbo/m1-owner-${language}.png`, fullPage: true });
    await invitedContext.close();
    await context.close();
  });
}
