import { useEffect, useState } from 'react';

export type AppPage = 'pembeli' | 'pedagang' | 'kurir' | 'admin' | 'login';

export function resolvePageFromPath(pathname: string): AppPage {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (clean === '/pedagang' || clean.startsWith('/pedagang/')) return 'pedagang';
  if (clean === '/kurir' || clean.startsWith('/kurir/')) return 'kurir';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  if (clean === '/login' || clean.startsWith('/login/')) return 'login';
  return 'pembeli';
}

export function getRoleHomePath(role: 'pedagang' | 'kurir' | 'admin'): string {
  return `/${role}`;
}

export function navigateTo(path: string): void {
  if (window.location.pathname === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function useAppRoute(): { pathname: string; page: AppPage; navigate: (path: string) => void } {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return {
    pathname,
    page: resolvePageFromPath(pathname),
    navigate: navigateTo,
  };
}
