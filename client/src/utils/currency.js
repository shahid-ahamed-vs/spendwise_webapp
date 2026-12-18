export const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee', symbol: '₹', locale: 'en-IN', decimals: 2, minorFactor: 100 },
  { code: 'USD', label: 'USD ($) — US Dollar', symbol: '$', locale: 'en-US', decimals: 2, minorFactor: 100 },
  { code: 'EUR', label: 'EUR (€) — Euro', symbol: '€', locale: 'en-IE', decimals: 2, minorFactor: 100 },
  { code: 'GBP', label: 'GBP (£) — British Pound', symbol: '£', locale: 'en-GB', decimals: 2, minorFactor: 100 },
  { code: 'AED', label: 'AED — UAE Dirham', symbol: 'AED ', locale: 'en-AE', decimals: 2, minorFactor: 100 },
  { code: 'SGD', label: 'SGD (S$) — Singapore Dollar', symbol: 'S$', locale: 'en-SG', decimals: 2, minorFactor: 100 },
  { code: 'CAD', label: 'CAD (C$) — Canadian Dollar', symbol: 'C$', locale: 'en-CA', decimals: 2, minorFactor: 100 },
  { code: 'AUD', label: 'AUD (A$) — Australian Dollar', symbol: 'A$', locale: 'en-AU', decimals: 2, minorFactor: 100 },
  { code: 'JPY', label: 'JPY (¥) — Japanese Yen', symbol: '¥', locale: 'ja-JP', decimals: 0, minorFactor: 1 },
];

export const COUNTRY_OPTIONS = [
  'India',
  'United States',
  'United Kingdom',
  'United Arab Emirates',
  'Singapore',
  'Canada',
  'Australia',
  'Germany',
  'Japan',
  'Other',
];

export function getCurrencyMeta(code = 'INR') {
  return CURRENCY_OPTIONS.find((c) => c.code === code) || CURRENCY_OPTIONS[0];
}

export function fromMinorUnits(amountMinor, currency = 'INR') {
  const { minorFactor, decimals } = getCurrencyMeta(currency);
  return Number(((Number(amountMinor) || 0) / minorFactor).toFixed(decimals));
}

export function formatCurrency(amountMinor, currency = 'INR') {
  const meta = getCurrencyMeta(currency);
  const value = fromMinorUnits(amountMinor, currency);
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    maximumFractionDigits: meta.decimals,
    minimumFractionDigits: value % 1 === 0 ? 0 : meta.decimals,
  }).format(value);
}

export function formatCompactCurrency(amountMinor, currency = 'INR') {
  const meta = getCurrencyMeta(currency);
  const value = fromMinorUnits(amountMinor, currency);
  if (Math.abs(value) >= 1000000) {
    return `${meta.symbol}${(value / 1000000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1000) {
    return `${meta.symbol}${(value / 1000).toFixed(1)}k`;
  }
  return formatCurrency(amountMinor, currency);
}

export function formatDateShort(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDate(dateInput = new Date()) {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

