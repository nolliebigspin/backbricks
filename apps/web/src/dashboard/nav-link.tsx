import { BrickMarker } from '@backbricks/ui';
import { Link } from '@tanstack/react-router';
import { FolderClosed, Inbox, MessagesSquare, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { dashboardModules } from '../modules/registry.ts';

export const moduleIcons = {
  forms: Inbox,
  uploads: FolderClosed,
  reviews: MessagesSquare,
} satisfies Record<(typeof dashboardModules)[number]['type'], LucideIcon>;

export function NavSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label}>
      <ul className="space-y-1">{children}</ul>
    </nav>
  );
}

export function NavLink({
  href,
  exact = false,
  icon: Icon,
  children,
}: {
  href: string;
  exact?: boolean;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        to={href}
        activeOptions={{ exact, includeSearch: false }}
        className="dashboard-link flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
      >
        <Icon aria-hidden className="size-4.5 shrink-0" />
        {children}
        <span className="nav-brick ml-auto flex">
          <BrickMarker active />
        </span>
      </Link>
    </li>
  );
}
