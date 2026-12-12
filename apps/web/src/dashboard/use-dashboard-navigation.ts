import { useLocation, useRouter } from '@tanstack/react-router';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Keep focus, the active brick and the mobile drawer in sync with history navigation. */
export function useDashboardNavigation() {
  const router = useRouter();
  const pathname = useLocation({ select: (location) => location.pathname });
  const main = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const markerY = useRef<number | undefined>(undefined);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  useEffect(() => router.subscribe('onResolved', () => setMenuPath(null)), [router]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeMenu = () => setMenuPath(null);
    const desktop = window.matchMedia('(min-width: 64rem)');
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeMenu();
        menuButton.current?.focus();
      }
    }
    desktop.addEventListener('change', closeMenu);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', closeMenu);
      document.removeEventListener('keydown', escape);
    };
  }, [menuOpen]);

  // Measure on departure, after asynchronously available links and any sidebar scrolling.
  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', () => {
        markerY.current = currentBrick(sidebarRef.current)?.getBoundingClientRect().top;
      }),
    [router],
  );

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return undefined;
    previousPath.current = pathname;
    main.current?.focus({ preventScroll: true });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    // Only animate the incoming screen. Never retain outgoing records or key reveals.
    const timing = { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' };
    const page = contentRef.current?.animate(
      [
        { opacity: 0.12, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      timing,
    );
    const marker = currentBrick(sidebarRef.current);
    const from = markerY.current;
    const top = marker?.getBoundingClientRect().top;
    const slide =
      marker && from && top && from !== top
        ? marker.animate(
            [{ transform: `translateY(${from - top}px)` }, { transform: 'none' }],
            timing,
          )
        : undefined;
    return () => {
      page?.cancel();
      slide?.cancel();
    };
  }, [pathname]);

  return {
    pathname,
    main,
    contentRef,
    sidebarRef,
    menuButton,
    menuOpen,
    toggleMenu: () => setMenuPath(menuOpen ? null : pathname),
  };
}

function currentBrick(sidebar: HTMLElement | null) {
  return sidebar?.querySelector<HTMLElement>('[aria-current="page"] .nav-brick');
}
