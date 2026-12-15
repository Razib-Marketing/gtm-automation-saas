'use client';

import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from '../../lib/router';
import { UserButton, useClerk, useUser } from '@clerk/react';
import {
  LayoutDashboard,
  FolderKanban,
  BarChart3,
  Settings,
  HelpCircle,
  Activity,
  ArrowLeft,
  PlusCircle,
  CreditCard,
  Code2,
  Sliders,
  Layers,
  Menu,
  X,
  ShieldCheck,
  Trash2,
  Building2,
  ChevronDown,
  Users,
  Plus,
  LogOut
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { getWebsiteTypeMeta } from '../../types/project';
import './Sidebar.css';

export const Sidebar: React.FC = () => {
  const { user } = useUser();
  const { signOut, openCreateOrganization } = useClerk();
  const location = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const {
    userTier,
    hasActiveSubscription,
    hasSharedAccess,
    organizations,
    projects,
    trashedProjects,
    isSandboxMode,
    getProjectById,
    getOrganizationById
  } = useWorkspace();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false
  );

  const openBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)/);
  const activeProjectId = projectMatch ? decodeURIComponent(projectMatch[1]) : null;
  const activeProject = activeProjectId ? getProjectById(activeProjectId) : undefined;
  const isProjectMode = Boolean(activeProjectId);

  const orgMatch = !isProjectMode ? location.pathname.match(/^\/organizations\/([^/]+)/) : null;
  const activeScopedOrgId = orgMatch ? decodeURIComponent(orgMatch[1]) : null;
  const activeScopedOrg = activeScopedOrgId ? getOrganizationById(activeScopedOrgId) : undefined;
  const isOrgScopedMode = Boolean(activeScopedOrgId);

  const typeMeta = activeProject ? getWebsiteTypeMeta(activeProject.website_type) : null;

  const personalCount = projects.filter((p) => !p.organization_id && (p.accessSource || 'owner') === 'owner').length;
  const sharedCount = projects.filter((p) => p.accessSource && p.accessSource !== 'owner').length;
  const scopedOrgTrashedCount = activeScopedOrgId
    ? trashedProjects.filter((p) => p.organization_id === activeScopedOrgId).length
    : 0;
  const scopedOrgActiveCount = activeScopedOrgId
    ? projects.filter((p) => p.organization_id === activeScopedOrgId).length
    : 0;
  const showAllProjects =
    organizations.length > 1 || (organizations.length === 1 && (personalCount > 0 || sharedCount > 0));
  const showPersonal = personalCount > 0 || organizations.length === 0;
  const activeTrashCount = activeScopedOrgId ? scopedOrgTrashedCount : trashedProjects.length;
  const canCreateInScopedOrg = activeScopedOrg?.role !== 'viewer';

  const currentSearch = new URLSearchParams(location.search);
  const currentOrgScopeParam = currentSearch.get('scope');
  const currentOrgTabParam = currentSearch.get('tab');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(max-width: 1023px)');
    const onChange = (e: MediaQueryListEvent) => {
      setIsMobileViewport(e.matches);
      if (!e.matches) {
        setDrawerOpen(false);
      }
    };
    setIsMobileViewport(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const mainEl = document.getElementById('main-content') as (HTMLElement & { inert?: boolean }) | null;
    if (drawerOpen && isMobileViewport) {
      wasOpenRef.current = true;
      if (mainEl) mainEl.inert = true;
      requestAnimationFrame(() => closeBtnRef.current?.focus());

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setDrawerOpen(false);
        }
      };
      document.addEventListener('keydown', onKeyDown);
      return () => {
        if (mainEl) mainEl.inert = false;
        document.removeEventListener('keydown', onKeyDown);
      };
    } else {
      if (mainEl) mainEl.inert = false;
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        openBtnRef.current?.focus();
      }
    }
  }, [drawerOpen, isMobileViewport]);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <>
      {/* Sticky Top Header shown below 1024px */}
      <header className="mobile-app-topbar">
        <button
          ref={openBtnRef}
          type="button"
          className="mobile-drawer-toggle"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="app-sidebar-drawer"
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        <div className="mobile-app-topbar-center">
          <img src="/gtmobserver-icon.webp" alt="" aria-hidden="true" style={{ width: '24px', height: '24px', flexShrink: 0 }} />
          <div className="mobile-app-context-text">
            <span className="mobile-app-context-title">
              {isProjectMode
                ? activeProject?.name || 'Project Workspace'
                : isOrgScopedMode
                ? activeScopedOrg?.name || 'Organization Workspace'
                : 'Organization'}
            </span>
            <span className="mobile-app-context-sub">
              {isProjectMode
                ? 'PROJECT'
                : isOrgScopedMode
                ? 'CLIENT ORG'
                : `${userTier.toUpperCase()} PLAN`}
            </span>
          </div>
        </div>

        <div className="mobile-app-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <ThemeToggle compact />
          {isProjectMode ? (
            <Link
              to={activeProject?.organization_id ? `/organizations/${encodeURIComponent(activeProject.organization_id)}` : '/organization'}
              className="mobile-topbar-quick-btn"
              title="Back"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Org</span>
            </Link>
          ) : isOrgScopedMode ? (
            canCreateInScopedOrg ? (
              <Link
                to={`/onboarding?orgId=${encodeURIComponent(activeScopedOrgId || '')}`}
                className="mobile-topbar-quick-btn accent"
                title="New Project in Organization"
              >
                <PlusCircle size={16} aria-hidden="true" />
                <span>Add</span>
              </Link>
            ) : null
          ) : (
            <Link to="/onboarding" className="mobile-topbar-quick-btn accent" title="New Project">
              <PlusCircle size={16} aria-hidden="true" />
              <span>New</span>
            </Link>
          )}
        </div>
      </header>

      {drawerOpen && isMobileViewport && (
        <div
          className="sidebar-backdrop"
          onClick={closeDrawer}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar-drawer"
        className={`global-sidebar ${drawerOpen ? 'open' : ''}`}
        role={isMobileViewport && drawerOpen ? 'dialog' : undefined}
        aria-modal={isMobileViewport && drawerOpen ? true : undefined}
        aria-label="Workspace navigation"
      >
        <div className="sidebar-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.65rem' }}>
          <div className="sidebar-brand-row">
            <a
              href={isSandboxMode ? '/' : 'https://gtmobserver.com'}
              title="Back to GTMObserver Home"
              style={{ display: 'inline-block' }}
            >
              <img src="/gtmobserver-logo.webp" alt="GTMObserver Logo" style={{ height: '34px', width: 'auto' }} />
            </a>

            <button
              ref={closeBtnRef}
              type="button"
              className="sidebar-close-btn"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {isProjectMode ? (
            <div className="sidebar-project-context">
              <Link
                to={
                  activeProject?.organization_id
                    ? `/organizations/${encodeURIComponent(activeProject.organization_id)}`
                    : '/organization'
                }
                onClick={closeDrawer}
                className="sidebar-back-org"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>
                  {activeProject?.organization_name
                    ? `Back to ${activeProject.organization_name}`
                    : 'All Projects (Organization)'}
                </span>
              </Link>
              <div className="sidebar-active-project-card">
                <div className="sidebar-active-project-top">
                  <span className="sidebar-scope-label">PROJECT WORKSPACE</span>
                  {typeMeta && (
                    <span
                      className="sidebar-type-dot"
                      style={{
                        color: typeMeta.color,
                        borderColor: `${typeMeta.color}44`,
                        background: `${typeMeta.color}18`
                      }}
                    >
                      {typeMeta.badge}
                    </span>
                  )}
                </div>
                <div className="sidebar-active-project-name" title={activeProject?.name || activeProjectId || ''}>
                  {activeProject?.name || 'Project Workspace'}
                </div>
                {activeProject && (
                  <div className="sidebar-active-project-bindings">
                    <span>{activeProject.gtm_container_public_id || 'GTM Unlinked'}</span>
                    <span>•</span>
                    <span>
                      {activeProject.ga4_property_id
                        ? activeProject.ga4_property_id.replace('properties/', 'GA4: ')
                        : 'GA4 Unlinked'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div className="sidebar-scope-pill org">
                <Layers size={12} aria-hidden="true" />
                <span>{activeScopedOrg ? 'ORGANIZATION' : 'WORKSPACE'}</span>
                <span className={`sidebar-tier-tag ${hasActiveSubscription ? 'paid' : 'free'}`}>
                  {userTier.toUpperCase()}
                </span>
              </div>
              {activeScopedOrg && (
                <div className="sidebar-active-project-card">
                  <div className="sidebar-active-project-top">
                    <span className="sidebar-scope-label">ACTIVE ORG</span>
                    <span
                      className="sidebar-type-dot"
                      style={{
                        color: '#00F0FF',
                        borderColor: 'rgba(0, 240, 255, 0.35)',
                        background: 'rgba(0, 240, 255, 0.12)'
                      }}
                    >
                      {scopedOrgActiveCount} Sites
                    </span>
                  </div>
                  <div className="sidebar-active-project-name" title={activeScopedOrg.name}>
                    {activeScopedOrg.name}
                  </div>
                  <div className="sidebar-active-project-bindings">
                    <span>{activeScopedOrg.memberCount ?? activeScopedOrg.members?.length ?? 1} member(s)</span>
                    <span>•</span>
                    <span style={{ textTransform: 'uppercase' }}>{activeScopedOrg.role || 'owner'}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {isProjectMode ? (
          <nav className="sidebar-nav" aria-label="Project Workspace Navigation">
            <NavLink
              to={`/projects/${activeProjectId}/dashboard`}
              onClick={closeDrawer}
              className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard size={19} aria-hidden="true" />
              <span>Project Overview</span>
            </NavLink>
            <NavLink
              to={`/projects/${activeProjectId}/gtm`}
              onClick={closeDrawer}
              className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            >
              <Code2 size={19} aria-hidden="true" />
              <span>GTM Automation &amp; Audit</span>
            </NavLink>
            <NavLink
              to={`/projects/${activeProjectId}/observer`}
              onClick={closeDrawer}
              className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            >
              <Activity size={19} aria-hidden="true" />
              <span>GA4 Observer &amp; Audit</span>
            </NavLink>
            <NavLink
              to={`/projects/${activeProjectId}/analytics`}
              onClick={closeDrawer}
              className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            >
              <BarChart3 size={19} aria-hidden="true" />
              <span>Project Analytics</span>
            </NavLink>
            <NavLink
              to={`/projects/${activeProjectId}/settings`}
              onClick={closeDrawer}
              className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            >
              <Sliders size={19} aria-hidden="true" />
              <span>Project Settings</span>
            </NavLink>
          </nav>
        ) : (
          <nav className="sidebar-nav" aria-label="Workspace Navigation">
            <div className="sidebar-section-header">
              <span className="sidebar-section-label">Workspaces</span>
              <button
                type="button"
                className={`sidebar-org-chevron-btn compact ${orgMenuOpen ? 'open' : ''}`}
                onClick={() => setOrgMenuOpen((prev) => !prev)}
                aria-expanded={orgMenuOpen}
                aria-label="Toggle workspaces list"
              >
                <ChevronDown size={14} aria-hidden="true" />
              </button>
            </div>

            {orgMenuOpen && (
              <div className="sidebar-org-submenu">
                {showAllProjects && (
                  <Link
                    to="/organization?scope=all"
                    onClick={closeDrawer}
                    className={`sidebar-org-subitem ${
                      location.pathname === '/organization' && (!currentOrgScopeParam || currentOrgScopeParam === 'all')
                        ? 'active'
                        : ''
                    }`}
                  >
                    <Layers size={14} />
                    <span className="sidebar-subitem-label">All Projects</span>
                    <span className="sidebar-subitem-count">{projects.length}</span>
                  </Link>
                )}

                {showPersonal && (
                  <Link
                    to="/organization?scope=personal"
                    onClick={closeDrawer}
                    className={`sidebar-org-subitem ${
                      location.pathname === '/organization' && currentOrgScopeParam === 'personal' ? 'active' : ''
                    }`}
                  >
                    <FolderKanban size={14} />
                    <span className="sidebar-subitem-label">Personal</span>
                    <span className="sidebar-subitem-count">{personalCount}</span>
                  </Link>
                )}

                {organizations.map((org) => {
                  const orgCount = projects.filter((p) => p.organization_id === org.id).length;
                  const isOrgActive =
                    activeScopedOrgId === org.id &&
                    currentOrgTabParam !== 'trash' &&
                    !location.pathname.endsWith('/access');
                  return (
                    <Link
                      key={org.id}
                      to={`/organizations/${encodeURIComponent(org.id)}`}
                      onClick={closeDrawer}
                      className={`sidebar-org-subitem org-client-item ${isOrgActive ? 'active' : ''}`}
                      title={`Open ${org.name} dashboard`}
                    >
                      <Building2 size={14} />
                      <span className="sidebar-subitem-label">{org.name}</span>
                      <span className="sidebar-subitem-count">{orgCount}</span>
                    </Link>
                  );
                })}

                {sharedCount > 0 && (
                  <Link
                    to="/organization?scope=shared"
                    onClick={closeDrawer}
                    className={`sidebar-org-subitem ${
                      location.pathname === '/organization' && currentOrgScopeParam === 'shared' ? 'active' : ''
                    }`}
                  >
                    <Users size={14} />
                    <span className="sidebar-subitem-label">Shared With Me</span>
                    <span className="sidebar-subitem-count">{sharedCount}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    openCreateOrganization({ afterCreateOrganizationUrl: '/organization' });
                  }}
                  className="sidebar-org-subitem add-org"
                  style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <Plus size={14} />
                  <span className="sidebar-subitem-label">New Organization</span>
                </button>
              </div>
            )}

            <div className="sidebar-nav-divider" />
            <div className="sidebar-section-label" style={{ paddingLeft: '0.5rem', marginBottom: '0.1rem' }}>
              Manage
            </div>

            {(!activeScopedOrgId || canCreateInScopedOrg) && (
              <NavLink
                to={activeScopedOrgId ? `/onboarding?orgId=${encodeURIComponent(activeScopedOrgId)}` : '/onboarding'}
                onClick={closeDrawer}
                className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
              >
                <PlusCircle size={19} aria-hidden="true" />
                <span>New Project</span>
              </NavLink>
            )}
            <NavLink
              to={activeScopedOrgId ? `/organizations/${encodeURIComponent(activeScopedOrgId)}/access` : '/access'}
              onClick={closeDrawer}
              className={() =>
                `sidebar-nav-link ${
                  location.pathname === '/access' || location.pathname.endsWith('/access') ? 'active' : ''
                }`
              }
            >
              <ShieldCheck size={19} aria-hidden="true" />
              <span>Access &amp; Teams</span>
            </NavLink>
            <Link
              to={
                activeScopedOrgId
                  ? `/organizations/${encodeURIComponent(activeScopedOrgId)}?tab=trash`
                  : '/organization?scope=trash'
              }
              onClick={closeDrawer}
              className={`sidebar-nav-link ${
                (activeScopedOrgId && currentOrgTabParam === 'trash') ||
                (location.pathname === '/organization' && currentOrgScopeParam === 'trash')
                  ? 'active'
                  : ''
              }`}
            >
              <Trash2 size={19} aria-hidden="true" />
              <span>Trash</span>
              {activeTrashCount > 0 && <span className="sidebar-trash-pill">{activeTrashCount}</span>}
            </Link>
            <NavLink to="/billing" onClick={closeDrawer} className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}>
              <CreditCard size={19} aria-hidden="true" />
              <span>Billing &amp; Plan</span>
              {!hasActiveSubscription && !hasSharedAccess && <span className="sidebar-badge-required">Required</span>}
            </NavLink>
            <NavLink to="/settings" onClick={closeDrawer} className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}>
              <Settings size={19} aria-hidden="true" />
              <span>Account &amp; Settings</span>
            </NavLink>
          </nav>
        )}

        <div className="sidebar-footer">
          <ThemeToggle fullWidth showLabels />

          <NavLink
            to="/support"
            onClick={closeDrawer}
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <HelpCircle size={18} aria-hidden="true" />
            <span>Support &amp; Docs</span>
          </NavLink>

          {isSandboxMode ? (
            <div className="sidebar-sandbox-user">
              <div className="sidebar-sandbox-avatar">LS</div>
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">Local Sandbox Mode</span>
                <span className="sidebar-user-email">localhost preview ({userTier})</span>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', width: '100%' }}>
                <UserButton
                  appearance={{ elements: { userButtonAvatarBox: { width: '2.4rem', height: '2.4rem' } } }}
                />
                <div className="sidebar-user-info">
                  <span className="sidebar-user-name">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <span className="sidebar-user-email">{user?.primaryEmailAddress?.emailAddress}</span>
                </div>
              </div>
              <button
                type="button"
                className="sidebar-logout-btn"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  const isLocal =
                    typeof window !== 'undefined' &&
                    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
                  try {
                    await signOut({ redirectUrl: isLocal ? '/' : 'https://gtmobserver.com' });
                  } catch (_) {
                    window.location.href = isLocal ? '/' : 'https://gtmobserver.com';
                  } finally {
                    setSigningOut(false);
                  }
                }}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>{signingOut ? 'Logging out...' : 'Log Out'}</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
