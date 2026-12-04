/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { User } from './types';
import { api } from './api';
import { useLanguage } from './i18n/LanguageContext';
import {
  detectPortalFromPath,
  isLoginPath,
  portalToBasePath,
  roleToBasePath,
  usePathname,
} from './utils/router';
import { CustomerApp } from './apps/customer/CustomerApp';
import { CustomerLoginPage } from './apps/customer/CustomerLoginPage';
import { CourierApp } from './apps/courier/CourierApp';
import { CourierLoginPage } from './apps/courier/CourierLoginPage';
import { RestaurantApp } from './apps/restaurant/RestaurantApp';
import { RestaurantLoginPage } from './apps/restaurant/RestaurantLoginPage';
import { AdminApp } from './apps/admin/AdminApp';
import { AdminLoginPage } from './apps/admin/AdminLoginPage';

const CUSTOMER_PROTECTED_PREFIXES = ['/customer/orders', '/customer/profile', '/customer/support'];

export default function App() {
  const { lang } = useLanguage();
  const { pathname, navigate } = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Restore authenticated session unconditionally from HttpOnly cookie
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const res = await api.getMe();
        if (active) setUser(res.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  // Normalize root URL and enforce strict URL-level role isolation
  useEffect(() => {
    if (authChecking) return;

    if (pathname === '/' || pathname === '') {
      if (user) {
        navigate(roleToBasePath(user.role), true);
      } else {
        navigate('/customer', true);
      }
      return;
    }

    if (user) {
      const expectedBase = roleToBasePath(user.role);
      const isAuthorizedPath =
        pathname === expectedBase || pathname.startsWith(`${expectedBase}/`);

      if (!isAuthorizedPath || isLoginPath(pathname)) {
        navigate(expectedBase, true);
      }
      return;
    }

    // Unauthenticated route guards
    const portal = detectPortalFromPath(pathname);
    if (portal === 'courier' && pathname !== '/courier/login') {
      navigate('/courier/login', true);
      return;
    }
    if (portal === 'restaurant' && pathname !== '/restaurant/login') {
      navigate('/restaurant/login', true);
      return;
    }
    if (portal === 'admin' && pathname !== '/admin/login') {
      navigate('/admin/login', true);
      return;
    }
    if (
      portal === 'customer' &&
      CUSTOMER_PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
    ) {
      navigate('/customer/login', true);
    }
  }, [authChecking, pathname, user, navigate]);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    navigate(roleToBasePath(loggedInUser.role), true);
  };

  const handleLogout = async () => {
    const portal = detectPortalFromPath(pathname);
    try {
      await api.logout();
    } catch {
      // Proceed cleanly even if cookie was already cleared
    }
    setUser(null);
    navigate(`${portalToBasePath(portal)}/login`, true);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white font-black text-base flex items-center justify-center mx-auto">
            {lang === 'ar' ? 'ك' : 'K'}
          </div>
          <p className="text-xs font-bold text-stone-500">
            {lang === 'ar' ? 'جاري التحقق من الجلسة...' : 'Vérification de session...'}
          </p>
        </div>
      </div>
    );
  }

  // Authenticated users are strictly bound to their own interface
  if (user) {
    switch (user.role) {
      case 'customer':
        return (
          <CustomerApp
            user={user}
            pathname={pathname.startsWith('/customer') ? pathname : '/customer'}
            onNavigate={navigate}
            onUserUpdated={setUser}
            onLogout={handleLogout}
          />
        );
      case 'delivery':
        return (
          <CourierApp
            user={user}
            pathname={pathname.startsWith('/courier') ? pathname : '/courier'}
            onNavigate={navigate}
            onUserUpdated={setUser}
            onLogout={handleLogout}
          />
        );
      case 'restaurant':
        return (
          <RestaurantApp
            user={user}
            pathname={pathname.startsWith('/restaurant') ? pathname : '/restaurant'}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        );
      case 'admin':
        return (
          <AdminApp
            user={user}
            pathname={pathname.startsWith('/admin') ? pathname : '/admin'}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        );
    }
  }

  // Unauthenticated portal routing
  if (pathname === '/courier/login' || pathname.startsWith('/courier')) {
    return <CourierLoginPage onSuccess={handleLoginSuccess} />;
  }

  if (pathname === '/restaurant/login' || pathname.startsWith('/restaurant')) {
    return <RestaurantLoginPage onSuccess={handleLoginSuccess} />;
  }

  if (pathname === '/admin/login' || pathname.startsWith('/admin')) {
    return <AdminLoginPage onSuccess={handleLoginSuccess} />;
  }

  if (pathname === '/customer/login') {
    return (
      <CustomerLoginPage
        onSuccess={handleLoginSuccess}
        onBackToStore={() => navigate('/customer')}
      />
    );
  }

  // Public customer storefront (/customer)
  return (
    <CustomerApp
      user={null}
      pathname={pathname.startsWith('/customer') ? pathname : '/customer'}
      onNavigate={navigate}
      onUserUpdated={setUser}
      onLogout={handleLogout}
    />
  );
}
