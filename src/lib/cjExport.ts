import type { Order } from '../types/store';
import { assertCanExportToCj } from './orderStateMachine';

// verify against CJ developer docs before use
export interface CjOrderJsonPayload {
  orderNumber: string;
  shippingCustomerName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingProvince: string;
  shippingZip: string;
  shippingCountryCode: 'US';
  fromCountryCode: 'US' | 'CN';
  logisticName: string;
  products: { vid: string; quantity: number }[];
}

function escapeCsvField(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const CJ_CSV_HEADERS = [
  'order_number',
  'variant_sku',
  'cj_vid',
  'quantity',
  'customer_name',
  'phone',
  'email',
  'address1',
  'address2',
  'city',
  'state',
  'zip',
  'country_code',
  'from_country',
  'shipping_method',
  'notes',
];

export function buildCjCsvForOrders(orders: Order[], defaultShippingMethod = ''): string {
  const rows: string[] = [CJ_CSV_HEADERS.join(',')];

  for (const order of orders) {
    assertCanExportToCj(order);
    for (const item of order.items) {
      rows.push(
        [
          order.orderNo,
          item.variantSku,
          item.cjVid ?? '',
          item.quantity,
          order.shippingAddress.fullName,
          order.phone,
          order.email,
          order.shippingAddress.address1,
          order.shippingAddress.address2,
          order.shippingAddress.city,
          order.shippingAddress.state,
          order.shippingAddress.zip,
          order.shippingAddress.countryCode,
          item.warehouseAssigned,
          defaultShippingMethod,
          order.internalNotes,
        ]
          .map(escapeCsvField)
          .join(',')
      );
    }
  }

  return rows.join('\n');
}

// verify against CJ developer docs before use
export function buildCjJsonPayload(order: Order, logisticName = ''): CjOrderJsonPayload {
  assertCanExportToCj(order);

  const primaryWarehouse = order.items[0]?.warehouseAssigned ?? 'CN';
  const fullAddress = order.shippingAddress.address2
    ? `${order.shippingAddress.address1}, ${order.shippingAddress.address2}`
    : order.shippingAddress.address1;

  return {
    orderNumber: order.orderNo,
    shippingCustomerName: order.shippingAddress.fullName,
    shippingPhone: order.phone,
    shippingAddress: fullAddress,
    shippingCity: order.shippingAddress.city,
    shippingProvince: order.shippingAddress.state,
    shippingZip: order.shippingAddress.zip,
    shippingCountryCode: 'US',
    fromCountryCode: primaryWarehouse,
    logisticName,
    products: order.items.map((item) => ({
      vid: item.cjVid ?? item.variantSku,
      quantity: item.quantity,
    })),
  };
}
