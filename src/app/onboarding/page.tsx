import type { Metadata } from 'next';
import { GatedView } from '../../components/ScopedViews';
import { ProjectOnboarding } from '../../views/ProjectOnboarding';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function OnboardingPage() {
  return (
    <GatedView>
      <ProjectOnboarding />
    </GatedView>
  );
}
