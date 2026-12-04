import { useState, useEffect, useCallback } from 'react';
import { PortalType, UserRole } from '../types';

export function roleToBasePath(role: UserRole): string {
  switch (role) {
    case 'customer':
      return '/customer';
    case 'delivery':
      return '/courier';
    case 'restaurant':
      return '/restaurant';
    case 'admin':
      return '/admin';
  }
}

export function portalToBasePath(portal: PortalType): string {
  switch (portal) {
    case 'customer':
      return '/customer';
    case 'courier':
      return '/courier';
    case 'restaurant':
      return '/restaurant';
    case 'admin':
      return '/admin';
  }
}

export function detectPortalFromPath(pathname: string): PortalType {
  if (pathname.startsWith('/courier')) return 'courier';
  if (pathname.startsWith('/restaurant')) return 'restaurant';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'customer';
}

export function isLoginPath(pathname: string): boolean {
  return (
    pathname === '/customer/login' ||
    pathname === '/courier/login' ||
    pathname === '/restaurant/login' ||
    pathname === '/admin/login'
  );
}

export function navigateTo(path: string, replace = false) {
  if (window.location.pathname === path) return;
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function usePathname() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPop = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    navigateTo(path, replace);
  }, []);

  return { pathname, navigate };
}
