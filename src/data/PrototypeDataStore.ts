import { DEFAULT_ADMIN_SETTINGS, STORE_CONFIG } from '../config/store.config';
import {
  assertTransition,
  isOrderHoldExpired,
  validateVerificationRecord,
} from '../lib/orderStateMachine';
import type {
  ActorRole,
  AdminSettings,
  AuditLogEntry,
  Order,
  OrderStatus,
  PaymentProof,
  ProductVariant,
  Review,
  StockAlertRequest,
  StoredFile,
  UgcSlot,
} from '../types/store';
import type {
  CreateOrderInput,
  DataStore,
  SubmitReviewInput,
  TransitionOptions,
} from './DataStore';

const STORAGE_KEY = 'hashitech_prototype_store_v1';

interface PrototypeDatabase {
  variants: ProductVariant[];
  settings: AdminSettings;
  orders: Order[];
  reviews: Review[];
  ugc: UgcSlot[];
  auditLog: AuditLogEntry[];
  files: Record<string, StoredFile>;
  stockAlerts: StockAlertRequest[];
}

function createInitialUgcSlots(): UgcSlot[] {
  return Array.from({ length: 6 }, (_, idx) => ({
    slotIndex: idx,
    creatorName: '',
    caption: '',
    videoUrl: '',
    posterUrl: '',
    permissionConfirmed: false,
    filled: false,
  }));
}

