import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../config/store.config';
import { useStore } from '../data/StoreContext';
import { getVariantPrice, isVariantAvailable, resolveVariantRouting } from '../lib/variantStock';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    closeCart,
    variants,
    settings,
    updateCartQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const lineItems = cart
    .map((item) => {
      const variant = variants.find((v) => v.id === item.variantId);
      if (!variant) return null;
      const available = isVariantAvailable(variant, settings);
      const unitPrice = getVariantPrice(variant, settings);
      const routing = resolveVariantRouting(variant, settings);
      return {
        ...item,
        variant,
        available,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
        routing,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = lineItems.reduce((sum, line) => sum + line.lineTotal, 0);
  const hasOutOfStockItem = lineItems.some((line) => !line.available);

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="fixed inset-0" onClick={closeCart} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF8F5] border-l border-zinc-200 shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4 bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-zinc-900">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            aria-label="Close bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {lineItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-base font-medium text-zinc-900">Your bag is empty</p>
              <p className="mt-1.5 max-w-xs text-sm text-zinc-600">
                Select a color on the product page to add the {settings.product.name}.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200/80">
              {lineItems.map((line) => (
                <li key={line.variantId} className="py-4 first:pt-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border border-zinc-300"
                        style={{ backgroundColor: line.variant.hex }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {settings.product.name}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-600">
                          Color: {line.variant.label} · SKU {line.variant.variantSku}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {line.available
                            ? `${line.routing.stockLabel} · Ships from ${line.routing.warehouse}`
                            : 'Currently out of stock — remove to continue'}
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-sm font-medium text-zinc-900 tabular-nums">
                      {formatCurrency(line.lineTotal, settings.store.currency, settings.store.locale)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(line.variantId, line.quantity - 1)}
                        className="inline-flex h-9 w-9 items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-l-lg transition-colors"
                        aria-label={`Decrease quantity for ${line.variant.label}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-xs font-medium tabular-nums text-zinc-900">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(line.variantId, line.quantity + 1)}
                        className="inline-flex h-9 w-9 items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-r-lg transition-colors"
                        aria-label={`Increase quantity for ${line.variant.label}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(line.variantId)}
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-700 transition-colors py-2 px-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lineItems.length > 0 && (
          <div className="border-t border-zinc-200 bg-white px-6 py-5 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {formatCurrency(subtotal, settings.store.currency, settings.store.locale)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>US Shipping</span>
                <span className="font-medium text-zinc-900">
                  {settings.store.freeShippingToCustomer ? 'Free' : 'Calculated at checkout'}
                </span>
              </div>
              <p className="pt-1 text-xs text-zinc-500">
                Manual payment verification (USDT or US Bank Transfer). Orders ship{' '}
                {settings.fulfillment.processingDays[0]}–{settings.fulfillment.processingDays[1]}{' '}
                business days after payment verification.
              </p>
            </div>

            {hasOutOfStockItem && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                Remove out-of-stock variants before proceeding to checkout.
              </p>
            )}

            <button
              type="button"
              disabled={hasOutOfStockItem}
              onClick={handleCheckout}
              className="w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed transition-colors"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
