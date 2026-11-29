/**
 * SoyPro AI - Reusable INR Currency Formatter & FX Configuration (Frontend)
 * Configured strictly for en-IN locale and INR (₹) currency formatting.
 */

export const CURRENCY_CONFIG = {
  code: 'INR',
  locale: 'en-IN',
  symbol: '₹',
};

export const DEFAULT_FX_CONFIG = {
  baseCurrency: 'USD',
  quoteCurrency: 'INR',
  usdToInrRate: 84.50,
  eurToInrRate: 90.25,
  source: 'Sample RBI / FBIL Reference Rate (Demo)',
  updatedAt: '2026-11-29',
};

export function formatINR(value, options = {}) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(num);
}

export function formatINRCompact(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatAxisINR(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function convertToINR(amount, sourceCurrency = 'INR', fxConfig = DEFAULT_FX_CONFIG) {
  const num = Number(amount ?? 0);
  if (sourceCurrency === 'USD') {
    return Number((num * Number(fxConfig.usdToInrRate || DEFAULT_FX_CONFIG.usdToInrRate)).toFixed(2));
  }
  if (sourceCurrency === 'EUR') {
    return Number((num * Number(fxConfig.eurToInrRate || DEFAULT_FX_CONFIG.eurToInrRate)).toFixed(2));
  }
  return Number(num.toFixed(2));
}
