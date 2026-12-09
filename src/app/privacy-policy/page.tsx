import type { Metadata } from 'next';
import { PrivacyPolicy } from '../../views/PrivacyPolicy';

export const metadata: Metadata = {
  title: 'Privacy Policy — GTMObserver',
  description:
    'GTMObserver privacy policy, data protection disclosures, GDPR/CCPA compliance, and edge telemetry handling principles.',
  alternates: { canonical: 'https://gtmobserver.com/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicy />;
}
