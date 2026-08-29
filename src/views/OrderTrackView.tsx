import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext.js';
import { Order } from '../types.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import {
  Search,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  MapPin,
  Phone,
  Calendar
} from 'lucide-react';

interface OrderTrackViewProps {
  initialOrderNumber?: string;
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const OrderTrackView: React.FC<OrderTrackViewProps> = ({ initialOrderNumber, onNavigate }) => {
  const { showToast } = useStore();
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialOrderNumber) {
      handleLookup(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const handleLookup = async (targetNumber?: string) => {
    const num = targetNumber || orderNumber;
    if (!num.trim()) {
      setError('Please enter a valid BLEZ Order Number (e.g. BLEZ-2026-000101)');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest<{ order: Order }>(`/orders/${num.trim()}`);
      if (data.order) {
        setOrder(data.order);
      }
    } catch (err: any) {
      setError(err.message || 'Order not found. Please verify your order number.');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyOrderNumber = () => {
    if (!order) return;
    navigator.clipboard.writeText(order.order_number);
    setCopied(true);
    showToast('Copied Order Number');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const statusSteps = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
  const currentStepIndex = order ? statusSteps.indexOf(order.order_status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Search Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-4 backdrop-blur-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs mb-2">
            <Truck className="w-3.5 h-3.5" />
            <span>BANGLADESH LIVE COURIER TRACKING</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
            TRACK YOUR BLEZ SHIPMENT
          </h1>
          <p className="text-xs text-neutral-400 font-mono mt-1">
            Enter your unique 12-digit order number from your SMS/Email receipt
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLookup();
          }}
          className="flex flex-col sm:flex-row gap-3 pt-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. BLEZ-2026-000101"
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm font-mono text-amber-400 font-bold placeholder-neutral-600 focus:outline-none focus:border-amber-500 uppercase tracking-wider"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase tracking-wider hover:bg-amber-400 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-amber-500/10"
          >
            {loading ? <span>TRACKING...</span> : <span>LOCATE ORDER</span>}
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Order Details Output */}
      {order && (
        <div className="space-y-6">
          
          {/* Order Status Banner */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-6 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg sm:text-xl font-bold text-white font-mono">
                    ORDER #{order.order_number}
                  </h2>
                  <button
                    onClick={handleCopyOrderNumber}
                    className="p-1.5 rounded-lg bg-white/[0.04] text-neutral-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
                    title="Copy Order ID"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-xs font-mono text-neutral-400 mt-1 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Placed on {new Date(order.created_at).toLocaleString()}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={handlePrint}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-neutral-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
              </div>
            </div>

            {/* Visual Step Tracker */}
            <div className="space-y-3">
              <span className="text-xs font-mono text-neutral-400 block">SHIPMENT TIMELINE:</span>
              <div className="grid grid-cols-5 gap-2 sm:gap-4">
                {statusSteps.map((step, idx) => {
                  const isDone = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;
                  return (
                    <div key={step} className="flex flex-col items-center text-center space-y-2">
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-xs font-mono font-bold transition-all ${
                          isCurrent
                            ? 'bg-amber-500 text-black ring-4 ring-amber-500/20 scale-105'
                            : isDone
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : 'bg-white/[0.03] border border-white/10 text-neutral-600'
                        }`}
                      >
                        {isDone && !isCurrent ? <Check className="w-4 h-4" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[10px] sm:text-xs font-mono leading-tight ${
                          isCurrent
                            ? 'text-amber-400 font-bold'
                            : isDone
                            ? 'text-neutral-200'
                            : 'text-neutral-600'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment & Delivery Status Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/[0.06] font-mono text-xs">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                <span className="text-neutral-500 text-[10px] block">PAYMENT VERIFICATION</span>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">{order.payment_method} Gateway</span>
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      order.payment_status === 'Paid' || order.payment_status === 'Manually verified'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {order.payment_status}
                  </span>
                </div>
                {order.payment?.transaction_id && (
                  <p className="text-[11px] text-neutral-400">
                    TrxID: <strong className="text-amber-400 font-mono">{order.payment.transaction_id}</strong>
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                <span className="text-neutral-500 text-[10px] block">DELIVERY CARRIER</span>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">Dhaka Express Courier</span>
                  <span className="text-cyan-400 font-bold">{order.district}</span>
                </div>
                <p className="text-[11px] text-neutral-400 truncate">
                  {order.delivery_address}, {order.area}
                </p>
              </div>
            </div>
          </div>

          {/* Ordered Products Breakdown */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] space-y-5 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              ORDER ITEMS & HARDWARE DETAILS
            </h3>

            <div className="divide-y divide-white/[0.06]">
              {order.items?.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&q=80'}
                      alt=""
                      className="w-12 h-12 rounded-xl object-cover bg-neutral-950 shrink-0 border border-white/5"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-xs font-semibold text-white">{item.product_name}</h4>
                      <p className="text-[10px] font-mono text-neutral-400">
                        {item.variant_title ? `Variant: ${item.variant_title} • ` : ''}Qty: {item.quantity}
                      </p>
                    </div>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-white">{formatBDT(item.total_price_bdt)}</div>
                    <div className="text-[10px] text-neutral-500">{formatBDT(item.unit_price_bdt)} each</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Totals */}
            <div className="pt-4 border-t border-white/[0.06] space-y-2 text-xs font-mono max-w-xs ml-auto">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal:</span>
                <span className="text-white">{formatBDT(order.subtotal_bdt)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Delivery:</span>
                <span className="text-white">{formatBDT(order.delivery_fee_bdt)}</span>
              </div>
              {order.discount_bdt > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount:</span>
                  <span>-{formatBDT(order.discount_bdt)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-white/[0.06] flex justify-between font-bold text-sm">
                <span className="text-white">TOTAL BDT:</span>
                <span className="text-amber-400 text-base">{formatBDT(order.total_bdt)}</span>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
