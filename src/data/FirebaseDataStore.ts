import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_ADMIN_SETTINGS, STORE_CONFIG } from '../config/store.config';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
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
  VerificationRecord,
} from '../types/store';
import type {
  CreateOrderInput,
  DataStore,
  SubmitReviewInput,
  TransitionOptions,
} from './DataStore';

const SETTINGS_DOC_ID = 'store_settings';
const MAX_FIRESTORE_DATA_URL_LENGTH = 900_000;

function generateId(prefix: string): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${prefix}_${Date.now().toString(36).toUpperCase()}_${hex}`;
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

async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function buildOrderLookupHash(orderNo: string, email: string): Promise<string> {
  return sha256Hex(`${orderNo.trim().toUpperCase()}:${email.trim().toLowerCase()}`);
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildSettingsPayload(settings: AdminSettings) {
  const clean = stripUndefined(settings);
  return {
    store: clean.store,
    product: clean.product,
    economics: clean.economics,
    fulfillment: clean.fulfillment,
    payments: clean.payments,
    policies: clean.policies,
    seedBannerDismissed: Boolean(clean.seedBannerDismissed),
    taxRates: clean.taxRates ?? [],
    gallerySlots: clean.gallerySlots ?? [],
    adSlotEnabled: Boolean(clean.adSlotEnabled),
    adsTxtContent: clean.adsTxtContent ?? '',
    governingLawState: clean.governingLawState ?? '[ADMIN: set governing US state]',
  };
}

function buildVariantPayload(variant: ProductVariant) {
  return {
    id: variant.id,
    label: variant.label,
    hex: variant.hex,
    variantSku: variant.variantSku,
    cjVid: variant.cjVid ?? null,
    stock: {
      US: variant.stock.US,
      CN: variant.stock.CN,
    },
    priceOverride: variant.priceOverride ?? null,
    costOverride: variant.costOverride ?? null,
    shippingOverride: variant.shippingOverride ?? null,
    note: variant.note ?? '',
  };
}

function createDefaultUgcSlots(): UgcSlot[] {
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

function sanitizeProof(proof: PaymentProof | null): PaymentProof | null {
  if (!proof) return null;
  return {
    txidOrRef: proof.txidOrRef,
    networkOrBank: proof.networkOrBank,
    senderNameOrLast4: proof.senderNameOrLast4,
    fileId: proof.fileId ?? null,
    fileName: proof.fileName ?? null,
    submittedAt: proof.submittedAt,
  };
}

function sanitizeVerification(
  verification: VerificationRecord | null
): Record<string, unknown> | null {
  if (!verification) return null;
  const record: Record<string, unknown> = {
    verifiedBy: verification.verifiedBy,
    verifiedAt: verification.verifiedAt,
    method: verification.method,
    amountExpected: verification.amountExpected,
    amountReceived: verification.amountReceived,
    proofChecked: verification.proofChecked,
    txidOrRef: verification.txidOrRef,
  };
  if (verification.overrideReason && verification.overrideReason.trim()) {
    record.overrideReason = verification.overrideReason.trim();
  }
  return record;
}

async function compressImageDataUrl(
  dataUrl: string,
  mimeType: string
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  if (
    typeof document === 'undefined' ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
  ) {
    return { dataUrl, mimeType, sizeBytes: dataUrl.length };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable for image compression.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.82;
      let out = canvas.toDataURL('image/jpeg', quality);
      while (out.length > MAX_FIRESTORE_DATA_URL_LENGTH && quality > 0.35) {
        quality -= 0.12;
        out = canvas.toDataURL('image/jpeg', quality);
      }
      resolve({
        dataUrl: out,
        mimeType: 'image/jpeg',
        sizeBytes: Math.round((out.length * 3) / 4),
      });
    };
    img.onerror = () => reject(new Error('Failed to decode image for upload.'));
    img.src = dataUrl;
  });
}

function docToOrder(raw: Record<string, unknown>): Order {
  return {
    id: String(raw.id),
    orderNo: String(raw.orderNo),
    paymentReferenceCode: String(raw.paymentReferenceCode),
    status: raw.status as OrderStatus,
    createdAt: String(raw.createdAt),
    updatedAt: String(raw.updatedAt),
    holdExpiresAt: String(raw.holdExpiresAt),
    verifiedAt: (raw.verifiedAt as string | null) ?? null,
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    shippingAddress: raw.shippingAddress as Order['shippingAddress'],
    items: (raw.items as Order['items']) ?? [],
    subtotalUsd: Number(raw.subtotalUsd ?? 0),
    shippingUsd: Number(raw.shippingUsd ?? 0),
    taxUsd: Number(raw.taxUsd ?? 0),
    totalUsd: Number(raw.totalUsd ?? 0),
    paymentMethod: raw.paymentMethod as Order['paymentMethod'],
    usdtNetwork: (raw.usdtNetwork as Order['usdtNetwork']) ?? undefined,
    proof: (raw.proof as PaymentProof | null) ?? null,
    verification: (raw.verification as VerificationRecord | null) ?? null,
    trackingNumber: (raw.trackingNumber as string | null) ?? null,
    cjOrderId: (raw.cjOrderId as string | null) ?? null,
    internalNotes: String(raw.internalNotes ?? ''),
    statusReason: (raw.statusReason as string | null) ?? null,
  };
}

export class FirebaseDataStore implements DataStore {
  public readonly mode = 'firebase' as const;

  private seedPromise: Promise<void> | null = null;
  private sessionMetaCache = new Map<
    string,
    { orderNo: string; lookupHash: string; status: OrderStatus }
  >();

  private requireAuth(): void {
    if (!auth.currentUser) {
      throw new Error('Authentication required for this action.');
    }
  }

  /**
   * Automatically seeds default settings, the 8 color variants, and 6 empty UGC slots
   * if Firestore collections are empty when an authorized admin signs in.
   */
  async ensureSeeded(): Promise<void> {
    if (!auth.currentUser) return;
    if (this.seedPromise) return this.seedPromise;

    this.seedPromise = (async () => {
      try {
        const settingsRef = doc(db, 'settings', SETTINGS_DOC_ID);
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          await setDoc(settingsRef, {
            ...buildSettingsPayload(DEFAULT_ADMIN_SETTINGS),
            updatedAt: new Date().toISOString(),
            serverUpdatedAt: serverTimestamp(),
          });
        }

        const variantsSnap = await getDocs(collection(db, 'variants'));
        if (variantsSnap.empty) {
          const batch = writeBatch(db);
          const nowIso = new Date().toISOString();
          for (const variant of STORE_CONFIG.variants) {
            const ref = doc(db, 'variants', variant.id);
            batch.set(ref, {
              ...buildVariantPayload(variant),
              updatedAt: nowIso,
              serverUpdatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }

        const ugcSnap = await getDocs(collection(db, 'ugc'));
        if (ugcSnap.empty) {
          const batch = writeBatch(db);
          for (const slot of createDefaultUgcSlots()) {
            const ref = doc(db, 'ugc', `slot_${slot.slotIndex}`);
            batch.set(ref, {
              ...slot,
              serverUpdatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
      } catch (err) {
        console.warn('Initial Firestore seed skipped or failed:', err);
      } finally {
        this.seedPromise = null;
      }
    })();

    return this.seedPromise;
  }

  async getVariants(): Promise<ProductVariant[]> {
    const path = 'variants';
    try {
      const snap = await getDocs(collection(db, path));
      if (snap.empty) {
        return structuredClone(STORE_CONFIG.variants);
      }
      const orderMap = new Map(STORE_CONFIG.variants.map((v, idx) => [v.id, idx]));
      const loaded: ProductVariant[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          label: String(data.label ?? ''),
          hex: String(data.hex ?? '#111111'),
          variantSku: String(data.variantSku ?? ''),
          cjVid: (data.cjVid as string | null) ?? null,
          stock: (data.stock as ProductVariant['stock']) ?? {
            US: 'not_stocked',
            CN: 'in_stock',
          },
          priceOverride:
            typeof data.priceOverride === 'number' ? data.priceOverride : null,
          costOverride:
            typeof data.costOverride === 'number' ? data.costOverride : null,
          shippingOverride:
            typeof data.shippingOverride === 'number' ? data.shippingOverride : null,
          note: String(data.note ?? ''),
        };
      });
      return loaded.sort(
        (a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async updateVariant(
    variantId: string,
    patch: Partial<ProductVariant>,
    actor: { name: string; role: ActorRole }
  ): Promise<ProductVariant> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update variants.');
    }
    this.requireAuth();

    const path = `variants/${variantId}`;
    try {
      const variants = await this.getVariants();
      const before = variants.find((v) => v.id === variantId);
      if (!before) {
        throw new Error(`Variant not found: ${variantId}`);
      }

      const updated: ProductVariant = {
        ...before,
        ...patch,
        id: before.id,
        stock: patch.stock ? { ...before.stock, ...patch.stock } : before.stock,
      };

      const nowIso = new Date().toISOString();
      const batch = writeBatch(db);
      batch.set(doc(db, 'variants', variantId), {
        ...buildVariantPayload(updated),
        updatedAt: nowIso,
        serverUpdatedAt: serverTimestamp(),
      });

      const audId = generateId('AUD');
      batch.set(doc(db, 'audit_logs', audId), {
        id: audId,
        entityType: 'variant',
        entityId: variantId,
        action: 'variant_updated',
        actor: actor.name,
        actorRole: actor.role,
        timestamp: nowIso,
        before: stripUndefined(before),
        after: stripUndefined(updated),
        serverCreatedAt: serverTimestamp(),
      });

      await batch.commit();
      return structuredClone(updated);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Variant not found:')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async getSettings(): Promise<AdminSettings> {
    const path = `settings/${SETTINGS_DOC_ID}`;
    try {
      const snap = await getDoc(doc(db, 'settings', SETTINGS_DOC_ID));
      if (!snap.exists()) {
        return structuredClone(DEFAULT_ADMIN_SETTINGS);
      }
      const data = snap.data() as Partial<AdminSettings>;
      return {
        ...structuredClone(DEFAULT_ADMIN_SETTINGS),
        ...data,
        store: { ...DEFAULT_ADMIN_SETTINGS.store, ...(data.store ?? {}) },
        product: {
          ...DEFAULT_ADMIN_SETTINGS.product,
          ...(data.product ?? {}),
          specs: {
            ...DEFAULT_ADMIN_SETTINGS.product.specs,
            ...(data.product?.specs ?? {}),
          },
        },
        economics: {
          ...DEFAULT_ADMIN_SETTINGS.economics,
          ...(data.economics ?? {}),
          reference: {
            ...DEFAULT_ADMIN_SETTINGS.economics.reference,
            ...(data.economics?.reference ?? {}),
          },
          stress: {
            ...DEFAULT_ADMIN_SETTINGS.economics.stress,
            ...(data.economics?.stress ?? {}),
          },
          buffers: {
            ...DEFAULT_ADMIN_SETTINGS.economics.buffers,
            ...(data.economics?.buffers ?? {}),
          },
        },
        fulfillment: {
          ...DEFAULT_ADMIN_SETTINGS.fulfillment,
          ...(data.fulfillment ?? {}),
        },
        payments: {
          ...DEFAULT_ADMIN_SETTINGS.payments,
          ...(data.payments ?? {}),
          usdt: {
            ...DEFAULT_ADMIN_SETTINGS.payments.usdt,
            ...(data.payments?.usdt ?? {}),
          },
          bank: {
            ...DEFAULT_ADMIN_SETTINGS.payments.bank,
            ...(data.payments?.bank ?? {}),
            details: {
              ...DEFAULT_ADMIN_SETTINGS.payments.bank.details,
              ...(data.payments?.bank?.details ?? {}),
            },
          },
        },
        policies: {
          ...DEFAULT_ADMIN_SETTINGS.policies,
          ...(data.policies ?? {}),
        },
        taxRates: Array.isArray(data.taxRates)
          ? data.taxRates
          : DEFAULT_ADMIN_SETTINGS.taxRates,
        gallerySlots: Array.isArray(data.gallerySlots)
          ? data.gallerySlots
          : DEFAULT_ADMIN_SETTINGS.gallerySlots,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async updateSettings(
    patch: Partial<AdminSettings>,
    actor: { name: string; role: ActorRole }
  ): Promise<AdminSettings> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update settings.');
    }
    this.requireAuth();

    const path = `settings/${SETTINGS_DOC_ID}`;
    try {
      const before = await this.getSettings();
      const updated: AdminSettings = {
        ...before,
        ...patch,
        store: patch.store ? { ...before.store, ...patch.store } : before.store,
        product: patch.product ? { ...before.product, ...patch.product } : before.product,
        economics: patch.economics
          ? { ...before.economics, ...patch.economics }
          : before.economics,
        fulfillment: patch.fulfillment
          ? { ...before.fulfillment, ...patch.fulfillment }
          : before.fulfillment,
        payments: patch.payments
          ? { ...before.payments, ...patch.payments }
          : before.payments,
        policies: patch.policies
          ? { ...before.policies, ...patch.policies }
          : before.policies,
      };

      const nowIso = new Date().toISOString();
      const payload = buildSettingsPayload(updated);
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', SETTINGS_DOC_ID), {
        ...payload,
        updatedAt: nowIso,
        serverUpdatedAt: serverTimestamp(),
      });

      const audId = generateId('AUD');
      batch.set(doc(db, 'audit_logs', audId), {
        id: audId,
        entityType: 'settings',
        entityId: SETTINGS_DOC_ID,
        action: 'settings_updated',
        actor: actor.name,
        actorRole: actor.role,
        timestamp: nowIso,
        before: buildSettingsPayload(before),
        after: payload,
        serverCreatedAt: serverTimestamp(),
      });

      await batch.commit();
      return structuredClone(updated);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  private async sweepExpiredOrders(orders: Order[]): Promise<Order[]> {
    const now = new Date();
    const nowIso = now.toISOString();
    const expiredOrders = orders.filter((o) => isOrderHoldExpired(o, now));
    if (expiredOrders.length === 0) return orders;

    const batch = writeBatch(db);
    const updatedMap = new Map<string, Order>();

    for (const order of expiredOrders) {
      const beforeStatus = order.status;
      const expired: Order = {
        ...order,
        status: 'EXPIRED_CANCELLED',
        statusReason: 'Payment hold window expired without verification.',
        updatedAt: nowIso,
      };
      updatedMap.set(order.id, expired);

      const lookupHash = await buildOrderLookupHash(order.orderNo, order.email);
      batch.update(doc(db, 'orders', order.id), {
        status: 'EXPIRED_CANCELLED',
        statusReason: expired.statusReason,
        updatedAt: nowIso,
        serverUpdatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'payment_sessions', order.orderNo), {
        status: 'EXPIRED_CANCELLED',
        statusReason: expired.statusReason,
        updatedAt: nowIso,
        serverUpdatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'order_status_lookups', lookupHash), {
        status: 'EXPIRED_CANCELLED',
        statusReason: expired.statusReason,
        updatedAt: nowIso,
        serverUpdatedAt: serverTimestamp(),
      });

      const audId = generateId('AUD');
      batch.set(doc(db, 'audit_logs', audId), {
        id: audId,
        entityType: 'order',
        entityId: order.id,
        action: `status_${beforeStatus}_to_EXPIRED_CANCELLED`,
        actor: 'system_hold_expiry',
        actorRole: 'system',
        timestamp: nowIso,
        before: { status: beforeStatus },
        after: { status: 'EXPIRED_CANCELLED' },
        serverCreatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      console.warn('Failed to persist expired order sweep:', err);
    }

    return orders.map((o) => updatedMap.get(o.id) ?? o);
  }

  async listOrders(): Promise<Order[]> {
    this.requireAuth();
    const path = 'orders';
    try {
      const snap = await getDocs(collection(db, path));
      const orders = snap.docs
        .map((d) => docToOrder(d.data() as Record<string, unknown>))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      return await this.sweepExpiredOrders(orders);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getOrderById(id: string): Promise<Order | null> {
    this.requireAuth();
    const path = `orders/${id}`;
    try {
      const snap = await getDoc(doc(db, 'orders', id));
      if (!snap.exists()) return null;
      const order = docToOrder(snap.data() as Record<string, unknown>);
      const [swept] = await this.sweepExpiredOrders([order]);
      return swept;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async getOrderByNumber(orderNo: string): Promise<Order | null> {
    const clean = orderNo.trim().toUpperCase();
    if (!/^HT-[0-9]{6}-[A-Z0-9]{4}$/.test(clean)) {
      return null;
    }
    const path = `payment_sessions/${clean}`;
    try {
      const snap = await getDoc(doc(db, 'payment_sessions', clean));
      if (!snap.exists()) return null;
      const data = snap.data() as Record<string, unknown>;
      const orderId = String(data.orderId);
      const status = data.status as OrderStatus;
      const lookupHash = String(data.lookupHash ?? '');

      this.sessionMetaCache.set(orderId, {
        orderNo: clean,
        lookupHash,
        status,
      });

      const projected: Order = {
        id: orderId,
        orderNo: clean,
        paymentReferenceCode: String(data.paymentReferenceCode),
        status,
        createdAt: String(data.createdAt),
        updatedAt: String(data.updatedAt),
        holdExpiresAt: String(data.holdExpiresAt),
        verifiedAt: null,
        email: '',
        phone: '',
        shippingAddress: {
          fullName: '',
          address1: '',
          address2: '',
          city: '',
          state: '',
          zip: '',
          countryCode: 'US',
        },
        items: [],
        subtotalUsd: Number(data.totalUsd ?? 0),
        shippingUsd: 0,
        taxUsd: 0,
        totalUsd: Number(data.totalUsd ?? 0),
        paymentMethod: data.paymentMethod as Order['paymentMethod'],
        usdtNetwork: (data.usdtNetwork as Order['usdtNetwork']) ?? undefined,
        proof: (data.proof as PaymentProof | null) ?? null,
        verification: null,
        trackingNumber: null,
        cjOrderId: null,
        internalNotes: '',
        statusReason: (data.statusReason as string | null) ?? null,
      };

      if (isOrderHoldExpired(projected)) {
        projected.status = 'EXPIRED_CANCELLED';
        projected.statusReason = 'Payment hold window expired without verification.';
      }
      return projected;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async getOrderByNumberAndEmail(
    orderNo: string,
    email: string
  ): Promise<Order | null> {
    const cleanNo = orderNo.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanNo || !cleanEmail) return null;

    const lookupHash = await buildOrderLookupHash(cleanNo, cleanEmail);
    const path = `order_status_lookups/${lookupHash}`;
    try {
      const snap = await getDoc(doc(db, 'order_status_lookups', lookupHash));
      if (!snap.exists()) return null;
      const data = snap.data() as Record<string, unknown>;
      const projected: Order = {
        id: String(data.orderId),
        orderNo: String(data.orderNo),
        paymentReferenceCode: String(data.paymentReferenceCode),
        status: data.status as OrderStatus,
        createdAt: String(data.createdAt),
        updatedAt: String(data.updatedAt),
        holdExpiresAt: String(data.holdExpiresAt),
        verifiedAt: (data.verifiedAt as string | null) ?? null,
        email: cleanEmail,
        phone: '',
        shippingAddress: {
          fullName: '',
          address1: '',
          address2: '',
          city: String(data.shippingCity ?? ''),
          state: String(data.shippingState ?? ''),
          zip: String(data.shippingZip ?? ''),
          countryCode: 'US',
        },
        items: (data.items as Order['items']) ?? [],
        subtotalUsd: Number(data.subtotalUsd ?? 0),
        shippingUsd: Number(data.shippingUsd ?? 0),
        taxUsd: Number(data.taxUsd ?? 0),
        totalUsd: Number(data.totalUsd ?? 0),
        paymentMethod: data.paymentMethod as Order['paymentMethod'],
        usdtNetwork: (data.usdtNetwork as Order['usdtNetwork']) ?? undefined,
        proof: (data.proof as PaymentProof | null) ?? null,
        verification: null,
        trackingNumber: (data.trackingNumber as string | null) ?? null,
        cjOrderId: null,
        internalNotes: '',
        statusReason: (data.statusReason as string | null) ?? null,
      };

      if (isOrderHoldExpired(projected)) {
        projected.status = 'EXPIRED_CANCELLED';
        projected.statusReason = 'Payment hold window expired without verification.';
      }
      return projected;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const settings = await this.getSettings();
    const now = new Date();
    const nowIso = now.toISOString();
    const holdHours = settings.payments.paymentHoldHours || 48;
    const expiresAt = new Date(now.getTime() + holdHours * 60 * 60 * 1000).toISOString();

    const id = generateId('ORD');
    const orderNo = generateOrderNumber();
    const paymentReferenceCode = generatePaymentRefCode();
    const cleanEmail = input.email.trim();
    const lookupHash = await buildOrderLookupHash(orderNo, cleanEmail);

    const order: Order = {
      id,
      orderNo,
      paymentReferenceCode,
      status: 'PENDING_PAYMENT_VERIFICATION',
      createdAt: nowIso,
      updatedAt: nowIso,
      holdExpiresAt: expiresAt,
      verifiedAt: null,
      email: cleanEmail,
      phone: input.phone.trim(),
      shippingAddress: {
        fullName: input.shippingAddress.fullName.trim(),
        address1: input.shippingAddress.address1.trim(),
        address2: input.shippingAddress.address2.trim(),
        city: input.shippingAddress.city.trim(),
        state: input.shippingAddress.state.trim().toUpperCase(),
        zip: input.shippingAddress.zip.trim(),
        countryCode: 'US',
      },
      items: stripUndefined(input.items),
      subtotalUsd: Number(input.subtotalUsd),
      shippingUsd: Number(input.shippingUsd),
      taxUsd: Number(input.taxUsd),
      totalUsd: Number(input.totalUsd),
      paymentMethod: input.paymentMethod,
      usdtNetwork:
        input.paymentMethod === 'usdt' ? input.usdtNetwork ?? 'TRC20' : undefined,
      proof: null,
      verification: null,
      trackingNumber: null,
      cjOrderId: null,
      internalNotes: '',
      statusReason: null,
    };

    const batch = writeBatch(db);
    const orderDocData: Record<string, unknown> = {
      ...order,
      lookupHash,
      usdtNetwork: order.usdtNetwork ?? null,
      serverUpdatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'orders', id), orderDocData);

    batch.set(doc(db, 'payment_sessions', orderNo), {
      orderId: id,
      orderNo,
      lookupHash,
      paymentReferenceCode,
      status: order.status,
      createdAt: nowIso,
      updatedAt: nowIso,
      holdExpiresAt: expiresAt,
      totalUsd: order.totalUsd,
      paymentMethod: order.paymentMethod,
      usdtNetwork: order.usdtNetwork ?? null,
      proof: null,
      statusReason: null,
      serverUpdatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'order_status_lookups', lookupHash), {
      orderId: id,
      orderNo,
      paymentReferenceCode,
      status: order.status,
      createdAt: nowIso,
      updatedAt: nowIso,
      holdExpiresAt: expiresAt,
      verifiedAt: null,
      items: order.items,
      subtotalUsd: order.subtotalUsd,
      shippingUsd: order.shippingUsd,
      taxUsd: order.taxUsd,
      totalUsd: order.totalUsd,
      paymentMethod: order.paymentMethod,
      usdtNetwork: order.usdtNetwork ?? null,
      proof: null,
      trackingNumber: null,
      statusReason: null,
      shippingCity: order.shippingAddress.city,
      shippingState: order.shippingAddress.state,
      shippingZip: order.shippingAddress.zip,
      shippingCountryCode: order.shippingAddress.countryCode,
      serverUpdatedAt: serverTimestamp(),
    });

    const audId = generateId('AUD');
    batch.set(doc(db, 'audit_logs', audId), {
      id: audId,
      entityType: 'order',
      entityId: id,
      action: 'order_created',
      actor: order.email,
      actorRole: 'customer',
      timestamp: nowIso,
      before: null,
      after: {
        orderNo: order.orderNo,
        status: order.status,
        totalUsd: order.totalUsd,
      },
      serverCreatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.sessionMetaCache.set(id, {
        orderNo,
        lookupHash,
        status: order.status,
      });
      return structuredClone(order);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
    }
  }

  async submitPaymentProof(orderId: string, proof: PaymentProof): Promise<Order> {
    const cleanProof = sanitizeProof(proof)!;
    let meta = this.sessionMetaCache.get(orderId);
    let currentOrder: Order | null = null;

    if (auth.currentUser) {
      try {
        currentOrder = await this.getOrderById(orderId);
        if (currentOrder) {
          meta = {
            orderNo: currentOrder.orderNo,
            lookupHash: await buildOrderLookupHash(
              currentOrder.orderNo,
              currentOrder.email
            ),
            status: currentOrder.status,
          };
        }
      } catch {
        // Non-admin authenticated user falls back to cached payment session metadata
      }
    }

    if (!meta) {
      throw new Error(`Order session not found for ${orderId}. Refresh the payment page.`);
    }

    const sessionSnap = await getDoc(doc(db, 'payment_sessions', meta.orderNo));
    if (!sessionSnap.exists()) {
      throw new Error(`Order not found: ${orderId}`);
    }
    const sessionData = sessionSnap.data() as Record<string, unknown>;
    const currentStatus = sessionData.status as OrderStatus;
    const beforeProof = (sessionData.proof as PaymentProof | null) ?? null;

    if (
      currentStatus !== 'PENDING_PAYMENT_VERIFICATION' &&
      currentStatus !== 'PAYMENT_NEEDS_INFO'
    ) {
      throw new Error(
        `Cannot submit payment proof while order status is ${currentStatus}.`
      );
    }

    const nextStatus: OrderStatus =
      currentStatus === 'PAYMENT_NEEDS_INFO'
        ? 'PENDING_PAYMENT_VERIFICATION'
        : currentStatus;

    if (nextStatus !== currentStatus) {
      assertTransition(currentStatus, nextStatus, 'customer');
    }

    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    const patch = {
      status: nextStatus,
      proof: cleanProof,
      updatedAt: nowIso,
      serverUpdatedAt: serverTimestamp(),
    };

    batch.update(doc(db, 'orders', orderId), patch);
    batch.update(doc(db, 'payment_sessions', meta.orderNo), patch);
    batch.update(doc(db, 'order_status_lookups', meta.lookupHash), patch);

    const audId = generateId('AUD');
    batch.set(doc(db, 'audit_logs', audId), {
      id: audId,
      entityType: 'order',
      entityId: orderId,
      action: 'payment_proof_submitted',
      actor: currentOrder?.email ?? meta.orderNo,
      actorRole: 'customer',
      timestamp: nowIso,
      before: { status: currentStatus, proof: beforeProof },
      after: { status: nextStatus, proof: cleanProof },
      serverCreatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.sessionMetaCache.set(orderId, {
        ...meta,
        status: nextStatus,
      });
      const refreshed = await this.getOrderByNumber(meta.orderNo);
      if (refreshed) return refreshed;
      throw new Error('Updated payment session missing.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  }

  async transitionOrderStatus(
    orderId: string,
    toStatus: OrderStatus,
    options: TransitionOptions
  ): Promise<Order> {
    this.requireAuth();
    const path = `orders/${orderId}`;

    const [current, allOrders, settings] = await Promise.all([
      this.getOrderById(orderId),
      this.listOrders(),
      this.getSettings(),
    ]);

    if (!current) {
      throw new Error(`Order not found: ${orderId}`);
    }

    assertTransition(current.status, toStatus, options.actorRole);

    if (toStatus === 'VERIFIED_READY_FOR_FULFILLMENT') {
      if (options.actorRole !== 'admin') {
        throw new Error('Only an authenticated admin can verify payment.');
      }
      const tolerance = settings.payments.amountToleranceUsd ?? 0.5;
      validateVerificationRecord(options.verification, allOrders, orderId, tolerance);
    }

    if (toStatus === 'PAYMENT_REJECTED' && !options.reason?.trim()) {
      throw new Error('A rejection reason is required.');
    }

    const nowIso = new Date().toISOString();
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

    const lookupHash = await buildOrderLookupHash(current.orderNo, current.email);
    const batch = writeBatch(db);

    batch.update(doc(db, 'orders', orderId), {
      status: updated.status,
      updatedAt: nowIso,
      verifiedAt: updated.verifiedAt ?? null,
      verification: sanitizeVerification(updated.verification),
      trackingNumber: updated.trackingNumber ?? null,
      cjOrderId: updated.cjOrderId ?? null,
      statusReason: updated.statusReason ?? null,
      serverUpdatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'payment_sessions', current.orderNo), {
      status: updated.status,
      updatedAt: nowIso,
      statusReason: updated.statusReason ?? null,
      serverUpdatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'order_status_lookups', lookupHash), {
      status: updated.status,
      updatedAt: nowIso,
      verifiedAt: updated.verifiedAt ?? null,
      trackingNumber: updated.trackingNumber ?? null,
      statusReason: updated.statusReason ?? null,
      serverUpdatedAt: serverTimestamp(),
    });

    const audId = generateId('AUD');
    batch.set(doc(db, 'audit_logs', audId), {
      id: audId,
      entityType: 'order',
      entityId: orderId,
      action: `status_${current.status}_to_${toStatus}`,
      actor: options.actorName,
      actorRole: options.actorRole,
      timestamp: nowIso,
      before: { status: current.status },
      after: { status: updated.status, reason: updated.statusReason ?? null },
      serverCreatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return structuredClone(updated);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async updateOrderNotes(
    orderId: string,
    notes: string,
    actor: { name: string; role: ActorRole }
  ): Promise<Order> {
    if (actor.role !== 'admin') {
      throw new Error('Unauthorized: only admin can update internal notes.');
    }
    this.requireAuth();

    const current = await this.getOrderById(orderId);
    if (!current) {
      throw new Error(`Order not found: ${orderId}`);
    }

    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderId), {
      internalNotes: notes,
      updatedAt: nowIso,
      serverUpdatedAt: serverTimestamp(),
    });

    const audId = generateId('AUD');
    batch.set(doc(db, 'audit_logs', audId), {
      id: audId,
      entityType: 'order',
      entityId: orderId,
      action: 'internal_notes_updated',
      actor: actor.name,
      actorRole: actor.role,
      timestamp: nowIso,
      before: { internalNotes: current.internalNotes },
      after: { internalNotes: notes },
      serverCreatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return { ...current, internalNotes: notes, updatedAt: nowIso };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  }

  async listApprovedReviews(): Promise<Review[]> {
    const path = 'reviews';
    try {
      const q = query(collection(db, path), where('status', '==', 'approved'));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => d.data() as Review)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async listAllReviews(): Promise<Review[]> {
    this.requireAuth();
    const path = 'reviews';
    try {
      const snap = await getDocs(collection(db, path));
      return snap.docs
        .map((d) => d.data() as Review)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async submitReview(input: SubmitReviewInput): Promise<Review> {
    let verifiedPurchase = false;
    if (input.orderNo && input.email) {
      const matched = await this.getOrderByNumberAndEmail(input.orderNo, input.email);
      verifiedPurchase = matched?.status === 'DELIVERED';
    }

    const id = generateId('REV');
    const nowIso = new Date().toISOString();
    const review: Review = {
      id,
      authorName: input.authorName.trim(),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      title: input.title.trim(),
      body: input.body.trim(),
      photoFileId: input.photoFileId ?? null,
      orderNo: input.orderNo?.trim() || undefined,
      verifiedPurchase,
      status: 'pending',
      createdAt: nowIso,
    };

    try {
      await setDoc(doc(db, 'reviews', id), {
        id: review.id,
        authorName: review.authorName,
        rating: review.rating,
        title: review.title,
        body: review.body,
        photoFileId: review.photoFileId,
        orderNo: review.orderNo ?? null,
        verifiedPurchase: review.verifiedPurchase,
        status: review.status,
        createdAt: review.createdAt,
        serverUpdatedAt: serverTimestamp(),
      });
      return review;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
    }
  }

  async moderateReview(
    id: string,
    status: 'approved' | 'rejected',
    actor: { name: string; role: ActorRole }
  ): Promise<Review> {
    if (actor.role !== 'admin') throw new Error('Unauthorized');
    this.requireAuth();

    const path = `reviews/${id}`;
    try {
      const snap = await getDoc(doc(db, 'reviews', id));
      if (!snap.exists()) {
        throw new Error(`Review not found: ${id}`);
      }
      const before = snap.data() as Review;
      const nowIso = new Date().toISOString();
      const batch = writeBatch(db);
      batch.update(doc(db, 'reviews', id), {
        status,
        serverUpdatedAt: serverTimestamp(),
      });

      const audId = generateId('AUD');
      batch.set(doc(db, 'audit_logs', audId), {
        id: audId,
        entityType: 'review',
        entityId: id,
        action: `review_${status}`,
        actor: actor.name,
        actorRole: actor.role,
        timestamp: nowIso,
        before: { status: before.status },
        after: { status },
        serverCreatedAt: serverTimestamp(),
      });

      await batch.commit();
      return { ...before, status };
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Review not found:')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async listUgcSlots(): Promise<UgcSlot[]> {
    const path = 'ugc';
    try {
      const snap = await getDocs(collection(db, path));
      if (snap.empty) {
        return createDefaultUgcSlots();
      }
      const byIndex = new Map<number, UgcSlot>();
      for (const slot of createDefaultUgcSlots()) {
        byIndex.set(slot.slotIndex, slot);
      }
      for (const d of snap.docs) {
        const data = d.data() as UgcSlot;
        if (typeof data.slotIndex === 'number') {
          byIndex.set(data.slotIndex, {
            slotIndex: data.slotIndex,
            creatorName: data.creatorName ?? '',
            caption: data.caption ?? '',
            videoUrl: data.videoUrl ?? '',
            posterUrl: data.posterUrl ?? '',
            permissionConfirmed: Boolean(data.permissionConfirmed),
            filled: Boolean(data.filled),
          });
        }
      }
      return Array.from(byIndex.values()).sort((a, b) => a.slotIndex - b.slotIndex);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async updateUgcSlot(
    slotIndex: number,
    data: Partial<UgcSlot>,
    actor: { name: string; role: ActorRole }
  ): Promise<UgcSlot> {
    if (actor.role !== 'admin') throw new Error('Unauthorized');
    this.requireAuth();

    const slotId = `slot_${slotIndex}`;
    const path = `ugc/${slotId}`;
    try {
      const currentSlots = await this.listUgcSlots();
      const before =
        currentSlots.find((u) => u.slotIndex === slotIndex) ?? {
          slotIndex,
          creatorName: '',
          caption: '',
          videoUrl: '',
          posterUrl: '',
          permissionConfirmed: false,
          filled: false,
        };
      const updated: UgcSlot = {
        ...before,
        ...data,
        slotIndex,
      };
      const nowIso = new Date().toISOString();
      const batch = writeBatch(db);
      batch.set(doc(db, 'ugc', slotId), {
        slotIndex: updated.slotIndex,
        creatorName: updated.creatorName,
        caption: updated.caption,
        videoUrl: updated.videoUrl,
        posterUrl: updated.posterUrl,
        permissionConfirmed: Boolean(updated.permissionConfirmed),
        filled: Boolean(updated.filled),
        serverUpdatedAt: serverTimestamp(),
      });

      const audId = generateId('AUD');
      batch.set(doc(db, 'audit_logs', audId), {
        id: audId,
        entityType: 'ugc',
        entityId: String(slotIndex),
        action: 'ugc_slot_updated',
        actor: actor.name,
        actorRole: actor.role,
        timestamp: nowIso,
        before: stripUndefined(before),
        after: stripUndefined(updated),
        serverCreatedAt: serverTimestamp(),
      });

      await batch.commit();
      return updated;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async listAuditLogs(entityId?: string): Promise<AuditLogEntry[]> {
    this.requireAuth();
    const path = 'audit_logs';
    try {
      const q = entityId
        ? query(collection(db, path), where('entityId', '==', entityId))
        : collection(db, path);
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => d.data() as AuditLogEntry)
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async appendAuditLog(
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
  ): Promise<AuditLogEntry> {
    const id = generateId('AUD');
    const nowIso = new Date().toISOString();
    const full: AuditLogEntry = {
      ...entry,
      id,
      timestamp: nowIso,
    };
    try {
      await setDoc(doc(db, 'audit_logs', id), {
        ...full,
        before: stripUndefined(full.before ?? null),
        after: stripUndefined(full.after ?? null),
        serverCreatedAt: serverTimestamp(),
      });
      return full;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
    }
  }

  async uploadFile(file: {
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  }): Promise<StoredFile> {
    let dataUrl = file.dataUrl;
    let mimeType = file.mimeType;
    let sizeBytes = file.sizeBytes;

    if (
      dataUrl.length > 700_000 &&
      ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
    ) {
      const compressed = await compressImageDataUrl(dataUrl, mimeType);
      dataUrl = compressed.dataUrl;
      mimeType = compressed.mimeType;
      sizeBytes = compressed.sizeBytes;
    }

    if (dataUrl.length > MAX_FIRESTORE_DATA_URL_LENGTH) {
      throw new Error(
        'Uploaded file exceeds the 700 KB cloud document limit. Please upload a smaller file or compressed image.'
      );
    }

    const id = generateId('FILE');
    const stored: StoredFile = {
      id,
      name: file.name.slice(0, 200),
      mimeType,
      sizeBytes: Math.max(1, Math.round(sizeBytes)),
      dataUrl,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'files', id), stored);
      return stored;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `files/${id}`);
    }
  }

  async getFile(id: string): Promise<StoredFile | null> {
    const path = `files/${id}`;
    try {
      const snap = await getDoc(doc(db, 'files', id));
      if (!snap.exists()) return null;
      return snap.data() as StoredFile;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async subscribeBackInStock(
    variantId: string,
    email: string
  ): Promise<StockAlertRequest> {
    const cleanEmail = email.trim().toLowerCase();
    const id = generateId('ALT');
    const record: StockAlertRequest = {
      id,
      variantId,
      email: cleanEmail,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'stock_alerts', id), record);
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `stock_alerts/${id}`);
    }
  }

  async listStockAlerts(): Promise<StockAlertRequest[]> {
    this.requireAuth();
    const path = 'stock_alerts';
    try {
      const snap = await getDocs(collection(db, path));
      return snap.docs
        .map((d) => d.data() as StockAlertRequest)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }
}

export const firebaseDataStore = new FirebaseDataStore();
