'use client';

import { useState, useEffect } from 'react';
import { UserProfile, useUser, useAuth } from '@clerk/react';
import { useNavigate } from '../lib/router';
import { CreditCard, User, Sparkles, AlertCircle, ArrowUpCircle, Clock, Check, ExternalLink, Link2, Unlink, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { BackgroundMesh } from '../components/ui/BackgroundMesh';
import { getTimezoneOptions, getBrowserTimezone } from '../data/observerTemplates';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTheme } from '../context/ThemeContext';
import { dark } from '@clerk/ui/themes';
import { startGoogleOAuth, disconnectGoogleOAuth } from '../utils/googleOAuth';
import { setSandboxGoogleConnected } from '../utils/localDemoStore';
import './Settings.css';

export const Settings = () => {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const {
    isSandboxMode,
    userTier: ctxTier,
    workspaceLimit: ctxLimit,
    isUnlimited: ctxUnlimited,
    hasPolarCustomer: ctxHasPolarCustomer,
    googleConnected,
    refreshWorkspace
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'subscription' | 'schedule' | 'google' | 'profile'>('subscription');
  const [userTier, setUserTier] = useState<'free' | 'pro' | 'custom'>('free');
  const [workspaceLimit, setWorkspaceLimit] = useState(0);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [hasPolarCustomer, setHasPolarCustomer] = useState(false);
  const [deploymentCount, setDeploymentCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [googleActionLoading, setGoogleActionLoading] = useState(false);
  const [googleActionMsg, setGoogleActionMsg] = useState('');

  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [scheduleTimezone, setScheduleTimezone] = useState(() => getBrowserTimezone());
  const [applyToExistingMonitors, setApplyToExistingMonitors] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState('');
  const [scheduleError, setScheduleError] = useState('');

  useEffect(() => {
    if (isSandboxMode) {
      setUserTier(ctxTier || 'pro');
      setWorkspaceLimit(ctxLimit || 10);
      setIsUnlimited(ctxUnlimited);
      setHasPolarCustomer(ctxHasPolarCustomer);
      setDeploymentCount(2);
      setLoadingData(false);
      return;
    }
    const fetchUserData = async () => {
      if (!user) return;
      try {
        const token = await getToken();
        if (!token) return;
        const email = user.primaryEmailAddress?.emailAddress || '';
        const res = await fetch(`/api/user/me?email=${encodeURIComponent(email)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data && data.subscription_tier) {
          setUserTier(data.subscription_tier);
          setWorkspaceLimit(Number(data.workspace_limit || 0));
          setIsUnlimited(Boolean(data.is_unlimited));
          setHasPolarCustomer(Boolean(data.has_polar_customer));
          setDeploymentCount(data.account_deployment_count || 0);
        }
        if (data?.schedule_time) {
          setScheduleTime(data.schedule_time);
        }
        if (data?.schedule_timezone) {
          setScheduleTimezone(data.schedule_timezone);
        }
      } catch (err) {
        console.error('Failed to fetch user settings data', err);
      } finally {
        setLoadingData(false);
      }
    };
    if (isSignedIn) {
      fetchUserData();
    }
  }, [isSignedIn, user, isSandboxMode, ctxTier, ctxLimit, ctxUnlimited, ctxHasPolarCustomer, getToken]);

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    setScheduleSuccess('');
    setScheduleError('');
    try {
      const token = await getToken();
      const res = await fetch('/api/user/me', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          scheduleTime,
          scheduleTimezone,
          applyToExistingMonitors,
          email: user?.primaryEmailAddress?.emailAddress || ''
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setScheduleSuccess(
          data.updatedMonitors
            ? `Saved account schedule (${data.schedule_time} ${data.schedule_timezone}) and updated all active monitors.`
            : `Saved default account schedule (${data.schedule_time} ${data.schedule_timezone}).`
        );
      } else {
        setScheduleError(data.error || 'Failed to save schedule settings');
      }
    } catch (err: any) {
      setScheduleError(err.message || 'Network error while saving schedule');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleOpenPolarPortal = async () => {
    setPortalLoading(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/polar/portal', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.url) {
        window.location.href = data.url;
      } else {
        alert(data?.error || 'Could not open Polar Customer Portal.');
      }
    } catch (_) {
      alert('Unable to reach Polar Customer Portal.');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleConnectGoogle = async () => {
    setGoogleActionMsg('');
    if (isSandboxMode) {
      setSandboxGoogleConnected(true);
      await refreshWorkspace();
      setGoogleActionMsg('Sample Google account connected in Local Test Mode.');
      return;
    }
    setGoogleActionLoading(true);
    try {
      await startGoogleOAuth(getToken, '/settings');
    } catch (err: any) {
      setGoogleActionMsg(err?.message || 'Failed to connect Google account');
      setGoogleActionLoading(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    setGoogleActionMsg('');
    if (isSandboxMode) {
      setSandboxGoogleConnected(false);
      await refreshWorkspace();
      setGoogleActionMsg('Google account disconnected.');
      return;
    }
    setGoogleActionLoading(true);
    try {
      await disconnectGoogleOAuth(getToken);
      await refreshWorkspace();
      setGoogleActionMsg('Google account disconnected and OAuth refresh token revoked.');
    } catch (err: any) {
      setGoogleActionMsg(err?.message || 'Failed to disconnect Google account');
    } finally {
      setGoogleActionLoading(false);
    }
  };

  if (!isLoaded && !isSandboxMode) {
    return (
      <div className="dashboard-wrapper">
        <BackgroundMesh />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  const proLimit = workspaceLimit > 0 ? workspaceLimit : 10;
  const isFree = userTier === 'free';
  const isPro = userTier === 'pro';
  const isCustom = userTier === 'custom';

  return (
    <div className="dashboard-wrapper">
      <BackgroundMesh />
      

      <div className="settings-container">
        <div className="settings-layout">
          {/* Sidebar */}
          <aside className="settings-sidebar">
            <h2 className="sidebar-title">Settings</h2>
            <nav className="sidebar-nav">
              <button 
                className={`sidebar-link ${activeTab === 'subscription' ? 'active' : ''}`}
                onClick={() => setActiveTab('subscription')}
              >
                <CreditCard size={18} /> Subscription & Limits
              </button>
              <button 
                className={`sidebar-link ${activeTab === 'schedule' ? 'active' : ''}`}
                onClick={() => setActiveTab('schedule')}
              >
                <Clock size={18} /> Observer Schedule
              </button>
              <button 
                className={`sidebar-link ${activeTab === 'google' ? 'active' : ''}`}
                onClick={() => setActiveTab('google')}
              >
                <Link2 size={18} /> Google Account
              </button>
              <button 
                className={`sidebar-link ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                <User size={18} /> Account Details
              </button>
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="settings-main">
            {activeTab === 'subscription' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="settings-panel"
              >
                <div className="panel-header">
                  <h2>Subscription & Limits</h2>
                  <p>Manage your billing, view your current plan, and track your usage limits.</p>
                </div>

                {loadingData ? (
                  <div className="loading-state">
                    <div className="spinner"></div>
                  </div>
                ) : (
                  <div className="panel-body">
                    {/* Current Plan Card */}
                    <div className="subscription-card">
                      <div className="subscription-header">
                        <div className="plan-info">
                          <span className="plan-badge">
                            {isUnlimited ? 'CUSTOM UNLIMITED' : `${userTier.toUpperCase()} PLAN`}
                          </span>
                          <h3>Current Plan</h3>
                        </div>
                        {isFree && (
                          <button 
                            className="btn-upgrade"
                            onClick={() => navigate('/billing')}
                          >
                            <Sparkles size={16} /> 
                            View Plans &amp; Upgrade
                          </button>
                        )}
                        {(isPro || isCustom) && (
                          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                            {!isSandboxMode && (!isUnlimited || hasPolarCustomer) && (
                              <button
                                type="button"
                                className="btn-home-link"
                                onClick={handleOpenPolarPortal}
                                disabled={portalLoading}
                              >
                                <ExternalLink size={14} /> {portalLoading ? 'Opening...' : 'Manage Polar Billing'}
                              </button>
                            )}
                            <button
                              className="btn-home-link"
                              onClick={() => navigate('/billing')}
                            >
                              <ArrowUpCircle size={14} /> {isCustom ? 'Billing & Plans' : 'Enhance Plan'}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="plan-features-grid">
                        {isFree && (
                          <>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>Base GA4 Config &amp; Basic/Outbound Clicks</span>
                            </div>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>1 GTM Account / Project Workspace</span>
                            </div>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>1 GA4 Observer Monitor (Daily, 1 Email Recipient)</span>
                            </div>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>5 GTM Workspace Audits</span>
                            </div>
                          </>
                        )}
                        {(isPro || isCustom) && (
                          <>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>Unlimited module deployments</span>
                            </div>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>Access to all Pro modules</span>
                            </div>
                            <div className="feature-item">
                              <CheckCircleIcon color="#00F0FF" />
                              <span>
                                {isUnlimited
                                  ? 'Unlimited Projects, GTM Workspaces & GA4 Monitors'
                                  : isCustom
                                  ? `Up to ${workspaceLimit > 0 ? workspaceLimit : 'Custom'} GTM Workspaces`
                                  : 'Up to 10 GTM Workspaces'}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Usage Progress */}
                    <div className="usage-card">
                      <h3>Deployment Usage</h3>
                      <p>Number of distinct GTM Workspaces you have deployed modules to.</p>
                      
                      <div className="usage-progress-container">
                        <div className="usage-stats">
                          <span className="usage-count">{deploymentCount}</span>
                          <span className="usage-limit">
                            / {isFree ? '1' : isUnlimited ? 'Unlimited' : workspaceLimit > 0 ? workspaceLimit : isCustom ? 'Custom' : proLimit} Workspaces
                          </span>
                        </div>
                        
                        {(isFree || isPro) && (
                          <div className="progress-bar-bg">
                            <div 
                              className="progress-bar-fill" 
                              style={{ 
                                width: isFree
                                  ? `${Math.min((deploymentCount / 1) * 100, 100)}%`
                                  : `${Math.min((deploymentCount / proLimit) * 100, 100)}%`,
                                backgroundColor: isFree
                                  ? (deploymentCount >= 1 ? '#EF4444' : '#00F0FF')
                                  : (deploymentCount >= proLimit ? '#EF4444' : '#00F0FF')
                              }}
                            ></div>
                          </div>
                        )}
                      </div>

                      {isPro && deploymentCount >= proLimit && (
                        <div className="limit-warning">
                          <AlertCircle size={16} />
                          <span>You have reached your limit of 10 Workspaces. Please contact support or upgrade to a Custom plan to increase your limits.</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'schedule' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="settings-panel"
              >
                <div className="panel-header">
                  <h2>GA4 Observer Default Schedule</h2>
                  <p>Choose your preferred daily evaluation time and timezone for automated GA4 anomaly checks.</p>
                </div>

                {loadingData ? (
                  <div className="loading-state">
                    <div className="spinner"></div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveSchedule} className="panel-body">
                    <div className="subscription-card">
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '0.5rem', color: '#D1D5DB', fontSize: '0.85rem', fontWeight: 600 }}>
                            Preferred Evaluation Time
                          </label>
                          <input
                            type="time"
                            value={scheduleTime}
                            onChange={e => setScheduleTime(e.target.value)}
                            required
                            style={{
                              width: '100%',
                              padding: '0.7rem 0.9rem',
                              borderRadius: '0.6rem',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              background: 'rgba(15, 23, 42, 0.85)',
                              color: '#FFFFFF',
                              fontSize: '0.95rem',
                              colorScheme: 'dark',
                              boxSizing: 'border-box'
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', marginBottom: '0.5rem', color: '#D1D5DB', fontSize: '0.85rem', fontWeight: 600 }}>
                            Account Timezone
                          </label>
                          <select
                            value={scheduleTimezone}
                            onChange={e => setScheduleTimezone(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '0.7rem 0.9rem',
                              borderRadius: '0.6rem',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              background: 'rgba(15, 23, 42, 0.85)',
                              color: '#FFFFFF',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box'
                            }}
                          >
                            {getTimezoneOptions(scheduleTimezone).map(tz => (
                              <option key={tz.value} value={tz.value}>{tz.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', color: '#CBD5E1', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                        <input
                          type="checkbox"
                          checked={applyToExistingMonitors}
                          onChange={e => setApplyToExistingMonitors(e.target.checked)}
                          style={{ accentColor: '#00F0FF', width: '16px', height: '16px' }}
                        />
                        <span>Update all existing active monitors to this schedule</span>
                      </label>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <button
                          type="submit"
                          disabled={savingSchedule}
                          className="btn-upgrade"
                          style={{ cursor: savingSchedule ? 'wait' : 'pointer' }}
                        >
                          <Clock size={16} />
                          {savingSchedule ? 'Saving Schedule...' : 'Save Schedule'}
                        </button>
                      </div>

                      {scheduleSuccess && (
                        <div style={{
                          marginTop: '1rem',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.6rem',
                          background: 'rgba(16, 185, 129, 0.1)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          color: '#34D399',
                          fontSize: '0.875rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <Check size={16} />
                          <span>{scheduleSuccess}</span>
                        </div>
                      )}

                      {scheduleError && (
                        <div style={{
                          marginTop: '1rem',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.6rem',
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#F87171',
                          fontSize: '0.875rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <AlertCircle size={16} />
                          <span>{scheduleError}</span>
                        </div>
                      )}
                    </div>
                  </form>
                )}
              </motion.div>
            )}

            {activeTab === 'google' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="settings-panel"
              >
                <div className="panel-header">
                  <h2>Google Account Integration</h2>
                  <p>Manage your OAuth2 connection for Google Analytics 4 (GA4) and Google Tag Manager (GTM).</p>
                </div>

                <div className="panel-body">
                  <div className="subscription-card">
                    <div className="subscription-header">
                      <div className="plan-info">
                        <span
                          className="plan-badge"
                          style={
                            googleConnected
                              ? { background: 'rgba(16, 185, 129, 0.14)', color: '#34D399', borderColor: 'rgba(16, 185, 129, 0.35)' }
                              : { background: 'rgba(245, 158, 11, 0.14)', color: '#FCD34D', borderColor: 'rgba(245, 158, 11, 0.35)' }
                          }
                        >
                          {googleConnected ? 'CONNECTED' : 'NOT CONNECTED'}
                        </span>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {googleConnected ? <CheckCircle2 size={20} color="#34D399" /> : <AlertCircle size={20} color="#FCD34D" />}
                          Google OAuth2 (GA4 &amp; GTM)
                        </h3>
                      </div>

                      {googleConnected ? (
                        <button
                          type="button"
                          onClick={handleDisconnectGoogle}
                          disabled={googleActionLoading}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            background: 'rgba(239, 68, 68, 0.12)',
                            color: '#FCA5A5',
                            border: '1px solid rgba(239, 68, 68, 0.35)',
                            padding: '0.6rem 1.1rem',
                            borderRadius: '0.6rem',
                            fontSize: '0.88rem',
                            fontWeight: 600,
                            cursor: googleActionLoading ? 'wait' : 'pointer'
                          }}
                        >
                          <Unlink size={15} />
                          {googleActionLoading ? 'Disconnecting...' : 'Disconnect Google Account'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleConnectGoogle}
                          disabled={googleActionLoading}
                          className="btn-upgrade"
                        >
                          <Link2 size={16} />
                          {googleActionLoading ? 'Redirecting...' : 'Connect Google Account'}
                        </button>
                      )}
                    </div>

                    <p style={{ color: '#9CA3AF', fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                      {googleConnected
                        ? 'Your Google account is authorized for GA4 read-only reporting and GTM container automation. Disconnecting revokes your stored OAuth refresh token so you can switch accounts or re-authorize cleanly.'
                        : 'Authorize GTMObserver with Google Analytics 4 (read-only) and Google Tag Manager permissions to list properties, run audits, and deploy tracking modules.'}
                    </p>

                    {googleActionMsg && (
                      <div
                        style={{
                          marginTop: '1rem',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.6rem',
                          background: 'rgba(0, 240, 255, 0.08)',
                          border: '1px solid rgba(0, 240, 255, 0.25)',
                          color: '#67E8F9',
                          fontSize: '0.85rem'
                        }}
                      >
                        {googleActionMsg}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="settings-panel no-padding"
              >
                <UserProfile 
                  appearance={{
                    theme: isLight ? undefined : dark,
                    variables: {
                      colorPrimary: isLight ? '#007A87' : '#00F0FF',
                      colorBackground: isLight ? '#FFFFFF' : '#121212',
                      colorForeground: isLight ? '#0F172A' : '#FFFFFF'
                    },
                    elements: isLight
                      ? {
                          rootBox: "w-full",
                          card: "bg-transparent border-none shadow-none w-full",
                          navbar: "hidden md:flex",
                          navbarMobileMenuButton: "text-slate-900",
                          headerTitle: "text-slate-900 text-2xl font-bold",
                          headerSubtitle: "text-slate-500",
                          profileSectionTitleText: "text-slate-900 font-semibold text-lg",
                          profileSectionTitle: "border-b border-slate-200 pb-2 mb-4",
                          profileSectionContent: "text-slate-700",
                          breadcrumbsItem: "text-slate-600",
                          breadcrumbsItemDivider: "text-slate-400",
                          formButtonPrimary: "bg-[#007A87] text-white hover:bg-[#006E7A] transition-all rounded-full px-6",
                          formButtonReset: "text-slate-600 hover:bg-slate-100",
                          formFieldLabel: "text-slate-700",
                          formFieldInput: "bg-white border-slate-300 text-slate-900 rounded-full px-4 focus:ring-[#007A87] focus:border-[#007A87]",
                          dividerLine: "bg-slate-200",
                          dividerText: "text-slate-500",
                          badge: "bg-[#E6F6F8] text-[#006E7A] border-[#8FD3DC]",
                          alert: "bg-red-50 border-red-200 text-red-700",
                          activeDeviceIcon: "text-[#007A87]",
                        }
                      : {
                          rootBox: "w-full",
                          card: "bg-transparent border-none shadow-none w-full",
                          navbar: "hidden md:flex",
                          navbarMobileMenuButton: "text-white",
                          headerTitle: "text-white text-2xl font-bold",
                          headerSubtitle: "text-gray-400",
                          profileSectionTitleText: "text-white font-semibold text-lg",
                          profileSectionTitle: "border-b border-white/10 pb-2 mb-4",
                          profileSectionContent: "text-gray-300",
                          breadcrumbsItem: "text-gray-400",
                          breadcrumbsItemDivider: "text-gray-600",
                          formButtonPrimary: "bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/20 hover:bg-[#00F0FF]/20 transition-all rounded-full px-6",
                          formButtonReset: "text-gray-400 hover:bg-white/5",
                          formFieldLabel: "text-gray-300",
                          formFieldInput: "bg-white/5 border-white/10 text-white rounded-full px-4 focus:ring-[#00F0FF] focus:border-[#00F0FF]",
                          dividerLine: "bg-white/10",
                          dividerText: "text-gray-500",
                          badge: "bg-[#00F0FF]/10 text-[#00F0FF] border-[#00F0FF]/20",
                          alert: "bg-red-500/10 border-red-500/20 text-red-400",
                          activeDeviceIcon: "text-[#00F0FF]",
                        }
                  }}
                />
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const CheckCircleIcon = ({ color }: { color: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);
