'use client';

import { BackgroundMesh } from '../components/ui/BackgroundMesh';
import './Legal.css';

export const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen relative z-10">
      <BackgroundMesh />
      <div className="legal-container">
        <article className="legal-content">
          <h1>Privacy Policy</h1>
          <p className="last-updated">Last Updated: December 9, 2026</p>

          <section>
            <h2>1. Introduction &amp; Scope</h2>
            <p>
              Welcome to <strong>GTMObserver</strong> (&ldquo;GTMObserver&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), operated by{' '}
              <strong>Razib Marketing</strong>. This Privacy Policy explains how we collect, use, store, protect, and delete information
              when you visit our marketing website at{' '}
              <a href="https://gtmobserver.com">https://gtmobserver.com</a>, use our web application at{' '}
              <a href="https://app.gtmobserver.com">https://app.gtmobserver.com</a>, or connect your Google Tag Manager (GTM) and
              Google Analytics 4 (GA4) accounts to GTMObserver.
            </p>
            <p>
              By creating an account or connecting Google services to GTMObserver, you agree to the practices described in this
              Privacy Policy.
            </p>
          </section>

          <section>
            <h2>2. Information We Collect</h2>
            <p>We collect only the information strictly necessary to provide analytics governance, GTM automation, and GA4 monitoring:</p>
            <ul>
              <li>
                <strong>Account &amp; Authentication Data:</strong> When you sign up or sign in (including via Clerk email authentication
                or Google Sign-In), we collect your name, email address, profile photo URL (if provided), and unique authentication
                identifier.
              </li>
              <li>
                <strong>Workspace &amp; Organization Data:</strong> Workspace names, client project names, website URLs, industry tags,
                team member invitations, role assignments, alert rule configurations, and recipient email addresses you enter to receive
                anomaly notifications.
              </li>
              <li>
                <strong>Google API &amp; OAuth Data:</strong> When you explicitly authorize GTMObserver via Google OAuth 2.0, we receive
                access and refresh tokens along with metadata and configuration records from your authorized Google Tag Manager
                accounts/containers/workspaces (tags, triggers, variables, container IDs) and Google Analytics 4 properties
                (property IDs, display names, aggregated telemetry metrics, and property configuration settings). GTMObserver does{' '}
                <strong>not</strong> collect, ingest, or store personally identifiable information (PII) about visitors to your external
                websites.
              </li>
              <li>
                <strong>Billing Metadata:</strong> Subscription status, plan tier, and customer billing identifiers processed by our
                payment providers (Polar / Stripe). We never collect or store full credit card numbers on our servers.
              </li>
              <li>
                <strong>Technical &amp; Cookie Data:</strong> IP address, browser user agent, theme preferences, and strictly necessary
                authentication/session cookies required to keep you signed in and secure API requests.
              </li>
            </ul>
          </section>

          <section>
            <h2>3. Google API Scopes &amp; How We Use Google User Data</h2>
            <p>
              GTMObserver requests access only to the minimum Google OAuth 2.0 scopes needed to deliver user-requested features:
            </p>
            <ul>
              <li>
                <code>https://www.googleapis.com/auth/userinfo.email</code> &amp;{' '}
                <code>https://www.googleapis.com/auth/userinfo.profile</code>: Identifies your authenticated Google account inside your
                GTMObserver workspace and displays which Google account is connected.
              </li>
              <li>
                <code>https://www.googleapis.com/auth/tagmanager.readonly</code>: Lists your Google Tag Manager accounts, containers,
                workspaces, tags, triggers, and variables so GTMObserver can run automated container audits and display your existing
                setup before you deploy any changes.
              </li>
              <li>
                <code>https://www.googleapis.com/auth/tagmanager.edit.containers</code>: Creates or updates user-selected standardized
                tags, triggers, and variables inside a specific Google Tag Manager workspace <strong>only when you explicitly click
                Deploy</strong>. GTMObserver never modifies your containers automatically in the background and never auto-publishes live
                container versions without your action.
              </li>
              <li>
                <code>https://www.googleapis.com/auth/analytics.readonly</code>: Lists your Google Analytics 4 properties, runs
                GTMObserver&rsquo;s 22-point GA4 configuration audit, renders aggregated property telemetry inside your dashboard, and
                evaluates scheduled GA4 anomaly monitoring rules on the schedule you configure.
              </li>
            </ul>
          </section>

          <section>
            <h2>4. Google API Services User Data Policy (Limited Use &amp; AI/ML Disclosure)</h2>
            <p>
              GTMObserver&rsquo;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google API Services User Data Policy
              </a>
              , including the <strong>Limited Use</strong> requirements.
            </p>
            <ul>
              <li>
                <strong>No Sale or Advertising Use:</strong> We do not sell, rent, or trade Google user data, and we never use Google
                user data for serving targeted advertisements, retargeting, or data brokerage.
              </li>
              <li>
                <strong>No Unauthorized Transfers:</strong> We do not transfer Google user data to third parties except as strictly
                necessary to provide or improve user-facing features requested by you (such as sending anomaly alert emails you
                configured), to comply with applicable law, or with your explicit consent.
              </li>
              <li>
                <strong>No AI / ML Model Training:</strong> GTMObserver does <strong>not</strong> use data obtained through Google
                Workspace or Google Analytics / Tag Manager APIs to develop, improve, or train generalized artificial intelligence (AI)
                and/or machine learning (ML) models.
              </li>
              <li>
                <strong>No Unrelated Human Access:</strong> We do not allow humans to read your Google API data unless we have your
                affirmative agreement for specific support troubleshooting, it is required for security/abuse investigation, or it is
                required by law.
              </li>
            </ul>
          </section>

          <section>
            <h2>5. Data Sharing &amp; Infrastructure Subprocessors</h2>
            <p>
              To operate the GTMObserver service reliably, we rely strictly on trusted infrastructure providers bound by data protection
              obligations:
            </p>
            <ul>
              <li>
                <strong>Cloudflare (Workers &amp; D1):</strong> Edge compute hosting, CDN, TLS termination, and database storage.
              </li>
              <li>
                <strong>Clerk:</strong> User authentication, session management, and organization/team membership controls.
              </li>
              <li>
                <strong>Brevo:</strong> Delivery of transactional workspace invitations, contact responses, and user-configured GA4
                anomaly alert emails from <code>alerts@gtmobserver.com</code>.
              </li>
              <li>
                <strong>Polar / Stripe:</strong> Subscription checkout and billing portal administration.
              </li>
            </ul>
          </section>

          <section>
            <h2>6. Data Storage, Security &amp; Encryption</h2>
            <p>
              We implement technical and organizational safeguards designed to protect your data against unauthorized access, alteration,
              disclosure, or destruction:
            </p>
            <ul>
              <li>All traffic between your browser, GTMObserver, and Google APIs is encrypted in transit using HTTPS / TLS.</li>
              <li>
                Google OAuth refresh and access tokens are stored encrypted inside isolated Cloudflare D1 storage and protected by
                strict per-user and per-organization authorization checks enforced on every API endpoint.
              </li>
              <li>
                Cross-origin protections (CORS allowlisting), CSRF-signed OAuth state parameters, and role-based workspace permissions
                restrict project and integration access to authorized members only.
              </li>
            </ul>
          </section>

          <section>
            <h2>7. Data Retention, Deletion &amp; Revoking Google Access</h2>
            <p>We retain your data only for as long as needed to operate your workspace and fulfill your requests:</p>
            <ul>
              <li>
                <strong>Immediate OAuth Token Purge:</strong> You may disconnect Google integration at any time from{' '}
                <strong>Account &amp; Settings &rarr; Google Integration</strong> or during project onboarding by clicking{' '}
                <strong>Disconnect Google</strong>. Disconnecting immediately deletes your stored Google OAuth access and refresh
                tokens from our database.
              </li>
              <li>
                <strong>Revoking via Google Account:</strong> You can also revoke GTMObserver&rsquo;s access to your Google account at any
                time via your{' '}
                <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
                  Google Account Permissions (https://myaccount.google.com/permissions)
                </a>{' '}
                page.
              </li>
              <li>
                <strong>Workspace &amp; Account Deletion:</strong> Project configurations, audit logs, and account records are retained
                while your account remains active. You may request complete deletion of your account and all associated workspace data
                at any time by emailing{' '}
                <a href="mailto:support@razibmarketing.com">support@razibmarketing.com</a> or{' '}
                <a href="mailto:info@gtmobserver.com">info@gtmobserver.com</a>. Verified deletion requests are completed within{' '}
                <strong>30 days</strong>.
              </li>
            </ul>
          </section>

          <section>
            <h2>8. Your Privacy Rights (GDPR &amp; CCPA)</h2>
            <p>Depending on your location, you may have rights under GDPR, UK GDPR, CCPA/CPRA, or similar data protection laws, including:</p>
            <ul>
              <li>The right to access and receive a copy of the personal data we hold about you.</li>
              <li>The right to request correction of inaccurate or incomplete personal data.</li>
              <li>The right to request erasure or deletion of your personal data and connected workspace records.</li>
              <li>The right to restrict or object to certain processing activities and to withdraw consent at any time.</li>
              <li>The right to non-discrimination for exercising any privacy rights.</li>
            </ul>
            <p>
              To exercise any of these rights, contact us at{' '}
              <a href="mailto:support@razibmarketing.com">support@razibmarketing.com</a>. We respond to verified requests within 30 days.
            </p>
          </section>

          <section>
            <h2>9. Children&rsquo;s Privacy &amp; Policy Updates</h2>
            <p>
              GTMObserver is intended for business and marketing professionals and is not directed to individuals under 16 years of age.
              We do not knowingly collect personal data from children. If we update this Privacy Policy, we will revise the &ldquo;Last
              Updated&rdquo; date at the top of this page and notify active users when material changes occur.
            </p>
          </section>

          <section>
            <h2>10. Contact Information</h2>
            <p>
              If you have any questions about this Privacy Policy, our handling of Google user data, or wish to submit a data
              deletion or privacy request, please contact:
            </p>
            <ul>
              <li>
                <strong>Operator:</strong> Razib Marketing (GTMObserver)
              </li>
              <li>
                <strong>Support &amp; Privacy Email:</strong>{' '}
                <a href="mailto:support@razibmarketing.com">support@razibmarketing.com</a> /{' '}
                <a href="mailto:info@gtmobserver.com">info@gtmobserver.com</a>
              </li>
              <li>
                <strong>Website:</strong> <a href="https://gtmobserver.com">https://gtmobserver.com</a>
              </li>
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
};
