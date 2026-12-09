import type { Metadata } from 'next';
import { ProjectScopedView } from '../../../../components/ScopedViews';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ProjectDashboardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectScopedView projectId={decodeURIComponent(projectId)} section="overview" />;
}
