'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth, useUser, useOrganization, useOrganizationList, useSession } from '@clerk/react';
import { Navigate, useLocation } from '../lib/router';
import { WorkspaceSkeleton } from '../components/ui/WorkspaceSkeleton';
import type { Project, Organization } from '../types/project';
import {
  isLocalhost,
  getSandboxState,
  getEnrichedSandboxProjects,
  updateSandboxOrganization,
  deleteSandboxOrganization,
  SANDBOX_EVENT
} from '../utils/localDemoStore';

export type ActiveOrgScope = 'all' | 'personal' | 'shared' | 'trash' | string;

export interface PendingClerkInvitation {
  id: string;
  clerkOrgId: string;
  orgName: string;
  role: string;
  createdAt?: string;
}

interface WorkspaceContextValue {
  userTier: 'free' | 'pro' | 'custom';
  workspaceLimit: number;
  isUnlimited: boolean;
  hasActiveSubscription: boolean;
  hasPolarCustomer: boolean;
  hasSharedAccess: boolean;
  googleConnected: boolean;
  clerkOrgId: string | null;
  clerkOrgName: string | null;
  clerkOrgRole: string | null;
  activeClerkMirrorOrg: Organization | null;
  preferredOrgRedirectPath: string | null;
  organizations: Organization[];
  pendingClerkInvitations: PendingClerkInvitation[];
  projects: Project[];
  trashedProjects: Project[];
  activeOrgId: ActiveOrgScope;
  setActiveOrgId: (scope: ActiveOrgScope) => void;
  loading: boolean;
  isSandboxMode: boolean;
  refreshWorkspace: () => Promise<void>;
  syncClerkOrganization: (targetClerkOrgId: string | null) => Promise<void>;
  acceptClerkInvitation: (invitationId: string) => Promise<{ ok: boolean; orgPath?: string; error?: string }>;
  updateOrganization: (
    org: Organization,
    updates: { name: string; description?: string | null }
  ) => Promise<{ ok: boolean; error?: string }>;
  removeOrganization: (org: Organization) => Promise<{ ok: boolean; error?: string }>;
  getProjectById: (id?: string) => Project | undefined;
  getOrganizationById: (id?: string) => Organization | undefined;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  userTier: 'free',
  workspaceLimit: 0,
  isUnlimited: false,
  hasActiveSubscription: false,
  hasPolarCustomer: false,
  hasSharedAccess: false,
  googleConnected: false,
  clerkOrgId: null,
  clerkOrgName: null,
  clerkOrgRole: null,
  activeClerkMirrorOrg: null,
  preferredOrgRedirectPath: null,
  organizations: [],
  pendingClerkInvitations: [],
  projects: [],
  trashedProjects: [],
  activeOrgId: 'all',
  setActiveOrgId: () => {},
  loading: true,
  isSandboxMode: false,
  refreshWorkspace: async () => {},
  syncClerkOrganization: async () => {},
  acceptClerkInvitation: async () => ({ ok: false }),
  updateOrganization: async () => ({ ok: false }),
  removeOrganization: async () => ({ ok: false }),
  getProjectById: () => undefined,
  getOrganizationById: () => undefined
});

