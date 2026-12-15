import { Link, Outlet, useMatches, useRouter, useRouterState } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, LogOut, Menu } from 'lucide-react';
import { useAuth, useLogout } from '@/hooks/useAuth';
import { MobileNav, Sidebar } from '@/components/Sidebar';
import { cn } from '@/lib/utils';
import { DEFAULT_SHELL_THEME, shellThemeVars } from '@/lib/shellTheme';

/**
 * Authed shell layout for /app/* routes. Persistent left sidebar + top bar
 * with the signed-in employee identity and a sign-out button. The route
 * guard in routes/app.tsx ensures we only render this when authenticated.
 */
export function EmployeeShell() {
  const { user } = useAuth();
  const logout = useLogout();
  const router = useRouter();
  const onHome = useRouterState({ select: (state) => state.location.pathname === '/app' });
  const onBoard = useRouterState({ select: (state) => state.location.pathname.startsWith('/app/board') });
  const [menuOpen, setMenuOpen] = useState(false);
  const theme = useMatches({
    select: (matches) => [...matches].reverse().find((m) => m.staticData.shellTheme)?.staticData.shellTheme,
  });

  return (
    <div className="flex h-full" style={shellThemeVars(theme ?? DEFAULT_SHELL_THEME)}>
      <Sidebar />
      {menuOpen && <MobileNav onClose={() => setMenuOpen(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'flex h-14 shrink-0 items-center justify-between border-b border-[var(--bar-border)] bg-[var(--bar-bg)] px-3 text-[var(--bar-text)] md:px-6',
            onBoard && 'md:hidden',
          )}
        >
          <div className="flex min-w-0 items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              title="Menu"
              className="rounded-md p-2 opacity-70 hover:bg-[var(--nav-hover-bg)] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            {!onHome && (
              <button
                type="button"
                onClick={() => router.history.back()}
                className="flex items-center gap-1.5 rounded-md border border-[var(--bar-border)] px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-75"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <Link
              to="/app"
              title="Home"
              className="hidden rounded-md px-2 py-1.5 text-sm opacity-60 sm:block transition-opacity hover:opacity-100"
            >
              Internal tools
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium">
                {user?.name ?? user?.email ?? 'Loading…'}
              </div>
              {user?.email && user.name && (
                <div className="text-xs opacity-60">{user.email}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="flex items-center gap-1.5 rounded-md border border-[var(--bar-border)] px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-75"
              disabled={logout.isPending}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>
        <main data-scroll-restoration-id="main" className="flex-1 overflow-y-auto bg-ph-charcoal/5 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
