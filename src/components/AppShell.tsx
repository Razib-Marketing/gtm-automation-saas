// @ts-nocheck
'use client';

import React, { Suspense, useEffect, useCallback } from 'react';
import { ClerkProvider } from '@clerk/react';
import { dark } from '@clerk/ui/themes';
import { AnimatePresence } from 'framer-motion';
import { Navbar } from './layout/Navbar';
import { Sidebar } from './layout/Sidebar';
import { FooterSection } from './sections/FooterSection';
import { WorkspaceProvider } from '../context/WorkspaceContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { CookieConsent } from './ui/CookieConsent';
import { AccessibilityWidgetTheme } from './ui/AccessibilityWidgetTheme';
import { WorkspaceSkeleton } from './ui/WorkspaceSkeleton';
import { usePathname } from 'next/navigation';
import { useNavigate } from '../lib/router';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: any }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', background: '#111', color: '#ff4444', minHeight: '100vh', fontFamily: 'monospace' }}>
          <h2>React Rendering Error</h2>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#222', padding: '1rem', borderRadius: '4px' }}>
            {this.state.error && this.state.error.toString()}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: '0.5rem 1rem', marginTop: '1rem', background: '#333', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Refresh Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsuZ3Rtb2JzZXJ2ZXIuY29tJA';

const INNER_APP_PREFIXES = [
  '/organization',
  '/organizations',
  '/access',
  '/billing',
  '/onboarding',
  '/dashboard',
  '/observer',
  '/projects',
  '/analytics',
  '/settings',
  '/support',
];

const AppLayoutContent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname() || '/';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isMarketingDomain = hostname === 'gtmobserver.com' || hostname === 'www.gtmobserver.com';

  const isInnerApp = INNER_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const isAuthPage =
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/choose-organization');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const search = window.location.search || '';
    const hasClerkInvite = search.includes('__clerk_ticket') || search.includes('__clerk_invitation_token');

    if (hasClerkInvite && !pathname.startsWith('/sign-up') && !pathname.startsWith('/sign-in')) {
      const targetBase = isMarketingDomain ? 'https://app.gtmobserver.com' : '';
      window.location.replace(`${targetBase}/sign-up${search}${window.location.hash || ''}`);
      return;
    }

    if (isMarketingDomain && isInnerApp) {
      window.location.replace(
        `https://app.gtmobserver.com${pathname}${search}${window.location.hash}`
      );
    }
  }, [pathname, isMarketingDomain, isInnerApp]);

  useEffect(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    if (hash) {
      setTimeout(() => {
        const id = hash.replace('#', '');
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }

    if (typeof window !== 'undefined') {
      const currentPath = pathname;
      const host = window.location.hostname;
      const isApp = host === 'app.gtmobserver.com' || host === 'dashboard.gtmobserver.com';
      const cleanPath = currentPath === '' ? '/' : currentPath;
      const canonicalHref = isApp
        ? `https://app.gtmobserver.com${cleanPath}`
        : `https://gtmobserver.com${cleanPath === '/' ? '/' : cleanPath}`;

      let canonicalLink = document.querySelector('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonicalHref);

      const ogUrl = document.querySelector('meta[property="og:url"]');
      if (ogUrl) ogUrl.setAttribute('content', canonicalHref);

      const twitterUrl = document.querySelector('meta[name="twitter:url"]');
      if (twitterUrl) twitterUrl.setAttribute('content', canonicalHref);
    }
  }, [pathname]);

  const content = isAuthPage ? (
    children
  ) : (
    <AnimatePresence mode="wait">
      <React.Fragment key={pathname}>{children}</React.Fragment>
    </AnimatePresence>
  );

  return (
    <div className="app-wrapper">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {!isInnerApp && !isAuthPage && <Navbar />}

      {isInnerApp ? (
        <Suspense fallback={<WorkspaceSkeleton label="Loading GTMObserver..." />}>
          <WorkspaceProvider>
            <div className="inner-app-layout">
              <Sidebar />
              <main id="main-content" tabIndex={-1} className="inner-main-content">
                {content}
              </main>
            </div>
          </WorkspaceProvider>
        </Suspense>
      ) : (
        <main id="main-content" tabIndex={-1} className="main-content">
          {isAuthPage ? (
            <Suspense fallback={<WorkspaceSkeleton label="Loading GTMObserver..." />}>
              {content}
            </Suspense>
          ) : (
            content
          )}
        </main>
      )}

      {!isInnerApp && !isAuthPage && <FooterSection />}
      <CookieConsent />
      <AccessibilityWidgetTheme />
    </div>
  );
};

const ClerkProviderWithTheme: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';

  const navigateWithOriginCheck = useCallback(
    (to: string, replace = false) => {
      if (/^https?:\/\//i.test(to)) {
        try {
          const target = new URL(to);
          if (target.origin !== window.location.origin) {
            if (replace) {
              window.location.replace(to);
            } else {
              window.location.assign(to);
            }
            return;
          }
          navigate(`${target.pathname}${target.search}${target.hash}`, { replace });
          return;
        } catch (_) {
          window.location.assign(to);
          return;
        }
      }
      navigate(to, { replace });
    },
    [navigate]
  );

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to) => navigateWithOriginCheck(to, false)}
      routerReplace={(to) => navigateWithOriginCheck(to, true)}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/organization"
      signUpFallbackRedirectUrl="/organization"
      afterSignOutUrl="https://gtmobserver.com"
      taskUrls={{ 'choose-organization': '/choose-organization' }}
      allowedRedirectOrigins={[
        'https://gtmobserver.com',
        'https://www.gtmobserver.com',
        'https://app.gtmobserver.com',
        'https://dashboard.gtmobserver.com',
      ]}
      appearance={{
        theme: isLight ? undefined : dark,
        variables: {
          colorPrimary: isLight ? '#007A87' : '#00F0FF',
          colorBackground: isLight ? '#FFFFFF' : '#121212',
          colorForeground: isLight ? '#0F172A' : '#FFFFFF',
        },
      }}
    >
      <ErrorBoundary>
        <AppLayoutContent>{children}</AppLayoutContent>
      </ErrorBoundary>
    </ClerkProvider>
  );
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ThemeProvider>
      <ClerkProviderWithTheme>{children}</ClerkProviderWithTheme>
    </ThemeProvider>
  );
};
