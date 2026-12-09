import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { OrganizationDashboard } from '../../views/OrganizationDashboard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function OrganizationPage() {
  return (
    <GatedView>
      <OrganizationDashboard />
    </GatedView>
  );
}
