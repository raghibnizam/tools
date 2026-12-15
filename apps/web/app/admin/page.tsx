
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

type User = {
  _id: string;
  email: string;
  role: string;
  isPremium: boolean;
  isVerified: boolean;
};

type TabEntry = {
  key: string;
  label: string;
  enabled: boolean;
};

type PageEntry = {
  path: string;
  label: string;
  enabled: boolean;
  tabs?: TabEntry[];
};

type Settings = {
  loginEnabled: boolean;
  premiumEnabled: boolean;
  adsEnabled: boolean;
  guestDailyLimit: number;
  guestBatchMax: number;
  loggedInDailyLimit: number;
  loggedInBatchMax: number;
  loginOffBatchMax: number;
  pages: PageEntry[];
};

type UsageRow = {
  userId: string;
  email: string;
  tool: string;
  total: number;
};

type TabKey = 'users' | 'flags' | 'pages' | 'tabs' | 'usage';

type LimitKey =
  | 'guestDailyLimit'
  | 'guestBatchMax'
  | 'loggedInDailyLimit'
  | 'loggedInBatchMax'
  | 'loginOffBatchMax';

const LIMIT_FIELDS: {
  key: LimitKey;
  label: string;
  description: string;
}[] = [
  { key: 'guestDailyLimit', label: 'Guest daily limit', description: 'Maximum daily usage for guest users.' },
  { key: 'guestBatchMax', label: 'Guest batch maximum', description: 'Maximum files per guest operation.' },
  { key: 'loggedInDailyLimit', label: 'Logged-in daily limit', description: 'Maximum daily usage for logged-in users.' },
  { key: 'loggedInBatchMax', label: 'Logged-in batch maximum', description: 'Maximum files per logged-in operation.' },
  { key: 'loginOffBatchMax', label: 'Login-off batch maximum', description: 'Maximum batch size when login is disabled.' },
];

const PANEL =
  'rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111827]';

const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-[#0b1220] dark:text-white';

function errorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { message?: string } };
  };

  return err.response?.data?.message || fallback;
}

