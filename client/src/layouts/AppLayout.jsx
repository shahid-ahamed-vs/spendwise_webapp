import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  PieChart,
  Tags,
  Car,
  Target,
  BellRing,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  User as UserIcon,
  CheckCheck,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../services/api.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/income', label: 'Income', icon: TrendingUp },
  { to: '/expenses', label: 'Expenses', icon: TrendingDown },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/vehicles', label: 'Vehicles & Fuel', icon: Car },
  { to: '/savings', label: 'Savings Goals', icon: Target },
  { to: '/reminders', label: 'Bill Reminders', icon: BellRing },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/workspaces', label: 'Family & Business', icon: Users },
  { to: '/study-plan', label: 'Study Plan', icon: BookOpen },
  { to: '/profile', label: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const { user, logout, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const handleThemeToggle = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    try {
      await updateProfile({ theme: nextTheme });
    } catch {
      // ignore if fails
    }
  };

  const handleWorkspaceChange = async (mode) => {
    try {
      await updateProfile({ workspaceMode: mode });
      toast.success(`Switched to ${mode.charAt(0).toUpperCase() + mode.slice(1)} workspace`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not switch workspace. Join or create a family group first.');
      if (mode === 'family') navigate('/workspaces');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleDeleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      const wasUnread = notifications.find((n) => n._id === id && !n.isRead);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out of SpendWise');
      navigate('/login');
    } catch {
      toast.error('Logout failed');
    }
  };

  const currentTitle =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))?.label || 'SpendWise';

  return (
    <div className="flex min-h-screen bg-[#F7F9FC] text-[#111827] dark:bg-[#0B1120] dark:text-[#F9FAFB]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#111827] text-gray-300 border-r border-gray-800/80 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-800/80">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white font-bold shadow-sm">
              S
            </div>
            {!collapsed && (
              <div className="flex flex-col leading-none">
                <span className="text-base font-bold tracking-tight text-white">SpendWise</span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-400">
                  Finance OS
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Workspace Mode Switcher */}
        {!collapsed && (
          <div className="px-3 pt-4 pb-2">
            <div className="rounded-xl bg-gray-900/90 p-1 grid grid-cols-3 gap-1 border border-gray-800">
              {[
                { key: 'personal', label: 'Personal', icon: UserIcon },
                { key: 'family', label: 'Family', icon: Users },
                { key: 'business', label: 'Business', icon: Briefcase },
              ].map((ws) => {
                const active = (user?.workspaceMode || 'personal') === ws.key;
                return (
                  <button
                    key={ws.key}
                    type="button"
                    onClick={() => handleWorkspaceChange(ws.key)}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition ${
                      active
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {ws.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : 'text-gray-400 hover:bg-gray-800/70 hover:text-gray-100 border border-transparent'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-gray-800/80 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-400 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Log out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-gray-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col bg-[#111827] text-gray-300 shadow-2xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-white font-bold">
                  S
                </div>
                <span className="text-base font-bold text-white">SpendWise</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-3 pt-4">
              <div className="rounded-xl bg-gray-900 p-1 grid grid-cols-3 gap-1 border border-gray-800">
                {['personal', 'family', 'business'].map((ws) => (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => handleWorkspaceChange(ws)}
                    className={`rounded-lg py-1.5 text-xs font-medium capitalize ${
                      (user?.workspaceMode || 'personal') === ws
                        ? 'bg-emerald-500 text-white'
                        : 'text-gray-400'
                    }`}
                  >
                    {ws}
                  </button>
                ))}
              </div>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-gray-800 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/90 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-gray-900 dark:text-white sm:text-lg">
                {currentTitle}
              </h1>
            </div>
            <span className="hidden sm:inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium capitalize text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              {user?.workspaceMode || 'personal'} mode
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleThemeToggle}
              className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              aria-label="Toggle light or dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-xl border border-gray-200 bg-white p-2 text-gray-600 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-800 dark:bg-gray-900 z-50">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Alerts & Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-gray-500 dark:text-gray-400">
                        You are all caught up. No alerts yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          onClick={() => !n.isRead && handleMarkRead(n._id)}
                          className={`group flex items-start justify-between gap-2 rounded-xl p-2.5 text-xs transition cursor-pointer ${
                            n.isRead
                              ? 'bg-gray-50/70 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400'
                              : 'bg-emerald-50/70 text-gray-900 dark:bg-emerald-950/30 dark:text-gray-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 leading-relaxed opacity-85">{n.message}</p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotif(n._id);
                            }}
                            className="rounded-lg p-1 text-gray-400 opacity-0 transition group-hover:opacity-100 hover:bg-gray-200 hover:text-rose-600 dark:hover:bg-gray-700"
                            aria-label="Delete notification"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-sm transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="hidden md:inline max-w-[120px] truncate text-xs font-medium text-gray-700 dark:text-gray-200">
                {user?.fullName}
              </span>
              <span className="hidden sm:inline rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {user?.currency || 'INR'}
              </span>
            </Link>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-gray-200 bg-white/95 px-1 py-1.5 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/95 lg:hidden"
      >
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/transactions', label: 'Ledger', icon: ArrowLeftRight },
          { to: '/expenses', label: 'Expenses', icon: TrendingDown },
          { to: '/vehicles', label: 'Vehicles', icon: Car },
          { to: '/budgets', label: 'Budgets', icon: PieChart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-gray-500 dark:text-gray-400'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

