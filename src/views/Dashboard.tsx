// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from '../lib/router';
import { useUser, useAuth, RedirectToSignIn, UserButton } from '@clerk/react';
import { PageTransition } from '../components/ui/PageTransition';
import { BackgroundMesh } from '../components/ui/BackgroundMesh';
import { Tag, CheckCircle2, LayoutDashboard, Settings, Layers, Code2, AlertCircle, Loader2, Key, HelpCircle, X, ShieldAlert, Activity, Play, LogOut, Home, FileText, Download, ChevronRight, Lock, Sparkles } from 'lucide-react';
import { AuditModal } from '../components/ui/AuditModal';
import { pushDataLayer } from '../utils/analytics';
import { Link } from '../lib/router';
import { useWorkspace } from '../context/WorkspaceContext';
import { startGoogleOAuth, disconnectGoogleOAuth } from '../utils/googleOAuth';
import type { Project } from '../types/project';
import {
  SANDBOX_GTM_ACCOUNTS,
  SANDBOX_GTM_CONTAINERS,
  SANDBOX_GTM_WORKSPACES,
  getSandboxState,
  setSandboxGoogleConnected
} from '../utils/localDemoStore';
import './Dashboard.css';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const TRACKING_MODULES = [
  { id: 'basic_phone', category: 'Basic & Outbound Clicks', title: 'Phone Link Click', description: 'Tracks clicks on tel: links' },
  { id: 'basic_email', category: 'Basic & Outbound Clicks', title: 'Email Link Click', description: 'Tracks clicks on mailto: links' },
  { id: 'basic_facebook', category: 'Basic & Outbound Clicks', title: 'Facebook Link Click', description: 'Tracks outbound clicks to Facebook' },
  { id: 'basic_instagram', category: 'Basic & Outbound Clicks', title: 'Instagram Link Click', description: 'Tracks outbound clicks to Instagram' },
  { id: 'basic_gmb', category: 'Basic & Outbound Clicks', title: 'Google My Business Link Click', description: 'Tracks clicks to Google Maps/GMB listings' },
  { id: 'basic_direction', category: 'Basic & Outbound Clicks', title: 'Direction/Map Link Click', description: 'Tracks clicks to Apple Maps or Waze' },
  { id: 'basic_tripadvisor', category: 'Basic & Outbound Clicks', title: 'TripAdvisor Link Click', description: 'Tracks outbound clicks to TripAdvisor' },
  { id: 'basic_booking', category: 'Basic & Outbound Clicks', title: 'Booking.com Link Click', description: 'Tracks outbound clicks to Booking.com' },
  { id: 'basic_expedia', category: 'Basic & Outbound Clicks', title: 'Expedia Link Click', description: 'Tracks outbound clicks to Expedia' },
  { id: 'basic_agoda', category: 'Basic & Outbound Clicks', title: 'Agoda Link Click', description: 'Tracks outbound clicks to Agoda' },
  { id: 'basic_generic_outbound', category: 'Basic & Outbound Clicks', title: 'Generic Outbound Link Click', description: 'Tracks clicks to any external website' },
  { id: 'social_media', category: 'General', title: 'Universal Social Tracking', description: 'Tracks Facebook, LinkedIn, Twitter, etc.' },
  { id: 'scroll_depth', category: 'General', title: 'Advanced Scroll Depth', description: 'Tracks 25%, 50%, 75%, 90% scroll' },
  { id: 'video_engagement', category: 'General', title: 'YouTube/Vimeo Tracking', description: 'Tracks play, pause, complete' },

  // E-Commerce
  { id: 'ecom_woocommerce', category: 'E-Commerce', title: 'WooCommerce Standard', description: 'Standard GA4 E-Commerce tracking (view_item, add_to_cart, purchase, etc.)' },

  // Forms
  { 
    id: 'group_elementor', category: 'WordPress Ecosystem', title: 'Elementor Forms', description: 'Smart triggers for Elementor forms',
    subModules: [
      { id: 'form_elementor_wedding', title: 'Wedding RFP', description: 'Smart trigger for Elementor wedding forms' },
      { id: 'form_elementor_event', title: 'Event RFP', description: 'Smart trigger for Elementor event forms' },
      { id: 'form_elementor_newsletter', title: 'Newsletter', description: 'Smart trigger for Elementor newsletter forms' },
      { id: 'form_elementor_contact', title: 'Contact', description: 'Smart trigger for Elementor contact forms' },
      { id: 'form_elementor_generic', title: 'Generic (Any)', description: 'Tracks any Elementor form submission' }
    ]
  },
  {
    id: 'group_cf7', category: 'WordPress Ecosystem', title: 'Contact Form 7', description: 'Smart triggers for Contact Form 7',
    subModules: [
      { id: 'form_cf7_wedding', title: 'Wedding RFP', description: 'Smart trigger for CF7 wedding forms' },
      { id: 'form_cf7_event', title: 'Event RFP', description: 'Smart trigger for CF7 event forms' },
      { id: 'form_cf7_newsletter', title: 'Newsletter', description: 'Smart trigger for CF7 newsletter forms' },
      { id: 'form_cf7_contact', title: 'Contact', description: 'Smart trigger for CF7 contact forms' },
      { id: 'form_cf7_generic', title: 'Generic (Any)', description: 'Tracks any Contact Form 7 submission' }
    ]
  },
  {
    id: 'group_gravity', category: 'WordPress Ecosystem', title: 'Gravity Forms', description: 'Smart triggers for Gravity forms',
    subModules: [
      { id: 'form_gravity_wedding', title: 'Wedding RFP', description: 'Smart trigger for Gravity wedding forms' },
      { id: 'form_gravity_event', title: 'Event RFP', description: 'Smart trigger for Gravity event forms' },
      { id: 'form_gravity_newsletter', title: 'Newsletter', description: 'Smart trigger for Gravity newsletter forms' },
      { id: 'form_gravity_contact', title: 'Contact', description: 'Smart trigger for Gravity contact forms' },
      { id: 'form_gravity_generic', title: 'Generic (Any)', description: 'Tracks any Gravity form submission' }
    ]
  },
  {
    id: 'group_hubspot', category: 'Marketing Automation', title: 'HubSpot Forms', description: 'Smart triggers for HubSpot forms',
    subModules: [
      { id: 'form_hubspot_wedding', title: 'Wedding RFP', description: 'Smart trigger for HubSpot wedding forms' },
      { id: 'form_hubspot_event', title: 'Event RFP', description: 'Smart trigger for HubSpot event forms' },
      { id: 'form_hubspot_newsletter', title: 'Newsletter', description: 'Smart trigger for HubSpot newsletter forms' },
      { id: 'form_hubspot_contact', title: 'Contact', description: 'Smart trigger for HubSpot contact forms' },
      { id: 'form_hubspot_generic', title: 'Generic (Any)', description: 'Tracks any HubSpot form submission' }
    ]
  },
  {
    id: 'group_salesforce', category: 'Marketing Automation', title: 'Salesforce Forms', description: 'Smart triggers for Salesforce forms',
    subModules: [
      { id: 'form_salesforce_wedding', title: 'Wedding RFP', description: 'Smart trigger for Salesforce wedding forms' },
      { id: 'form_salesforce_event', title: 'Event RFP', description: 'Smart trigger for Salesforce event forms' },
      { id: 'form_salesforce_newsletter', title: 'Newsletter', description: 'Smart trigger for Salesforce newsletter forms' },
      { id: 'form_salesforce_contact', title: 'Contact', description: 'Smart trigger for Salesforce contact forms' },
      { id: 'form_salesforce_generic', title: 'Generic (Any)', description: 'Tracks any Salesforce form submission' }
    ]
  },
  {
    id: 'group_revinate', category: 'Hospitality & Niche', title: 'Revinate Forms', description: 'Smart triggers for Revinate forms',
    subModules: [
      { id: 'form_revinate_wedding', title: 'Wedding RFP', description: 'Smart trigger for Revinate wedding forms' },
      { id: 'form_revinate_event', title: 'Event RFP', description: 'Smart trigger for Revinate event forms' },
      { id: 'form_revinate_newsletter', title: 'Newsletter', description: 'Smart trigger for Revinate newsletter forms' },
      { id: 'form_revinate_contact', title: 'Contact', description: 'Smart trigger for Revinate contact forms' },
      { id: 'form_revinate_generic', title: 'Generic (Any)', description: 'Tracks any Revinate form submission' }
    ]
  },
  {
    id: 'group_zmail', category: 'Hospitality & Niche', title: 'Zmail Direct', description: 'Smart triggers for Zmail forms',
    subModules: [
      { id: 'form_zmail_newsletter', title: 'Newsletter', description: 'Smart trigger for Zmail Direct newsletter iframe forms' }
    ]
  },
  {
    id: 'group_generic', category: 'Website Builders & General', title: 'Generic HTML Forms', description: 'Smart triggers for any standard HTML forms',
    subModules: [
      { id: 'form_generic_wedding', title: 'Wedding RFP', description: 'Smart trigger for generic HTML wedding forms' },
      { id: 'form_generic_event', title: 'Event RFP', description: 'Smart trigger for generic HTML event forms' },
      { id: 'form_generic_newsletter', title: 'Newsletter', description: 'Smart trigger for generic HTML newsletter forms' },
      { id: 'form_generic_contact', title: 'Contact', description: 'Smart trigger for generic HTML contact forms' },
      { id: 'form_generic_generic', title: 'Generic (Any)', description: 'Tracks any generic HTML form submission' }
    ]
  },
  {
    id: 'group_custom_php', category: 'Website Builders & General', title: 'Custom PHP Forms (sendmail.php)', description: 'Smart triggers for AJAX forms using sendmail.php',
    subModules: [
      { id: 'form_custom_php_wedding', title: 'Wedding RFP', description: 'Smart trigger for PHP wedding forms' },
      { id: 'form_custom_php_event', title: 'Event RFP', description: 'Smart trigger for PHP event forms' },
      { id: 'form_custom_php_newsletter', title: 'Newsletter', description: 'Smart trigger for PHP newsletter forms' },
      { id: 'form_custom_php_contact', title: 'Contact', description: 'Smart trigger for PHP contact forms' },
      { id: 'form_custom_php_generic', title: 'Generic (Any)', description: 'Tracks any PHP form submission' }
    ]
  },

  {
    id: 'group_stayntouch', category: 'Hotel Booking Engines', title: 'StayNTouch', description: 'StayNTouch booking engine suite',
    subModules: [
      { id: 'hotel_stayntouch', title: 'Standard E-Commerce', description: 'Main tracking suite for StayNTouch' },
      { id: 'hotel_stayntouch_entrance', title: 'Booking Entrance', description: 'Fires when user clicks StayNTouch link' }
    ]
  },
  {
    id: 'group_synxis', category: 'Hotel Booking Engines', title: 'Synxis/SBE', description: 'Synxis booking engine suite',
    subModules: [
      { id: 'hotel_synxis', title: 'Standard E-Commerce', description: 'Main tracking suite for Synxis' },
      { id: 'hotel_synxis_entrance', title: 'Booking Entrance', description: 'Fires when user clicks Synxis link' }
    ]
  },
  {
    id: 'group_windsurfers', category: 'Hotel Booking Engines', title: 'Windsurfers', description: 'Windsurfers booking engine suite',
    subModules: [
      { id: 'hotel_windsurfers', title: 'Standard E-Commerce', description: 'Main tracking suite for Windsurfers' },
      { id: 'hotel_windsurfers_entrance', title: 'Booking Entrance', description: 'Fires when user clicks Windsurfers link' }
    ]
  },
  {
    id: 'group_mews', category: 'Hotel Booking Engines', title: 'Mews', description: 'Mews booking engine suite',
    subModules: [
      { id: 'hotel_mews', title: 'Standard E-Commerce', description: 'Main tracking suite for Mews' },
      { id: 'hotel_mews_entrance', title: 'Booking Entrance', description: 'Fires when user clicks Mews link' }
    ]
  },
  {
    id: 'group_ihotelier', category: 'Hotel Booking Engines', title: 'iHotelier', description: 'iHotelier booking engine suite',
    subModules: [
      { id: 'hotel_ihotelier', title: 'Standard E-Commerce', description: 'Main tracking suite for iHotelier' },
      { id: 'hotel_ihotelier_entrance', title: 'Booking Entrance', description: 'Fires when user clicks iHotelier link' }
    ]
  },

  // Vanity Hotel Site (Brand URL + Header Widget + Universal Booking CTA Fallback)
  {
    id: 'vanity_universal',
    category: 'Vanity Hotel Site',
    title: 'Universal Brand Hotel (All Chains + Header Widget Fallback)',
    description: 'Fires booking_entrance on any major brand CRS URL, header booking widget submit, or "Book Now" / "Check Availability" / "Reserve" CTA clicks.'
  },
  {
    id: 'vanity_marriott',
    category: 'Vanity Hotel Site',
    title: 'Marriott International (Marriott, Ritz-Carlton, Edition)',
    description: 'Fires booking_entrance on Marriott reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_hilton',
    category: 'Vanity Hotel Site',
    title: 'Hilton Worldwide (Hilton, DoubleTree, Hampton, Waldorf)',
    description: 'Fires booking_entrance on Hilton reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_ihg',
    category: 'Vanity Hotel Site',
    title: 'IHG Hotels & Resorts (IHG, Holiday Inn, Crowne Plaza, Kimpton)',
    description: 'Fires booking_entrance on IHG reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_hyatt',
    category: 'Vanity Hotel Site',
    title: 'Hyatt Hotels (Hyatt, Andaz, Thompson, Alila)',
    description: 'Fires booking_entrance on Hyatt reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_wyndham',
    category: 'Vanity Hotel Site',
    title: 'Wyndham Hotels & Resorts (Wyndham, La Quinta, Ramada, Days Inn)',
    description: 'Fires booking_entrance on Wyndham reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_choice',
    category: 'Vanity Hotel Site',
    title: 'Choice Hotels (Choice, Cambria, Country Inn, Radisson Americas)',
    description: 'Fires booking_entrance on Choice Hotels reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_bestwestern',
    category: 'Vanity Hotel Site',
    title: 'Best Western / BWH (Best Western, WorldHotels, SureStay)',
    description: 'Fires booking_entrance on Best Western reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_radisson',
    category: 'Vanity Hotel Site',
    title: 'Radisson Hotel Group (Radisson, Park Plaza, Park Inn)',
    description: 'Fires booking_entrance on Radisson reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_accor',
    category: 'Vanity Hotel Site',
    title: 'Accor Hotels (ALL.accor, Fairmont, Sofitel, Novotel)',
    description: 'Fires booking_entrance on Accor reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_sonesta',
    category: 'Vanity Hotel Site',
    title: 'Sonesta International (Sonesta, Red Lion)',
    description: 'Fires booking_entrance on Sonesta reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_omni',
    category: 'Vanity Hotel Site',
    title: 'Omni Hotels & Resorts',
    description: 'Fires booking_entrance on Omni Hotels reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_loews',
    category: 'Vanity Hotel Site',
    title: 'Loews Hotels',
    description: 'Fires booking_entrance on Loews Hotels reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_drury',
    category: 'Vanity Hotel Site',
    title: 'Drury Hotels',
    description: 'Fires booking_entrance on Drury Hotels reservation links, header booking widget submits, and smart booking CTA buttons.'
  },
  {
    id: 'vanity_fourseasons',
    category: 'Vanity Hotel Site',
    title: 'Four Seasons Hotels & Resorts',
    description: 'Fires booking_entrance on Four Seasons reservation links, header booking widget submits, and smart booking CTA buttons.'
  }
];

