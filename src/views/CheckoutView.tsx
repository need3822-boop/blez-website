import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import {
  ShieldCheck,
  Zap,
  Lock,
  Copy,
  Check,
  ArrowRight,
  Truck,
  AlertCircle,
  Tag,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Building,
  CreditCard
} from 'lucide-react';

const BD_DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Gazipur',
  'Narayanganj',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Bogura',
  'Cox\'s Bazar',
  'Cumilla',
  'Feni',
  'Jessore',
  'Kushtia',
  'Noakhali',
  'Pabna',
  'Tangail'
];

interface CheckoutViewProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onNavigate }) => {
  const {
    cart,
    cartSubtotal,
    clearCart,
    user,
    siteSettings,
    showToast,
  } = useStore();

  // Form State
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);

  // Coupon State
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delivery Fee Calculation
  const isInsideDhaka = district.toLowerCase() === 'dhaka';
  const rawDeliveryFee = isInsideDhaka
    ? Number(siteSettings.delivery_fee_dhaka || 80)
    : Number(siteSettings.delivery_fee_outside || 150);
  
  const isFreeDelivery = cartSubtotal >= 5000;
  const deliveryFee = isFreeDelivery ? 0 : rawDeliveryFee;

  // Coupon Calculation
  const discountAmount = appliedCoupon ? appliedCoupon.discount_amount_bdt : 0;
  const grandTotal = Math.max(0, cartSubtotal + deliveryFee - discountAmount);

  // Merchant numbers from settings
  const bkashNumber = siteSettings.bkash_merchant_number || '01711-000000';
  const nagadNumber = siteSettings.nagad_merchant_number || '01811-000000';
  const currentPaymentNumber = paymentMethod === 'bKash' ? bkashNumber : nagadNumber;

  const handleCopyNumber = () => {
    navigator.clipboard.writeText(currentPaymentNumber.replace(/[^0-9]/g, ''));
    setCopiedNumber(true);
    showToast(`Copied ${paymentMethod} payment number`);
    setTimeout(() => setCopiedNumber(false), 2500);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    setCouponError(null);

    try {
      const data = await apiRequest<{ success: boolean; coupon: any; discount_amount_bdt: number }>(
        '/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({
            code: couponCode.trim(),
            subtotal_bdt: cartSubtotal,
          }),
        }
      );

      setAppliedCoupon({
        ...data.coupon,
        discount_amount_bdt: data.discount_amount_bdt,
      });
      showToast(`Coupon "${data.coupon.code}" applied! Saved ${formatBDT(data.discount_amount_bdt)}`);
    } catch (err: any) {
      setCouponError(err.message || 'Invalid or expired promo code');
      setAppliedCoupon(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('Your cart is empty. Please add BLEZ products first.');
      return;
    }

    if (!customerPhone.trim() || customerPhone.trim().length < 11) {
      setFormError('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX).');
      return;
    }

    if (!deliveryAddress.trim() || !area.trim()) {
      setFormError('Please provide a complete delivery address and area in Bangladesh.');
      return;
    }

    if (!transactionId.trim()) {
      setFormError(`Please enter your ${paymentMethod} Transaction ID (TrxID) after sending the payment.`);
      return;
    }

    if (!senderPhone.trim() || senderPhone.trim().length < 11) {
      setFormError(`Please enter the ${paymentMethod} mobile number you sent the payment from.`);
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        district,
        area,
        delivery_address: deliveryAddress,
        postal_code: postalCode,
        order_notes: orderNotes,
        coupon_code: appliedCoupon ? appliedCoupon.code : undefined,
        items: cart.map((item) => ({
          product_id: item.product.id,
          variant_id: item.variant?.id,
          quantity: item.quantity,
          unit_price_bdt: item.unit_price_bdt,
        })),
        payment_method: paymentMethod,
        transaction_id: transactionId.trim().toUpperCase(),
        sender_phone: senderPhone.trim(),
      };

      const response = await apiRequest<{ success: boolean; order_number: string; order_id: string }>(
        '/checkout',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      clearCart();
      showToast(`Order #${response.order_number} confirmed successfully!`);
      onNavigate('track', response.order_number);
    } catch (err: any) {
      setFormError(err.message || 'Failed to place order. Please verify your details.');
      showToast(err.message || 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-neutral-900 border border-neutral-800 mx-auto flex items-center justify-center text-neutral-500">
          <Truck className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white font-mono">Your Cart is Empty</h2>
        <p className="text-xs text-neutral-400">
          Add original BLEZ acoustic or smart hardware to proceed to Bangladesh checkout.
        </p>
        <button
          onClick={() => onNavigate('shop')}
          className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs mb-2">
          <Lock className="w-3.5 h-3.5" />
          <span>256-BIT ENCRYPTED BANGLADESH CHECKOUT</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
          COMPLETE YOUR BLEZ ORDER
        </h1>
        <p className="text-xs text-neutral-400 font-mono mt-1">
          Direct delivery from Dhaka Hub • Official bKash & Nagad Gateways
        </p>
      </div>

      <form onSubmit={handlePlaceOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Col: Customer & Shipping Details + Payment Verification */}
          <div className="lg:col-span-7 space-y-8">
            
            {formError && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono flex items-start gap-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Customer Information */}
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center text-xs font-bold">1</span>
                <span>CUSTOMER CONTACT DETAILS</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <label className="block text-neutral-400 mb-1.5">FULL RECIPIENT NAME *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1.5">MOBILE NUMBER (BANGLADESH) *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-400 mb-1.5">EMAIL ADDRESS (FOR DIGITAL INVOICE) *</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* 2. Bangladesh Shipping Address */}
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center text-xs font-bold">2</span>
                <span>DELIVERY DESTINATION IN BANGLADESH</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <label className="block text-neutral-400 mb-1.5">DISTRICT / DIVISION *</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-[#0d0f15] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d} className="bg-neutral-900 text-white">
                        {d} ({d === 'Dhaka' ? 'Inside Dhaka Metro' : 'Outside Dhaka'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1.5">THANA / AREA / POLICE STATION *</label>
                  <input
                    type="text"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Banani / Dhanmondi / Agrabad"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-400 mb-1.5">FULL STREET ADDRESS / HOUSE / ROAD *</label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House No., Road No., Flat/Floor details..."
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1.5">POSTAL CODE (OPTIONAL)</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 1213"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1.5">SPECIAL DELIVERY INSTRUCTIONS</label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g. Call before delivery"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* 3. bKash / Nagad Payment Verification Box */}
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-5 backdrop-blur-sm">
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center text-xs font-bold">3</span>
                <span>PAYMENT METHOD: BANGLADESH MOBILE BANKING</span>
              </h3>

              {/* Payment Method Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bKash')}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    paymentMethod === 'bKash'
                      ? 'bg-[#E2136E]/15 border-[#E2136E] text-white shadow-lg shadow-[#E2136E]/10 ring-1 ring-[#E2136E]/30'
                      : 'bg-white/[0.02] border-white/[0.06] text-neutral-400 hover:border-white/20'
                  }`}
                >
                  <div className="text-left font-mono">
                    <span className="block font-black text-sm text-[#E2136E]">bKash Merchant / Personal</span>
                    <span className="text-[10px] text-neutral-400">Send Money / Payment</span>
                  </div>
                  {paymentMethod === 'bKash' && (
                    <CheckCircle2 className="w-5 h-5 text-[#E2136E]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Nagad')}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    paymentMethod === 'Nagad'
                      ? 'bg-[#F7941D]/15 border-[#F7941D] text-white shadow-lg shadow-[#F7941D]/10 ring-1 ring-[#F7941D]/30'
                      : 'bg-white/[0.02] border-white/[0.06] text-neutral-400 hover:border-white/20'
                  }`}
                >
                  <div className="text-left font-mono">
                    <span className="block font-black text-sm text-[#F7941D]">Nagad Merchant / Personal</span>
                    <span className="text-[10px] text-neutral-400">Send Money / Payment</span>
                  </div>
                  {paymentMethod === 'Nagad' && (
                    <CheckCircle2 className="w-5 h-5 text-[#F7941D]" />
                  )}
                </button>
              </div>

              {/* Payment Steps Guidance */}
              <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.06] space-y-3 text-xs font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                  <span className="text-neutral-400">Official BLEZ {paymentMethod} Number:</span>
                  <div className="flex items-center gap-2">
                    <strong className="text-white text-sm font-bold">{currentPaymentNumber}</strong>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-neutral-200 transition-colors cursor-pointer"
                      title="Copy phone number"
                    >
                      {copiedNumber ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-neutral-300 text-[11px] leading-relaxed">
                  <p>1. Open your <strong>{paymentMethod} App</strong> on your mobile device.</p>
                  <p>2. Select <strong>Send Money</strong> or <strong>Payment</strong> to: <span className="text-amber-400 font-bold">{currentPaymentNumber}</span></p>
                  <p>3. Enter total exact amount: <strong className="text-amber-400 text-xs">{formatBDT(grandTotal)}</strong></p>
                  <p>4. Complete the transaction and copy the <strong>Transaction ID (TrxID)</strong>.</p>
                </div>
              </div>

              {/* Transaction ID & Sender Phone Input Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <label className="block text-neutral-400 mb-1.5">
                    {paymentMethod} SENDER PHONE NUMBER *
                  </label>
                  <input
                    type="tel"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="e.g. 017XXXXXXXX"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1.5">
                    TRANSACTION ID (TrxID) *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                    placeholder="e.g. 9J82K39L"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-amber-400 font-bold tracking-wider placeholder-neutral-600 focus:outline-none focus:border-amber-500 uppercase"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* Right Col: Order Summary & Coupon */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-5 sticky top-28 shadow-2xl backdrop-blur-md">
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider border-b border-white/[0.06] pb-3">
                ORDER BREAKDOWN ({cart.length} items)
              </h3>

              {/* Items List */}
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={`${item.product.id}_${item.variant?.id || 'std'}`} className="flex items-center gap-3">
                    <img
                      src={item.product.primary_image || item.product.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&q=80'}
                      alt=""
                      className="w-12 h-12 rounded-lg object-cover bg-neutral-950 shrink-0 border border-white/5"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{item.product.name}</p>
                      <p className="text-[10px] font-mono text-neutral-400">
                        {item.variant ? `Variant: ${item.variant.title} • ` : ''}Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs font-bold text-white">
                      {formatBDT(item.unit_price_bdt * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form */}
              <div className="pt-3 border-t border-white/[0.06]">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="PROMO CODE"
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-white uppercase placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={validatingCoupon || !couponCode.trim()}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-xs font-mono text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {validatingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </div>

                {couponError && (
                  <p className="text-[11px] font-mono text-red-400 mt-1.5">{couponError}</p>
                )}

                {appliedCoupon && (
                  <div className="mt-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono flex items-center justify-between">
                    <span>Code {appliedCoupon.code} Applied</span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="text-neutral-400 hover:text-white text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Cost Calculations */}
              <div className="pt-4 border-t border-white/[0.06] space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between text-neutral-400">
                  <span>Subtotal</span>
                  <span className="text-white font-medium">{formatBDT(cartSubtotal)}</span>
                </div>

                <div className="flex items-center justify-between text-neutral-400">
                  <span>
                    Delivery ({isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka'})
                  </span>
                  <span className={deliveryFee === 0 ? 'text-emerald-400 font-semibold' : 'text-white'}>
                    {deliveryFee === 0 ? 'FREE' : formatBDT(deliveryFee)}
                  </span>
                </div>

                {appliedCoupon && (
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>Discount ({appliedCoupon.code})</span>
                    <span>-{formatBDT(discountAmount)}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-base font-bold">
                  <span className="text-white">TOTAL PAYABLE</span>
                  <span className="text-amber-400 font-mono text-xl">{formatBDT(grandTotal)}</span>
                </div>
              </div>

              {/* Submit Order Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black font-bold text-xs tracking-wider uppercase font-mono shadow-xl shadow-amber-500/20 hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
              >
                {submitting ? (
                  <span className="animate-pulse">VERIFYING & CONFIRMING...</span>
                ) : (
                  <>
                    <span>CONFIRM & PLACE BLEZ ORDER</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-[10px] font-mono text-neutral-500 text-center space-y-1">
                <p>By placing this order, you agree to BLEZ hardware terms & warranty.</p>
                <p className="text-neutral-400">Your {paymentMethod} transaction will be verified by Dhaka Admin.</p>
              </div>
            </div>

          </div>

        </div>
      </form>

    </div>
  );
};
