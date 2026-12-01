export type WarehouseCode = 'US' | 'CN';

export type StockStatus = 'in_stock' | 'low' | 'out_of_stock' | 'not_stocked';

export type UsdtNetwork = 'TRC20' | 'ERC20' | 'BEP20';

export type OrderStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT_VERIFICATION'
  | 'PAYMENT_NEEDS_INFO'
  | 'VERIFIED_READY_FOR_FULFILLMENT'
  | 'PAYMENT_REJECTED'
  | 'EXPIRED_CANCELLED'
  | 'SUBMITTED_TO_CJ'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'ON_HOLD_STOCK'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  | 'CANCELLED';

export type ActorRole = 'customer' | 'admin' | 'system';

export interface ProductSpecs {
  maxCapacityG: number;
  precisionG: number;
  modes: string;
  removableSpoonHead: boolean;
  battery: string;
  batteryIncluded: boolean | null;
  packageSizeMm: [number, number, number];
  packageSizeIn: string;
  material: string | null;
  unitModes: string | null;
  certifications: string | null;
}

export interface ProductVariant {
  id: string;
  label: string;
  hex: string;
  variantSku: string;
  cjVid: string | null;
  stock: Record<WarehouseCode, StockStatus>;
  priceOverride: number | null;
  costOverride: number | null;
  shippingOverride: number | null;
  note: string;
}

export interface TaxRateEntry {
  stateCode: string;
  stateName: string;
  ratePct: number;
}

export interface GalleryImageSlot {
  slotIndex: number;
  label: string;
  alt: string;
  fileId: string | null;
  url: string | null;
}

export interface BankTransferDetails {
  accountHolder?: string;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
  accountType?: string;
  wireInstructions?: string;
}

export interface StoreConfig {
  store: {
    name: string;
    domain: string;
    currency: 'USD';
    locale: string;
    supportEmail: string;
    legalEntityName: string;
    businessAddress: string;
    freeShippingToCustomer: boolean;
    taxMode: 'exclusive_manual_rate_table';
  };
  product: {
    sku: string;
    name: string;
    slug: string;
    price: number;
    specs: ProductSpecs;
  };
  economics: {
    reference: { productCost: number; shipping: number };
    stress: { productCost: number; shipping: number };
    buffers: {
      paymentPct: number;
      paymentFlat: number;
      handlingFlat: number;
      refundDefectPct: number;
      stressRefundDefectPct: number;
      dutiesAllowance: number;
    };
    targetCPA: number;
    targetNetMarginPct: number;
  };
  fulfillment: {
    supplier: string;
    routing: WarehouseCode[];
    cnStockLabel: string;
    processingDays: [number, number];
    deliveryDays: [number, number];
    customerFacingWindowBusinessDays: [number, number];
    perWarehouse: Record<WarehouseCode, { shipping: number; confirmed: boolean }>;
  };
  variants: ProductVariant[];
  payments: {
    usdt: {
      enabled: boolean;
      networks: UsdtNetwork[];
      walletAddresses: Partial<Record<UsdtNetwork, string>>;
    };
    bank: {
      enabled: boolean;
      label: string;
      details: BankTransferDetails;
    };
    verificationSlaHours: number;
    paymentHoldHours: number;
    amountToleranceUsd: number;
  };
  policies: {
    returnWindowDays: number;
    defectClaimDays: number;
    returnShippingPaidBy: 'customer_unless_defective';
  };
}

export interface AdminSettings extends StoreConfig {
  seedBannerDismissed: boolean;
  taxRates: TaxRateEntry[];
  gallerySlots: GalleryImageSlot[];
  adSlotEnabled: boolean;
  adsTxtContent: string;
  governingLawState: string;
}

export interface CartItem {
  variantId: string;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  countryCode: 'US';
}

export interface OrderItem {
  variantId: string;
  variantLabel: string;
  variantSku: string;
  cjVid: string | null;
  quantity: number;
  unitPriceUsd: number;
  warehouseAssigned: WarehouseCode;
}

export type PaymentMethod = 'usdt' | 'bank';

export interface PaymentProof {
  txidOrRef: string;
  networkOrBank: string;
  senderNameOrLast4: string;
  fileId: string | null;
  fileName: string | null;
  submittedAt: string;
}

export interface VerificationRecord {
  verifiedBy: string;
  verifiedAt: string;
  method: PaymentMethod;
  amountExpected: number;
  amountReceived: number;
  proofChecked: boolean;
  txidOrRef: string;
  overrideReason?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  paymentReferenceCode: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  holdExpiresAt: string;
  verifiedAt: string | null;
  email: string;
  phone: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotalUsd: number;
  shippingUsd: number;
  taxUsd: number;
  totalUsd: number;
  paymentMethod: PaymentMethod;
  usdtNetwork?: UsdtNetwork;
  proof: PaymentProof | null;
  verification: VerificationRecord | null;
  trackingNumber: string | null;
  cjOrderId: string | null;
  internalNotes: string;
  statusReason: string | null;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  photoFileId: string | null;
  orderNo?: string;
  email?: string;
  verifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface UgcSlot {
  slotIndex: number;
  creatorName: string;
  caption: string;
  videoUrl: string;
  posterUrl: string;
  permissionConfirmed: boolean;
  filled: boolean;
}

export interface AuditLogEntry {
  id: string;
  entityType: 'order' | 'variant' | 'settings' | 'review' | 'ugc';
  entityId: string;
  action: string;
  actor: string;
  actorRole: ActorRole;
  timestamp: string;
  before: unknown;
  after: unknown;
}

export interface StoredFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  createdAt: string;
}

export interface StockAlertRequest {
  id: string;
  variantId: string;
  email: string;
  createdAt: string;
}
