import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../lib/format';

export const CartPage: React.FC = () => {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, clearCart, navigate } = useStore();

  return (
    <div className="min-h-[75vh] bg-[#07120D] text-[#F5F0E6]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p className="text-[10px] font-medium tracking-[0.26em] uppercase text-[#D6B97D]">
              YOUR SELECTION
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium text-[#F5F0E6]">Shopping Bag</h1>
            <p className="mt-1 text-sm text-[#9FB0A6]">
              Review your selected items and quantities before proceeding to checkout.
            </p>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-[#9FB0A6] underline hover:text-red-400"
            >
              Clear bag
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="mt-12 border border-white/[0.08] bg-[#0B1C14] px-6 py-20 text-center">
            <ShoppingBag className="mx-auto mb-4 h-10 w-10 text-white/20" strokeWidth={1.3} />
            <h2 className="font-serif text-2xl font-medium text-[#F5F0E6]">Your shopping bag is empty</h2>
            <p className="mt-2 text-sm text-[#9FB0A6]">
              Discover curated herbal preparations, skincare essentials, and fine fragrances.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'all' })}
              className="mt-6 rounded-full bg-[#F5F0E6] px-7 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#07120D] hover:bg-[#D6B97D]"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
                {cart.map((item) => (
                  <div key={item.key} className="flex gap-5 py-6">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate({ page: 'product', productId: item.productId })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate({ page: 'product', productId: item.productId });
                      }}
                      className="h-28 w-24 shrink-0 cursor-pointer overflow-hidden bg-[#12261C] sm:h-32 sm:w-28"
                    >
                      <SmartImage src={item.imageUrl} alt={item.productName} fallbackTitle={item.productName} />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'product', productId: item.productId })}
                            className="text-left font-serif text-xl font-medium text-[#F5F0E6] hover:text-[#D6B97D]"
                          >
                            {item.productName}
                          </button>
                          {(item.sizeName || item.measurement) && (
                            <p className="mt-0.5 text-xs text-[#9FB0A6]">
                              {[item.sizeName, item.measurement].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          <p className="tabular-nums mt-1 text-xs text-[#9FB0A6]">
                            Unit price: {formatNaira(item.unitPrice)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={`Remove ${item.productName}`}
                          className="p-1.5 text-[#9FB0A6] hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-4">
                        <div className="flex items-center border border-white/20 bg-white/[0.03]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-9 w-9 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums w-9 text-center text-sm font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-9 w-9 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08] disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="tabular-nums text-base font-medium text-[#D6B97D]">
                          {formatNaira(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="border border-white/[0.1] bg-[#0B1C14] p-6">
                <h2 className="font-serif text-2xl font-medium text-[#F5F0E6]">Order Summary</h2>
                <div className="mt-5 space-y-3 border-b border-white/[0.08] pb-5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#9FB0A6]">Subtotal</span>
                    <span className="tabular-nums font-medium text-[#F5F0E6]">{formatNaira(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9FB0A6]">Delivery</span>
                    <span className="text-xs text-[#9FB0A6]">Calculated at checkout</span>
                  </div>
                </div>
                <div className="mt-5 flex justify-between text-base font-semibold text-[#D6B97D]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatNaira(cartSubtotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'checkout' })}
                  className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F0E6] text-xs font-semibold tracking-[0.14em] uppercase text-[#07120D] hover:bg-[#D6B97D]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'shop', category: 'all' })}
                  className="mt-3 w-full py-2 text-xs font-medium text-[#9FB0A6] underline hover:text-[#F5F0E6]"
                >
                  Continue Shopping
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
