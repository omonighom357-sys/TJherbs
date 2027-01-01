import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../lib/format';
import { SmartImage } from './SmartImage';

export const CartDrawer: React.FC = () => {
  const { cart, cartOpen, setCartOpen, cartSubtotal, updateCartQuantity, removeFromCart, navigate } = useStore();

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-[75] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setCartOpen(false)}
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#081610] text-[#F5F0E6] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#D6B97D]" strokeWidth={1.6} />
                <h2 className="font-serif text-2xl font-medium text-[#F5F0E6]">Your Bag</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
                className="flex h-10 w-10 items-center justify-center text-[#9FB0A6] hover:text-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-10 w-10 text-white/20" strokeWidth={1.2} />
                  <p className="font-serif text-2xl text-[#F5F0E6]">Your bag is empty</p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#9FB0A6]">
                    Explore our herbal wellness blends, beauty essentials, and fine fragrances.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate({ page: 'shop', category: 'all' });
                    }}
                    className="mt-6 rounded-full bg-[#F5F0E6] px-7 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#07120D] hover:bg-[#D6B97D]"
                  >
                    Shop Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.08]">
                  <AnimatePresence initial={false}>
                    {cart.map((item) => (
                      <motion.li
                        layout
                        key={item.key}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24, height: 0 }}
                        transition={{ duration: 0.24 }}
                        className="flex gap-4 py-4"
                      >
                        <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#12261C]">
                          <SmartImage src={item.imageUrl} alt={item.productName} fallbackTitle={item.productName} />
                        </div>
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <button
                                type="button"
                                onClick={() => {
                                  setCartOpen(false);
                                  navigate({ page: 'product', productId: item.productId });
                                }}
                                className="text-left font-serif text-lg font-medium leading-snug text-[#F5F0E6] hover:text-[#D6B97D]"
                              >
                                {item.productName}
                              </button>
                              {(item.sizeName || item.measurement) && (
                                <p className="mt-0.5 text-xs text-[#9FB0A6]">
                                  {[item.sizeName, item.measurement].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              aria-label={`Remove ${item.productName}`}
                              className="p-1 text-[#9FB0A6] hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          </div>

                          <div className="mt-auto flex items-center justify-between pt-3">
                            <div className="flex items-center border border-white/20 bg-white/[0.03]">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="flex h-8 w-8 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="tabular-nums w-8 text-center text-xs font-medium">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                                disabled={item.quantity >= item.maxStock}
                                aria-label="Increase quantity"
                                className="flex h-8 w-8 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08] disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="tabular-nums text-sm font-medium text-[#D6B97D]">
                              {formatNaira(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-white/[0.08] bg-[#06100B] px-6 py-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#9FB0A6]">Subtotal</span>
                  <span className="tabular-nums text-base font-semibold text-[#F5F0E6]">
                    {formatNaira(cartSubtotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#9FB0A6]/80">
                  Delivery charges are calculated at checkout based on your location.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate({ page: 'checkout' });
                    }}
                    className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F5F0E6] text-xs font-semibold tracking-[0.14em] uppercase text-[#07120D] transition-colors hover:bg-[#D6B97D]"
                  >
                    Proceed to Checkout
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate({ page: 'cart' });
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-white/25 text-xs font-medium tracking-[0.12em] uppercase text-[#F5F0E6] hover:border-[#D6B97D] hover:text-[#D6B97D]"
                  >
                    View Full Bag
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
