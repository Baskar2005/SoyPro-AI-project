/**
 * Deterministic client-side fallback dataset and analytical solvers
 * used when the Express + Python backend is offline or unreachable.
 * Clearly flagged as demonstration sample data.
 */

export function generateFallbackMarketData() {
  const series = [];
  const start = new Date('2025-12-01T00:00:00Z');
  for (let i = 0; i < 365; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const seasonal = Math.sin((2 * Math.PI * (i - 30)) / 365.25) * 26;
    const semiSeasonal = Math.cos((2 * Math.PI * i) / 182.6) * 9;
    const microWave = Math.sin(i * 0.27) * 4.5 + Math.cos(i * 0.13) * 3.5;
    const drift = (i / 365) * 18;

    const domesticPrice = Number((504 + seasonal + semiSeasonal + microWave + drift).toFixed(2));
    const internationalFobPrice = Number((432 + seasonal * 0.85 + semiSeasonal * 0.75 + microWave * 0.9 + drift * 0.9).toFixed(2));
    const oceanFreight = Number((34 + Math.sin(i * 0.08) * 3.2).toFixed(2));
    const importDutyPct = 5.5;
    const portAndHaulage = 28.5;
    const internationalLandedPrice = Number(
      (internationalFobPrice + oceanFreight + internationalFobPrice * (importDutyPct / 100) + portAndHaulage).toFixed(2)
    );
    series.push({
      date: iso,
      domesticPrice,
      internationalFobPrice,
      oceanFreight,
      importDutyPct,
      portAndHaulage,
      internationalLandedPrice,
      isSampleData: true,
    });
  }
  return series;
}

export const FALLBACK_INVENTORY = {
  isSampleData: true,
  currentStockMT: 1850,
  safetyStockMT: 950,
  reorderPointMT: 1450,
  maxCapacityMT: 5000,
  dailyConsumptionMT: 94,
  monthlyConsumptionMT: 2820,
  siloLocations: [
    { name: 'Silo A — Primary Crush Plant', capacityMT: 2200, stockMT: 980, moisturePct: 11.4, grade: 'FAQ Grade I' },
    { name: 'Silo B — Port Receiving Terminal', capacityMT: 1800, stockMT: 590, moisturePct: 11.8, grade: 'Non-GMO Import' },
    { name: 'Silo C — Buffer Reserve', capacityMT: 1000, stockMT: 280, moisturePct: 11.2, grade: 'Domestic Spot' },
  ],
  suppliers: [
    { id: 'SUP-01', name: 'Heartland Agri-Commodities (Sample)', origin: 'Domestic', leadTimeDays: 5, reliabilityPct: 96.4, minLotMT: 250, activeContractPriceUSD: 528.5 },
    { id: 'SUP-02', name: 'Midwest Grain Cooperative (Sample)', origin: 'Domestic', leadTimeDays: 7, reliabilityPct: 94.1, minLotMT: 300, activeContractPriceUSD: 524.0 },
    { id: 'SUP-03', name: 'Paranagua Bulk Exports (Sample)', origin: 'International', leadTimeDays: 22, reliabilityPct: 91.8, minLotMT: 1000, activeContractPriceUSD: 448.0 },
    { id: 'SUP-04', name: 'Santos Maritime Grain (Sample)', origin: 'International', leadTimeDays: 26, reliabilityPct: 89.5, minLotMT: 1200, activeContractPriceUSD: 444.5 },
  ],
};

