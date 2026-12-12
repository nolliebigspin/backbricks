import { BrickStack, PageHeader } from '@backbricks/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, CodeXml, Globe2, Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { moduleNavigation } from '../modules/registry.ts';
import { moduleIcons } from './nav-link.tsx';
import { useOperationalModules } from './operational-modules.ts';
import { useProject } from './project-shell.tsx';

/** Keep available modules prominent and project-wide tools together. */
export function ProjectOverview() {
  const { t } = useTranslation();
  const project = useProject();
  const modules = useOperationalModules();
  const tools = [
    {
      to: '/projects/$projectId/embed',
      label: t('dashboard.embed'),
      summary: t('dashboard.embedDescription'),
      icon: CodeXml,
    },
    {
      to: '/projects/$projectId/settings',
      label: t('dashboard.settings'),
      summary: t('dashboard.settingsDescription'),
      icon: Settings2,
    },
  ] as const;
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-5 wrap-anywhere">
          <PageHeader title={project.name} description={t('projects.overview')} />
          <dl className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <dt className="flex items-center gap-2 font-semibold">
              <Globe2 aria-hidden className="size-4 text-muted-foreground" />
              {t('projects.domains')}
            </dt>
            <dd className="text-muted-foreground">
              {project.allowedOrigins.join(', ') || t('projects.allDomains')}
            </dd>
          </dl>
        </div>
        <BrickStack className="hidden w-64 shrink-0 sm:block" />
      </div>
      {modules.data?.length === 0 && <p>{t('projects.noModules')}</p>}
      <ul className="module-grid grid gap-4">
        {moduleNavigation(project.id, modules.data ?? []).map((item) => {
          const Icon = moduleIcons[item.type];
          return (
            <li key={item.type}>
              <Link
                to={item.href}
                className="project-tile flex h-full flex-col gap-2 rounded-xl border bg-card p-6"
              >
                <span className="mb-4 flex items-start justify-between">
                  <span className="tile-icon">
                    <Icon aria-hidden />
                  </span>
                  <ArrowUpRight aria-hidden className="tile-arrow size-5 text-muted-foreground" />
                </span>
                <span className="font-heading text-xl font-semibold">{t(item.labelKey)}</span>
                <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
                  {t(item.summaryKey)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className="divide-y rounded-xl border bg-card">
        {tools.map(({ to, label, summary, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              params={{ projectId: project.id }}
              className="project-tool flex items-center gap-4 rounded-xl p-5 hover:bg-muted/50 sm:px-6"
            >
              <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="space-y-1">
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted-foreground">{summary}</span>
              </span>
              <ArrowRight
                className="tile-arrow ml-auto size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
