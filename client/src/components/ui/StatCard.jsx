import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'emerald' }) {
  const accentClasses = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
    slate: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  };

  return (
    <div className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-soft transition duration-150 hover:border-gray-300 hover:shadow-card dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium tracking-wide text-gray-500 dark:text-gray-400">
          {title}
        </span>
        {Icon && (
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accentClasses[accent] || accentClasses.emerald}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-2.5 text-xl font-semibold tracking-tight text-gray-900 tabular-nums dark:text-white">
        {value}
      </div>
      {subtitle && (
        <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
      )}
    </div>
  );
}

