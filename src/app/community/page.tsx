import type { Metadata } from 'next';
import { Community } from '../../views/Community';

export const metadata: Metadata = {
  title: 'Community & Support — GTMObserver Analytics Engineers',
  description:
    'Join analytics engineers, GTM specialists, and conversion rate optimizers mastering edge-native tracking pipelines.',
  alternates: { canonical: 'https://gtmobserver.com/community' },
};

export default function CommunityPage() {
  return <Community />;
}
