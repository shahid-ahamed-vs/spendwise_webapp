import React from 'react';

export default function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white/70 px-6 py-12 text-center dark:border-gray-800 dark:bg-gray-900/50">
      <svg
        width="76"
        height="76"
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-4 text-emerald-500/80"
      >
        <rect
          x="12"
          y="18"
          width="56"
          height="44"
          rx="12"
          className="fill-emerald-50 stroke-emerald-500/40 dark:fill-emerald-950/30"
          strokeWidth="2"
        />
        <path
          d="M24 34H56M24 44H44"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="56" cy="52" r="10" className="fill-emerald-500" />
        <path d="M56 48V56M52 52H60" stroke="white" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

