import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { Support } from '../../views/Support';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SupportPage() {
  return (
    <GatedView allowFree>
      <Support />
    </GatedView>
  );
}