export const FALLBACK_RECORDS = [
  { id: 'PO-2026-1048', date: '2026-11-24', supplier: 'Heartland Agri-Commodities (Sample)', source: 'Domestic', quantityMT: 650, unitPriceUSD: 526.4, landedCostUSD: 342160, leadTimeDays: 5, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1047', date: '2026-11-18', supplier: 'Paranagua Bulk Exports (Sample)', source: 'International', quantityMT: 1500, unitPriceUSD: 511.8, landedCostUSD: 767700, leadTimeDays: 22, status: 'In Transit', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1046', date: '2026-11-11', supplier: 'Midwest Grain Cooperative (Sample)', source: 'Domestic', quantityMT: 800, unitPriceUSD: 521.0, landedCostUSD: 416800, leadTimeDays: 6, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1045', date: '2026-11-02', supplier: 'Santos Maritime Grain (Sample)', source: 'International', quantityMT: 1200, unitPriceUSD: 505.2, landedCostUSD: 606240, leadTimeDays: 25, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1044', date: '2026-10-25', supplier: 'Heartland Agri-Commodities (Sample)', source: 'Domestic', quantityMT: 550, unitPriceUSD: 518.5, landedCostUSD: 285175, leadTimeDays: 5, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1043', date: '2026-10-14', supplier: 'Paranagua Bulk Exports (Sample)', source: 'International', quantityMT: 1800, unitPriceUSD: 498.6, landedCostUSD: 897480, leadTimeDays: 21, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1042', date: '2026-10-03', supplier: 'Midwest Grain Cooperative (Sample)', source: 'Domestic', quantityMT: 700, unitPriceUSD: 514.0, landedCostUSD: 359800, leadTimeDays: 7, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1041', date: '2026-09-22', supplier: 'Santos Maritime Grain (Sample)', source: 'International', quantityMT: 1400, unitPriceUSD: 493.4, landedCostUSD: 690760, leadTimeDays: 24, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
];

export function computeClientForecast(history, horizonDays = 30) {
  const buildSeries = (key) => {
    const recent = history.slice(-45);
    const currentPrice = recent[recent.length - 1][key];
    const slope = (recent[recent.length - 1][key] - recent[0][key]) / recent.length;
    const lastDate = new Date(history[history.length - 1].date + 'T00:00:00Z');
    const points = [];
    for (let i = 1; i <= horizonDays; i++) {
      const d = new Date(lastDate.getTime() + i * 86400000);
      const seasonalStep = Math.sin((2 * Math.PI * i) / 90) * 4.5;
      const predicted = Number((currentPrice + slope * i * 0.72 + seasonalStep).toFixed(2));
      const sigma = Math.max(5.5, currentPrice * 0.014 * Math.sqrt(i / 7));
      points.push({
        date: d.toISOString().slice(0, 10),
        predicted,
        lower80: Number((predicted - 1.2816 * sigma).toFixed(2)),
        upper80: Number((predicted + 1.2816 * sigma).toFixed(2)),
        lower95: Number((predicted - 1.96 * sigma).toFixed(2)),
        upper95: Number((predicted + 1.96 * sigma).toFixed(2)),
      });
    }
    const horizonEndPrice = points[points.length - 1].predicted;
    const projectedChangePct = Number((((horizonEndPrice - currentPrice) / currentPrice) * 100).toFixed(2));
    return {
      currentPrice,
      horizonEndPrice,
      projectedChangePct,
      direction: projectedChangePct >= 1.5 ? 'BULLISH' : projectedChangePct <= -1.5 ? 'BEARISH' : 'NEUTRAL',
      modelMetrics: {
        algorithm: 'Client Seasonal-Trend Estimator (Fallback)',
        residualStdDev: 7.4,
        observations: history.length,
      },
      points,
    };
  };

  return {
    status: 'ok',
    isSampleData: true,
    horizonDays,
    domestic: buildSeries('domesticPrice'),
    international: buildSeries('internationalLandedPrice'),
  };
}

export function computeClientOptimization(params) {
  const periods = Number(params.periods || 4);
  const periodDays = Number(params.periodDays || 15);
  const initialStock = Number(params.initialStockMT || 1850);
  const dailyConsumption = Number(params.dailyConsumptionMT || 94);
  const safetyStock = Number(params.safetyStockMT || 950);
  const maxOrder = Number(params.maxOrderPerPeriodMT || 2800);
  const domesticPrices = params.domesticPrices || [528, 533, 539, 544];
  const intlPrices = params.intlLandedPrices || [512, 517, 523, 529];
  const demand = dailyConsumption * periodDays;
  const intlLag = (params.intlLeadDays ?? 22) > periodDays ? 1 : 0;

  let stock = initialStock;
  let pendingIntl = 0;
  let totalDom = 0;
  let totalIntl = 0;
  let totalCost = 0;
  const schedule = [];

  for (let t = 0; t < periods; t++) {
    const pDom = domesticPrices[Math.min(t, domesticPrices.length - 1)];
    const pIntl = intlPrices[Math.min(t, intlPrices.length - 1)];
    stock += pendingIntl;
    pendingIntl = 0;

    let qDom = 0;
    let qIntl = 0;

    // Immediate domestic requirement to hold safety stock
    const neededNow = Math.max(0, demand + safetyStock - stock);
    if (neededNow > 0) {
      qDom = Math.min(maxOrder, Math.ceil(neededNow));
      stock += qDom;
    }

    // Order ahead via international if cheaper and capacity allows
    if (t < periods - intlLag) {
      const targetNext = demand + safetyStock;
      const futureGap = Math.max(0, targetNext - (stock - demand));
      if (pIntl <= pDom && futureGap > 0) {
        qIntl = Math.min(maxOrder - qDom, Math.ceil(futureGap));
        if (intlLag === 0) {
          stock += qIntl;
        } else {
          pendingIntl = qIntl;
        }
      }
    }

    stock -= demand;
    const estCost = Number((qDom * pDom + qIntl * pIntl).toFixed(2));
    totalDom += qDom;
    totalIntl += qIntl;
    totalCost += estCost;

    schedule.push({
      period: `Window ${t + 1} (Days ${t * periodDays + 1}-${(t + 1) * periodDays})`,
      domesticQtyMT: qDom,
      internationalQtyMT: qIntl,
      totalOrderMT: qDom + qIntl,
      domesticPriceUSD: pDom,
      intlLandedPriceUSD: pIntl,
      projectedEndingStockMT: Math.round(stock),
      safetyBreachMT: stock < safetyStock ? Math.round(safetyStock - stock) : 0,
      estimatedCostUSD: estCost,
    });
  }

  const totalQty = totalDom + totalIntl;
  return {
    status: 'optimal',
    solver: 'Client Heuristic Optimizer (Backend Offline Fallback)',
    isSampleData: true,
    summary: {
      recommendedImmediatePurchaseMT: schedule[0]?.totalOrderMT || 0,
      recommendedChannel:
        totalIntl > totalDom
          ? `Blended (${Math.round((totalIntl / Math.max(1, totalQty)) * 100)}% International / ${Math.round((totalDom / Math.max(1, totalQty)) * 100)}% Domestic)`
          : 'Domestic Spot / Contract',
      totalHorizonPurchaseMT: totalQty,
      totalDomesticMT: totalDom,
      totalInternationalMT: totalIntl,
      estimatedTotalLandedCostUSD: Number(totalCost.toFixed(2)),
      estimatedHoldingCostUSD: Number((stock * 3.2 * periods).toFixed(2)),
      weightedAvgLandedCostPerMT: totalQty ? Number((totalCost / totalQty).toFixed(2)) : 0,
      maxSafetyBreachMT: Math.max(...schedule.map((s) => s.safetyBreachMT), 0),
      domesticLeadDays: params.domesticLeadDays ?? 5,
      intlLeadDays: params.intlLeadDays ?? 22,
    },
    schedule,
  };
}
