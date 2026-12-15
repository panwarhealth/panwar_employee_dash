import type { CSSProperties } from 'react';

export interface ShellTheme {
  navBg: string;
  navBorder: string;
  navText: string;
  navHoverBg: string;
  navHoverText: string;
  navActiveBg: string;
  navActiveText: string;
  logoBg: string;
  logoText: string;
  brandText: string;
  barBg: string;
  barText: string;
  barBorder: string;
}

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    shellTheme?: ShellTheme;
  }
}

export const DEFAULT_SHELL_THEME: ShellTheme = {
  navBg: '#ffffff',
  navBorder: 'rgba(69, 70, 70, 0.1)',
  navText: 'rgba(69, 70, 70, 0.8)',
  navHoverBg: 'rgba(69, 70, 70, 0.05)',
  navHoverText: '#454646',
  navActiveBg: 'rgba(112, 47, 143, 0.1)',
  navActiveText: '#702f8f',
  logoBg: '#702f8f',
  logoText: '#ffffff',
  brandText: '#702f8f',
  barBg: '#ffffff',
  barText: '#454646',
  barBorder: 'rgba(69, 70, 70, 0.1)',
};

export const shellThemeVars = (theme: ShellTheme) =>
  ({
    '--nav-bg': theme.navBg,
    '--nav-border': theme.navBorder,
    '--nav-text': theme.navText,
    '--nav-hover-bg': theme.navHoverBg,
    '--nav-hover-text': theme.navHoverText,
    '--nav-active-bg': theme.navActiveBg,
    '--nav-active-text': theme.navActiveText,
    '--logo-bg': theme.logoBg,
    '--logo-text': theme.logoText,
    '--brand-text': theme.brandText,
    '--bar-bg': theme.barBg,
    '--bar-text': theme.barText,
    '--bar-border': theme.barBorder,
  }) as CSSProperties;