function StatusBadge({ enabled }: { enabled: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
      enabled
        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
        : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {enabled ? 'Enabled' : 'Disabled'}
    </span>
  );
}

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50 ${
        checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
      }`}
    >
      <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </button>
  );
}

function SectionHeading({
  title,
  description,
  count,
}: {
  title: string;
  description: string;
  count?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {count && (
        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">
          {count}
        </span>
      )}
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 text-center dark:border-white/10">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path d="M4 5h16v14H4zM8 9h8M8 13h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
      <p className="font-semibold text-slate-800 dark:text-slate-200">{title}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

export default function AdminPage() {
  const searchParams = useSearchParams();
  const selectedTab = searchParams.get('tab');

  const validTabs: TabKey[] = ['users', 'flags', 'pages', 'tabs', 'usage'];
  const tab: TabKey = validTabs.includes(selectedTab as TabKey)
    ? (selectedTab as TabKey)
    : 'users';

  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [limitDraft, setLimitDraft] = useState<Record<LimitKey, string>>({
    guestDailyLimit: '',
    guestBatchMax: '',
    loggedInDailyLimit: '',
    loggedInBatchMax: '',
    loginOffBatchMax: '',
  });

  const loadUsers = useCallback(async () => {
    const res = await api.get('/admin/users');
    setUsers(res.data);
  }, []);

  const loadSettings = useCallback(async () => {
    const res = await api.get('/admin/settings');
    const data: Settings = res.data;

    setSettings(data);
    setLimitDraft({
      guestDailyLimit: String(data.guestDailyLimit),
      guestBatchMax: String(data.guestBatchMax),
      loggedInDailyLimit: String(data.loggedInDailyLimit),
      loggedInBatchMax: String(data.loggedInBatchMax),
      loginOffBatchMax: String(data.loginOffBatchMax),
    });
  }, []);

  const loadUsage = useCallback(async () => {
    const res = await api.get('/admin/usage');
    setUsage(res.data);
  }, []);

  const refreshDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    const results = await Promise.allSettled([
      loadUsers(),
      loadSettings(),
      loadUsage(),
    ]);

    const failed = results.find((result) => result.status === 'rejected');

    if (failed?.status === 'rejected') {
      setError(errorMessage(failed.reason, 'Dashboard data load failed.'));
    }

    setLoading(false);
  }, [loadUsers, loadSettings, loadUsage]);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  const toggleFlag = async (key: keyof Settings, value: boolean) => {
    setSavingKey(key);
    setError('');

    try {
      const res = await api.patch('/admin/settings', { [key]: value });
      setSettings(res.data);
    } catch (err) {
      setError(errorMessage(err, 'Settings update failed.'));
    } finally {
      setSavingKey(null);
    }
  };

  const updateLimit = async (key: LimitKey) => {
    const value = Number(limitDraft[key]);

    if (limitDraft[key].trim() === '' || !Number.isFinite(value) || value < 0) {
      setError('Please enter a valid non-negative number.');
      return;
    }

    setSavingKey(key);
    setError('');

    try {
      const res = await api.patch('/admin/settings', { [key]: value });
      setSettings(res.data);
      setLimitDraft((prev) => ({ ...prev, [key]: String(res.data[key]) }));
    } catch (err) {
      setError(errorMessage(err, 'Limit update failed.'));
    } finally {
      setSavingKey(null);
    }
  };

  const togglePage = async (path: string, enabled: boolean) => {
    setSavingKey(path);
    setError('');

    try {
      const res = await api.patch('/admin/pages/enabled', { path, enabled });
      setSettings(res.data);
    } catch (err) {
      setError(errorMessage(err, 'Page update failed.'));
    } finally {
      setSavingKey(null);
    }
  };

  const toggleTab = async (path: string, tabKey: string, enabled: boolean) => {
    const key = `${path}-${tabKey}`;
    setSavingKey(key);
    setError('');

    try {
      const res = await api.patch('/admin/tabs/enabled', {
        path,
        tabKey,
        enabled,
      });
      setSettings(res.data);
    } catch (err) {
      setError(errorMessage(err, 'Tab update failed.'));
    } finally {
      setSavingKey(null);
    }
  };

  const setPremium = async (id: string, isPremium: boolean) => {
    setBusyUserId(id);
    setError('');

    try {
      await api.patch(`/admin/users/${id}/premium`, { isPremium });
      await loadUsers();
    } catch (err) {
      setError(errorMessage(err, 'Premium update failed.'));
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    setBusyUserId(id);
    setError('');

    try {
      await api.delete(`/admin/users/${id}`);
      await loadUsers();
    } catch (err) {
      setError(errorMessage(err, 'User delete failed.'));
    } finally {
      setBusyUserId(null);
    }
  };

  const allTabs =
    settings?.pages.flatMap((page) =>
      (page.tabs || []).map((item) => ({
        ...item,
        pagePath: page.path,
        pageLabel: page.label,
      })),
    ) || [];

  const pageTitles: Record<TabKey, { title: string; description: string }> = {
    users: {
      title: 'Users',
      description: 'Manage registered accounts and premium access.',
    },
    flags: {
      title: 'Flags & Limits',
      description: 'Manage platform features and usage restrictions.',
    },
    pages: {
      title: 'Pages',
      description: 'Control which tool pages are available on your platform.',
    },
    tabs: {
      title: 'Tabs',
      description: 'Manage individual tool options and sections.',
    },
    usage: {
      title: 'Usage',
      description: 'Monitor usage activity across your platform.',
    },
  };

  const enabledPages = settings?.pages.filter((page) => page.enabled).length || 0;
  const totalPages = settings?.pages.length || 0;
  const enabledTabs = allTabs.filter((item) => item.enabled).length;

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-4 py-7 text-slate-900 dark:bg-[#090d18] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-7">

        {/* Dashboard heading */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-[#111827] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-500/[0.07] blur-3xl dark:bg-violet-500/[0.12]" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                ADMINISTRATION
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Dashboard Overview
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                Manage your platform, monitor activity and control user access from one place.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" fill="none" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}>
                <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Overview cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: 'Total Users',
              value: users.length,
              note: 'Registered accounts',
              icon: 'U',
              color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/10',
            },
            {
              label: 'Premium Users',
              value: users.filter((user) => user.isPremium).length,
              note: 'Premium accounts',
              icon: 'P',
              color: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/10',
            },
            {
              label: 'Active Pages',
              value: `${enabledPages}/${totalPages}`,
              note: 'Enabled tool pages',
              icon: 'P',
              color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10',
            },
            {
              label: 'Active Tabs',
              value: `${enabledTabs}/${allTabs.length}`,
              note: 'Enabled tool sections',
              icon: 'T',
              color: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10',
            },
          ].map((item) => (
            <div key={item.label} className={`${PANEL} p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                  {item.label}
                </p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${item.color}`}>
                  {item.icon}
                </span>
              </div>
              <p className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {loading ? '—' : item.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{item.note}</p>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="font-bold">✕</button>
          </div>
        )}

        {/* Selected section only: navigation is in AdminHeader */}
        <section className={`${PANEL} overflow-hidden`}>
          <div className="border-b border-slate-200 px-5 py-5 dark:border-white/[0.08] sm:px-6">
            <div className="flex items-center gap-3">
              <div className="h-9 w-1 rounded-full bg-indigo-600" />
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  {pageTitles[tab].title}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {pageTitles[tab].description}
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {loading ? (
              <div className="flex min-h-56 flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600 dark:border-white/10 dark:border-t-violet-400" />
                <p className="text-sm text-slate-500 dark:text-slate-400">Loading dashboard...</p>
              </div>
            ) : (
              <>
                {/* USERS */}
                {tab === 'users' && (
                  <>
                    <SectionHeading
                      title="Registered users"
                      description="Manage user accounts and premium membership."
                      count={`${users.length} users`}
                    />

                    {users.length === 0 ? (
                      <EmptyState title="No users found" description="Registered users will appear here." />
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                        <table className="w-full min-w-[680px] text-left text-sm">
                          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                            <tr>
                              <th className="px-4 py-4">Email</th>
                              <th className="px-4 py-4">Role</th>
                              <th className="px-4 py-4">Premium</th>
                              <th className="px-4 py-4">Verified</th>
                              <th className="px-4 py-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                            {users.map((user) => (
                              <tr key={user._id} className="transition hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                                <td className="px-4 py-4 font-medium">{user.email}</td>
                                <td className="px-4 py-4">
                                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/5">
                                    {user.role}
                                  </span>
                                </td>
                                <td className="px-4 py-4"><StatusBadge enabled={user.isPremium} /></td>
                                <td className="px-4 py-4"><StatusBadge enabled={user.isVerified} /></td>
                                <td className="px-4 py-4">
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={busyUserId === user._id}
                                      onClick={() => setPremium(user._id, !user.isPremium)}
                                      className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                                    >
                                      {busyUserId === user._id ? 'Saving...' : user.isPremium ? 'Remove premium' : 'Make premium'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyUserId === user._id}
                                      onClick={() => deleteUser(user._id)}
                                      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {/* FLAGS & LIMITS */}
                {tab === 'flags' && settings && (
                  <>
                    <SectionHeading
                      title="Platform controls"
                      description="Manage platform features and usage limits."
                    />

                    <div className="grid gap-3 md:grid-cols-3">
                      {[
                        { key: 'loginEnabled' as const, label: 'Login system', description: 'Allow users to login and register.' },
                        { key: 'premiumEnabled' as const, label: 'Premium system', description: 'Enable premium membership features.' },
                        { key: 'adsEnabled' as const, label: 'Advertisements', description: 'Enable advertisement placements.' },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                          <div>
                            <p className="text-sm font-semibold">{item.label}</p>
                            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.description}</p>
                          </div>
                          <Toggle
                            checked={settings[item.key]}
                            disabled={savingKey === item.key}
                            onChange={(value) => toggleFlag(item.key, value)}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="mb-5 mt-8 border-t border-slate-200 pt-6 dark:border-white/10">
                      <h3 className="font-bold">Usage limits</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Set the daily usage and batch limits for users.
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {LIMIT_FIELDS.map((field) => (
                        <div key={field.key} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                          <label htmlFor={field.key} className="text-sm font-semibold">{field.label}</label>
                          <p className="mb-3 mt-1 text-xs text-slate-500 dark:text-slate-400">{field.description}</p>
                          <div className="flex gap-2">
                            <input
                              id={field.key}
                              type="number"
                              min="0"
                              value={limitDraft[field.key]}
                              onChange={(event) => setLimitDraft((prev) => ({
                                ...prev,
                                [field.key]: event.target.value,
                              }))}
                              className={INPUT}
                            />
                            <button
                              type="button"
                              disabled={savingKey === field.key}
                              onClick={() => updateLimit(field.key)}
                              className="rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                              {savingKey === field.key ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* PAGES */}
                {tab === 'pages' && settings && (
                  <>
                    <SectionHeading
                      title="Tool pages"
                      description="Enable or disable complete tool pages."
                      count={`${enabledPages}/${totalPages} active`}
                    />
                    <div className="space-y-3">
                      {settings.pages.map((page) => (
                        <div key={page.path} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 dark:border-white/10 dark:hover:border-indigo-500/30 sm:flex-row sm:items-center">
                          <div>
                            <p className="font-semibold">{page.label}</p>
                            <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">{page.path}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <StatusBadge enabled={page.enabled} />
                            <Toggle
                              checked={page.enabled}
                              disabled={savingKey === page.path}
                              onChange={(value) => togglePage(page.path, value)}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* TABS */}
                {tab === 'tabs' && (
                  <>
                    <SectionHeading
                      title="Individual tool tabs"
                      description="Manage individual options inside each tool page."
                      count={`${enabledTabs}/${allTabs.length} active`}
                    />
                    {allTabs.length === 0 ? (
                      <EmptyState title="No tabs found" description="Individual tool tabs will appear here." />
                    ) : (
                      <div className="space-y-3">
                        {allTabs.map((item) => {
                          const key = `${item.pagePath}-${item.key}`;
                          return (
                            <div key={key} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10 sm:flex-row sm:items-center">
                              <div>
                                <p className="font-semibold">{item.label}</p>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  {item.pageLabel} · {item.pagePath}
                                </p>
                              </div>
                              <div className="flex items-center gap-4">
                                <StatusBadge enabled={item.enabled} />
                                <Toggle
                                  checked={item.enabled}
                                  disabled={savingKey === key}
                                  onChange={(value) => toggleTab(item.pagePath, item.key, value)}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {/* USAGE */}
                {tab === 'usage' && (
                  <>
                    <SectionHeading
                      title="Tool usage activity"
                      description="Monitor usage recorded for each user and tool."
                      count={`${usage.length} records`}
                    />
                    {usage.length === 0 ? (
                      <EmptyState title="No usage records" description="Tool usage activity will appear here." />
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                        <table className="w-full min-w-[500px] text-left text-sm">
                          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                            <tr>
                              <th className="px-4 py-4">Email</th>
                              <th className="px-4 py-4">Tool</th>
                              <th className="px-4 py-4">Total uses</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                            {usage.map((item, index) => (
                              <tr key={`${item.userId}-${item.tool}-${index}`} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                                <td className="px-4 py-4 font-medium">{item.email}</td>
                                <td className="px-4 py-4 capitalize text-slate-600 dark:text-slate-300">{item.tool}</td>
                                <td className="px-4 py-4 font-bold tabular-nums">{item.total}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {(tab === 'flags' || tab === 'pages') && !settings && (
                  <EmptyState title="Settings unavailable" description="Could not load platform settings. Please refresh the dashboard." />
                )}
              </>
            )}
          </div>
        </section>

        <p className="pb-2 text-center text-xs text-slate-400 dark:text-slate-500">
          87tools · Admin Panel
        </p>
      </div>
    </main>
  );
}
