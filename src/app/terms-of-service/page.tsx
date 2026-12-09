import type { Metadata } from 'next';
import { TermsOfService } from '../../views/TermsOfService';

export const metadata: Metadata = {
  title: 'Terms of Service — GTMObserver',
  description:
    'Terms of service, acceptable use policies, and SLA commitments for GTMObserver edge-native analytics platform.',
  alternates: { canonical: 'https://gtmobserver.com/terms-of-service' },
};

export default function TermsOfServicePage() {
  return <TermsOfService />;
}
