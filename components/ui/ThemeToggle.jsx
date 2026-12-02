'use client';

import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

/**
 * Accessible Dark / Light mode toggle button.
 */
export default function ThemeToggle({ className = '', showLabel = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      data-testid="theme-toggle"
      className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-heritage-sandstone/30 bg-white/80 dark:bg-heritage-charcoal-800 dark:border-heritage-charcoal-600 text-heritage-charcoal-700 dark:text-heritage-ivory-200 hover:border-heritage-green dark:hover:border-heritage-gold hover:text-heritage-green dark:hover:text-heritage-gold text-xs font-semibold transition-all shadow-heritage-subtle ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-heritage-gold shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-heritage-charcoal-600 shrink-0" aria-hidden="true" />
      )}
      {showLabel && (
        <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
      )}
    </button>
  );
}
