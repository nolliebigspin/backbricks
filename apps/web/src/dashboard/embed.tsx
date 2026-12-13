import type { AdminOperations } from '@backbricks/sdk/admin';
import { Button, ConfirmDialog, KeyRevealDialog, PageHeader, StatusBadge } from '@backbricks/ui';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { admin } from '../auth/client.ts';
import { accountError } from '../auth/navigation.ts';
import { ConnectionGuide, CopySnippet, initCommand } from './connection-guide.tsx';
import { canManage, tenantHeaders, useTenant } from './context.tsx';
import { Feedback, unwrap, useAction } from './feedback.tsx';
import { useIntegration, type Integration } from './integration.ts';
import { KeyForm } from './key-form.tsx';
import { useProject } from './project-shell.tsx';
import { useBrowserTime } from './use-browser-time.ts';

export function EmbedPage() {
  const { t } = useTranslation();
  const { role } = useTenant();
  const integration = useIntegration();
  return (
    <div className="space-y-7">
      <PageHeader title={t('dashboard.embed')} description={t('dashboard.embedDescription')} />
      {integration.isPending && <output>{t('common.loading')}</output>}
      {integration.isError && <Feedback error={accountError(integration.error)} />}
      {integration.data && <ConnectionGuide integration={integration.data} />}
      {canManage(role) ? (
        <KeyManagement integration={integration.data} />
      ) : (
        <p>{t('keys.noPermission')}</p>
      )}
    </div>
  );
}

type KeyCreation = AdminOperations['createKey']['requestBody']['content']['application/json'];

function KeyManagement({ integration }: { integration?: Integration }) {
  const now = useBrowserTime();
  const { t, i18n } = useTranslation();
  const expiryDate = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }),
    [i18n.language],
  );
  const { organizationId } = useTenant();
  const { id: projectId } = useProject();
  const client = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const action = useAction();
  const keyPrefix = ['tenant', organizationId, projectId, 'keys'];
  const keys = useInfiniteQuery({
    queryKey: keyPrefix,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ signal, pageParam }) =>
      unwrap(
        await admin.GET('/v1/projects/{projectId}/keys', {
          params: {
            path: { projectId },
            query: { limit: 50, ...(pageParam ? { cursor: pageParam } : {}) },
          },
          headers: tenantHeaders(organizationId),
          signal,
        }),
      ),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: keyPrefix }),
      client.invalidateQueries({ queryKey: ['tenant', organizationId, projectId, 'integration'] }),
    ]);
  }
  async function create(body: KeyCreation) {
    setToken(null);
    const created = unwrap(
      await admin.POST('/v1/projects/{projectId}/keys', {
        params: { path: { projectId } },
        headers: tenantHeaders(organizationId),
        body,
      }),
    );
    setToken(created.token);
    await refresh();
  }
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-semibold">{t('keys.title')}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t('keys.guidance')}</p>
      </div>
      {keys.isPending ? (
        <output>{t('common.loading')}</output>
      ) : keys.isError ? (
        <Feedback error={accountError(keys.error)} />
      ) : keys.data.pages[0]?.data.length ? (
        <ul className="divide-y rounded-lg border bg-background">
          {keys.data.pages
            .flatMap((page) => page.data)
            .map((key) => {
              const expires = key.expiresAt ? new Date(key.expiresAt) : null;
              const status = key.revokedAt
                ? 'revoked'
                : expires && expires <= now
                  ? 'expired'
                  : 'active';
              return (
                <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="wrap-anywhere font-medium">{key.name}</p>
                      <StatusBadge
                        tone={
                          status === 'active'
                            ? 'positive'
                            : status === 'expired'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {t(`keys.${status}`)}
                      </StatusBadge>
                    </div>
                    <p className="break-all font-mono text-xs text-muted-foreground">
                      {`${key.displayPrefix}…`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t(key.kind === 'secret' ? 'keys.secret' : 'keys.publishable')} ·{' '}
                      {expires ? expiryDate.format(expires) : t('keys.noExpiry')}
                    </p>
                  </div>
                  {!key.revokedAt && (
                    <Button
                      variant="outline"
                      disabled={action.busy}
                      onClick={() => setRevokeId(key.id)}
                    >
                      {t('keys.revoke')}
                    </Button>
                  )}
                </li>
              );
            })}
        </ul>
      ) : null}
      {keys.hasNextPage && (
        <Button
          variant="outline"
          onClick={() => {
            void keys.fetchNextPage();
          }}
          disabled={keys.isFetchingNextPage}
        >
          {t('common.more')}
        </Button>
      )}
      <Feedback error={action.error} />
      <details className="rounded-lg border bg-background p-5">
        <summary className="cursor-pointer font-medium">{t('keys.create')}</summary>
        <div className="mt-5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
          <KeyForm create={create} />
        </div>
      </details>
      {integration && <AgentConnection integration={integration} create={create} />}
      {token && (
        <KeyRevealDialog
          token={token}
          title={t('keys.revealTitle')}
          description={t('keys.revealDescription')}
          copyLabel={t('common.copy')}
          closeLabel={t('common.close')}
          copiedLabel={t('common.copied')}
          copyErrorLabel={t('common.copyError')}
          onClose={() => setToken(null)}
        />
      )}
      {revokeId && (
        <ConfirmDialog
          title={t('keys.revokeTitle')}
          description={t('keys.revokeDescription')}
          confirmLabel={t('keys.revoke')}
          cancelLabel={t('common.cancel')}
          onClose={() => setRevokeId(null)}
          onConfirm={() => {
            const keyId = revokeId;
            setRevokeId(null);
            action.run(async () => {
              const result = await admin.DELETE('/v1/projects/{projectId}/keys/{keyId}', {
                params: { path: { projectId, keyId } },
                headers: tenantHeaders(organizationId),
              });
              if (!result.response.ok) throw result.error;
              await refresh();
            });
          }}
        />
      )}
    </section>
  );
}

function AgentConnection({
  integration,
  create,
}: {
  integration: Integration;
  create: (body: KeyCreation) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const prompt = t('keys.agentConnection.prompt', {
    command: initCommand(integration),
    project: integration.project.id,
  });
  return (
    <details
      className="rounded-lg border bg-background p-5"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-medium">{t('keys.agentConnection.title')}</summary>
      <div className="mt-5 space-y-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
        <p>{t('keys.agentConnection.description')}</p>
        {!integration.publicKey && <p>{t('keys.noPublicKey')}</p>}
        {integration.project.allowedOrigins.length === 0 && (
          <p>{t('keys.agentConnection.origin')}</p>
        )}
        {open && <KeyForm create={create} agent />}
        <pre className="whitespace-pre-wrap break-words rounded-lg border p-3 text-sm">
          {prompt}
        </pre>
        <CopySnippet key={prompt} value={prompt} label={t('keys.agentConnection.copy')} />
      </div>
    </details>
  );
}
