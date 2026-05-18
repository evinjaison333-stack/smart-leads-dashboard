import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function AppHeader() {
  const { user, logout, isAdmin } = useAuth();
  const { resolved, toggleDark } = useTheme();

  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Smart Leads</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user?.name} · {user?.email}
            {isAdmin ? ' · Admin' : ' · Sales'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDark}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Toggle dark mode"
          >
            {resolved === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
