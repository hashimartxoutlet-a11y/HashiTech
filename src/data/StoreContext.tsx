import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_ADMIN_SETTINGS, STORE_CONFIG } from '../config/store.config';
import { useAdminAuth } from './AdminAuthContext';
import type { DataStore } from './DataStore';
import { firebaseDataStore } from './FirebaseDataStore';
import { isVariantAvailable } from '../lib/variantStock';
import type {
  AdminSettings,
  CartItem,
  ProductVariant,
  Review,
  UgcSlot,
} from '../types/store';

const CART_STORAGE_KEY = 'hashitech_cart_v1';

interface StoreContextValue {
  dataStore: DataStore;
  settings: AdminSettings;
  variants: ProductVariant[];
  approvedReviews: Review[];
  ugcSlots: UgcSlot[];
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (variantId: string, quantity?: number) => { ok: boolean; error?: string };
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CartItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return [];
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthorizedAdmin } = useAdminAuth();

  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [variants, setVariants] = useState<ProductVariant[]>(STORE_CONFIG.variants);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [ugcSlots, setUgcSlots] = useState<UgcSlot[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const persistCart = useCallback((next: CartItem[]) => {
    setCart(next);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const refreshStore = useCallback(async () => {
    try {
      setError(null);
      const [loadedSettings, loadedVariants, loadedReviews, loadedUgc] = await Promise.all([
        firebaseDataStore.getSettings(),
        firebaseDataStore.getVariants(),
        firebaseDataStore.listApprovedReviews(),
        firebaseDataStore.listUgcSlots(),
      ]);
      setSettings(loadedSettings);
      setVariants(loadedVariants);
      setApprovedReviews(loadedReviews);
      setUgcSlots(loadedUgc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load store data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    if (!isAuthorizedAdmin) return;
    let active = true;
    void (async () => {
      await firebaseDataStore.ensureSeeded();
      if (active) {
        await refreshStore();
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthorizedAdmin, refreshStore]);

  const addToCart = useCallback(
    (variantId: string, quantity = 1): { ok: boolean; error?: string } => {
      const variant = variants.find((v) => v.id === variantId);
      if (!variant) {
        return { ok: false, error: 'Selected variant does not exist.' };
      }
      if (!isVariantAvailable(variant, settings)) {
        return { ok: false, error: `${variant.label} is currently out of stock.` };
      }
      const safeQty = Math.max(1, Math.min(20, Math.floor(quantity)));
      const existing = cart.find((item) => item.variantId === variantId);
      const next = existing
        ? cart.map((item) =>
            item.variantId === variantId
              ? { ...item, quantity: Math.min(20, item.quantity + safeQty) }
              : item
          )
        : [...cart, { variantId, quantity: safeQty }];
      persistCart(next);
      return { ok: true };
    },
    [cart, persistCart, settings, variants]
  );

  const updateCartQuantity = useCallback(
    (variantId: string, quantity: number) => {
      if (quantity <= 0) {
        persistCart(cart.filter((item) => item.variantId !== variantId));
        return;
      }
      const safeQty = Math.max(1, Math.min(20, Math.floor(quantity)));
      persistCart(
        cart.map((item) =>
          item.variantId === variantId ? { ...item, quantity: safeQty } : item
        )
      );
    },
    [cart, persistCart]
  );

  const removeFromCart = useCallback(
    (variantId: string) => {
      persistCart(cart.filter((item) => item.variantId !== variantId));
    },
    [cart, persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        dataStore: firebaseDataStore,
        settings,
        variants,
        approvedReviews,
        ugcSlots,
        loading,
        error,
        refreshStore,
        cart,
        cartCount,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider.');
  }
  return ctx;
}