export const useWorkspace = () => useContext(WorkspaceContext);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoaded, isSignedIn, orgId, orgRole, getToken } = useAuth();
  const { user } = useUser();
  const { organization: clerkOrg } = useOrganization();
  const { userMemberships, userInvitations, setActive } = useOrganizationList({
    userMemberships: { infinite: true },
    userInvitations: { infinite: true }
  });

  const [userTier, setUserTier] = useState<'free' | 'pro' | 'custom'>('free');
  const [workspaceLimit, setWorkspaceLimit] = useState<number>(0);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [hasPolarCustomer, setHasPolarCustomer] = useState(false);
  const [hasSharedAccess, setHasSharedAccess] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [trashedProjects, setTrashedProjects] = useState<Project[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<ActiveOrgScope>('all');
  const [loading, setLoading] = useState(true);
  const [clerkTimedOutLocally, setClerkTimedOutLocally] = useState(false);

  const localEnv = isLocalhost();
  const userId = user?.id || null;
  const userEmail = user?.primaryEmailAddress?.emailAddress || '';
  const hydratedCacheUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (!localEnv || isLoaded) return;
    const t = setTimeout(() => {
      setClerkTimedOutLocally(true);
    }, 1800);
    return () => clearTimeout(t);
  }, [localEnv, isLoaded]);

  const effectiveLoaded = isLoaded || clerkTimedOutLocally;
  const isSandboxMode = localEnv && effectiveLoaded && !isSignedIn;

  const loadWorkspace = useCallback(async () => {
    if (!effectiveLoaded) return;

    if (isSandboxMode) {
      const s = getSandboxState();
      const enriched = getEnrichedSandboxProjects();
      const activeList = enriched.filter((p) => p.status !== 'trashed');
      const trashedList = enriched.filter((p) => p.status === 'trashed');
      setUserTier(s.tier);
      setWorkspaceLimit(s.tier === 'custom' ? 100 : s.tier === 'pro' ? 10 : 0);
      setIsUnlimited(false);
      setHasPolarCustomer(false);
      setHasSharedAccess(false);
      setGoogleConnected(s.googleConnected);
      setOrganizations(
        (s.organizations || []).map((o) => ({
          ...o,
          projectCount: activeList.filter((p) => p.organization_id === o.id).length,
          trashedCount: trashedList.filter((p) => p.organization_id === o.id).length,
          memberCount: (o.members || []).length
        }))
      );
      setProjects(activeList);
      setTrashedProjects(trashedList);
      setLoading(false);
      return;
    }

    if (!isSignedIn || !userId) {
      try {
        if (hydratedCacheUserRef.current) {
          window.sessionStorage.removeItem(`gtm_ws_cache_v1_${hydratedCacheUserRef.current}`);
          hydratedCacheUserRef.current = null;
        }
      } catch (_) {}
      setOrganizations([]);
      setProjects([]);
      setTrashedProjects([]);
      setUserTier('free');
      setWorkspaceLimit(0);
      setIsUnlimited(false);
      setHasPolarCustomer(false);
      setHasSharedAccess(false);
      setGoogleConnected(false);
      setLoading(false);
      return;
    }

    const cacheKey = `gtm_ws_cache_v1_${userId}`;
    let hasWarmCache = hydratedCacheUserRef.current === userId;
    if (!hasWarmCache) {
      try {
        const rawCached = window.sessionStorage.getItem(cacheKey);
        if (rawCached) {
          const parsed = JSON.parse(rawCached);
          if (parsed && parsed.ts && Date.now() - parsed.ts < 5 * 60 * 1000) {
            if (parsed.userTier) setUserTier(parsed.userTier);
            setWorkspaceLimit(Number(parsed.workspaceLimit || 0));
            setIsUnlimited(Boolean(parsed.isUnlimited));
            setHasPolarCustomer(Boolean(parsed.hasPolarCustomer));
            setHasSharedAccess(Boolean(parsed.hasSharedAccess));
            setGoogleConnected(Boolean(parsed.googleConnected));
            if (Array.isArray(parsed.organizations)) setOrganizations(parsed.organizations);
            if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
            if (Array.isArray(parsed.trashedProjects)) setTrashedProjects(parsed.trashedProjects);
            hydratedCacheUserRef.current = userId;
            hasWarmCache = true;
            setLoading(false);
          }
        }
      } catch (_) {}
    }

    if (!hasWarmCache) {
      setLoading(true);
    }

    try {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const authHeaders = { Authorization: `Bearer ${token}` };
      const orgEndpoint = clerkOrg?.name
        ? `/api/organizations?clerkOrgName=${encodeURIComponent(clerkOrg.name)}`
        : '/api/organizations';

      // Fire all 4 workspace endpoints in parallel to avoid sequential round-trip waterfalls
      const [orgRes, meRes, authRes, projRes] = await Promise.all([
        fetch(orgEndpoint, { headers: authHeaders }),
        fetch(`/api/user/me?email=${encodeURIComponent(userEmail)}`, { headers: authHeaders }),
        fetch('/api/auth/status', { headers: authHeaders }),
        fetch('/api/projects', { headers: authHeaders })
      ]);

      const [orgData, meData, authData, projData] = await Promise.all([
        orgRes.json().catch(() => ({})),
        meRes.json().catch(() => ({})),
        authRes.json().catch(() => ({})),
        projRes.json().catch(() => ({}))
      ]);

      const nextTier = (meRes.ok && meData?.subscription_tier) ? meData.subscription_tier : 'free';
      const nextLimit = (meRes.ok && meData?.subscription_tier) ? Number(meData.workspace_limit || (meData.subscription_tier === 'free' ? 1 : 0)) : 1;
      const nextUnlimited = (meRes.ok && meData?.subscription_tier) ? Boolean(meData.is_unlimited) : false;
      const nextPolarCust = (meRes.ok && meData?.subscription_tier) ? Boolean(meData.has_polar_customer) : false;
      const nextShared = Boolean(meData?.has_shared_access);
      const nextGoogle = authRes.ok ? Boolean(authData?.hasAuth) : false;
      const nextOrgs = orgRes.ok && Array.isArray(orgData?.organizations) ? orgData.organizations : [];
      const nextProjects = projRes.ok && Array.isArray(projData?.projects) ? projData.projects : [];
      const nextTrashed = projRes.ok && Array.isArray(projData?.trashedProjects) ? projData.trashedProjects : [];

      if (meRes.ok && meData?.subscription_tier) {
        setUserTier(nextTier);
        setWorkspaceLimit(nextLimit);
        setIsUnlimited(nextUnlimited);
        setHasPolarCustomer(nextPolarCust);
      }
      setHasSharedAccess(nextShared);

      if (authRes.ok) {
        setGoogleConnected(nextGoogle);
      }
      if (orgRes.ok && Array.isArray(orgData?.organizations)) {
        setOrganizations(nextOrgs);
      }
      if (projRes.ok && Array.isArray(projData?.projects)) {
        setProjects(nextProjects);
        setTrashedProjects(nextTrashed);
      }

      if (meRes.ok && orgRes.ok && projRes.ok) {
        hydratedCacheUserRef.current = userId;
        try {
          window.sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              ts: Date.now(),
              userTier: nextTier,
              workspaceLimit: nextLimit,
              isUnlimited: nextUnlimited,
              hasPolarCustomer: nextPolarCust,
              hasSharedAccess: nextShared,
              googleConnected: nextGoogle,
              organizations: nextOrgs,
              projects: nextProjects,
              trashedProjects: nextTrashed
            })
          );
        } catch (_) {}
      }
    } catch (err) {
      console.error('Failed to load workspace context:', err);
    } finally {
      setLoading(false);
    }
  }, [effectiveLoaded, isSandboxMode, isSignedIn, userId, userEmail, getToken, orgId, clerkOrg?.name]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!isSandboxMode) return;
    const onSandboxUpdate = () => {
      const s = getSandboxState();
      const enriched = getEnrichedSandboxProjects();
      const activeList = enriched.filter((p) => p.status !== 'trashed');
      const trashedList = enriched.filter((p) => p.status === 'trashed');
      setUserTier(s.tier);
      setWorkspaceLimit(s.tier === 'custom' ? 100 : s.tier === 'pro' ? 10 : 0);
      setGoogleConnected(s.googleConnected);
      setOrganizations(
        (s.organizations || []).map((o) => ({
          ...o,
          projectCount: activeList.filter((p) => p.organization_id === o.id).length,
          trashedCount: trashedList.filter((p) => p.organization_id === o.id).length,
          memberCount: (o.members || []).length
        }))
      );
      setProjects(activeList);
      setTrashedProjects(trashedList);
    };
    window.addEventListener(SANDBOX_EVENT, onSandboxUpdate);
    return () => window.removeEventListener(SANDBOX_EVENT, onSandboxUpdate);
  }, [isSandboxMode]);

  const hasActiveSubscription = userTier === 'pro' || userTier === 'custom';
  const clerkOrgId = isSandboxMode ? null : orgId || null;
  const clerkOrgName = isSandboxMode ? null : clerkOrg?.name || null;
  const clerkOrgRole = isSandboxMode ? null : orgRole || null;

  const activeClerkMirrorOrg = useMemo(
    () => organizations.find((o) => clerkOrgId && o.clerk_org_id === clerkOrgId) || null,
    [organizations, clerkOrgId]
  );

  const preferredOrgRedirectPath = useMemo(() => {
    if (loading || !effectiveLoaded) return null;

    if (activeClerkMirrorOrg) {
      return `/organizations/${encodeURIComponent(activeClerkMirrorOrg.id)}`;
    }

    const personalCount = projects.filter(
      (p) => !p.organization_id && (p.accessSource || 'owner') === 'owner'
    ).length;
    const sharedCount = projects.filter((p) => p.accessSource && p.accessSource !== 'owner').length;
    const invitedOrg = organizations.find((o) => o.role && o.role !== 'owner');

    if (invitedOrg && (personalCount === 0 || !hasActiveSubscription)) {
      return `/organizations/${encodeURIComponent(invitedOrg.id)}`;
    }

    if (!hasActiveSubscription && organizations.length === 1 && personalCount === 0) {
      return `/organizations/${encodeURIComponent(organizations[0].id)}`;
    }

    if (!hasActiveSubscription && organizations.length === 0 && personalCount === 0 && sharedCount > 0) {
      return '/organization?scope=shared';
    }

    return null;
  }, [loading, effectiveLoaded, activeClerkMirrorOrg, projects, organizations, hasActiveSubscription]);

  const syncClerkOrganization = useCallback(
    async (targetClerkOrgId: string | null) => {
      if (isSandboxMode || !isSignedIn || !setActive) return;
      if (!targetClerkOrgId) {
        if (orgId) {
          try {
            await setActive({ organization: null });
          } catch (_) {}
        }
        return;
      }
      if (orgId === targetClerkOrgId) return;
      const isMember = userMemberships.data?.some((m) => m.organization.id === targetClerkOrgId);
      if (!isMember) return;
      try {
        await setActive({ organization: targetClerkOrgId });
      } catch (_) {}
    },
    [isSandboxMode, isSignedIn, setActive, orgId, userMemberships.data]
  );

  const getProjectById = useCallback(
    (id?: string) => {
      if (!id) return undefined;
      return projects.find((p) => p.id === id);
    },
    [projects]
  );

  const getOrganizationById = useCallback(
    (id?: string) => {
      if (!id) return undefined;
      return organizations.find((o) => o.id === id);
    },
    [organizations]
  );

  const pendingClerkInvitations = useMemo<PendingClerkInvitation[]>(() => {
    if (isSandboxMode || !isSignedIn) return [];
    const list = userInvitations?.data || [];
    return list
      .filter((inv: any) => inv && (!inv.status || inv.status === 'pending'))
      .map((inv: any) => ({
        id: String(inv.id || ''),
        clerkOrgId: String(inv.publicOrganizationData?.id || ''),
        orgName: String(inv.publicOrganizationData?.name || 'Organization'),
        role: String(inv.role || 'org:member'),
        createdAt: inv.createdAt ? String(inv.createdAt) : undefined
      }))
      .filter((inv) => Boolean(inv.id));
  }, [isSandboxMode, isSignedIn, userInvitations?.data]);

  const acceptClerkInvitation = useCallback(
    async (invitationId: string): Promise<{ ok: boolean; orgPath?: string; error?: string }> => {
      if (isSandboxMode) return { ok: false, error: 'Not supported in sandbox mode' };
      try {
        const inv: any = (userInvitations?.data || []).find((i: any) => i.id === invitationId);
        if (!inv) {
          return { ok: false, error: 'Invitation not found or already accepted.' };
        }
        const targetClerkOrgId = String(inv.publicOrganizationData?.id || '');
        if (typeof inv.accept === 'function') {
          await inv.accept();
        }
        if (targetClerkOrgId && setActive) {
          try {
            await setActive({ organization: targetClerkOrgId });
          } catch (_) {}
        }
        if (userMemberships?.revalidate) {
          await userMemberships.revalidate().catch(() => {});
        }
        if (userInvitations?.revalidate) {
          await userInvitations.revalidate().catch(() => {});
        }
        await loadWorkspace();

        let orgPath = '/organization';
        if (targetClerkOrgId) {
          const token = await getToken();
          if (token) {
            const orgRes = await fetch('/api/organizations', {
              headers: { Authorization: `Bearer ${token}` }
            });
            const orgJson = await orgRes.json().catch(() => ({}));
            const mirror = (orgJson?.organizations || []).find(
              (o: any) => o.clerk_org_id === targetClerkOrgId
            );
            if (mirror?.id) {
              orgPath = `/organizations/${encodeURIComponent(mirror.id)}`;
            }
          }
        }
        return { ok: true, orgPath };
      } catch (err: any) {
        const msg =
          err?.errors?.[0]?.longMessage ||
          err?.errors?.[0]?.message ||
          err?.message ||
          'Failed to accept organization invitation';
        return { ok: false, error: msg };
      }
    },
    [isSandboxMode, userInvitations, userMemberships, setActive, loadWorkspace, getToken]
  );

  const updateOrganization = useCallback(
    async (
      org: Organization,
      updates: { name: string; description?: string | null }
    ): Promise<{ ok: boolean; error?: string }> => {
      const nextName = updates.name.trim();
      if (!nextName) {
        return { ok: false, error: 'Organization name is required.' };
      }

      if (isSandboxMode) {
        updateSandboxOrganization(org.id, { name: nextName, description: updates.description ?? null });
        await loadWorkspace();
        return { ok: true };
      }

      try {
        const token = await getToken();
        if (!token) {
          return { ok: false, error: 'Authentication session missing. Please sign in again.' };
        }

        const res = await fetch('/api/organizations', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            action: 'update',
            id: org.id,
            name: nextName,
            description: updates.description ?? null
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Failed to update organization.' };
        }

        if (userMemberships.revalidate) {
          try {
            await userMemberships.revalidate();
          } catch (_) {}
        }

        await loadWorkspace();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'Failed to update organization.' };
      }
    },
    [isSandboxMode, getToken, userMemberships, loadWorkspace]
  );

  const removeOrganization = useCallback(
    async (org: Organization): Promise<{ ok: boolean; error?: string }> => {
      if (isSandboxMode) {
        deleteSandboxOrganization(org.id);
        await loadWorkspace();
        return { ok: true };
      }

      try {
        const nextOrgId = org.clerk_org_id
          ? userMemberships.data?.find((m) => m.organization.id !== org.clerk_org_id)?.organization.id || null
          : null;

        const token = await getToken();
        if (!token) {
          return { ok: false, error: 'Authentication session missing. Please sign in again.' };
        }

        const res = await fetch(`/api/organizations?id=${encodeURIComponent(org.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok && res.status !== 404) {
          const data = await res.json().catch(() => ({}));
          return { ok: false, error: data.error || 'Failed to delete organization' };
        }

        if (org.clerk_org_id && orgId === org.clerk_org_id && setActive) {
          try {
            await setActive({ organization: nextOrgId });
          } catch (_) {}
        }

        if (userMemberships.revalidate) {
          try {
            await userMemberships.revalidate();
          } catch (_) {}
        }
        if (userInvitations?.revalidate) {
          try {
            await userInvitations.revalidate();
          } catch (_) {}
        }

        await loadWorkspace();
        return { ok: true };
      } catch (err: any) {
        const msg =
          err?.errors?.[0]?.longMessage ||
          err?.errors?.[0]?.message ||
          err?.message ||
          'Failed to remove organization';
        return { ok: false, error: msg };
      }
    },
    [isSandboxMode, orgId, userMemberships, userInvitations, setActive, getToken, loadWorkspace]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        userTier,
        workspaceLimit,
        isUnlimited,
        hasActiveSubscription,
        hasPolarCustomer,
        hasSharedAccess,
        googleConnected,
        clerkOrgId,
        clerkOrgName,
        clerkOrgRole,
        activeClerkMirrorOrg,
        preferredOrgRedirectPath,
        organizations,
        pendingClerkInvitations,
        projects,
        trashedProjects,
        activeOrgId,
        setActiveOrgId,
        loading,
        isSandboxMode,
        refreshWorkspace: loadWorkspace,
        syncClerkOrganization,
        acceptClerkInvitation,
        updateOrganization,
        removeOrganization,
        getProjectById,
        getOrganizationById
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const SubscriptionGate: React.FC<{
  children: React.ReactNode;
  allowFree?: boolean;
}> = ({ children, allowFree = false }) => {
  const { isLoaded, isSignedIn, orgId } = useAuth();
  const { session } = useSession();
  const { hasActiveSubscription, hasSharedAccess, organizations, projects, loading, isSandboxMode } = useWorkspace();
  const location = useLocation();
  const [waitExpired, setWaitExpired] = useState(false);

  useEffect(() => {
    if (!isLocalhost() || isLoaded) return;
    const t = setTimeout(() => setWaitExpired(true), 1800);
    return () => clearTimeout(t);
  }, [isLoaded]);

  const ready = isLoaded || (isLocalhost() && waitExpired);

  if (!ready || loading) {
    return <WorkspaceSkeleton label="Loading organization workspace..." />;
  }

  if (!isSignedIn && !isSandboxMode) {
    return <Navigate to={`/sign-in?redirect_url=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (!isSandboxMode && session?.currentTask?.key === 'choose-organization') {
    return <Navigate to="/choose-organization" replace />;
  }

  return <>{children}</>;
};
