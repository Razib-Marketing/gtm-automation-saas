import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { Billing } from '../../views/Billing';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function BillingPage() {
  return (
    <GatedView allowFree>
      <Billing />
    </GatedView>
  );
}
