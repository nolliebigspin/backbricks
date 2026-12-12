import { Button, SnippetTabs } from '@backbricks/ui';
import { Link } from '@tanstack/react-router';
import { Check, Copy, Globe, KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { quote } from '../modules/snippet-values.ts';
import { canManage, useTenant } from './context.tsx';
import { useAction } from './feedback.tsx';
import type { Integration } from './integration.ts';

function shellArgument(value: string) {
  return "'" + value.replaceAll("'", "'\\''") + "'";
}

function targetOptions({ baseUrl, project }: Integration) {
  return `--base-url ${shellArgument(baseUrl)} --project ${shellArgument(project.id)}`;
}

export function initCommand(integration: Integration) {
  return `npx --no-install backbricks init ${targetOptions(integration)}`;
}

export function CopySnippet({ value, label }: { value: string; label: string }) {
  const { t } = useTranslation();
  const action = useAction(() => 'keys.setup.blocked');
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={action.busy}
        onClick={() => action.run(async () => navigator.clipboard.writeText(value))}
      >
        {action.done ? (
          <Check aria-hidden className="text-success motion-safe:animate-in motion-safe:zoom-in" />
        ) : (
          <Copy aria-hidden />
        )}
        {label}
      </Button>
      {action.error && (
        <p role="alert" className="text-sm text-destructive">
          {t('keys.setup.blocked')}
        </p>
      )}
      <output className="text-sm text-success">{action.done && t('common.copied')}</output>
    </div>
  );
}

/** Only the integration read model is used here. A one-time secret never enters a snippet. */
export function ConnectionGuide({ integration }: { integration: Integration }) {
  const { t } = useTranslation();
  const { role } = useTenant();
  const { baseUrl, project, publicKey } = integration;
  const examples = [
    {
      id: 'sdk',
      code:
        publicKey &&
        `import { createClient } from '@backbricks/sdk';

export const backbricks = createClient({
  baseUrl: ${quote(baseUrl)},
  publishableKey: ${quote(publicKey)},
});`,
    },
    {
      id: 'cli',
      code:
        publicKey &&
        `${initCommand(integration)}
npx --no-install backbricks doctor`,
    },
    {
      id: 'mcp',
      code: `npx --no-install backbricks mcp ${targetOptions(integration)}`,
    },
  ] as const;
  return (
    <section className="grid overflow-hidden rounded-lg border bg-background md:grid-cols-3">
      <div className="min-w-0 p-4 sm:p-5 md:col-span-2">
        <SnippetTabs
          label={t('keys.setup.label')}
          snippets={examples.map(({ id, code }) => ({
            id,
            label: t(`keys.setup.${id}`),
            content: (
              <div className="space-y-4 pt-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-1 motion-safe:duration-200">
                <p className="max-w-prose text-muted-foreground">{t(`keys.setup.${id}Hint`)}</p>
                {code ? (
                  <>
                    <pre className="rounded-lg bg-muted p-4 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">
                      <code>{code}</code>
                    </pre>
                    <CopySnippet key={code} value={code} label={t('keys.setup.copy')} />
                  </>
                ) : (
                  <div className="flex items-start gap-3 rounded-lg bg-muted p-4">
                    <KeyRound aria-hidden className="size-5 shrink-0 text-warning" />
                    <p>{t(canManage(role) ? 'keys.setup.createFirst' : 'keys.noPublicKey')}</p>
                  </div>
                )}
              </div>
            ),
          }))}
        />
      </div>
      <dl className="min-w-0 space-y-4 border-t bg-muted/40 p-4 text-sm sm:p-5 md:border-t-0 md:border-l">
        <div>
          <dt className="font-semibold">{t('keys.baseUrl')}</dt>
          <dd className="mt-1 font-mono text-xs wrap-anywhere">{baseUrl}</dd>
        </div>
        <div>
          <dt className="font-semibold">{t('keys.setup.projectId')}</dt>
          <dd className="mt-1 font-mono text-xs wrap-anywhere">{project.id}</dd>
        </div>
        {publicKey && (
          <div>
            <dt className="font-semibold">{t('keys.publishable')}</dt>
            <dd className="mt-1 font-mono text-xs wrap-anywhere">{publicKey}</dd>
          </div>
        )}
        <div className="border-t pt-4">
          <dt className="flex items-center gap-2 font-semibold">
            <Globe aria-hidden className="size-4" />
            {t('projects.domains')}
          </dt>
          <dd className="mt-1 wrap-anywhere">
            {project.allowedOrigins.length ? (
              project.allowedOrigins.join(', ')
            ) : (
              <span className="text-warning">{t('projects.allDomains')}</span>
            )}{' '}
            <Link
              className="text-brand underline underline-offset-4"
              to="/projects/$projectId/settings"
              params={{ projectId: project.id }}
            >
              {t('dashboard.settings')}
            </Link>
          </dd>
        </div>
      </dl>
    </section>
  );
}
