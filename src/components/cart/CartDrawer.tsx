import React from 'react';
import { useStore } from '../../context/StoreContext.js';
import { formatBDT } from '../../lib/api.js';
import { X, Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CartDrawerProps {
  onNavigateCheckout: () => void;
  onNavigateShop: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onNavigateCheckout, onNavigateShop }) => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateCartQuantity,
    cartSubtotal,
    cartCount,
  } = useStore();

  const freeDeliveryThreshold = 5000;
  const progressPercent = Math.min(100, Math.round((cartSubtotal / freeDeliveryThreshold) * 100));
  const remainingForFree = Math.max(0, freeDeliveryThreshold - cartSubtotal);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-screen max-w-md bg-[#0a0c10] border-l border-white/[0.08] text-neutral-100 flex flex-col shadow-2xl backdrop-blur-xl"
            >
              {/* Header */}
              <div className="p-5 border-b border-white/[0.06] flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-wide font-mono">BLEZ BAG ({cartCount})</h2>
                    <p className="text-[11px] text-neutral-400 font-mono">Original Products in BDT (৳)</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Free Delivery Bar */}
              <div className="p-4 bg-white/[0.01] border-b border-white/[0.06]">
                <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                  <span className="flex items-center gap-1.5 text-neutral-300">
                    <Truck className="w-3.5 h-3.5 text-cyan-400" />
                    {remainingForFree === 0 ? (
                      <span className="text-emerald-400 font-semibold">Unlocked FREE Nationwide Delivery!</span>
                    ) : (
                      <span>Add {formatBDT(remainingForFree)} more for FREE Delivery</span>
                    )}
                  </span>
                  <span className="text-neutral-400">{progressPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-amber-500 transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-center text-neutral-500">
                      <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-neutral-200">Your BLEZ bag is empty</h3>
                      <p className="text-xs text-neutral-400 mt-1 max-w-[240px]">
                        Explore our original acoustic systems and cybernetic hardware.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setIsCartOpen(false);
                        onNavigateShop();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-semibold text-xs tracking-wider hover:bg-amber-400 transition-colors uppercase font-mono shadow-sm shadow-amber-500/10 cursor-pointer"
                    >
                      Browse BLEZ Products
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={`${item.product.id}_${item.variant?.id || 'std'}`}
                      className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] flex gap-3.5 group hover:border-white/15 transition-colors backdrop-blur-sm"
                    >
                      <div className="w-20 h-20 rounded-lg bg-neutral-950 border border-white/5 overflow-hidden shrink-0">
                        <img
                          src={item.product.primary_image || item.product.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80'}
                          alt={item.product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-semibold text-neutral-200 line-clamp-1 leading-snug">
                              {item.product.name}
                            </h4>
                            <button
                              onClick={() => removeFromCart(item.product.id, item.variant?.id)}
                              className="text-neutral-500 hover:text-red-400 p-0.5 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {item.variant && (
                            <p className="text-[11px] font-mono text-cyan-400 mt-0.5">
                              Variant: {item.variant.title}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.06]">
                          <div className="flex items-center border border-white/10 rounded-lg bg-white/[0.03]">
                            <button
                              onClick={() =>
                                updateCartQuantity(item.product.id, item.variant?.id, item.quantity - 1)
                              }
                              className="p-1 text-neutral-400 hover:text-white transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-mono font-semibold text-neutral-200">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateCartQuantity(item.product.id, item.variant?.id, item.quantity + 1)
                              }
                              className="p-1 text-neutral-400 hover:text-white transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="text-right font-mono">
                            <div className="text-xs font-bold text-amber-400">
                              {formatBDT(item.unit_price_bdt * item.quantity)}
                            </div>
                            <div className="text-[10px] text-neutral-500">
                              {formatBDT(item.unit_price_bdt)} each
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer Calculations */}
              {cart.length > 0 && (
                <div className="p-5 border-t border-white/[0.06] bg-white/[0.02] space-y-3.5">
                  <div className="space-y-1.5 text-xs font-mono">
                    <div className="flex items-center justify-between text-neutral-400">
                      <span>Subtotal</span>
                      <span className="text-neutral-200">{formatBDT(cartSubtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-neutral-400">
                      <span>Estimated Delivery</span>
                      <span className="text-neutral-200">
                        {cartSubtotal >= 5000 ? (
                          <span className="text-emerald-400 font-semibold">FREE (Over ৳5,000)</span>
                        ) : (
                          'From ৳80 (Inside Dhaka)'
                        )}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-sm font-bold">
                      <span className="text-white">Total Amount</span>
                      <span className="text-amber-400 font-mono text-base">{formatBDT(cartSubtotal)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono justify-center bg-white/[0.02] py-1.5 px-3 rounded-lg border border-white/[0.06]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Official bKash / Nagad Instant Verification</span>
                  </div>

                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      onNavigateCheckout();
                    }}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black font-bold text-xs tracking-wider uppercase font-mono flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
