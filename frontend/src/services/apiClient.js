import {
  generateFallbackMarketData,
  FALLBACK_INVENTORY,
  FALLBACK_RECORDS,
  computeClientForecast,
  computeClientOptimization,
} from '../data/fallbackEngine';
import { DEFAULT_FX_CONFIG, convertToINR } from '../utils/currency';

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function fetchDashboardBundle() {
  try {
    const data = await request('/dashboard');
    return { ...data, connectedToApi: true };
  } catch {
    const prices = generateFallbackMarketData();
    const inventory = structuredClone(FALLBACK_INVENTORY);
    const records = structuredClone(FALLBACK_RECORDS);
    const forecast30 = computeClientForecast(prices, 30);
    const latest = prices[prices.length - 1];
    const optimization = computeClientOptimization({
      initialStockMT: inventory.currentStockMT,
      dailyConsumptionMT: inventory.dailyConsumptionMT,
      safetyStockMT: inventory.safetyStockMT,
      domesticPrices: [latest.domesticPrice, latest.domesticPrice + 4, forecast30.domestic.horizonEndPrice, forecast30.domestic.horizonEndPrice + 4],
      intlLandedPrices: [latest.internationalLandedPrice, latest.internationalLandedPrice + 4, forecast30.international.horizonEndPrice, forecast30.international.horizonEndPrice + 4],
    });
    return {
      connectedToApi: false,
      isSampleData: true,
      storeMode: 'client-fallback',
      currency: 'INR',
      currencyLocale: 'en-IN',
      fxConfig: structuredClone(DEFAULT_FX_CONFIG),
      prices,
      records,
      inventory,
      forecast30,
      optimization,
    };
  }
}

export async function fetchForecast(horizonDays, localPrices) {
  try {
    return await request(`/forecast?horizonDays=${horizonDays}`);
  } catch {
    return computeClientForecast(localPrices, horizonDays);
  }
}

export async function runOptimization(params) {
  try {
    return await request('/optimize', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  } catch {
    return computeClientOptimization(params);
  }
}

export async function saveMarketPriceEntry(entry) {
  try {
    return await request('/market-prices', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  } catch {
    const sourceCurrency = entry.sourceCurrency || 'INR';
    const effectiveFx = entry.fxRate
      ? { ...DEFAULT_FX_CONFIG, usdToInrRate: Number(entry.fxRate), eurToInrRate: Number(entry.fxRate) }
      : DEFAULT_FX_CONFIG;
    const fobInr = convertToINR(entry.internationalFobPrice, sourceCurrency, effectiveFx);
    const freightInr = convertToINR(entry.oceanFreight, sourceCurrency, effectiveFx);
    const internationalLandedPrice = Number(
      (
        fobInr +
        freightInr +
        fobInr * (Number(entry.importDutyPct) / 100) +
        Number(entry.portAndHaulage)
      ).toFixed(2)
    );
    return {
      isSampleData: true,
      currency: 'INR',
      entry: {
        ...entry,
        internationalFobPrice: fobInr,
        oceanFreight: freightInr,
        internationalLandedPrice,
        currency: 'INR',
        isSampleData: true,
      },
    };
  }
}

export async function updateFxSettings(patch) {
  try {
    return await request('/fx-config', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  } catch {
    return {
      ...DEFAULT_FX_CONFIG,
      ...patch,
      updatedAt: patch.updatedAt || new Date().toISOString().slice(0, 10),
    };
  }
}

export async function createProcurementOrder(order) {
  try {
    return await request('/procurements', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  } catch {
    return {
      isSampleData: true,
      record: {
        id: `PO-2026-${Math.floor(1050 + Math.random() * 8900)}`,
        date: new Date().toISOString().slice(0, 10),
        ...order,
        landedCostUSD: Number((order.quantityMT * order.unitPriceUSD).toFixed(2)),
        status: order.status || 'Scheduled',
        isSampleData: true,
      },
    };
  }
}

export async function updateInventorySettings(patch) {
  try {
    return await request('/inventory', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  } catch {
    return patch;
  }
}

export async function resetDemoState() {
  try {
    await request('/reset-demo', { method: 'POST' });
  } catch {
    // Handled locally if offline
  }
}
