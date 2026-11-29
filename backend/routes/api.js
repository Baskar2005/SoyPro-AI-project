import express from 'express';
import {
  getMarketPrices,
  upsertMarketPrice,
  getProcurementRecords,
  addProcurementRecord,
  getInventoryState,
  updateInventoryState,
  resetDemoData,
  getStoreMode,
  getFxConfig,
  updateFxConfig,
} from '../services/store.js';
import { runForecastModel, runOptimizationModel } from '../services/pythonBridge.js';
import { CURRENCY_CONFIG, formatINR, formatINRCompact } from '../utils/currency.js';

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'soypro-ai-api',
    storeMode: getStoreMode(),
    currency: CURRENCY_CONFIG.code,
    currencyLocale: CURRENCY_CONFIG.locale,
    fxConfig: getFxConfig(),
    isSampleData: true,
    timestamp: new Date().toISOString(),
  });
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [prices, records, inventory] = await Promise.all([
      getMarketPrices(),
      getProcurementRecords(),
      getInventoryState(),
    ]);
    const forecast30 = await runForecastModel(prices, 30);
    const latest = prices[prices.length - 1];
    const domForecastEnd = forecast30.domestic.horizonEndPrice;
    const intlForecastEnd = forecast30.international.horizonEndPrice;

    const optimization = await runOptimizationModel({
      periods: 4,
      periodDays: 15,
      initialStockMT: inventory.currentStockMT,
      dailyConsumptionMT: inventory.dailyConsumptionMT,
      safetyStockMT: inventory.safetyStockMT,
      maxCapacityMT: inventory.maxCapacityMT,
      domesticPrices: [
        latest.domesticPrice,
        Number(((latest.domesticPrice + domForecastEnd) / 2).toFixed(2)),
        domForecastEnd,
        Number((domForecastEnd * 1.01).toFixed(2)),
      ],
      intlLandedPrices: [
        latest.internationalLandedPrice,
        Number(((latest.internationalLandedPrice + intlForecastEnd) / 2).toFixed(2)),
        intlForecastEnd,
        Number((intlForecastEnd * 1.012).toFixed(2)),
      ],
    });

    const inventoryValuationINR = Number((inventory.currentStockMT * latest.domesticPrice).toFixed(2));

    res.json({
      isSampleData: true,
      storeMode: getStoreMode(),
      currency: CURRENCY_CONFIG.code,
      currencyLocale: CURRENCY_CONFIG.locale,
      fxConfig: getFxConfig(),
      formattedSummary: {
        domesticSpot: formatINR(latest.domesticPrice),
        intlLanded: formatINR(latest.internationalLandedPrice),
        inventoryValuation: formatINRCompact(inventoryValuationINR),
        estimatedLandedSpend: formatINRCompact(optimization?.summary?.estimatedTotalLandedCostUSD || 0),
      },
      inventoryValuationINR,
      prices,
      records,
      inventory,
      forecast30,
      optimization,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/market-prices', async (_req, res, next) => {
  try {
    const prices = await getMarketPrices();
    res.json({ isSampleData: true, prices });
  } catch (err) {
    next(err);
  }
});

router.post('/market-prices', async (req, res, next) => {
  try {
    const {
      date,
      domesticPrice,
      internationalFobPrice,
      oceanFreight,
      importDutyPct,
      portAndHaulage,
      sourceCurrency,
      fxRate,
    } = req.body;
    if (!date || domesticPrice <= 0 || internationalFobPrice <= 0) {
      return res.status(400).json({ error: 'Valid date, domesticPrice (> 0), and internationalFobPrice (> 0) are required.' });
    }
    const saved = await upsertMarketPrice({
      date,
      domesticPrice: Number(domesticPrice),
      internationalFobPrice: Number(internationalFobPrice),
      oceanFreight: Number(oceanFreight ?? 34),
      importDutyPct: Number(importDutyPct ?? 5.5),
      portAndHaulage: Number(portAndHaulage ?? 28.5),
      sourceCurrency: sourceCurrency || 'INR',
      fxRate: fxRate ? Number(fxRate) : undefined,
    });
    res.status(201).json({ isSampleData: true, currency: CURRENCY_CONFIG.code, entry: saved });
  } catch (err) {
    next(err);
  }
});

router.get('/fx-config', (_req, res) => {
  res.json(getFxConfig());
});

router.patch('/fx-config', (req, res) => {
  const updated = updateFxConfig(req.body || {});
  res.json(updated);
});

router.get('/forecast', async (req, res, next) => {
  try {
    const horizonDays = Math.min(120, Math.max(7, Number(req.query.horizonDays || 30)));
    const prices = await getMarketPrices();
    const forecast = await runForecastModel(prices, horizonDays);
    res.json(forecast);
  } catch (err) {
    next(err);
  }
});

router.post('/optimize', async (req, res, next) => {
  try {
    const result = await runOptimizationModel(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/procurements', async (_req, res, next) => {
  try {
    const records = await getProcurementRecords();
    res.json({ isSampleData: true, records });
  } catch (err) {
    next(err);
  }
});

router.post('/procurements', async (req, res, next) => {
  try {
    const { supplier, source, quantityMT, unitPriceUSD, leadTimeDays, status, grade } = req.body;
    if (!supplier || !quantityMT || quantityMT <= 0 || !unitPriceUSD || unitPriceUSD <= 0) {
      return res.status(400).json({ error: 'Supplier, positive quantityMT, and positive unitPriceUSD are required.' });
    }
    const id = `PO-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    const landedCostUSD = Number((Number(quantityMT) * Number(unitPriceUSD)).toFixed(2));
    const created = await addProcurementRecord({
      id,
      date: new Date().toISOString().slice(0, 10),
      supplier,
      source: source === 'International' ? 'International' : 'Domestic',
      quantityMT: Number(quantityMT),
      unitPriceUSD: Number(unitPriceUSD),
      landedCostUSD,
      leadTimeDays: Number(leadTimeDays || (source === 'International' ? 22 : 5)),
      status: status || 'Scheduled',
      grade: grade || 'FAQ Grade I',
    });
    res.status(201).json({ isSampleData: true, record: created });
  } catch (err) {
    next(err);
  }
});

router.get('/inventory', async (_req, res, next) => {
  try {
    const inventory = await getInventoryState();
    res.json(inventory);
  } catch (err) {
    next(err);
  }
});

router.patch('/inventory', async (req, res, next) => {
  try {
    const updated = await updateInventoryState(req.body || {});
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/reset-demo', async (_req, res, next) => {
  try {
    await resetDemoData();
    res.json({ status: 'reset', isSampleData: true });
  } catch (err) {
    next(err);
  }
});

export default router;
