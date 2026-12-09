import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

if (process.argv.includes('dev')) {
  initOpenNextCloudflareForDev();
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
      process.env.VITE_CLERK_PUBLISHABLE_KEY ||
      '',
  },
  async redirects() {
    return [
      { source: '/dashboard', destination: '/organization', permanent: false },
      { source: '/projects', destination: '/organization', permanent: false },
      { source: '/observer', destination: '/organization', permanent: false },
      { source: '/analytics', destination: '/organization', permanent: false },
      { source: '/ga4-audit', destination: '/organization', permanent: false },
      { source: '/pricing', destination: '/', permanent: false },
    ];
  },
};

export default nextConfig;
