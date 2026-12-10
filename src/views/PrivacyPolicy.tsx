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
                <strong>Google API &amp; OAuth Data (Raw and Aggregated/Anonymized):</strong> When you explicitly authorize GTMObserver
                via Google OAuth 2.0, we receive OAuth access and refresh tokens along with{' '}
                <strong>raw configuration data</strong> (Google Tag Manager account IDs, container IDs, workspace names, tags, triggers,
                variables, and GA4 property identifiers, data streams, key events, custom definitions, and retention/attribution
                configuration settings) and <strong>aggregated/anonymized telemetry data</strong> from your authorized Google Analytics 4
                properties (such as aggregated session counts, page views, key event conversions, and ecommerce revenue totals broken
                down by traffic channel). GTMObserver does <strong>not</strong> collect, ingest, or store personally identifiable
                information (PII) about end-user visitors to your external websites.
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
              The use of raw or derived user data received from Google APIs will adhere to the{' '}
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
                <strong>Prohibited Data Use:</strong> Neither raw nor aggregated/anonymized Google user data is used for any purpose
                other than providing and improving the user-facing GTM automation, auditing, and GA4 monitoring features requested by
                you. We strictly prohibit using Google user data for targeted advertising, retargeting, or lending/creditworthiness
                purposes.
              </li>
              <li>
                <strong>Prohibited Data Transfer &amp; Sale:</strong> We never sell, rent, trade, or transfer raw or
                aggregated/anonymized Google user data to data brokers, advertisers, or any third parties except as strictly necessary to
                deliver user-requested features (such as dispatching anomaly alert emails you configured via Brevo), to comply with
                applicable law, or with your affirmative consent.
              </li>
              <li>
                <strong>Prohibited AI / ML Model Training:</strong> GTMObserver does <strong>not</strong> use raw or
                aggregated/anonymized data obtained through Google APIs to develop, improve, or train artificial intelligence (AI) and/or
                machine learning (ML) models (including generalized or foundation models).
              </li>
              <li>
                <strong>Prohibited Transfer to Third-Party AI / ML Services:</strong> We do <strong>not</strong> transfer raw or
                aggregated/anonymized Google user data to any third-party AI or ML services, LLM providers, or external model-training
                pipelines.
              </li>
              <li>
                <strong>No Unrelated Human Access:</strong> We do not allow humans to read your Google API data unless we have your
                affirmative agreement for specific support troubleshooting, it is required for security/abuse investigation, or it is
                required by law.
              </li>
            </ul>
          </section>

          <section>
            <h2>5. Data Sharing, Data Transfer &amp; Infrastructure Subprocessors</h2>
            <p>
              To operate GTMObserver reliably, raw and aggregated/anonymized data is processed solely within our application
              infrastructure and strictly scoped to delivering user-requested features via trusted infrastructure subprocessors bound by
              written data-protection obligations:
            </p>
            <ul>
              <li>
                <strong>Cloudflare (Workers &amp; D1 — Hosting &amp; Storage Provider):</strong> Edge compute hosting, CDN, TLS
                termination, and isolated encrypted database storage for workspace metadata and OAuth tokens.
              </li>
              <li>
                <strong>Clerk (Authentication Provider):</strong> User authentication, session management, and organization/team
                membership controls (does not receive your GTM or GA4 API datasets).
              </li>
              <li>
                <strong>Brevo (Transactional Email Provider):</strong> Delivery of workspace invitations, contact responses, and
                user-configured GA4 anomaly summary alerts from <code>alerts@gtmobserver.com</code> strictly to recipients you specify.
              </li>
              <li>
                <strong>Polar / Stripe (Billing Providers):</strong> Subscription checkout and billing portal administration (never
                receives your GTM or GA4 API data).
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