export const Dashboard: React.FC<{ project?: Project }> = ({ project }) => {
  const { isSignedIn, user, isLoaded } = useUser();
  const { getToken, signOut } = useAuth();
  const { isSandboxMode, userTier: ctxTier } = useWorkspace();
  const [hasGoogleAuth, setHasGoogleAuth] = useState(false);
  const [usingSharedConnection, setUsingSharedConnection] = useState(false);
  const [statusOwnerTier, setStatusOwnerTier] = useState<'free' | 'pro' | 'custom' | null>(null);
  const location = useLocation();
  const isViewer = project?.accessRole === 'viewer';

  const projectContainerPath =
    project?.gtm_account_id && project?.gtm_container_id
      ? `accounts/${project.gtm_account_id}/containers/${project.gtm_container_id}`
      : '';
  const projectWorkspacePath =
    projectContainerPath && project?.gtm_workspace_id
      ? `${projectContainerPath}/workspaces/${project.gtm_workspace_id}`
      : '';

  const [accounts, setAccounts] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [workspaces, setWorkspaces] = useState<any[]>([]);

  const [selectedAccount, setSelectedAccount] = useState(() =>
    project ? (project.gtm_account_id || '') : (localStorage.getItem('gtm_selectedAccount') || '')
  );
  const [selectedContainer, setSelectedContainer] = useState(() =>
    project ? projectContainerPath : (localStorage.getItem('gtm_selectedContainer') || '')
  );
  const [selectedWorkspace, setSelectedWorkspace] = useState(() =>
    project ? projectWorkspacePath : (localStorage.getItem('gtm_selectedWorkspace') || '')
  );

  // Bulk Deployment State
  const [measurementId, setMeasurementId] = useState(() =>
    project ? (project.measurement_id || '') : (localStorage.getItem('gtm_measurementId') || '')
  );
  const [fbPixelId, setFbPixelId] = useState(() => localStorage.getItem('gtm_fbPixelId') || '');
  const [googleAdsId, setGoogleAdsId] = useState(() => localStorage.getItem('gtm_googleAdsId') || '');
  const [customFormEventsText, setCustomFormEventsText] = useState('');
  const [selectedModules, setSelectedModules] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [deployedModules, setDeployedModules] = useState<Set<string>>(new Set());
  const [userTier, setUserTier] = useState<'free' | 'pro' | 'custom'>('free');
  const [deploymentCount, setDeploymentCount] = useState(0);
  const [moduleConfigs, setModuleConfigs] = useState<Record<string, { pagePath?: string, injectDataLayer?: boolean, enableFb?: boolean, enableAds?: boolean, adsLabel?: string }>>({});
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'loading' | 'configured' | 'not_configured'>(() => {
    return (localStorage.getItem('gtm_verifyStatus') as any) || 'idle';
  });
  const [isNewGtmConfig, setIsNewGtmConfig] = useState(() => {
    return localStorage.getItem('gtm_isNewGtmConfig') === 'false' ? false : true;
  });
  const [debugGtmData, setDebugGtmData] = useState<any>(() => {
    const saved = localStorage.getItem('gtm_debugGtmData');
    return saved ? JSON.parse(saved) : null;
  }); // State for debugging GTM payload
  const [deploying, setDeploying] = useState(false);
  const [deployStatus, setDeployStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [deployErrorMsg, setDeployErrorMsg] = useState('');
  const [deploymentLogs, setDeploymentLogs] = useState<{status: 'info' | 'success' | 'error', message: string}[]>([]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!deploying && deployStatus === 'success') {
      setProgress(100);
    } else if (!deploying && deployStatus === 'idle') {
      setProgress(0);
    }
  }, [deploying, deployStatus]);

  useEffect(() => {
    if (!project) {
      localStorage.setItem('gtm_selectedAccount', selectedAccount);
    }
  }, [selectedAccount, project]);
  useEffect(() => {
    if (!project) {
      localStorage.setItem('gtm_selectedContainer', selectedContainer);
    }
  }, [selectedContainer, project]);
  useEffect(() => {
    if (!project) {
      localStorage.setItem('gtm_selectedWorkspace', selectedWorkspace);
    }
  }, [selectedWorkspace, project]);
  useEffect(() => {
    if (!project) {
      localStorage.setItem('gtm_measurementId', measurementId);
    }
  }, [measurementId, project]);

  // Sync GTM selection whenever active project switches
  useEffect(() => {
    if (!project) return;
    setSelectedAccount(project.gtm_account_id || '');
    setSelectedContainer(projectContainerPath);
    setSelectedWorkspace(projectWorkspacePath);
    setMeasurementId(project.measurement_id || '');
  }, [project?.id, projectContainerPath, projectWorkspacePath, project?.measurement_id]);
  useEffect(() => { localStorage.setItem('gtm_fbPixelId', fbPixelId); }, [fbPixelId]);
  useEffect(() => { localStorage.setItem('gtm_googleAdsId', googleAdsId); }, [googleAdsId]);
  useEffect(() => { localStorage.setItem('gtm_verifyStatus', verifyStatus); }, [verifyStatus]);
  useEffect(() => { localStorage.setItem('gtm_isNewGtmConfig', String(isNewGtmConfig)); }, [isNewGtmConfig]);
  useEffect(() => { localStorage.setItem('gtm_debugGtmData', debugGtmData ? JSON.stringify(debugGtmData) : ''); }, [debugGtmData]);

  // Handle successful purchase redirection from Polar.sh for GA4 E-Commerce
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('checkout') === 'success') {
      const storageKey = `gtm_purchase_tracked_${user?.id || 'guest'}_${new Date().toDateString()}`;
      if (!sessionStorage.getItem(storageKey)) {
        sessionStorage.setItem(storageKey, 'true');
        const approxValue = 149;
        const transactionId = `POLAR_${Date.now()}`;

        pushDataLayer('purchase', {
          ecommerce: {
            transaction_id: transactionId,
            value: approxValue,
            currency: 'USD',
            tax: 0,
            shipping: 0,
            items: [
              {
                item_id: userTier === 'custom' ? 'plan_custom' : 'plan_pro',
                item_name: userTier === 'custom' ? 'GTMObserver Custom Tier' : 'GTMObserver Pro Tier',
                item_category: 'Subscription',
                price: approxValue,
                quantity: 1
              }
            ]
          },
          transaction_id: transactionId,
          value: approxValue,
          currency: 'USD'
        });
      }
    }
  }, [location.search, userTier, user]);

  useEffect(() => {
    if (isSandboxMode) {
      setHasGoogleAuth(true);
      setAccounts(SANDBOX_GTM_ACCOUNTS);
      if (selectedAccount) {
        const cList = (SANDBOX_GTM_CONTAINERS[selectedAccount] || []).map((c) => ({
          ...c,
          path: `accounts/${selectedAccount}/containers/${c.containerId}`
        }));
        setContainers(cList);
      } else {
        setContainers([]);
      }
      return;
    }
    if (hasGoogleAuth && selectedAccount) {
      getToken().then(token => {
        if (!token) return;
        const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
        return fetch(`/api/gtm/containers?accountId=${encodeURIComponent(selectedAccount)}${projQuery}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(async res => {
            const data = await res.json();
            if (!res.ok) {
              if (!project) {
                alert(`Error fetching containers: ${data.error?.message || data.error || 'Unknown error'}`);
              }
              setContainers([]);
              return;
            }
            const fetchedContainers = data.container || [];
            setContainers(fetchedContainers);
            if (selectedContainer && !project) {
              const isValid = fetchedContainers.some((c: any) => c.path === selectedContainer);
              if (!isValid) {
                setSelectedContainer('');
                setSelectedWorkspace('');
                setVerifyStatus('idle');
              }
            }
          })
          .catch(console.error);
      });
    } else {
      setContainers([]);
    }
  }, [hasGoogleAuth, selectedAccount, isSandboxMode, project?.id]);

  useEffect(() => {
    if (isSandboxMode) {
      if (selectedContainer) {
        const containerIdPart = selectedContainer.split('/containers/')[1] || '';
        setWorkspaces(SANDBOX_GTM_WORKSPACES[containerIdPart] || [{ workspaceId: '1', name: 'Default Workspace' }]);
      } else {
        setWorkspaces([]);
      }
      return;
    }
    if (hasGoogleAuth && selectedContainer) {
      getToken().then(token => {
        if (!token) return;
        const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
        return fetch(`/api/gtm/workspaces?containerPath=${encodeURIComponent(selectedContainer)}${projQuery}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(async res => {
            const data = await res.json();
            if (!res.ok) {
              if (!project) {
                alert(`Error fetching workspaces: ${data.error?.message || data.error || 'Unknown error'}`);
              }
              setWorkspaces([]);
              return;
            }
            const fetchedWorkspaces = data.workspace || [];
            setWorkspaces(fetchedWorkspaces);
            // Check if the currently selected workspace is still valid
            if (selectedWorkspace && !project) {
              const isValid = fetchedWorkspaces.some((w: any) => `${selectedContainer}/workspaces/${w.workspaceId}` === selectedWorkspace);
              if (!isValid) {
                setSelectedWorkspace('');
                setVerifyStatus('idle');
              }
            }
          })
          .catch(console.error);
      });
    } else {
      setWorkspaces([]);
    }
  }, [hasGoogleAuth, selectedContainer, isSandboxMode, project?.id]);

  // Audit State
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditData, setAuditData] = useState<{tags: any[], triggers: any[], variables: any[]} | null>(null);
  const [auditGtmId, setAuditGtmId] = useState('');
  const [currentAuditId, setCurrentAuditId] = useState<string | undefined>(undefined);

  const [recentAudits, setRecentAudits] = useState<any[]>([]);
  const [auditCurrentPage, setAuditCurrentPage] = useState(1);
  const AUDITS_PER_PAGE = 5;

  useEffect(() => {
    if (isSandboxMode) {
      setUserTier(ctxTier || getSandboxState().tier);
      setHasGoogleAuth(true);
      fetchRecentAudits();
      return;
    }
    if (user?.id) {
      fetchRecentAudits();
    }
  }, [user?.id, project?.id, project?.gtm_container_public_id, isSandboxMode, ctxTier]);

  const fetchRecentAudits = async () => {
    if (isSandboxMode) {
      const s = getSandboxState();
      const filtered = project
        ? s.gtmAudits.filter(
            (a) =>
              a.projectId === project.id ||
              (project.gtm_container_public_id && a.gtmId === project.gtm_container_public_id)
          )
        : s.gtmAudits;
      setRecentAudits(filtered);
      return;
    }
    try {
      const token = await getToken();
      if (!token) return;
      const auditUrl = project
        ? `/api/gtm/audit-logs?projectId=${encodeURIComponent(project.id)}&gtmId=${encodeURIComponent(project.gtm_container_public_id || '')}`
        : '/api/gtm/audit-logs';
      const res = await fetch(auditUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.logs) {
        setRecentAudits(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch recent audits', err);
    }
  };

  useEffect(() => {
    if (!isLoaded || !user?.id) return;
    const searchParams = new URLSearchParams(location.search);
    const checkAuth = async () => {
      const token = await getToken();
      if (!token) return;
      const statusUrl = project?.id
        ? `/api/auth/status?projectId=${encodeURIComponent(project.id)}`
        : '/api/auth/status';
      const res = await fetch(statusUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setHasGoogleAuth(Boolean(data.hasAuth));
      setUsingSharedConnection(Boolean(data.usingSharedConnection));
      if (data.ownerTier) {
        setStatusOwnerTier(data.ownerTier);
      }
      if (data.hasAuth) {
        fetchAccounts();
      }
      
      // Fetch user tier and limits
      try {
        const email = user.primaryEmailAddress?.emailAddress || '';
        const meRes = await fetch(`/api/user/me?email=${encodeURIComponent(email)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const meData = await meRes.json();
        if (meData && meData.subscription_tier) {
          setUserTier(meData.subscription_tier);
          setDeploymentCount(meData.account_deployment_count || 0);
        }
      } catch (e) {
        console.error('Failed to fetch user tier', e);
      }
    };
    checkAuth();
  }, [location, isLoaded, user?.id, project?.id]);

  const effectiveTier: 'free' | 'pro' | 'custom' = project?.ownerTier || statusOwnerTier || userTier;

  const fetchAccounts = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const acctUrl = project?.id
        ? `/api/gtm/accounts?projectId=${encodeURIComponent(project.id)}`
        : '/api/gtm/accounts';
      const res = await fetch(acctUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (res.status === 401 || (data.error && typeof data.error === 'string' && data.error.includes('invalid_grant'))) {
        setHasGoogleAuth(false);
        return;
      }

      if (!res.ok) {
        console.error('API Error:', data);
        if (res.status === 403) {
          const errorMessage = data?.error?.message || JSON.stringify(data);
          alert(`Google API Error (403): ${errorMessage}\n\nPlease ensure the Tag Manager API is enabled and you checked the permissions checkboxes during login.`);
        }
        return;
      }
      
      setAccounts(data.account || []);
    } catch (err) {
      console.error(err);
      setHasGoogleAuth(false);
    }
  };

  const handleAccountSelect = async (accountId: string) => {
    setSelectedAccount(accountId);
    setSelectedContainer('');
    setSelectedWorkspace('');
    setVerifyStatus('idle');
    setIsNewGtmConfig(false);
    
    const token = await getToken();
    const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
    const res = await fetch(`/api/gtm/containers?accountId=${encodeURIComponent(accountId)}${projQuery}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    
    if (!res.ok) {
      alert(`Error fetching containers: ${data.error?.message || data.error || 'Unknown error'}`);
      setContainers([]);
      return;
    }
    
    setContainers(data.container || []);
  };

  const handleContainerSelect = async (containerPath: string) => {
    setSelectedContainer(containerPath);
    setSelectedWorkspace('');

    const token = await getToken();
    const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
    const res = await fetch(`/api/gtm/workspaces?containerPath=${encodeURIComponent(containerPath)}${projQuery}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    
    if (!res.ok) {
      alert(`Error fetching workspaces: ${data.error?.message || data.error || 'Unknown error'}`);
      setWorkspaces([]);
      return;
    }
    
    setWorkspaces(data.workspace || []);
    setVerifyStatus('idle');
    setIsNewGtmConfig(false);
  };

  const handleGoogleOAuth = async () => {
    const returnTo = project ? `/projects/${project.id}/gtm` : '/organization';
    try {
      await startGoogleOAuth(getToken, returnTo);
    } catch (err: any) {
      alert(err?.message || 'Unable to connect Google account');
    }
  };

  const handleRunAudit = async () => {
    if (isViewer) {
      alert('Viewers have read-only access. Click any saved report in Recent Audits below to inspect or export PDFs.');
      return;
    }
    if (!selectedWorkspace && !isSandboxMode) return;

    if (isSandboxMode) {
      setCurrentAuditId(undefined);
      setIsAuditOpen(true);
      setAuditLoading(false);
      setAuditGtmId(project?.gtm_container_public_id || 'GTM-DEMO01');
      setAuditData({
        tags: [
          { name: 'GA4 - Base Configuration', type: 'gaawc', firingTriggerId: ['tr_all'] },
          { name: 'GA4 Event - purchase', type: 'gaawe', firingTriggerId: ['tr_purchase'] },
          { name: 'GA4 Legacy - purchase_v1', type: 'gaawe', firingTriggerId: ['tr_purchase'] }
        ],
        triggers: [
          { triggerId: 'tr_all', name: 'All Pages' },
          { triggerId: 'tr_purchase', name: 'CE - purchase' },
          { triggerId: 'tr_unused', name: 'Legacy Scroll 10%' }
        ],
        variables: [
          { name: 'DLV - transaction_id' },
          { name: 'DLV - legacy_hotel_code' }
        ]
      });
      return;
    }

    if (effectiveTier === 'free' && recentAudits.length >= 5) {
      alert("You have reached your limit of 5 free GTM workspace audits. Please choose a plan in Billing to continue.");
      window.location.href = '/billing';
      return;
    }

    setCurrentAuditId(undefined);
    setIsAuditOpen(true);
    setAuditLoading(true);
    
    const activeContainerObj = containers.find(c => `accounts/${selectedAccount}/containers/${c.containerId}` === selectedContainer);
    setAuditGtmId(activeContainerObj?.publicId || project?.gtm_container_public_id || 'GTM-XXXXX');

    try {
      const token = await getToken();
      const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
      const res = await fetch(`/api/gtm/audit?containerPath=${encodeURIComponent(selectedWorkspace)}${projQuery}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to complete workspace audit');
        setIsAuditOpen(false);
        return;
      }

      setAuditData({ 
        tags: data.tags || [], 
        triggers: data.triggers || [],
        variables: data.variables || []
      });
    } catch (err) {
      console.error(err);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleViewHistoricalAudit = (audit: any) => {
    setCurrentAuditId(audit.id);
    setAuditGtmId(audit.gtmId);
    setAuditData(audit.rawData);
    setAuditLoading(false);
    setIsAuditOpen(true);
  };

  const toggleModule = (id: string) => {
    const next = new Set(selectedModules);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedModules(next);
  };

  const handleVerifyConfig = async () => {
    if (!measurementId.startsWith('G-')) {
      alert("Please enter a valid GA4 Measurement ID starting with G-");
      return;
    }
    if (!selectedWorkspace) {
      alert("Please select a workspace first.");
      return;
    }

    setVerifyStatus('loading');
    try {
      const token = await getToken();
      const res = await fetch('/api/gtm/verify-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ containerPath: selectedWorkspace, measurementId, projectId: project?.id })
      });
      const data = await res.json();
      if (res.ok && data.isConfigured) {
        setVerifyStatus('configured');
        setIsNewGtmConfig(false);
        setDebugGtmData(null);
      } else {
        setVerifyStatus('not_configured');
        setIsNewGtmConfig(true); // Default to true so they don't have to click it
        if (data.debugTags) {
          setDebugGtmData(data); // Capture debug data
        }
      }
    } catch (e) {
      console.error(e);
      setVerifyStatus('idle');
      alert("Verification failed.");
    }
  };

  const handleBulkDeploy = async () => {
    if (!measurementId.startsWith('G-')) {
      alert("Please enter a valid GA4 Measurement ID starting with G-");
      return;
    }
    
    const customEventsList = customFormEventsText
      .split(',')
      .map(s => {
        let formatted = s.trim().toLowerCase().replace(/\s+/g, '_');
        if (!formatted) return '';
        if (formatted.endsWith('_submit')) {
          formatted = formatted.replace(/_submit$/, '_submission');
        } else if (!formatted.endsWith('_submission')) {
          formatted += '_submission';
        }
        return formatted;
      })
      .filter(Boolean);
    
    if (selectedModules.size === 0 && customEventsList.length === 0 && (!isNewGtmConfig || verifyStatus !== 'not_configured')) {
      alert("Please select at least one tracking module or enter custom form events to deploy.");
      return;
    }

    // Tier validations: Free tier allows Base GA4 Config + Basic & Outbound Clicks on 1 distinct GTM account
    if (effectiveTier === 'free') {
      const hasDisallowedModule = Array.from(selectedModules).some((id) => !id.startsWith('basic_'));
      if (hasDisallowedModule || customEventsList.length > 0) {
        alert("Free plan includes Base GA4 Config and Basic & Outbound Clicks tracking. Upgrade to Pro for premium tracking modules and custom form events.");
        return;
      }
    }

    if (effectiveTier === 'pro' && deploymentCount >= 10 && (!project || project.accessSource === 'owner')) {
      alert("Pro tier limit reached: You can only deploy to 10 distinct GTM accounts. Please choose a plan in Billing to upgrade.");
      window.location.href = '/billing';
      return;
    }

    setDeploying(true);
    setDeployStatus('idle');
    setProgress(0);
    setDeploymentLogs([{ status: 'info', message: 'Initializing deployment...' }]);

    try {
      const token = await getToken();
      
      const genRes = await fetch('/api/gtm/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          projectId: project?.id,
          moduleIds: Array.from(selectedModules),
          moduleConfigs: Array.from(selectedModules).map(id => ({ 
            id, 
            pagePath: moduleConfigs[id]?.pagePath || '', 
            injectDataLayer: moduleConfigs[id]?.injectDataLayer || false,
            enableFb: moduleConfigs[id]?.enableFb || false,
            enableAds: moduleConfigs[id]?.enableAds || false,
            adsLabel: moduleConfigs[id]?.adsLabel || ''
          })),
          customFormEvents: customEventsList,
          containerPath: selectedWorkspace,
          measurementId: measurementId,
          fbPixelId: fbPixelId,
          googleAdsId: googleAdsId,
          isNewGTM: isNewGtmConfig
        })
      });

      if (!genRes.ok) {
        const err = await genRes.json();
        throw new Error(err.error || "Failed to generate templates");
      }

      const { templates } = await genRes.json();

      let totalReqs = 0;
      templates.forEach((tpl: any) => {
        totalReqs += (tpl.variables?.length || 0) + (tpl.triggers?.length || 0) + (tpl.tags?.length || 0);
      });
      let completedReqs = 0;
      let hasErrors = false;

      const isDuplicateError = (data: any) => {
        const str = JSON.stringify(data).toLowerCase();
        return str.includes('already exists') || str.includes('duplicate name');
      };

      for (const tpl of templates) {
        // Variables
        for (const variable of tpl.variables || []) {
          if (variable._skipDeploy) {
             completedReqs++;
             setProgress(Math.round((completedReqs / totalReqs) * 100));
             continue;
          }
          const payload = { ...variable };
          delete payload._skipDeploy;

          setDeploymentLogs(prev => [...prev, { status: 'info', message: `Deploying variable: ${variable.name}` }]);
          const vRes = await fetch('/api/gtm/deploy-item', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ type: 'variable', containerPath: selectedWorkspace, payload, projectId: project?.id })
          });
          const vData = await vRes.json();
          if (!vRes.ok && !isDuplicateError(vData)) {
             setDeploymentLogs(prev => [...prev, { status: 'error', message: `Failed variable ${variable.name}: ${vData.error?.message || vData.error || 'Unknown error'}` }]);
             hasErrors = true;
             continue;
          }
          if (isDuplicateError(vData)) {
             setDeploymentLogs(prev => [...prev, { status: 'error', message: `Skipped variable (Already Exists): ${variable.name}` }]);
          } else {
             setDeploymentLogs(prev => [...prev, { status: 'success', message: `Successfully deployed variable: ${variable.name}` }]);
          }
          completedReqs++;
          setProgress(Math.round((completedReqs / totalReqs) * 100));
          await sleep(2000); // Wait 2s to bypass GTM Quota Limits (60 req / 100s)
        }

        // Triggers
        for (const trigger of tpl.triggers || []) {
          if (trigger._skipDeploy) {
             completedReqs++;
             setProgress(Math.round((completedReqs / totalReqs) * 100));
             continue;
          }
          const payload = { ...trigger };
          delete payload.triggerId;
          delete payload._skipDeploy;
          setDeploymentLogs(prev => [...prev, { status: 'info', message: `Deploying trigger: ${trigger.name}` }]);
          const tRes = await fetch('/api/gtm/deploy-item', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ type: 'trigger', containerPath: selectedWorkspace, payload, projectId: project?.id })
          });
          const tData = await tRes.json();
          if (!tRes.ok && !isDuplicateError(tData)) {
             setDeploymentLogs(prev => [...prev, { status: 'error', message: `Failed trigger ${trigger.name}: ${tData.error?.message || tData.error || 'Unknown error'}` }]);
             hasErrors = true;
             continue;
          }
          if (isDuplicateError(tData)) {
             setDeploymentLogs(prev => [...prev, { status: 'error', message: `Skipped trigger (Already Exists): ${trigger.name}` }]);
          } else {
             setDeploymentLogs(prev => [...prev, { status: 'success', message: `Successfully deployed trigger: ${trigger.name}` }]);
          }
          completedReqs++;
          setProgress(Math.round((completedReqs / totalReqs) * 100));
          await sleep(2000); // Rate Limit Protection
        }

        // Tags
        if ((tpl.tags?.length || 0) > 0) {
          // Fetch existing triggers from GTM to correctly map names to their real Google-assigned IDs
          const projQuery = project?.id ? `&projectId=${encodeURIComponent(project.id)}` : '';
          const auditRes = await fetch(`/api/gtm/audit?containerPath=${encodeURIComponent(selectedWorkspace)}${projQuery}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const auditData = await auditRes.json();
          
          const oldIdToNameMap: Record<string, string> = {};
          (tpl.triggers || []).forEach((t: any) => { oldIdToNameMap[t.triggerId] = t.name; });
          
          const existingTriggersMap: Record<string, string> = {};
          (auditData.triggers || []).forEach((existing: any) => {
              const dummyId = Object.keys(oldIdToNameMap).find(id => oldIdToNameMap[id] === existing.name);
              if (dummyId) {
                  existingTriggersMap[dummyId] = existing.triggerId;
              }
          });

          for (const tag of tpl.tags || []) {
            if (tag._skipDeploy) {
               completedReqs++;
               setProgress(Math.round((completedReqs / totalReqs) * 100));
               continue;
            }
            const payload = { ...tag };
            delete payload._skipDeploy;
            // Map the old template dummy ID to the real Google ID from the workspace
            payload.firingTriggerId = (payload.firingTriggerId || []).map((oldId: string) => existingTriggersMap[oldId] || oldId).filter(Boolean);
            
            setDeploymentLogs(prev => [...prev, { status: 'info', message: `Deploying tag: ${tag.name}` }]);
            const tgRes = await fetch('/api/gtm/deploy-item', {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ type: 'tag', containerPath: selectedWorkspace, payload, projectId: project?.id })
            });
            const tgData = await tgRes.json();
            if (!tgRes.ok && !isDuplicateError(tgData)) {
               setDeploymentLogs(prev => [...prev, { status: 'error', message: `Failed tag ${tag.name}: ${tgData.error?.message || tgData.error || 'Unknown error'}` }]);
               hasErrors = true;
               continue;
            }
            if (isDuplicateError(tgData)) {
               setDeploymentLogs(prev => [...prev, { status: 'error', message: `Skipped tag (Already Exists): ${tag.name}` }]);
            } else {
               setDeploymentLogs(prev => [...prev, { status: 'success', message: `Successfully deployed tag: ${tag.name}` }]);
            }
            completedReqs++;
            setProgress(Math.round((completedReqs / totalReqs) * 100));
            await sleep(2000); // Rate Limit Protection
          }
        }
      }

      if (hasErrors) {
        setDeployStatus('error');
        setDeployErrorMsg('Deployment finished, but some items failed. Please check the logs.');
      } else {
        setDeployStatus('success');
        setDeployedModules(prev => new Set([...Array.from(prev), ...Array.from(selectedModules)]));
        setDeploymentLogs(prev => [...prev, { status: 'success', message: 'All modules deployed successfully and verified!' }]);
        setSelectedModules(new Set());
        setDeployErrorMsg('');
        
        try {
          await fetch('/api/user/track-deployment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ accountId: selectedAccount })
          });
          // Refresh user limits
          const email = user?.primaryEmailAddress?.emailAddress || '';
          const meRes = await fetch(`/api/user/me?email=${encodeURIComponent(email)}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const meData = await meRes.json();
          if (meData && meData.subscription_tier) {
            setUserTier(meData.subscription_tier);
            setDeploymentCount(meData.account_deployment_count || 0);
          }
        } catch (e) {
          console.error("Failed to track deployment", e);
        }
      }

      pushDataLayer('gtm_recipe_deployed', {
        modules_count: selectedModules.size,
        container_path: selectedContainer,
        workspace_path: selectedWorkspace
      });

      setDeploying(false);

      // Re-verify the GA4 configuration to update the UI dynamically if the user just created it
      if (isNewGtmConfig) {
        handleVerifyConfig();
      }
    } catch (e: any) {
      console.error(e);
      setDeployStatus('error');
      setDeployErrorMsg(e.message || 'Network error');
      setDeploymentLogs(prev => [...prev, { status: 'error', message: `Deployment failed: ${e.message || 'Network error'}` }]);
    } finally {
      setDeploying(false);
    }
  };

  if (!isLoaded && !isSandboxMode) return null;
  if (!isSignedIn && !isSandboxMode) return <RedirectToSignIn />;

  const groupedModules = TRACKING_MODULES.reduce((acc, mod) => {
    if (!acc[mod.category]) acc[mod.category] = [];
    acc[mod.category].push(mod);
    return acc;
  }, {} as Record<string, typeof TRACKING_MODULES>);

  return (
    <PageTransition locationKey={`dashboard-${project?.id || 'global'}`}>
      <BackgroundMesh />
      <AuditModal 
        isOpen={isAuditOpen} 
        onClose={() => setIsAuditOpen(false)} 
        auditData={auditData} 
        loading={auditLoading} 
        gtmId={auditGtmId}
        userId={user?.id}
        projectId={project?.id}
        auditId={currentAuditId}
        onAuditSaved={(savedId) => {
          if (savedId) setCurrentAuditId(savedId);
          fetchRecentAudits();
        }}
      />
      

      <div className="dashboard-container">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}
        >
          <div>
            <h1 className="dashboard-title" style={{ marginTop: 0 }}>
              {project ? `${project.name} — GTM Automation & Audit` : 'Analytics Dashboard'}
            </h1>
            <p className="dashboard-subtitle">
              {project
                ? `Scoped to ${project.gtm_container_public_id || 'this project'} (${project.gtm_workspace_name || 'GTM Workspace'}). Deploy tracking recipes and inspect container health.`
                : `Welcome back, ${user?.firstName}! Manage your deployed GTM modules.`}
            </p>
          </div>
          <div className="topbar-actions">
            {project ? (
              <Link to={`/projects/${project.id}/settings`} className="btn-home-link" style={{ textDecoration: 'none' }}>
                <Settings size={14} /> Project Bindings
              </Link>
            ) : (
              <a href="https://gtmobserver.com" className="btn-home-link" style={{ textDecoration: 'none' }}>
                <Home size={14} /> Home
              </a>
            )}
            {!isSandboxMode && (
              <button onClick={() => signOut()} className="btn-home-link" style={{ cursor: 'pointer' }}>
                <LogOut size={14} /> Log out
              </button>
            )}
          </div>
        </motion.div>

        {effectiveTier === 'free' && (
          <div className="free-tier-banner">
            <div className="free-tier-banner-main">
              <div className="free-tier-banner-icon">
                <Sparkles size={20} />
              </div>
              <div>
                <p className="free-tier-banner-title">
                  Free Plan Active — 1 GTM Account &amp; Basic Tracking Included
                </p>
                <p className="free-tier-banner-desc">
                  {recentAudits.length >= 5
                    ? 'Includes Base GA4 Config & Basic/Outbound Clicks (1 GTM account). You have used all 5 free GTM audits — upgrade to Pro for unlimited audits & all modules.'
                    : `Includes Base GA4 Config, Basic & Outbound Clicks (1 GTM account), and ${Math.max(0, 5 - recentAudits.length)} of 5 free GTM workspace audits remaining. Upgrade to Pro for all premium modules and up to 10 accounts.`
                  }
                </p>
              </div>
            </div>
            <Link to="/billing" className="free-tier-banner-cta">
              Upgrade to Pro &rarr;
            </Link>
          </div>
        )}

        {!hasGoogleAuth ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="oauth-card"
          >
            <ShieldAlert className="oauth-icon text-yellow-400" />
            <h2>Connect Google Tag Manager</h2>
            <p>To deploy automated recipes, you must grant us Editor access to your Tag Manager containers.</p>
            <button onClick={handleGoogleOAuth} className="btn-oauth">
              Authorize GTM Access
            </button>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="dashboard-content"
          >
            <div className="status-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <CheckCircle2 className="status-icon" style={{ margin: 0 }} />
                <div>
                  <h3 className="status-title" style={{ margin: 0, marginBottom: '0.25rem' }}>
                    {usingSharedConnection || (project && project.accessSource !== 'owner')
                      ? 'Shared Project Google Connection Active'
                      : 'Google Account Connected'}
                  </h3>
                  <p className="status-description" style={{ margin: 0 }}>
                    {usingSharedConnection || (project && project.accessSource !== 'owner')
                      ? 'Authenticated by the project/organization owner via Cloudflare D1 — you do not need personal GTM or GA4 access.'
                      : 'We have securely saved your OAuth refresh token to the Cloudflare D1 Edge.'}
                  </p>
                </div>
              </div>
              {!(usingSharedConnection || (project && project.accessSource !== 'owner')) && (
                <button
                  onClick={async () => {
                    try {
                      if (isSandboxMode) {
                        setSandboxGoogleConnected(false);
                      } else {
                        await disconnectGoogleOAuth(getToken);
                      }
                      setHasGoogleAuth(false);
                      setAccounts([]);
                      setContainers([]);
                      setWorkspaces([]);
                      setSelectedAccount('');
                      setSelectedContainer('');
                      setSelectedWorkspace('');
                    } catch (err: any) {
                      alert(err?.message || 'Failed to disconnect Google account');
                    }
                  }}
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    padding: '0.5rem 1rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                  }}
                >
                  Disconnect
                </button>
              )}
            </div>

            {isViewer && (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.85rem 1.1rem',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.28)',
                  color: '#FBBF24',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem'
                }}
              >
                <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                <span>
                  You have <strong>Viewer (Read-Only)</strong> access to this project. You can inspect saved GTM audit reports and download PDFs below, while live scans and tag deployments require Editor or Admin access.
                </span>
              </div>
            )}

            {/* Selection Flow */}
            <div className="selection-card">
              <div className="selection-header">
                <h3 className="section-title" style={{ margin: 0 }}>Select Target Workspace</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {effectiveTier === 'free' && (
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: recentAudits.length >= 5 ? '#EF4444' : '#00F0FF',
                      background: recentAudits.length >= 5 ? 'rgba(239, 68, 68, 0.12)' : 'rgba(0, 240, 255, 0.12)',
                      border: `1px solid ${recentAudits.length >= 5 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(0, 240, 255, 0.3)'}`,
                      padding: '0.3rem 0.65rem',
                      borderRadius: '9999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}>
                      <Activity size={12} />
                      {recentAudits.length >= 5 ? '5/5 Free Audits Used' : `${5 - recentAudits.length} / 5 Free Audits Left`}
                    </span>
                  )}
                  <button 
                    className="btn-audit" 
                    onClick={handleRunAudit}
                    disabled={isViewer || !selectedWorkspace || (effectiveTier === 'free' && recentAudits.length >= 5)}
                    title={
                      isViewer
                        ? 'Viewers have read-only access'
                        : effectiveTier === 'free' && recentAudits.length >= 5
                          ? 'You have used all 5 free audits'
                          : undefined
                    }
                  >
                    <Activity className="w-4 h-4 mr-2 inline" /> Run Audit
                  </button>
                </div>
              </div>
              
              <div className="dropdowns-row">
                <select 
                  className="gtm-dropdown" 
                  value={selectedAccount} 
                  onChange={(e) => handleAccountSelect(e.target.value)}
                >
                  <option value="" disabled>Select Account</option>
                  {selectedAccount && !accounts.some(acc => acc.accountId === selectedAccount) && (
                    <option value={selectedAccount}>
                      {project?.gtm_account_name || `GTM Account (${selectedAccount})`}
                    </option>
                  )}
                  {accounts.map(acc => (
                    <option key={acc.accountId} value={acc.accountId}>{acc.name}</option>
                  ))}
                </select>

                <ChevronRight className="dropdown-arrow" />

                <select 
                  className="gtm-dropdown" 
                  value={selectedContainer} 
                  onChange={(e) => handleContainerSelect(e.target.value)}
                  disabled={!selectedAccount}
                >
                  <option value="" disabled>Select Container</option>
                  {selectedContainer && !containers.some(c => `accounts/${selectedAccount}/containers/${c.containerId}` === selectedContainer) && (
                    <option value={selectedContainer}>
                      {project?.gtm_container_name || project?.gtm_container_public_id || selectedContainer}
                    </option>
                  )}
                  {containers.map(c => (
                    <option key={c.containerId} value={`accounts/${selectedAccount}/containers/${c.containerId}`}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <ChevronRight className="dropdown-arrow" />

                <select 
                  className="gtm-dropdown" 
                  value={selectedWorkspace} 
                  onChange={(e) => {
                    setSelectedWorkspace(e.target.value);
                    setVerifyStatus('idle');
                    setDebugGtmData(null);
                    setIsNewGtmConfig(false);
                  }}
                  disabled={!selectedContainer}
                >
                  <option value="" disabled>Select Workspace</option>
                  {selectedWorkspace && !workspaces.some(w => `${selectedContainer}/workspaces/${w.workspaceId}` === selectedWorkspace) && (
                    <option value={selectedWorkspace}>
                      {project?.gtm_workspace_name || 'Default Workspace'}
                    </option>
                  )}
                  {workspaces.map(w => (
                    <option key={w.workspaceId} value={`${selectedContainer}/workspaces/${w.workspaceId}`}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Global Settings & Modules List */}
            <div className="bulk-deploy-card">
              <h3 className="section-title">Bulk Deploy Modules</h3>
              
              <div className="global-config">
                <label className="module-label" style={{ display: 'block', marginBottom: '1rem' }}>
                  Target GA4 Measurement ID
                  <div className="input-wrapper" style={{ maxWidth: '400px', marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                    <div style={{ position: 'relative', flexGrow: 1 }}>
                      <Code2 className="input-icon" />
                      <input 
                        type="text" 
                        placeholder="G-XXXXXXXXXX" 
                        value={measurementId}
                        onChange={(e) => {
                          setMeasurementId(e.target.value);
                          setVerifyStatus('idle');
                        }}
                        disabled={verifyStatus === 'configured'}
                        className="module-input"
                        style={{ borderRadius: '9999px', paddingLeft: '2.5rem', opacity: verifyStatus === 'configured' ? 0.6 : 1 }}
                      />
                    </div>
                    <button 
                      onClick={handleVerifyConfig} 
                      disabled={isViewer || verifyStatus === 'loading' || verifyStatus === 'configured' || !selectedWorkspace}
                      className="btn-oauth" 
                      style={{ 
                        padding: '0.5rem 1rem', 
                        flexShrink: 0, 
                        marginTop: 0,
                        backgroundColor: verifyStatus === 'configured' ? '#10B981' : 'white',
                        color: verifyStatus === 'configured' ? 'white' : 'black',
                        cursor: isViewer || verifyStatus === 'configured' ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {verifyStatus === 'loading' ? 'Checking...' : verifyStatus === 'configured' ? 'Verified' : 'Verify'}
                    </button>
                  </div>
                  
                  {verifyStatus === 'configured' && (
                    <div style={{ marginTop: '1.5rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '6px', padding: '1rem' }}>
                      <div style={{ color: '#10B981', fontSize: '0.875rem', display: 'flex', alignItems: 'center' }}>
                        <CheckCircle2 className="w-4 h-4" style={{ marginRight: '0.5rem' }} /> GA4 Base Configuration is successfully installed and active!
                      </div>
                    </div>
                  )}
                  {verifyStatus === 'not_configured' && (
                    <div style={{ marginTop: '1.5rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '6px', padding: '1rem' }}>
                      <div style={{ color: '#EF4444', fontSize: '0.875rem', display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <ShieldAlert className="w-4 h-4 mr-1" /> No configuration found for this ID
                      </div>
                      <div 
                        className={`module-card ${isNewGtmConfig ? 'selected' : ''}`}
                        onClick={() => setIsNewGtmConfig(!isNewGtmConfig)}
                        style={{ margin: 0, marginTop: '1rem', cursor: 'pointer' }}
                      >
                        <div className="module-header">
                          <div className="module-title-group">
                            <div className="module-checkbox">
                              {isNewGtmConfig && <CheckCircle2 size={16} />}
                            </div>
                            <h4 style={{ margin: 0 }}>Deploy Base GA4 Configuration Tag</h4>
                          </div>
                        </div>
                        <p className="module-desc" style={{ marginTop: '0.5rem' }}>Automatically creates the base pageview tag.</p>
                      </div>
                    </div>
                  )}
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <label className="module-label" style={{ display: 'block' }}>
                    Facebook Pixel ID <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 'normal' }}>(Optional)</span>
                    <div className="input-wrapper" style={{ marginTop: '0.5rem' }}>
                      <Code2 className="input-icon" />
                      <input 
                        type="text" 
                        placeholder="e.g. 123456789012345" 
                        value={fbPixelId}
                        onChange={(e) => setFbPixelId(e.target.value)}
                        className="module-input"
                        style={{ borderRadius: '6px', paddingLeft: '2.5rem' }}
                      />
                    </div>
                  </label>

                  <label className="module-label" style={{ display: 'block' }}>
                    Google Ads ID <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 'normal' }}>(Optional)</span>
                    <div className="input-wrapper" style={{ marginTop: '0.5rem' }}>
                      <Code2 className="input-icon" />
                      <input 
                        type="text" 
                        placeholder="AW-XXXXXXXXXX" 
                        value={googleAdsId}
                        onChange={(e) => setGoogleAdsId(e.target.value)}
                        className="module-input"
                        style={{ borderRadius: '6px', paddingLeft: '2.5rem' }}
                      />
                    </div>
                  </label>
                </div>
              </div>

              <div className="modules-list">
                {(() => {
                  const formCategories = ['WordPress Ecosystem', 'Marketing Automation', 'Hospitality & Niche', 'Website Builders & General'];
                  let activeFormCategory: string | null = null;
                  let activeBookingEngine: string | null = null;
                  let activeVanityBrand: string | null = null;

                  for (const id of selectedModules) {
                    const mod = TRACKING_MODULES.find(m => m.id === id);
                    if (mod) {
                      if (formCategories.includes(mod.category)) {
                        activeFormCategory = mod.category;
                      }
                      if (mod.category === 'Hotel Booking Engines') {
                        activeBookingEngine = mod.id.replace('_entrance', '');
                      }
                      if (mod.category === 'Vanity Hotel Site') {
                        activeVanityBrand = mod.id;
                      }
                    }
                  }

                  const isModuleDisabled = (modId: string, modCategory: string) => {
                    if (formCategories.includes(modCategory) && activeFormCategory && activeFormCategory !== modCategory) {
                      return true;
                    }
                    if (modCategory === 'Hotel Booking Engines' && activeBookingEngine) {
                      const baseName = modId.replace('_entrance', '');
                      if (baseName !== activeBookingEngine) {
                        return true;
                      }
                    }
                    if (modCategory === 'Vanity Hotel Site' && activeVanityBrand && modId !== activeVanityBrand) {
                      return true;
                    }
                    return false;
                  };

                  const CATEGORY_ORDER = [
                    'Basic & Outbound Clicks',
                    'E-Commerce',
                    'Hotel Booking Engines',
                    'Vanity Hotel Site',
                    'WordPress Ecosystem',
                    'Marketing Automation',
                    'Hospitality & Niche',
                    'Website Builders & General',
                    'General'
                  ];

                  return (
                    <div className="dashboard-content-layout">
                      <div className="dashboard-sidebar">
                        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'white', marginBottom: '1rem', paddingLeft: '1rem' }}>Categories</h3>
                        <div className="sidebar-menu">
                          {CATEGORY_ORDER.map(cat => (
                            <a key={cat} href={`#cat-${cat.replace(/[^a-zA-Z0-9]/g, '-')}`} className="sidebar-link">
                              {cat}
                            </a>
                          ))}
                        </div>
                      </div>
                      <div className="modules-list modules-main-content">
                        {CATEGORY_ORDER.map(category => {
                          const modules = groupedModules[category];
                          if (!modules) return null;
                          
                          return (
                            <div key={category} id={`cat-${category.replace(/[^a-zA-Z0-9]/g, '-')}`} className="module-category" style={{ scrollMarginTop: '6rem' }}>
                              <h4 className="category-title">{category}</h4>
                              <div className="checkbox-grid">
                                {modules.map(m => {
                                  const renderModule = (m: any, isSubModule = false) => {
                                    const isSelected = selectedModules.has(m.id);
                                    const isDeployed = deployedModules.has(m.id);
                                    const isLocked = effectiveTier === 'free' && !m.id.startsWith('basic_');
                                  const isGroup = !!m.subModules;
                                  const isExpanded = isGroup && expandedGroups.has(m.id);
                                  const hasSelectedSub = isGroup && m.subModules.some((sub: any) => selectedModules.has(sub.id));

                                  return (
                                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
                                      <motion.div
                                        whileHover={!isLocked ? { scale: 1.01 } : {}}
                                        whileTap={!isLocked ? { scale: 0.99 } : {}}
                                        onClick={() => {
                                          if (isLocked) {
                                             window.location.href = '/billing';
                                             return;
                                          }
                                          if (isGroup) {
                                             setExpandedGroups(prev => {
                                               const next = new Set(prev);
                                               if (next.has(m.id)) next.delete(m.id);
                                               else next.add(m.id);
                                               return next;
                                             });
                                             return;
                                          }
                                          if (!isDeployed && !isModuleDisabled(m.id, m.category)) {
                                            toggleModule(m.id);
                                          }
                                        }}
                                        className={`module-card ${isSelected || hasSelectedSub ? 'selected' : ''} ${isLocked ? 'locked' : ''} ${isDeployed ? 'deployed' : ''}`}
                                        style={{ 
                                          opacity: isDeployed ? 0.6 : (isLocked ? 0.4 : 1), 
                                          cursor: (isDeployed || isLocked) ? 'not-allowed' : 'pointer',
                                          padding: isSubModule ? '0.75rem 1rem' : undefined,
                                          border: isSubModule ? '1px solid rgba(255,255,255,0.05)' : undefined,
                                          background: isSubModule ? 'rgba(0,0,0,0.15)' : undefined,
                                          width: '100%'
                                        }}
                                      >
                                        <div className="module-header">
                                          <div className="module-title-group">
                                            <div className="module-checkbox" style={{ border: isGroup ? 'none' : undefined }}>
                                              {isGroup ? (
                                                <ChevronRight size={18} style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(90deg)' : 'none', color: '#9CA3AF' }} />
                                              ) : (
                                                isSelected && <CheckCircle2 size={16} />
                                              )}
                                              {isLocked && !isSelected && !isGroup && <Lock size={12} />}
                                              {isDeployed && !isGroup && <CheckCircle2 size={16} style={{ color: '#34D399' }} />}
                                            </div>
                                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0, fontSize: isSubModule ? '0.85rem' : '0.9rem' }}>
                                              {m.title}
                                              {isLocked && <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, background: 'rgba(0, 240, 255, 0.1)', color: '#00F0FF', padding: '2px 6px', borderRadius: '4px' }}>Pro</span>}
                                            </h4>
                                          </div>
                                          <p className="module-desc" style={{ fontSize: isSubModule ? '0.75rem' : '0.8rem' }}>{m.description}</p>
                                        </div>
                                        
                                        {isSelected && !isLocked && !isGroup && m.id !== 'ecom_woocommerce' && m.category !== 'Hotel Booking Engines' && (
                                          <div className="module-settings" onClick={(e) => e.stopPropagation()} style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem' }}>
                                            <label style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: '#9CA3AF', marginBottom: '0.5rem', letterSpacing: '0.5px' }}>
                                              Trigger on specific Page URL (Optional)
                                            </label>
                                            <input
                                              type="text"
                                              className="input-field"
                                              placeholder={`e.g. https://example.com/wedding or /wedding`}
                                              value={moduleConfigs[m.id]?.pagePath || ''}
                                              onChange={(e) => setModuleConfigs({
                                                ...moduleConfigs,
                                                [m.id]: { ...moduleConfigs[m.id], pagePath: e.target.value }
                                              })}
                                              style={{ width: '100%', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                                            />
                                            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.35rem', margin: '0.35rem 0 0 0' }}>
                                              Leave blank to trigger {m.title} on all pages.
                                            </p>
                                          </div>
                                        )}
                                        {isSelected && !isLocked && !isGroup && m.id === 'ecom_woocommerce' && (
                                          <div className="module-settings" onClick={(e) => e.stopPropagation()} style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem' }}>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#E5E7EB', cursor: 'pointer' }}>
                                              <input 
                                                type="checkbox" 
                                                checked={moduleConfigs[m.id]?.injectDataLayer || false}
                                                onChange={(e) => setModuleConfigs({
                                                  ...moduleConfigs,
                                                  [m.id]: { ...moduleConfigs[m.id], injectDataLayer: e.target.checked }
                                                })}
                                                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#00F0FF' }}
                                              />
                                              Inject Data Layer via GTM (No Plugin Required)
                                            </label>
                                            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.35rem', marginLeft: '24px' }}>
                                              Automatically deploys a dynamic script to push standard e-commerce events (like GTM4WP).
                                            </p>
                                          </div>
                                        )}
                                        {isSelected && !isLocked && !isGroup && m.id !== 'ecom_woocommerce' && m.category !== 'Hotel Booking Engines' && (fbPixelId || googleAdsId) && (
                                          <div className="module-settings" onClick={(e) => e.stopPropagation()} style={{ marginTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {fbPixelId && (
                                              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#E5E7EB', cursor: 'pointer' }}>
                                                <input 
                                                  type="checkbox" 
                                                  checked={moduleConfigs[m.id]?.enableFb || false}
                                                  onChange={(e) => setModuleConfigs({
                                                    ...moduleConfigs,
                                                    [m.id]: { ...moduleConfigs[m.id], enableFb: e.target.checked }
                                                  })}
                                                  style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#00F0FF' }}
                                                />
                                                Deploy Facebook Event
                                              </label>
                                            )}
                                            {googleAdsId && (
                                              <>
                                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#E5E7EB', cursor: 'pointer' }}>
                                                  <input 
                                                    type="checkbox" 
                                                    checked={moduleConfigs[m.id]?.enableAds || false}
                                                    onChange={(e) => setModuleConfigs({
                                                      ...moduleConfigs,
                                                      [m.id]: { ...moduleConfigs[m.id], enableAds: e.target.checked }
                                                    })}
                                                    style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#00F0FF' }}
                                                  />
                                                  Deploy Google Ads Event
                                                </label>
                                                {moduleConfigs[m.id]?.enableAds && (
                                                  <div style={{ marginLeft: '24px', marginTop: '0.25rem' }}>
                                                    <input
                                                      type="text"
                                                      className="input-field"
                                                      placeholder="Conversion Label (e.g. aBcDeFgHiJkL)"
                                                      value={moduleConfigs[m.id]?.adsLabel || ''}
                                                      onChange={(e) => setModuleConfigs({
                                                        ...moduleConfigs,
                                                        [m.id]: { ...moduleConfigs[m.id], adsLabel: e.target.value }
                                                      })}
                                                      style={{ width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                                                    />
                                                  </div>
                                                )}
                                              </>
                                            )}
                                          </div>
                                        )}
                                      </motion.div>
                                      {isExpanded && (
                                        <div style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                           {m.subModules.map((sub: any) => renderModule({...sub, category: m.category}, true))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                  };
                                  return renderModule(m);
                                })}
                      </div>
                      {category === 'Website Builders & General' && (
                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                          <label className="module-label" style={{ display: 'block', margin: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span style={{ fontWeight: 600 }}>Custom Form Event Names (Optional)</span>
                              {effectiveTier === 'free' && (
                                <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, background: 'rgba(0, 240, 255, 0.1)', color: '#00F0FF', padding: '2px 6px', borderRadius: '4px' }}>Pro</span>
                              )}
                            </div>
                            <div className="input-wrapper" style={{ maxWidth: '100%', marginTop: '0.5rem' }}>
                              <input 
                                type="text" 
                                placeholder={effectiveTier === 'free' ? 'Upgrade to Pro to deploy custom form events' : 'e.g. Event rfp, Newsletter submit'}
                                value={customFormEventsText}
                                onChange={(e) => setCustomFormEventsText(e.target.value)}
                                disabled={effectiveTier === 'free' || isViewer}
                                className="module-input"
                                style={{ paddingLeft: '1rem', opacity: effectiveTier === 'free' || isViewer ? 0.55 : 1, cursor: effectiveTier === 'free' || isViewer ? 'not-allowed' : undefined }}
                              />
                            </div>
                            <span className="mod-desc" style={{ display: 'block', marginTop: '0.75rem', color: '#94a3b8' }}>
                              Generates a GA4 tag and trigger. We automatically format your text and ensure it ends with "_submission" (e.g., "Event rfp" becomes "event_rfp_submission").
                            </span>
                          </label>
                        </div>
                      )}
                    </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="bulk-actions">
                <button 
                  onClick={handleBulkDeploy} 
                  disabled={isViewer || deploying || !selectedWorkspace || (selectedModules.size === 0 && customFormEventsText.trim().length === 0 && (!isNewGtmConfig || verifyStatus !== 'not_configured'))}
                  className="btn-oauth"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Play className="w-5 h-5 inline" style={{ marginRight: '0.5rem' }} />
                  {deploying ? `Deploying... ${progress}%` : `Deploy Selected`}
                </button>

                {deployStatus === 'success' && (
                  <span className="status-msg success">
                    <CheckCircle2 className="w-5 h-5 inline" style={{ marginRight: '0.5rem' }} /> Deployed successfully
                  </span>
                )}
                {deployStatus === 'error' && (
                  <span className="status-msg error" style={{ maxWidth: '500px', fontSize: '0.875rem' }}>
                    <ShieldAlert className="w-5 h-5 inline mr-1 flex-shrink-0" style={{ minWidth: '1.25rem' }} /> Deployment failed: {deployErrorMsg}
                  </span>
                )}
              </div>

              {/* Deployment Logs Terminal */}
              {(deploymentLogs.length > 0 || deploying) && (
                <div className="deployment-terminal">
                  <div className="terminal-header">
                    <span>Deployment Logs</span>
                    <Activity className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="terminal-content">
                    {deploymentLogs.map((log, i) => (
                      <div key={i} className={`log-entry log-${log.status}`}>
                        <span className="log-time">[{new Date().toLocaleTimeString()}]</span>
                        <span className="log-msg">{log.message}</span>
                      </div>
                    ))}
                    {deploying && (
                      <div className="log-entry log-info blink">
                        <span className="log-time">[{new Date().toLocaleTimeString()}]</span>
                        <span className="log-msg">...</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Audits Section */}
            <div className="recent-audits-card">
              <div className="recent-audits-header">
                <FileText className="w-5 h-5 text-blue-400 mr-2" />
                <h3 className="section-title" style={{ margin: 0 }}>Recent Audits</h3>
              </div>
              
              {recentAudits.length === 0 ? (
                <p className="no-audits-msg">No audits run yet. Run your first audit above!</p>
              ) : (
                <>
                  <div className="audits-list" style={{ minHeight: '550px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {recentAudits.slice((auditCurrentPage - 1) * AUDITS_PER_PAGE, auditCurrentPage * AUDITS_PER_PAGE).map((audit) => (
                      <div key={audit.id} className="audit-list-item">
                      <div className="audit-info">
                        <span className="audit-gtm-id">{audit.gtmId}</span>
                        <span className="audit-date">{new Date(audit.createdAt).toLocaleString()}</span>
                      </div>
                      
                      <div className="audit-score-info">
                        <div className={`health-badge badge-${audit.healthScore >= 90 ? 'excellent' : audit.healthScore >= 70 ? 'good' : 'poor'}`}>
                          Score: {audit.healthScore}%
                        </div>
                        <span className="issue-count">{audit.issueCount} Issues</span>
                      </div>

                      <button 
                        className="btn-view-audit"
                        onClick={() => handleViewHistoricalAudit(audit)}
                      >
                        View Report <ChevronRight className="w-4 h-4 ml-1 inline" />
                      </button>
                    </div>
                  ))}
                  </div>
                  {Math.ceil(recentAudits.length / AUDITS_PER_PAGE) > 1 && (
                    <div className="pagination-controls" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', gap: '1rem' }}>
                      <button
                        onClick={() => setAuditCurrentPage(p => Math.max(1, p - 1))}
                        disabled={auditCurrentPage === 1}
                        style={{ padding: 'var(--btn-padding)', minHeight: 'var(--btn-min-height)', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--btn-radius)', fontWeight: 600, color: auditCurrentPage === 1 ? '#6B7280' : '#fff', cursor: auditCurrentPage === 1 ? 'not-allowed' : 'pointer', border: '1px solid rgba(255,255,255,0.1)', transition: 'all 0.3s ease' }}
                      >
                        Previous
                      </button>
                      <span style={{ fontSize: '0.875rem', color: '#9CA3AF' }}>
                        Page {auditCurrentPage} of {Math.ceil(recentAudits.length / AUDITS_PER_PAGE)}
                      </span>
                      <button
                        onClick={() => setAuditCurrentPage(p => Math.min(Math.ceil(recentAudits.length / AUDITS_PER_PAGE), p + 1))}
                        disabled={auditCurrentPage === Math.ceil(recentAudits.length / AUDITS_PER_PAGE)}
                        style={{ padding: 'var(--btn-padding)', minHeight: 'var(--btn-min-height)', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--btn-radius)', fontWeight: 600, color: auditCurrentPage === Math.ceil(recentAudits.length / AUDITS_PER_PAGE) ? '#6B7280' : '#fff', cursor: auditCurrentPage === Math.ceil(recentAudits.length / AUDITS_PER_PAGE) ? 'not-allowed' : 'pointer', border: '1px solid rgba(255,255,255,0.1)', transition: 'all 0.3s ease' }}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

          </motion.div>
        )}
      </div>
    </PageTransition>
  );
};
