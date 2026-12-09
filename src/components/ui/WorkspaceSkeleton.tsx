'use client';

import React from 'react';
import './WorkspaceSkeleton.css';

export const WorkspaceSkeleton: React.FC<{ label?: string }> = ({
  label = 'Syncing organization workspace...'
}) => {
  return (
    <div className="ws-skeleton-wrap" aria-busy="true" aria-label={label}>
      <div className="ws-skel-status">
        <span className="ws-skel-dot" />
        <span>{label}</span>
      </div>

      {/* Header Skeleton */}
      <div className="ws-skel-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: '1 1 280px' }}>
          <div className="ws-skel-bone" style={{ width: '280px', maxWidth: '75%', height: '32px' }} />
          <div className="ws-skel-bone" style={{ width: '440px', maxWidth: '92%', height: '14px' }} />
        </div>
        <div style={{ display: 'flex', gap: '0.7rem' }}>
          <div className="ws-skel-bone" style={{ width: '132px', height: '40px', borderRadius: '9999px' }} />
          <div className="ws-skel-bone" style={{ width: '154px', height: '40px', borderRadius: '9999px' }} />
        </div>
      </div>

      {/* Organization Filter Pills Skeleton */}
      <div className="ws-skel-tabs">
        {[106, 98, 134, 148, 86].map((w, idx) => (
          <div
            key={idx}
            className="ws-skel-bone"
            style={{ width: `${w}px`, height: '34px', borderRadius: '9999px' }}
          />
        ))}
      </div>

      {/* 4 KPI Stat Cards Skeleton */}
      <div className="ws-skel-kpi-grid">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="ws-skel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <div className="ws-skel-bone" style={{ width: '110px', height: '12px' }} />
              <div className="ws-skel-bone" style={{ width: '28px', height: '28px', borderRadius: '8px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <div className="ws-skel-bone" style={{ width: '44px', height: '30px' }} />
              <div className="ws-skel-bone" style={{ width: '76px', height: '22px', borderRadius: '9999px' }} />
            </div>
            <div className="ws-skel-bone" style={{ width: '70%', height: '11px' }} />
          </div>
        ))}
      </div>

      {/* Search & View Toolbar Skeleton */}
      <div className="ws-skel-toolbar">
        <div style={{ display: 'flex', gap: '0.75rem', flex: '1 1 320px' }}>
          <div className="ws-skel-bone" style={{ width: '240px', maxWidth: '60%', height: '38px', borderRadius: '10px' }} />
          <div className="ws-skel-bone" style={{ width: '120px', height: '38px', borderRadius: '10px' }} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[74, 88, 96, 82].map((w, idx) => (
            <div key={idx} className="ws-skel-bone" style={{ width: `${w}px`, height: '32px', borderRadius: '9999px' }} />
          ))}
        </div>
      </div>

      {/* Project Cards Grid Skeleton */}
      <div className="ws-skel-projects-grid">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="ws-skel-project-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <div className="ws-skel-bone" style={{ width: '64px', height: '20px', borderRadius: '9999px' }} />
                  <div className="ws-skel-bone" style={{ width: '98px', height: '20px', borderRadius: '9999px' }} />
                </div>
                <div className="ws-skel-bone" style={{ width: '160px', height: '22px' }} />
                <div className="ws-skel-bone" style={{ width: '130px', height: '12px' }} />
              </div>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {[0, 1, 2, 3].map((b) => (
                  <div key={b} className="ws-skel-bone" style={{ width: '30px', height: '30px', borderRadius: '9999px' }} />
                ))}
              </div>
            </div>

            <div className="ws-skel-box">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div className="ws-skel-bone" style={{ width: '84px', height: '12px' }} />
                <div className="ws-skel-bone" style={{ width: '130px', height: '12px' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div className="ws-skel-bone" style={{ width: '92px', height: '12px' }} />
                <div className="ws-skel-bone" style={{ width: '104px', height: '12px' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <div className="ws-skel-bone" style={{ width: '92px', height: '24px', borderRadius: '6px' }} />
              <div className="ws-skel-bone" style={{ width: '108px', height: '24px', borderRadius: '6px' }} />
              <div className="ws-skel-bone" style={{ width: '88px', height: '24px', borderRadius: '6px' }} />
            </div>

            <div className="ws-skel-bone" style={{ width: '100%', height: '40px', borderRadius: '9999px', marginTop: '0.25rem' }} />
          </div>
        ))}
      </div>
    </div>
  );
};
