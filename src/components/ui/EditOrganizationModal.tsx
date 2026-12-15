'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, X, AlertTriangle, Loader2 } from 'lucide-react';
import type { Organization } from '../../types/project';

interface EditOrganizationModalProps {
  organization: Organization | null;
  onClose: () => void;
  onSave: (
    org: Organization,
    updates: { name: string; description?: string | null }
  ) => Promise<{ ok: boolean; error?: string }>;
}

/**
 * Shared modal for renaming an organization and editing its description
 * across OrganizationDashboard and AccessDashboard.
 */
export const EditOrganizationModal: React.FC<EditOrganizationModalProps> = ({
  organization,
  onClose,
  onSave
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (organization) {
      setName(organization.name || '');
      setDescription(organization.description || '');
      setErrorMsg('');
    }
  }, [organization]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Organization name is required.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await onSave(organization, {
        name: trimmed,
        description: description.trim() || null
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Failed to update organization.');
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {organization && (
        <div className="org-modal-overlay" onClick={() => !saving && onClose()}>
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="org-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="org-modal-header">
              <h3 className="org-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={18} className="audit-accent-icon" /> Edit Organization
              </h3>
              <button
                type="button"
                className="org-modal-close-btn"
                onClick={() => !saving && onClose()}
                aria-label="Close"
                disabled={saving}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="org-modal-body">
              {errorMsg && (
                <div
                  style={{
                    padding: '0.65rem 0.85rem',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '8px',
                    color: '#FCA5A5',
                    fontSize: '0.82rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <AlertTriangle size={15} color="#EF4444" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="org-modal-field">
                <label className="org-modal-label">Organization Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="module-input"
                  style={{ width: '100%' }}
                  placeholder="e.g. Cogwheel Marketing"
                />
              </div>

              <div className="org-modal-field">
                <label className="org-modal-label">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="module-input"
                  style={{ width: '100%' }}
                  placeholder="Optional team or portfolio description"
                />
              </div>

              <div className="org-modal-actions">
                <button
                  type="button"
                  className="org-btn-secondary"
                  onClick={onClose}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="org-btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
