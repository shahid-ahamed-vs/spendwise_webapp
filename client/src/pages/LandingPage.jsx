import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PieChart,
  Fuel,
  ShieldCheck,
  Users,
  Target,
  BarChart3,
  Sun,
  Moon,
  CheckCircle2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const features = [
    {
      icon: PieChart,
      title: 'Smart Budgets & Threshold Alerts',
      desc: 'Set overall, category, or custom monthly budgets and receive automatic 50%, 80%, and 100% alerts.',
    },
    {
      icon: Fuel,
      title: 'Full-Tank Mileage & Fuel Intelligence',
      desc: 'Track multiple vehicles with accurate full-tank-to-full-tank mileage, cost per km, and monthly fuel trends.',
    },
    {
      icon: BarChart3,
      title: 'Real-Time Analytics & Exports',
      desc: 'Interactive daily, weekly, monthly, and yearly charts with instant PDF and Excel report downloads.',
    },
    {
      icon: Users,
      title: 'Personal, Family & Business Modes',
      desc: 'Switch seamlessly between personal finances, role-based family groups, and small business expense tracking.',
    },
    {
      icon: Target,
      title: 'Savings Goals & Bill Reminders',
      desc: 'Track goal milestones and recurring utility, rent, or EMI due dates with overdue detection.',
    },
    {
      icon: ShieldCheck,
      title: 'Precision Minor-Unit Ledger',
      desc: 'Exact integer currency accounting, HTTP-only cookie JWT security, and strict per-user data isolation.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#111827] dark:bg-[#0B1120] dark:text-[#F9FAFB]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/85 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white font-bold shadow-sm">
              S
            </div>
            <span className="text-lg font-bold tracking-tight">SpendWise</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/student/login"
                  className="hidden sm:inline-flex rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  Student Login
                </Link>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Smart Budget, Expense & Vehicle Fuel Platform
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-gray-900 sm:text-5xl dark:text-white leading-[1.15]">
              Clarity over every rupee, budget, and kilometre.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg dark:text-gray-300">
              SpendWise unifies personal expenses, multi-vehicle fuel & mileage analytics, household budgets,
              savings goals, and family or business workspaces into one fast, precision-engineered finance platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600"
              >
                {user ? 'Go to Dashboard' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Sign in to Workspace
              </Link>
              <Link
                to="/student/login"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
              >
                Student Study Login
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                MongoDB Persistent Ledger
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                PDF & Excel Reports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Full-Tank Mileage Engine
              </span>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    SpendWise Live Architecture
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    Unified Financial Telemetry
                  </p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  INR • Minor Units
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F7F9FC] p-3.5 dark:bg-gray-800/60">
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Cashflow Engine</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">Income & Expense</p>
                  <p className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400">35+ Default Categories</p>
                </div>
                <div className="rounded-xl bg-[#F7F9FC] p-3.5 dark:bg-gray-800/60">
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Mobility Tracker</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">Fuel & Mileage</p>
                  <p className="mt-0.5 text-xs text-blue-600 dark:text-blue-400">Full-Tank Cycle Math</p>
                </div>
                <div className="rounded-xl bg-[#F7F9FC] p-3.5 dark:bg-gray-800/60">
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Budget Guard</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">Threshold Alerts</p>
                  <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">50% • 80% • 100%</p>
                </div>
                <div className="rounded-xl bg-[#F7F9FC] p-3.5 dark:bg-gray-800/60">
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Collaboration</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">Family & Business</p>
                  <p className="mt-0.5 text-xs text-indigo-600 dark:text-indigo-400">Role-Based Access</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-t border-gray-200/80 bg-white py-16 dark:border-gray-800 dark:bg-gray-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Everything required for disciplined money & vehicle management
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Built on MongoDB aggregation pipelines, exact integer currency math, and responsive fintech UI.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-gray-200 bg-[#F7F9FC]/60 p-6 transition hover:border-emerald-500/40 hover:bg-white dark:border-gray-800 dark:bg-gray-900 dark:hover:border-emerald-500/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 py-8 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        © {new Date().getFullYear()} SpendWise — Smart Budget, Expense & Vehicle Fuel Management Platform.
      </footer>
    </div>
  );
}

