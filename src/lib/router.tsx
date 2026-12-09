'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import NextLink from 'next/link';
import {
  usePathname,
  useSearchParams,
  useRouter,
  useParams as useNextParams,
} from 'next/navigation';

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
  prefetch?: boolean;
}

function isExternalHref(href: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(href);
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ to, replace, prefetch, children, ...rest }, ref) => {
    if (isExternalHref(to)) {
      return (
        <a ref={ref} href={to} {...rest}>
          {children}
        </a>
      );
    }
    return (
      <NextLink ref={ref} href={to} replace={replace} prefetch={prefetch} {...rest}>
        {children}
      </NextLink>
    );
  }
);
Link.displayName = 'Link';

export interface NavLinkRenderProps {
  isActive: boolean;
}

export interface NavLinkProps extends Omit<LinkProps, 'className'> {
  end?: boolean;
  className?: string | ((props: NavLinkRenderProps) => string);
}

export const NavLink = React.forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ to, end = false, className, children, ...rest }, ref) => {
    const pathname = usePathname() || '/';
    const targetPath = to.split('?')[0].split('#')[0] || '/';
    const isActive = end
      ? pathname === targetPath
      : pathname === targetPath || (targetPath !== '/' && pathname.startsWith(targetPath + '/'));

    const resolvedClassName =
      typeof className === 'function' ? className({ isActive }) : className;

    return (
      <Link ref={ref} to={to} className={resolvedClassName} {...rest}>
        {children}
      </Link>
    );
  }
);
NavLink.displayName = 'NavLink';

export const Navigate: React.FC<{ to: string; replace?: boolean }> = ({ to, replace = false }) => {
  const router = useRouter();
  useEffect(() => {
    if (isExternalHref(to)) {
      if (replace) window.location.replace(to);
      else window.location.assign(to);
      return;
    }
    if (replace) router.replace(to);
    else router.push(to);
  }, [to, replace, router]);
  return null;
};

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string | number, options?: { replace?: boolean }) => {
      if (typeof to === 'number') {
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      if (isExternalHref(to)) {
        if (options?.replace) window.location.replace(to);
        else window.location.assign(to);
        return;
      }
      if (options?.replace) router.replace(to);
      else router.push(to);
    },
    [router]
  );
}

export function useLocation() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const [hash, setHash] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash || '');
    syncHash();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, [pathname]);

  const searchStr = searchParams ? searchParams.toString() : '';
  const search = searchStr ? `?${searchStr}` : '';

  return useMemo(
    () => ({
      pathname,
      search,
      hash,
    }),
    [pathname, search, hash]
  );
}

export function useParams<T extends Record<string, string | string[] | undefined> = Record<string, string | undefined>>() {
  return useNextParams() as T;
}
