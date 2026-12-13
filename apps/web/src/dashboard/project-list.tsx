import { Button, PageHeader } from '@backbricks/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowUpRight, Globe2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { admin } from '../auth/client.ts';
import { accountError } from '../auth/navigation.ts';
import { canManage, tenantHeaders, useTenant } from './context.tsx';
import { Feedback, unwrap } from './feedback.tsx';
import { ProjectForm } from './project-form.tsx';
import { useProjects } from './projects.ts';

export function ProjectList() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { organizationId, role } = useTenant();
  const projects = useProjects();
  return (
    <section className="space-y-6">
      <PageHeader
        title={t('dashboard.projects')}
        description={t('dashboard.projectsDescription')}
      />
      {projects.isPending ? (
        <output>{t('common.loading')}</output>
      ) : projects.isError ? (
        <Feedback error={accountError(projects.error)} />
      ) : (
        <ul className="grid gap-3 empty:hidden sm:grid-cols-2">
          {projects.data.pages
            .flatMap((page) => page.data)
            .map((project) => (
              <li key={project.id}>
                <Link
                  className="project-tile flex h-full items-center gap-4 rounded-xl border bg-card p-5"
                  to="/projects/$projectId"
                  params={{ projectId: project.id }}
                >
                  <span className="tile-icon">
                    <Globe2 aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-heading text-lg font-semibold wrap-anywhere">
                      {project.name}
                    </span>
                    <span className="block text-sm wrap-anywhere text-muted-foreground">
                      {project.slug}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="tile-arrow ml-auto size-5 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            ))}
        </ul>
      )}
      {projects.data?.pages[0]?.data.length === 0 && <p>{t('projects.empty')}</p>}
      {projects.hasNextPage && (
        <Button
          variant="outline"
          disabled={projects.isFetchingNextPage}
          onClick={() => {
            void projects.fetchNextPage();
          }}
        >
          {t('common.more')}
        </Button>
      )}
      {canManage(role) && (
        <details className="rounded-lg border bg-background p-5">
          <summary className="cursor-pointer font-medium">{t('projects.create')}</summary>
          <div className="mt-5">
            <ProjectForm
              save={async (body) => {
                const project = unwrap(
                  await admin.POST('/v1/projects', {
                    body,
                    headers: tenantHeaders(organizationId),
                  }),
                );
                await navigate({ to: '/projects/$projectId', params: { projectId: project.id } });
              }}
            />
          </div>
        </details>
      )}
    </section>
  );
}
