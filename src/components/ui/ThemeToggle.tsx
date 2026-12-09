'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Monitor, Moon } from 'lucide-react';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';
import './ThemeToggle.css';

interface ThemeToggleProps {
  compact?: boolean;
  showLabels?: boolean;
  fullWidth?: boolean;
}

const OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  title: string;
  Icon: React.FC<{ size?: number; 'aria-hidden'?: boolean }>;
}> = [
  { value: 'light', label: 'Light', title: 'Light mode', Icon: Sun },
  { value: 'system', label: 'Auto', title: 'Device theme (System)', Icon: Monitor },
  { value: 'dark', label: 'Dark', title: 'Dark mode', Icon: Moon },
];

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  compact = false,
  showLabels = false,
  fullWidth = false,
}) => {
  const { mode, setMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      className={`theme-toggle ${compact ? 'compact' : ''} ${fullWidth ? 'full-width' : ''}`}
      role="group"
      aria-label="Color theme"
    >
      {OPTIONS.map(({ value, label, title, Icon }) => {
        const active = mounted && mode === value;
        return (
          <button
            key={value}
            type="button"
            className={`theme-toggle-btn ${active ? 'active' : ''}`}
            onClick={() => setMode(value)}
            aria-label={title}
            aria-pressed={active}
            title={title}
          >
            <Icon size={compact ? 13 : 14} aria-hidden />
            {showLabels && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
};
