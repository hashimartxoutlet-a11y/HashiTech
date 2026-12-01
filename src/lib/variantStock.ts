import type {
  ProductVariant,
  StockStatus,
  StoreConfig,
  WarehouseCode,
} from '../types/store';

export interface VariantRoutingResult {
  available: boolean;
  warehouse: WarehouseCode | null;
  stockState: StockStatus;
  stockLabel: string;
  shippingCost: number;
  shippingConfirmed: boolean;
}

const STOCK_PRIORITY: StockStatus[] = ['in_stock', 'low'];

export function isWarehouseAvailable(status: StockStatus): boolean {
  return STOCK_PRIORITY.includes(status);
}

/**
 * Warehouse routing rules (Section 6):
 * - Ship from US if US is `in_stock` or `low`
 * - Otherwise CN if CN is `in_stock` or `low`
 * - Otherwise sold out
 */
export function resolveVariantRouting(
  variant: ProductVariant,
  config: StoreConfig
): VariantRoutingResult {
  for (const wh of config.fulfillment.routing) {
    const status = variant.stock[wh];
    if (isWarehouseAvailable(status)) {
      const whMeta = config.fulfillment.perWarehouse[wh];
      let stockLabel = 'In Stock';
      if (wh === 'CN' && status === 'in_stock') {
        stockLabel = config.fulfillment.cnStockLabel;
      } else if (status === 'low') {
        stockLabel = `Low Stock (${wh})`;
      } else {
        stockLabel = `In Stock (${wh})`;
      }

      return {
        available: true,
        warehouse: wh,
        stockState: status,
        stockLabel,
        shippingCost: variant.shippingOverride ?? whMeta.shipping,
        shippingConfirmed: whMeta.confirmed,
      };
    }
  }

  return {
    available: false,
    warehouse: null,
    stockState: 'out_of_stock',
    stockLabel: 'Out of Stock',
    shippingCost: config.fulfillment.perWarehouse.CN.shipping,
    shippingConfirmed: false,
  };
}

export function isVariantAvailable(variant: ProductVariant, config: StoreConfig): boolean {
  return resolveVariantRouting(variant, config).available;
}

export function getVariantPrice(variant: ProductVariant, config: StoreConfig): number {
  return variant.priceOverride ?? config.product.price;
}

export function getVariantCost(variant: ProductVariant, config: StoreConfig): number {
  return variant.costOverride ?? config.economics.reference.productCost;
}

export function addBusinessDays(startDate: Date, businessDays: number): Date {
  const result = new Date(startDate.getTime());
  let added = 0;
  while (added < businessDays) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return result;
}

export interface EstimatedDeliveryWindow {
  minBusinessDays: number;
  maxBusinessDays: number;
  earliestDate: Date;
  latestDate: Date;
  formattedRange: string;
}

/**
 * Delivery estimates MUST be calculated from the payment verification date
 * (never from the initial order submission date).
 */
export function computeEstimatedDeliveryWindow(
  verificationDate: Date,
  config: StoreConfig
): EstimatedDeliveryWindow {
  const [minBiz, maxBiz] = config.fulfillment.customerFacingWindowBusinessDays;
  const earliestDate = addBusinessDays(verificationDate, minBiz);
  const latestDate = addBusinessDays(verificationDate, maxBiz);

  const fmt = new Intl.DateTimeFormat(config.store.locale, {
    month: 'short',
    day: 'numeric',
  });

  return {
    minBusinessDays: minBiz,
    maxBusinessDays: maxBiz,
    earliestDate,
    latestDate,
    formattedRange: `${fmt.format(earliestDate)} – ${fmt.format(latestDate)}`,
  };
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}
