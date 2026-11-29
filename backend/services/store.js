import mongoose from 'mongoose';
import {
  generateHistoricalMarketData,
  INITIAL_INVENTORY_STATE,
  INITIAL_PROCUREMENT_RECORDS,
} from '../data/seedData.js';
import { MarketPrice, ProcurementRecord, InventoryState } from '../models/schemas.js';
import { DEFAULT_FX_CONFIG, convertToINR } from '../utils/currency.js';

let useMongo = false;

const memoryStore = {
  marketPrices: generateHistoricalMarketData(),
  procurementRecords: structuredClone(INITIAL_PROCUREMENT_RECORDS),
  inventory: structuredClone(INITIAL_INVENTORY_STATE),
  fxConfig: structuredClone(DEFAULT_FX_CONFIG),
};

export async function initStore(mongoUri) {
  if (!mongoUri) {
    useMongo = false;
    return { mode: 'in-memory-sample' };
  }

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
    useMongo = true;

    const priceCount = await MarketPrice.countDocuments();
    if (priceCount === 0) {
      await MarketPrice.insertMany(generateHistoricalMarketData());
    }
    const recCount = await ProcurementRecord.countDocuments();
    if (recCount === 0) {
      await ProcurementRecord.insertMany(INITIAL_PROCUREMENT_RECORDS);
    }
    const invExists = await InventoryState.findOne({ key: 'default' });
    if (!invExists) {
      await InventoryState.create({ key: 'default', ...INITIAL_INVENTORY_STATE });
    }
    return { mode: 'mongodb' };
  } catch (err) {
    useMongo = false;
    return { mode: 'in-memory-sample', fallbackReason: err.message };
  }
}

export function getStoreMode() {
  return useMongo ? 'mongodb' : 'in-memory-sample';
}

export async function getMarketPrices() {
  if (useMongo) {
    return MarketPrice.find().sort({ date: 1 }).lean();
  }
  return [...memoryStore.marketPrices].sort((a, b) => a.date.localeCompare(b.date));
}

export function getFxConfig() {
  return structuredClone(memoryStore.fxConfig);
}

export function updateFxConfig(patch) {
  memoryStore.fxConfig = {
    ...memoryStore.fxConfig,
    ...patch,
    updatedAt: patch.updatedAt || new Date().toISOString().slice(0, 10),
  };
  return structuredClone(memoryStore.fxConfig);
}

export async function upsertMarketPrice(entry) {
  const sourceCurrency = entry.sourceCurrency || 'INR';
  const fx = getFxConfig();
  const effectiveFx = entry.fxRate ? { ...fx, usdToInrRate: Number(entry.fxRate), eurToInrRate: Number(entry.fxRate) } : fx;

  const fobInr = convertToINR(entry.internationalFobPrice, sourceCurrency, effectiveFx);
  const freightInr = convertToINR(entry.oceanFreight, sourceCurrency, effectiveFx);
  const internationalLandedPrice = Number(
    (
      fobInr +
      freightInr +
      fobInr * (entry.importDutyPct / 100) +
      entry.portAndHaulage
    ).toFixed(2)
  );
  const record = {
    ...entry,
    internationalFobPrice: fobInr,
    oceanFreight: freightInr,
    internationalLandedPrice,
    currency: 'INR',
    fxMetadata:
      sourceCurrency !== 'INR'
        ? {
            sourceCurrency,
            originalFob: Number(entry.internationalFobPrice),
            originalFreight: Number(entry.oceanFreight),
            exchangeRate: sourceCurrency === 'EUR' ? effectiveFx.eurToInrRate : effectiveFx.usdToInrRate,
            source: effectiveFx.source,
            updatedAt: effectiveFx.updatedAt,
          }
        : null,
    isSampleData: true,
  };

  if (useMongo) {
    return MarketPrice.findOneAndUpdate({ date: record.date }, record, { upsert: true, new: true }).lean();
  }

  const idx = memoryStore.marketPrices.findIndex((p) => p.date === record.date);
  if (idx >= 0) {
    memoryStore.marketPrices[idx] = record;
  } else {
    memoryStore.marketPrices.push(record);
    memoryStore.marketPrices.sort((a, b) => a.date.localeCompare(b.date));
  }
  return record;
}

export async function getProcurementRecords() {
  if (useMongo) {
    return ProcurementRecord.find().sort({ date: -1 }).lean();
  }
  return [...memoryStore.procurementRecords].sort((a, b) => b.date.localeCompare(a.date));
}

export async function addProcurementRecord(rec) {
  const newRec = { ...rec, isSampleData: true };
  if (useMongo) {
    return ProcurementRecord.create(newRec);
  }
  memoryStore.procurementRecords.unshift(newRec);
  return newRec;
}

export async function getInventoryState() {
  if (useMongo) {
    return InventoryState.findOne({ key: 'default' }).lean();
  }
  return structuredClone(memoryStore.inventory);
}

export async function updateInventoryState(patch) {
  if (useMongo) {
    return InventoryState.findOneAndUpdate({ key: 'default' }, { $set: patch }, { new: true }).lean();
  }
  memoryStore.inventory = { ...memoryStore.inventory, ...patch };
  return structuredClone(memoryStore.inventory);
}

export async function resetDemoData() {
  const freshPrices = generateHistoricalMarketData();
  const freshRecords = structuredClone(INITIAL_PROCUREMENT_RECORDS);
  const freshInv = structuredClone(INITIAL_INVENTORY_STATE);

  if (useMongo) {
    await MarketPrice.deleteMany({});
    await MarketPrice.insertMany(freshPrices);
    await ProcurementRecord.deleteMany({});
    await ProcurementRecord.insertMany(freshRecords);
    await InventoryState.findOneAndUpdate({ key: 'default' }, { key: 'default', ...freshInv }, { upsert: true });
    return;
  }

  memoryStore.marketPrices = freshPrices;
  memoryStore.procurementRecords = freshRecords;
  memoryStore.inventory = freshInv;
}
