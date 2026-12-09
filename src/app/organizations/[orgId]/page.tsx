import type { Metadata } from 'next';
import { OrganizationScopedView } from '../../../components/ScopedViews';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrganizationScopedPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  return <OrganizationScopedView orgId={decodeURIComponent(orgId)} section="dashboard" />;
}
