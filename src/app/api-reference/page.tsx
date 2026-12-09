import type { Metadata } from 'next';
import { ApiReference } from '../../views/ApiReference';

export const metadata: Metadata = {
  title: 'API Reference — GTMObserver Edge Architecture',
  description:
    'REST API specifications for GTM container generation, telemetry monitoring webhooks, and automated tag audit logs.',
  alternates: { canonical: 'https://gtmobserver.com/api-reference' },
};

export default function ApiReferencePage() {
  return <ApiReference />;
}
