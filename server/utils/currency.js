export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', code: 'INR', decimals: 2, locale: 'en-IN', minorFactor: 100 },
  USD: { symbol: '$', code: 'USD', decimals: 2, locale: 'en-US', minorFactor: 100 },
  EUR: { symbol: '€', code: 'EUR', decimals: 2, locale: 'en-IE', minorFactor: 100 },
  GBP: { symbol: '£', code: 'GBP', decimals: 2, locale: 'en-GB', minorFactor: 100 },
  AED: { symbol: 'AED ', code: 'AED', decimals: 2, locale: 'en-AE', minorFactor: 100 },
  SGD: { symbol: 'S$', code: 'SGD', decimals: 2, locale: 'en-SG', minorFactor: 100 },
  CAD: { symbol: 'C$', code: 'CAD', decimals: 2, locale: 'en-CA', minorFactor: 100 },
  AUD: { symbol: 'A$', code: 'AUD', decimals: 2, locale: 'en-AU', minorFactor: 100 },
  JPY: { symbol: '¥', code: 'JPY', decimals: 0, locale: 'ja-JP', minorFactor: 1 },
};

export function getCurrencyMeta(currency = 'INR') {
  return CURRENCY_CONFIG[currency?.toUpperCase()] || CURRENCY_CONFIG.INR;
}

export function toMinorUnits(amount, currency = 'INR') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  const { minorFactor } = getCurrencyMeta(currency);
  return Math.round(num * minorFactor);
}

export function fromMinorUnits(amountMinor, currency = 'INR') {
  const num = Number(amountMinor) || 0;
  const { minorFactor } = getCurrencyMeta(currency);
  return Number((num / minorFactor).toFixed(2));
}

export function formatMinorCurrency(amountMinor, currency = 'INR') {
  const meta = getCurrencyMeta(currency);
  const value = fromMinorUnits(amountMinor, currency);
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    maximumFractionDigits: meta.decimals,
  }).format(value);
}

