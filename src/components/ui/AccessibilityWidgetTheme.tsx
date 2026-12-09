'use client';

import { useEffect } from 'react';
import { useTheme, type ResolvedTheme } from '../../context/ThemeContext';

const STYLE_ID = 'gtm-a11y-brand-theme';
const HOST_ID = 'accessibility-widget-host';

function buildBrandCss(theme: ResolvedTheme): string {
  const isDark = theme === 'dark';

  const triggerBg = isDark
    ? 'linear-gradient(180deg, #0F172A 0%, #004E58 100%)'
    : 'linear-gradient(180deg, #007A87 0%, #0369A1 100%)';
  const triggerBorder = isDark ? 'rgba(0, 240, 255, 0.55)' : 'rgba(255, 255, 255, 0.35)';
  const triggerShadow = isDark
    ? '0 8px 28px rgba(0, 240, 255, 0.22)'
    : '0 8px 24px rgba(0, 122, 135, 0.32)';

  const common = `
    :host {
      font-family: "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
    }
    #widget-panel h1,
    #widget-panel h2,
    #widget-panel h3 {
      font-family: "Outfit", "Inter", system-ui, sans-serif !important;
    }
    button[aria-controls="widget-panel"] {
      background: ${triggerBg} !important;
      background-color: ${isDark ? '#004E58' : '#007A87'} !important;
      border: 1.5px solid ${triggerBorder} !important;
      box-shadow: ${triggerShadow} !important;
      color: #FFFFFF !important;
    }
    button[aria-controls="widget-panel"] svg {
      color: ${isDark ? '#00F0FF' : '#FFFFFF'} !important;
      stroke: ${isDark ? '#00F0FF' : '#FFFFFF'} !important;
    }
  `;

  if (!isDark) {
    return `
      ${common}
      #widget-panel {
        border: 1px solid rgba(15, 23, 42, 0.12) !important;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18) !important;
      }
      /* Brand Header */
      #widget-panel > div:first-child {
        background: linear-gradient(135deg, #0F172A 0%, #006E7A 60%, #007A87 100%) !important;
        background-color: #006E7A !important;
        color: #FFFFFF !important;
      }
      #widget-panel > div:first-child * {
        color: #FFFFFF !important;
      }
      /* Footer Powered-By Bar */
      #widget-panel > div:last-child > div:last-child {
        background: linear-gradient(135deg, #0F172A 0%, #006E7A 100%) !important;
        background-color: #006E7A !important;
      }
      #widget-panel > div:last-child > div:last-child a {
        color: #FFFFFF !important;
      }
      /* Remap widget default #0166ff (rgb(1, 102, 255)) to Observer Teal */
      #widget-panel [style*="background-color: rgba(1, 102, 255"],
      #widget-panel [style*="background: rgba(1, 102, 255"] {
        background-color: #E6F6F8 !important;
        background: #E6F6F8 !important;
      }
      #widget-panel [style*="background-color: rgb(1, 102, 255)"],
      #widget-panel [style*="background: rgb(1, 102, 255)"] {
        background-color: #007A87 !important;
        background: #007A87 !important;
        color: #FFFFFF !important;
      }
      #widget-panel [style*="background-color: rgb(1, 102, 255)"] * {
        color: #FFFFFF !important;
      }
      #widget-panel [style*="color: rgb(1, 102, 255)"] {
        color: #006E7A !important;
      }
      #widget-panel [style*="border-color: rgb(1, 102, 255)"],
      #widget-panel [style*="1px solid rgb(1, 102, 255)"],
      #widget-panel [style*="2px solid rgb(1, 102, 255)"] {
        border-color: #007A87 !important;
      }
      #widget-panel .widget-focus-ring:focus-visible {
        outline: 2px solid #007A87 !important;
        outline-offset: 2px !important;
      }
    `;
  }

  return `
    ${common}
    #widget-panel {
      background: #0B0F19 !important;
      background-color: #0B0F19 !important;
      border: 1px solid rgba(0, 240, 255, 0.28) !important;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.68), 0 0 32px rgba(0, 240, 255, 0.12) !important;
      color: #F8FAFC !important;
    }
    /* Brand Header */
    #widget-panel > div:first-child {
      background: linear-gradient(135deg, #0B0F19 0%, #004E58 100%) !important;
      background-color: #0B0F19 !important;
      border-bottom: 1px solid rgba(0, 240, 255, 0.22) !important;
      color: #FFFFFF !important;
    }
    #widget-panel > div:first-child * {
      color: #FFFFFF !important;
    }
    /* Panel Body Canvas */
    #widget-panel [style*="rgb(250, 250, 250)"],
    #widget-panel [style*="#FAFAFA" i],
    #widget-panel [style*="rgb(248, 250, 252)"] {
      background: #0B0F19 !important;
      background-color: #0B0F19 !important;
    }
    /* Cards, Buttons, Controls & Bottom Tab Bar */
    #widget-panel > div:last-child,
    #widget-panel [style*="background: white"],
    #widget-panel [style*="background-color: white"],
    #widget-panel [style*="rgb(255, 255, 255)"]:not([style*="rgba(255, 255, 255"]) {
      background: #131A29 !important;
      background-color: #131A29 !important;
      border-color: rgba(255, 255, 255, 0.1) !important;
      color: #F8FAFC !important;
    }
    #widget-panel [style*="background: rgb(226, 232, 240)"],
    #widget-panel [style*="background-color: rgb(226, 232, 240)"],
    #widget-panel [style*="rgb(241, 245, 249)"] {
      background: #1E293B !important;
      background-color: #1E293B !important;
      color: #CBD5E1 !important;
    }
    #widget-panel [style*="border: 1px solid rgb(226, 232, 240)"],
    #widget-panel [style*="border-top: 1px solid rgb(226, 232, 240)"],
    #widget-panel [style*="border-bottom: 1px solid rgb(226, 232, 240)"] {
      border-color: rgba(255, 255, 255, 0.1) !important;
    }
    /* Dark Text -> Crisp Light Ink */
    #widget-panel [style*="color: rgb(0, 0, 0)"],
    #widget-panel [style*="color: rgb(15, 23, 42)"],
    #widget-panel [style*="color: rgb(30, 41, 59)"],
    #widget-panel [style*="color: rgb(51, 65, 85)"],
    #widget-panel [style*="color: rgb(71, 85, 105)"],
    #widget-panel [style*="color: rgb(100, 116, 139)"] {
      color: #E2E8F0 !important;
    }
    #widget-panel input,
    #widget-panel textarea,
    #widget-panel select {
      background: #0B0F19 !important;
      color: #F8FAFC !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
    }
    /* Footer Powered-By Bar */
    #widget-panel > div:last-child > div:last-child {
      background: #0B0F19 !important;
      background-color: #0B0F19 !important;
      border-top: 1px solid rgba(0, 240, 255, 0.25) !important;
    }
    #widget-panel > div:last-child > div:last-child a {
      color: #00F0FF !important;
    }
    /* Remap #0166ff -> Electric Cyan & Observer Teal */
    #widget-panel [style*="background-color: rgba(1, 102, 255"],
    #widget-panel [style*="background: rgba(1, 102, 255"] {
      background-color: rgba(0, 240, 255, 0.12) !important;
      background: rgba(0, 240, 255, 0.12) !important;
    }
    #widget-panel [style*="background-color: rgb(1, 102, 255)"],
    #widget-panel [style*="background: rgb(1, 102, 255)"] {
      background-color: #007A87 !important;
      background: linear-gradient(135deg, #007A87 0%, #4F46E5 100%) !important;
      color: #FFFFFF !important;
    }
    #widget-panel [style*="background-color: rgb(1, 102, 255)"] * {
      color: #FFFFFF !important;
    }
    #widget-panel [style*="color: rgb(1, 102, 255)"] {
      color: #00F0FF !important;
    }
    #widget-panel [style*="border-color: rgb(1, 102, 255)"],
    #widget-panel [style*="1px solid rgb(1, 102, 255)"],
    #widget-panel [style*="2px solid rgb(1, 102, 255)"] {
      border-color: #00F0FF !important;
    }
    #widget-panel .widget-focus-ring:focus-visible {
      outline: 2px solid #00F0FF !important;
      outline-offset: 2px !important;
    }
  `;
}

export const AccessibilityWidgetTheme = () => {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const syncShadowTheme = (): boolean => {
      const host = document.getElementById(HOST_ID);
      const shadow = host?.shadowRoot;
      if (!shadow) return false;

      let styleEl = shadow.getElementById(STYLE_ID) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = STYLE_ID;
        shadow.appendChild(styleEl);
      }
      styleEl.textContent = buildBrandCss(resolvedTheme);
      return true;
    };

    if (syncShadowTheme()) return;

    const observer = new MutationObserver(() => {
      if (syncShadowTheme()) {
        observer.disconnect();
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    let attempts = 0;
    const poll = window.setInterval(() => {
      attempts += 1;
      if (syncShadowTheme() || attempts >= 40) {
        window.clearInterval(poll);
        observer.disconnect();
      }
    }, 250);

    return () => {
      observer.disconnect();
      window.clearInterval(poll);
    };
  }, [resolvedTheme]);

  return null;
};
