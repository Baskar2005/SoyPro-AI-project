import mongoose from 'mongoose';

const marketPriceSchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true },
  domesticPrice: { type: Number, required: true },
  internationalFobPrice: { type: Number, required: true },
  oceanFreight: { type: Number, required: true },
  importDutyPct: { type: Number, required: true },
  portAndHaulage: { type: Number, required: true },
  internationalLandedPrice: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  fxMetadata: { type: Object, default: null },
  isSampleData: { type: Boolean, default: true },
}, { timestamps: true });

const procurementRecordSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  supplier: { type: String, required: true },
  source: { type: String, enum: ['Domestic', 'International'], required: true },
  quantityMT: { type: Number, required: true },
  unitPriceUSD: { type: Number, required: true },
  landedCostUSD: { type: Number, required: true },
  leadTimeDays: { type: Number, required: true },
  status: { type: String, enum: ['Delivered', 'In Transit', 'Scheduled', 'Pending'], required: true },
  grade: { type: String, default: 'FAQ Grade I' },
  isSampleData: { type: Boolean, default: true },
}, { timestamps: true });

const inventoryStateSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  isSampleData: { type: Boolean, default: true },
  currentStockMT: Number,
  safetyStockMT: Number,
  reorderPointMT: Number,
  maxCapacityMT: Number,
  dailyConsumptionMT: Number,
  monthlyConsumptionMT: Number,
  siloLocations: Array,
  suppliers: Array,
}, { timestamps: true });

export const MarketPrice = mongoose.models.MarketPrice || mongoose.model('MarketPrice', marketPriceSchema);
export const ProcurementRecord = mongoose.models.ProcurementRecord || mongoose.model('ProcurementRecord', procurementRecordSchema);
export const InventoryState = mongoose.models.InventoryState || mongoose.model('InventoryState', inventoryStateSchema);
