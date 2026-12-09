'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Loader2, FolderX } from 'lucide-react';
import { Link, Navigate } from '../lib/router';
import { useWorkspace, SubscriptionGate } from '../context/WorkspaceContext';
import { WorkspaceSkeleton } from './ui/WorkspaceSkeleton';
import { Home } from '../views/Home';
import { Dashboard } from '../views/Dashboard';
import { Observer } from '../views/Observer';
import { Analytics } from '../views/Analytics';
import { ProjectOverview } from '../views/ProjectOverview';
import { ProjectSettings } from '../views/ProjectSettings';
import { OrganizationDashboard } from '../views/OrganizationDashboard';
import { OrganizationAccessPage } from '../views/OrganizationAccessPage';

export const RootRouteView: React.FC = () => {
  const { isSignedIn, isLoaded } = useAuth();
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isAppSubdomain =
    hostname === 'app.gtmobserver.com' || hostname === 'dashboard.gtmobserver.com';

  useEffect(() => {
    if (isAppSubdomain && isLoaded && !isSignedIn) {
      window.location.replace('https://gtmobserver.com');
    }
  }, [isAppSubdomain, isLoaded, isSignedIn]);

  if (isAppSubdomain) {
    if (!isLoaded) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Loader2 className="animate-spin text-cyan-400" size={32} />
        </div>
      );
    }
    if (isSignedIn) {
      return <Navigate to="/organization" replace />;
    }
    return null;
  }

  return <Home />;
};

export const ProjectScopedView: React.FC<{
  projectId: string;
  section: 'overview' | 'gtm' | 'observer' | 'analytics' | 'settings';
}> = ({ projectId, section }) => {
  return (
    <SubscriptionGate>
      <ProjectScopedInner projectId={projectId} section={section} />
    </SubscriptionGate>
  );
};

const ProjectScopedInner: React.FC<{
  projectId: string;
  section: 'overview' | 'gtm' | 'observer' | 'analytics' | 'settings';
}> = ({ projectId, section }) => {
  const { getProjectById, loading } = useWorkspace();
  const project = getProjectById(projectId);

  if (loading) {
    return <WorkspaceSkeleton label="Loading project workspace..." />;
  }

  if (!project) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <FolderX size={44} color="#F87171" />
        <h2 style={{ color: 'white', margin: 0 }}>Project Workspace Not Found</h2>
        <p style={{ color: '#9CA3AF', maxWidth: '420px', margin: 0 }}>
          The requested project either does not exist or belongs to another organization.
        </p>
        <Link to="/organization" className="btn-deploy-bulk" style={{ textDecoration: 'none', marginTop: '0.5rem' }}>
          &larr; Return to Organization Dashboard
        </Link>
      </div>
    );
  }

  if (section === 'overview') return <ProjectOverview project={project} />;
  if (section === 'gtm') return <Dashboard project={project} />;
  if (section === 'observer') return <Observer project={project} />;
  if (section === 'analytics') return <Analytics project={project} />;
  return <ProjectSettings project={project} />;
};

export const OrganizationScopedView: React.FC<{
  orgId: string;
  section: 'dashboard' | 'access';
}> = ({ orgId, section }) => {
  return (
    <SubscriptionGate>
      <OrganizationScopedInner orgId={orgId} section={section} />
    </SubscriptionGate>
  );
};

const OrganizationScopedInner: React.FC<{
  orgId: string;
  section: 'dashboard' | 'access';
}> = ({ orgId, section }) => {
  const { getOrganizationById, loading } = useWorkspace();
  const organization = getOrganizationById(orgId);

  if (loading) {
    return <WorkspaceSkeleton label="Loading organization workspace..." />;
  }

  if (!organization) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <FolderX size={44} color="#F87171" />
        <h2 style={{ color: 'white', margin: 0 }}>Organization Not Found</h2>
        <p style={{ color: '#9CA3AF', maxWidth: '420px', margin: 0 }}>
          The requested client organization either does not exist or you do not have access to it.
        </p>
        <Link to="/organization" className="btn-deploy-bulk" style={{ textDecoration: 'none', marginTop: '0.5rem' }}>
          &larr; Return to All Organizations
        </Link>
      </div>
    );
  }

  if (section === 'access') {
    return <OrganizationAccessPage organization={organization} />;
  }
  return <OrganizationDashboard scopedOrg={organization} />;
};

export const GatedView: React.FC<{
  allowFree?: boolean;
  children: React.ReactNode;
}> = ({ allowFree = false, children }) => {
  return <SubscriptionGate allowFree={allowFree}>{children}</SubscriptionGate>;
};
