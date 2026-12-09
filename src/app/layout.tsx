import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { AppShell } from '../components/AppShell';
import '../index.css';
import '../App.css';
import '../styles/theme-light.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0F19' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL('https://gtmobserver.com'),
  title: 'GTMObserver — Automated GTM Deployment & 24/7 GA4 Anomaly Detection',
  description:
    'Deploy validated Google Tag Manager tracking architectures in seconds and monitor GA4 telemetry 24/7 at the Cloudflare edge. Detect tracking crashes, conversion drops, and anomaly alerts before clients notice.',
  keywords: [
    'Google Tag Manager automation',
    'GA4 monitoring',
    'GA4 anomaly detection',
    'GTM recipe deployment',
    'Google Analytics 4 alert',
    'broken tag detection',
    'tag governance',
    'e-commerce data layer',
    'GA4 conversion drop',
    'ObservePoint alternative',
    'analytics tracking auditor',
  ],
  authors: [{ name: 'GTMObserver' }],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: {
    google: 'ZaTiavaSBPujP9veezIkhpLdj56JroajInhNcL68mWY',
  },
  icons: {
    icon: [
      { url: '/gtmobserver-icon.webp', type: 'image/webp' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/gtmobserver-icon.png',
    shortcut: '/favicon.ico',
  },
  alternates: {
    canonical: 'https://gtmobserver.com/',
  },
  openGraph: {
    type: 'website',
    url: 'https://gtmobserver.com/',
    siteName: 'GTMObserver',
    title: 'GTMObserver — Automated GTM Deployment & 24/7 GA4 Anomaly Detection',
    description:
      'Deploy validated Google Tag Manager tracking architectures in seconds and monitor GA4 telemetry 24/7 at the Cloudflare edge. Catch broken event tracking before business revenue is impacted.',
    images: [{ url: 'https://gtmobserver.com/gtmobserver-logo.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GTMObserver — Automated GTM Deployment & 24/7 GA4 Anomaly Detection',
    description:
      'Deploy validated Google Tag Manager tracking architectures in seconds and monitor GA4 telemetry 24/7 at the Cloudflare edge. Catch broken event tracking before business revenue is impacted.',
    images: ['https://gtmobserver.com/gtmobserver-logo.png'],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://gtmobserver.com/#organization',
      name: 'GTMObserver',
      url: 'https://gtmobserver.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://gtmobserver.com/gtmobserver-logo.png',
        caption: 'GTMObserver Logo',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'contact@gtmobserver.com',
        contactType: 'customer support',
      },
      parentOrganization: {
        '@type': 'Organization',
        name: 'Razib Marketing',
        url: 'https://razibmarketing.com',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://gtmobserver.com/#website',
      url: 'https://gtmobserver.com',
      name: 'GTMObserver',
      publisher: { '@id': 'https://gtmobserver.com/#organization' },
      inLanguage: 'en-US',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://gtmobserver.com/#application',
      name: 'GTMObserver',
      operatingSystem: 'All (Cloud-native Web SaaS)',
      applicationCategory: 'BusinessApplication, AnalyticsApplication',
      description:
        'Automated Google Tag Manager tracking container recipe deployment and 24/7 real-time GA4 anomaly detection intelligence.',
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'USD',
        lowPrice: '0',
        highPrice: '149',
        offerCount: '3',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        ratingCount: '128',
        bestRating: '5',
      },
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://gtmobserver.com/#faq',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How does GTMObserver automate Google Tag Manager deployments?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'GTMObserver integrates directly with the official Google Tag Manager API via secure OAuth2. Rather than manually creating tags, triggers, and variables one by one, GTMObserver injects battle-tested tracking recipes (Elementor, Contact Form 7, Gravity Forms, WooCommerce e-commerce, hotel booking engines, and outbound clicks) directly into your designated workspace in under five seconds.',
          },
        },
        {
          '@type': 'Question',
          name: 'What metrics does GA4 Observer monitor for anomalies?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'GA4 Observer monitors live sessions, key events (conversions), purchase revenue, and page views across any traffic segment (All Traffic, Organic Search, Paid Search, Social, Referral). It compares current numbers against baseline windows (Yesterday vs 2 Days Ago, Weekly, Last 7 Days, Last 28 Days, or Last 30 Days) and flags any drop or abnormal spike.',
          },
        },
        {
          '@type': 'Question',
          name: 'How quickly do I get notified when tracking breaks?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'GA4 Observer checks your property on an automated hourly cron at the Cloudflare edge. The moment an anomaly breaches your threshold (e.g., key events drop by more than 20%), an authenticated email report is dispatched immediately to your team and client recipients.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does GTMObserver compare to ObservePoint or basic uptime checkers?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Basic uptime checkers only verify that your web server returns HTTP 200, which offers zero protection if your checkout tracking or form listener crashes. Enterprise tools like ObservePoint cost thousands of dollars per month and require complex setups. GTMObserver provides automated container recipes and edge-native GA4 telemetry monitoring starting at $149/mo with instantaneous self-service Google OAuth connection.',
          },
        },
      ],
    },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var cm=document.cookie.match(/(?:^|;\\s*)gtm_theme_mode=(light|dark|system)(?:;|$)/);var m=cm?cm[1]:localStorage.getItem('gtm_theme_mode');if(m!=='light'&&m!=='dark'&&m!=='system'){m='system';}var sys=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';var r=m==='system'?sys:m;var el=document.documentElement;el.setAttribute('data-theme',r);el.setAttribute('data-theme-mode',m);el.style.colorScheme=r;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-5THBWN65"
          strategy="afterInteractive"
        />
        <Script
          id="webaccessibility-widget"
          src="https://cdn.webaccessibility.co/widget.js"
          data-org-id="440cd64a-ae0a-430e-91bb-46286fcec36b"
          strategy="afterInteractive"
        />
      </head>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5THBWN65"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
