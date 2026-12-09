import type { Metadata } from 'next';
import { Documentation } from '../../views/Documentation';

export const metadata: Metadata = {
  title: 'Documentation & Integration Guides — GTMObserver',
  description:
    'Complete guides for connecting Google Tag Manager, GA4 Measurement Protocol, Cloudflare edge listeners, and automated recipe deployments.',
  alternates: { canonical: 'https://gtmobserver.com/docs' },
};

export default function DocsPage() {
  return <Documentation />;
}