function createInitialDb(): PrototypeDatabase {
  return {
    variants: structuredClone(STORE_CONFIG.variants),
    settings: structuredClone(DEFAULT_ADMIN_SETTINGS),
    orders: [],
    reviews: [],
    ugc: createInitialUgcSlots(),
    auditLog: [],
    files: {},
    stockAlerts: [],
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}_${Date.now().toString(36).toUpperCase()}_${rand}`;
}

function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `HT-${yy}${mm}${dd}-${suffix}`;
}

function generatePaymentRefCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'HTREF-';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class PrototypeDataStore implements DataStore {
  public readonly mode = 'prototype' as const;
  private memoryFallback: PrototypeDatabase | null = null;

  private load(): PrototypeDatabase {
    if (this.memoryFallback) {
      return this.memoryFallback;
    }
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PrototypeDatabase;
          if (parsed && Array.isArray(parsed.variants) && parsed.settings) {
            const orderMap = new Map(
              STORE_CONFIG.variants.map((v, idx) => [v.id, idx])
            );
            parsed.variants = parsed.variants
              .map((v) => {
                if (v.id === 'black-green' && v.label === 'Black Green') {
                  return { ...v, label: 'Dark Green' };
                }
                if (v.id === 'purple-red' && v.label === 'Purple Red') {
                  return { ...v, label: 'Purplish Red' };
                }
                return v;
              })
              .sort(
                (a, b) =>
                  (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99)
              );
            return parsed;
          }
        }
      } catch {
        // Fall back to in-memory store if localStorage is restricted
      }
    }
    const fresh = createInitialDb();
    this.save(fresh);
    return fresh;
  }

  private save(db: PrototypeDatabase): void {
    this.memoryFallback = db;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      } catch {
        // Keep in-memory copy when storage quota/access is blocked
      }
    }
  }

  /**
   * Sweep expired unpaid orders into EXPIRED_CANCELLED using the system actor.
   */
  private sweepExpiredOrders(db: PrototypeDatabase): boolean {
    const now = new Date();
    let changed = false;
    for (let i = 0; i < db.orders.length; i += 1) {
      const order = db.orders[i];
      if (isOrderHoldExpired(order, now)) {
        const nowIso = now.toISOString();
        const beforeStatus = order.status;
        db.orders[i] = {
          ...order,
          status: 'EXPIRED_CANCELLED',
          statusReason: 'Payment hold window expired without verification.',
          updatedAt: nowIso,
        };
        db.auditLog.unshift({
          id: generateId('AUD'),
          entityType: 'order',
          entityId: order.id,
          action: `status_${beforeStatus}_to_EXPIRED_CANCELLED`,
          actor: 'system_hold_expiry',
          actorRole: 'system',
          timestamp: nowIso,
          before: { status: beforeStatus },
          after: { status: 'EXPIRED_CANCELLED' },
        });
        changed = true;
      }
    }
    return changed;
  }

  async getVariants(): Promise<ProductVariant[]> {
    return structuredClone(this.load().variants);
  }

  async updateVariant(
    variantId: string,
    patch: Partial<ProductVariant>,
    actor: { name: string; role: ActorRole }
  ): Promise<ProductVariant> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update variants.');
    }
    const db = this.load();
    const index = db.variants.findIndex((v) => v.id === variantId);
    if (index === -1) {
      throw new Error(`Variant not found: ${variantId}`);
    }
    const before = structuredClone(db.variants[index]);
    const updated: ProductVariant = {
      ...before,
      ...patch,
      id: before.id,
      stock: patch.stock ? { ...before.stock, ...patch.stock } : before.stock,
    };
    db.variants[index] = updated;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'variant',
      entityId: variantId,
      action: 'variant_updated',
      actor: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      before,
      after: structuredClone(updated),
    });
    this.save(db);
    return structuredClone(updated);
  }

  async getSettings(): Promise<AdminSettings> {
    return structuredClone(this.load().settings);
  }

  async updateSettings(
    patch: Partial<AdminSettings>,
    actor: { name: string; role: ActorRole }
  ): Promise<AdminSettings> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update settings.');
    }
    const db = this.load();
    const before = structuredClone(db.settings);
    const updated: AdminSettings = {
      ...before,
      ...patch,
      store: patch.store ? { ...before.store, ...patch.store } : before.store,
      product: patch.product ? { ...before.product, ...patch.product } : before.product,
      economics: patch.economics ? { ...before.economics, ...patch.economics } : before.economics,
      fulfillment: patch.fulfillment
        ? { ...before.fulfillment, ...patch.fulfillment }
        : before.fulfillment,
      payments: patch.payments ? { ...before.payments, ...patch.payments } : before.payments,
      policies: patch.policies ? { ...before.policies, ...patch.policies } : before.policies,
    };
    db.settings = updated;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'settings',
      entityId: 'store_settings',
      action: 'settings_updated',
      actor: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      before,
      after: structuredClone(updated),
    });
    this.save(db);
    return structuredClone(updated);
  }

  async listOrders(): Promise<Order[]> {
    const db = this.load();
    if (this.sweepExpiredOrders(db)) {
      this.save(db);
    }
    return structuredClone(db.orders);
  }

  async getOrderById(id: string): Promise<Order | null> {
    const db = this.load();
    if (this.sweepExpiredOrders(db)) {
      this.save(db);
    }
    const order = db.orders.find((o) => o.id === id);
    return order ? structuredClone(order) : null;
  }

  async getOrderByNumber(orderNo: string): Promise<Order | null> {
    const db = this.load();
    if (this.sweepExpiredOrders(db)) {
      this.save(db);
    }
    const clean = orderNo.trim().toUpperCase();
    const order = db.orders.find((o) => o.orderNo.toUpperCase() === clean);
    return order ? structuredClone(order) : null;
  }

  async getOrderByNumberAndEmail(orderNo: string, email: string): Promise<Order | null> {
    const db = this.load();
    if (this.sweepExpiredOrders(db)) {
      this.save(db);
    }
    const cleanNo = orderNo.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    const order = db.orders.find(
      (o) => o.orderNo.toUpperCase() === cleanNo && o.email.trim().toLowerCase() === cleanEmail
    );
    return order ? structuredClone(order) : null;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const db = this.load();
    const now = new Date();
    const holdHours = db.settings.payments.paymentHoldHours || 48;
    const expiresAt = new Date(now.getTime() + holdHours * 60 * 60 * 1000);

    const order: Order = {
      id: generateId('ORD'),
      orderNo: generateOrderNumber(),
      paymentReferenceCode: generatePaymentRefCode(),
      status: 'PENDING_PAYMENT_VERIFICATION',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      holdExpiresAt: expiresAt.toISOString(),
      verifiedAt: null,
      email: input.email.trim(),
      phone: input.phone.trim(),
      shippingAddress: input.shippingAddress,
      items: input.items,
      subtotalUsd: input.subtotalUsd,
      shippingUsd: input.shippingUsd,
      taxUsd: input.taxUsd,
      totalUsd: input.totalUsd,
      paymentMethod: input.paymentMethod,
      usdtNetwork: input.usdtNetwork,
      proof: null,
      verification: null,
      trackingNumber: null,
      cjOrderId: null,
      internalNotes: '',
      statusReason: null,
    };

    db.orders.unshift(order);
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'order',
      entityId: order.id,
      action: 'order_created',
      actor: order.email,
      actorRole: 'customer',
      timestamp: now.toISOString(),
      before: null,
      after: { orderNo: order.orderNo, status: order.status, totalUsd: order.totalUsd },
    });
    this.save(db);
    return structuredClone(order);
  }

  async submitPaymentProof(orderId: string, proof: PaymentProof): Promise<Order> {
    const db = this.load();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      throw new Error(`Order not found: ${orderId}`);
    }
    const current = db.orders[idx];
    if (
      current.status !== 'PENDING_PAYMENT_VERIFICATION' &&
      current.status !== 'PAYMENT_NEEDS_INFO'
    ) {
      throw new Error(`Cannot submit payment proof while order status is ${current.status}.`);
    }

    const before = structuredClone(current);
    const nextStatus: OrderStatus =
      current.status === 'PAYMENT_NEEDS_INFO'
        ? 'PENDING_PAYMENT_VERIFICATION'
        : current.status;

    if (nextStatus !== current.status) {
      assertTransition(current.status, nextStatus, 'customer');
    }

    const updated: Order = {
      ...current,
      status: nextStatus,
      proof,
      updatedAt: new Date().toISOString(),
    };
    db.orders[idx] = updated;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'order',
      entityId: orderId,
      action: 'payment_proof_submitted',
      actor: current.email,
      actorRole: 'customer',
      timestamp: updated.updatedAt,
      before: { status: before.status, proof: before.proof },
      after: { status: updated.status, proof: updated.proof },
    });
    this.save(db);
    return structuredClone(updated);
  }

  async transitionOrderStatus(
    orderId: string,
    toStatus: OrderStatus,
    options: TransitionOptions
  ): Promise<Order> {
    const db = this.load();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      throw new Error(`Order not found: ${orderId}`);
    }
    const current = db.orders[idx];

    assertTransition(current.status, toStatus, options.actorRole);

    if (toStatus === 'VERIFIED_READY_FOR_FULFILLMENT') {
      if (options.actorRole !== 'admin') {
        throw new Error('Only an authenticated admin can verify payment.');
      }
      const tolerance = db.settings.payments.amountToleranceUsd ?? 0.5;
      validateVerificationRecord(options.verification, db.orders, orderId, tolerance);
    }

    if (toStatus === 'PAYMENT_REJECTED' && !options.reason?.trim()) {
      throw new Error('A rejection reason is required.');
    }

    const nowIso = new Date().toISOString();
    const before = structuredClone(current);
    const updated: Order = {
      ...current,
      status: toStatus,
      updatedAt: nowIso,
      verifiedAt:
        toStatus === 'VERIFIED_READY_FOR_FULFILLMENT' ? nowIso : current.verifiedAt,
      verification:
        toStatus === 'VERIFIED_READY_FOR_FULFILLMENT'
          ? options.verification ?? current.verification
          : current.verification,
      trackingNumber: options.trackingNumber ?? current.trackingNumber,
      cjOrderId: options.cjOrderId ?? current.cjOrderId,
      statusReason: options.reason ?? current.statusReason,
    };

    db.orders[idx] = updated;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'order',
      entityId: orderId,
      action: `status_${current.status}_to_${toStatus}`,
      actor: options.actorName,
      actorRole: options.actorRole,
      timestamp: nowIso,
      before: { status: before.status },
      after: { status: updated.status, reason: updated.statusReason },
    });
    this.save(db);
    return structuredClone(updated);
  }

  async updateOrderNotes(
    orderId: string,
    notes: string,
    actor: { name: string; role: ActorRole }
  ): Promise<Order> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update internal notes.');
    }
    const db = this.load();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error(`Order not found: ${orderId}`);
    const beforeNotes = db.orders[idx].internalNotes;
    db.orders[idx] = {
      ...db.orders[idx],
      internalNotes: notes,
      updatedAt: new Date().toISOString(),
    };
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'order',
      entityId: orderId,
      action: 'internal_notes_updated',
      actor: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      before: { internalNotes: beforeNotes },
      after: { internalNotes: notes },
    });
    this.save(db);
    return structuredClone(db.orders[idx]);
  }

  async listApprovedReviews(): Promise<Review[]> {
    return structuredClone(this.load().reviews.filter((r) => r.status === 'approved'));
  }

  async listAllReviews(): Promise<Review[]> {
    return structuredClone(this.load().reviews);
  }

  async submitReview(input: SubmitReviewInput): Promise<Review> {
    const db = this.load();
    let verifiedPurchase = false;
    if (input.orderNo && input.email) {
      const matched = db.orders.find(
        (o) =>
          o.orderNo.toUpperCase() === input.orderNo!.trim().toUpperCase() &&
          o.email.toLowerCase() === input.email!.trim().toLowerCase() &&
          o.status === 'DELIVERED'
      );
      verifiedPurchase = Boolean(matched);
    }

    const review: Review = {
      id: generateId('REV'),
      authorName: input.authorName.trim(),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      title: input.title.trim(),
      body: input.body.trim(),
      photoFileId: input.photoFileId ?? null,
      orderNo: input.orderNo?.trim(),
      email: input.email?.trim(),
      verifiedPurchase,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.reviews.unshift(review);
    this.save(db);
    return structuredClone(review);
  }

  async moderateReview(
    id: string,
    status: 'approved' | 'rejected',
    actor: { name: string; role: ActorRole }
  ): Promise<Review> {
    if (actor.role !== 'admin') throw new Error('Unauthorized');
    const db = this.load();
    const idx = db.reviews.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Review not found: ${id}`);
    const before = db.reviews[idx].status;
    db.reviews[idx].status = status;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'review',
      entityId: id,
      action: `review_${status}`,
      actor: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      before: { status: before },
      after: { status },
    });
    this.save(db);
    return structuredClone(db.reviews[idx]);
  }

  async listUgcSlots(): Promise<UgcSlot[]> {
    return structuredClone(this.load().ugc);
  }

  async updateUgcSlot(
    slotIndex: number,
    data: Partial<UgcSlot>,
    actor: { name: string; role: ActorRole }
  ): Promise<UgcSlot> {
    if (actor.role !== 'admin') throw new Error('Unauthorized');
    const db = this.load();
    const idx = db.ugc.findIndex((u) => u.slotIndex === slotIndex);
    if (idx === -1) throw new Error(`UGC slot not found: ${slotIndex}`);
    const before = structuredClone(db.ugc[idx]);
    const updated: UgcSlot = {
      ...before,
      ...data,
      slotIndex,
    };
    db.ugc[idx] = updated;
    db.auditLog.unshift({
      id: generateId('AUD'),
      entityType: 'ugc',
      entityId: String(slotIndex),
      action: 'ugc_slot_updated',
      actor: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      before,
      after: structuredClone(updated),
    });
    this.save(db);
    return structuredClone(updated);
  }

  async listAuditLogs(entityId?: string): Promise<AuditLogEntry[]> {
    const logs = this.load().auditLog;
    if (!entityId) return structuredClone(logs);
    return structuredClone(logs.filter((l) => l.entityId === entityId));
  }

  async appendAuditLog(
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
  ): Promise<AuditLogEntry> {
    const db = this.load();
    const full: AuditLogEntry = {
      ...entry,
      id: generateId('AUD'),
      timestamp: new Date().toISOString(),
    };
    db.auditLog.unshift(full);
    this.save(db);
    return structuredClone(full);
  }

  async uploadFile(file: {
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  }): Promise<StoredFile> {
    const db = this.load();
    const stored: StoredFile = {
      id: generateId('FILE'),
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      dataUrl: file.dataUrl,
      createdAt: new Date().toISOString(),
    };
    db.files[stored.id] = stored;
    this.save(db);
    return structuredClone(stored);
  }

  async getFile(id: string): Promise<StoredFile | null> {
    const file = this.load().files[id];
    return file ? structuredClone(file) : null;
  }

  async subscribeBackInStock(variantId: string, email: string): Promise<StockAlertRequest> {
    const db = this.load();
    const cleanEmail = email.trim().toLowerCase();
    const existing = db.stockAlerts.find(
      (a) => a.variantId === variantId && a.email === cleanEmail
    );
    if (existing) return structuredClone(existing);

    const record: StockAlertRequest = {
      id: generateId('ALT'),
      variantId,
      email: cleanEmail,
      createdAt: new Date().toISOString(),
    };
    db.stockAlerts.unshift(record);
    this.save(db);
    return structuredClone(record);
  }

  async listStockAlerts(): Promise<StockAlertRequest[]> {
    return structuredClone(this.load().stockAlerts);
  }
}

export const prototypeDataStore = new PrototypeDataStore();
