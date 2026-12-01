import type {
  ActorRole,
  AdminSettings,
  AuditLogEntry,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentProof,
  ProductVariant,
  Review,
  ShippingAddress,
  StockAlertRequest,
  StoredFile,
  UgcSlot,
  UsdtNetwork,
  VerificationRecord,
} from '../types/store';

export interface CreateOrderInput {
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
}

export interface SubmitReviewInput {
  authorName: string;
  rating: number;
  title: string;
  body: string;
  photoFileId?: string | null;
  orderNo?: string;
  email?: string;
}

export interface TransitionOptions {
  actorName: string;
  actorRole: ActorRole;
  reason?: string;
  verification?: VerificationRecord;
  trackingNumber?: string;
  cjOrderId?: string;
}

export interface DataStore {
  readonly mode: 'firebase' | 'prototype';

  getVariants(): Promise<ProductVariant[]>;
  updateVariant(
    variantId: string,
    patch: Partial<ProductVariant>,
    actor: { name: string; role: ActorRole }
  ): Promise<ProductVariant>;

  getSettings(): Promise<AdminSettings>;
  updateSettings(
    patch: Partial<AdminSettings>,
    actor: { name: string; role: ActorRole }
  ): Promise<AdminSettings>;

  listOrders(): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  getOrderByNumber(orderNo: string): Promise<Order | null>;
  getOrderByNumberAndEmail(orderNo: string, email: string): Promise<Order | null>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  submitPaymentProof(orderId: string, proof: PaymentProof): Promise<Order>;
  transitionOrderStatus(
    orderId: string,
    toStatus: OrderStatus,
    options: TransitionOptions
  ): Promise<Order>;
  updateOrderNotes(
    orderId: string,
    notes: string,
    actor: { name: string; role: ActorRole }
  ): Promise<Order>;

  listApprovedReviews(): Promise<Review[]>;
  listAllReviews(): Promise<Review[]>;
  submitReview(input: SubmitReviewInput): Promise<Review>;
  moderateReview(
    id: string,
    status: 'approved' | 'rejected',
    actor: { name: string; role: ActorRole }
  ): Promise<Review>;

  listUgcSlots(): Promise<UgcSlot[]>;
  updateUgcSlot(
    slotIndex: number,
    data: Partial<UgcSlot>,
    actor: { name: string; role: ActorRole }
  ): Promise<UgcSlot>;

  listAuditLogs(entityId?: string): Promise<AuditLogEntry[]>;
  appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<AuditLogEntry>;

  uploadFile(file: {
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  }): Promise<StoredFile>;
  getFile(id: string): Promise<StoredFile | null>;

  subscribeBackInStock(variantId: string, email: string): Promise<StockAlertRequest>;
  listStockAlerts(): Promise<StockAlertRequest[]>;
}
