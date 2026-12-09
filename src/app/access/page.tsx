import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { AccessDashboard } from '../../views/AccessDashboard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AccessPage() {
  return (
    <GatedView>
      <AccessDashboard />
    </GatedView>
  );
}
