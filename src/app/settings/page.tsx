import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { Settings } from '../../views/Settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SettingsPage() {
  return (
    <GatedView allowFree>
      <Settings />
    </GatedView>
  );
}
