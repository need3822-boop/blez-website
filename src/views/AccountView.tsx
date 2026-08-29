import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext.js';
import { Order, Product, CustomerAddress } from '../types.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import {
  User as UserIcon,
  Package,
  Heart,
  MapPin,
  LogOut,
  ChevronRight,
  ExternalLink,
  Shield,
  Plus,
  Trash2,
  Phone,
  Mail,
  Calendar,
  CheckCircle2
} from 'lucide-react';

interface AccountViewProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({ onNavigate }) => {
  const { user, token, logout, isAdmin, setIsAuthModalOpen, showToast, toggleWishlist } = useStore();
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);

  // Address Form State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrDistrict, setAddrDistrict] = useState('Dhaka');
  const [addrArea, setAddrArea] = useState('');
  const [addrFull, setAddrFull] = useState('');

  useEffect(() => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }

    async function loadAccountData() {
      setLoading(true);
      try {
        const [ordersRes, wishRes, addrRes] = await Promise.all([
          apiRequest<{ orders: Order[] }>('/orders/my'),
          apiRequest<{ wishlist: Product[] }>('/wishlist'),
          apiRequest<{ addresses: CustomerAddress[] }>('/addresses'),
        ]);
        setOrders(ordersRes.orders || []);
        setWishlist(wishRes.wishlist || []);
        setAddresses(addrRes.addresses || []);
      } catch (err) {
        console.error('Account data fetch error', err);
      } finally {
        setLoading(false);
      }
    }
    loadAccountData();
  }, [token]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ address: CustomerAddress }>('/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          recipient_name: addrName,
          phone: addrPhone,
          district: addrDistrict,
          area: addrArea,
          full_address: addrFull,
        }),
      });
      setAddresses((prev) => [res.address, ...prev]);
      setShowAddressModal(false);
      showToast('Address added to your BLEZ account');
    } catch (e: any) {
      showToast(e.message || 'Failed to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address deleted');
    } catch (e: any) {
      showToast(e.message || 'Failed to delete address', 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-neutral-900 border border-neutral-800 mx-auto flex items-center justify-center text-neutral-500">
          <UserIcon className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white font-mono">Sign In to View Account</h2>
        <p className="text-xs text-neutral-400">
          Access your BLEZ order history, saved addresses, and hardware wishlist.
        </p>
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase"
        >
          Open Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Account Profile Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-6 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-600 to-cyan-500 p-0.5">
            <div className="w-full h-full bg-[#080a0f] rounded-[14px] flex items-center justify-center text-white font-bold text-xl sm:text-2xl font-mono">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white font-mono">{user.name}</h1>
              {isAdmin && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 text-[10px] font-mono font-bold">
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-neutral-400 mt-0.5">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>Admin Portal</span>
            </button>
          )}

          <button
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-red-400 hover:bg-red-500/10 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-amber-500 text-black shadow-md'
              : 'text-neutral-400 hover:text-white bg-white/[0.03] border border-white/5'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>MY ORDERS ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('wishlist')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'wishlist'
              ? 'bg-amber-500 text-black shadow-md'
              : 'text-neutral-400 hover:text-white bg-white/[0.03] border border-white/5'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>WISHLIST ({wishlist.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('addresses')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'addresses'
              ? 'bg-amber-500 text-black shadow-md'
              : 'text-neutral-400 hover:text-white bg-white/[0.03] border border-white/5'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>SAVED ADDRESSES ({addresses.length})</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center font-mono text-xs text-neutral-400 space-y-3">
              <p>You haven't placed any BLEZ orders yet.</p>
              <button
                onClick={() => onNavigate('shop')}
                className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold uppercase cursor-pointer"
              >
                Browse Store
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4 hover:border-white/20 transition-colors backdrop-blur-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06] text-xs font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">#{order.order_number}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          order.order_status === 'Delivered'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        {order.order_status}
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-400">
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-neutral-500 block">TOTAL PAID</span>
                      <span className="text-amber-400 font-bold text-sm">{formatBDT(order.total_bdt)}</span>
                    </div>
                    <button
                      onClick={() => onNavigate('track', order.order_number)}
                      className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-neutral-300 hover:text-white text-xs font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <span>Track</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs font-mono">
                      <span className="text-neutral-300">
                        {item.quantity}x {item.product_name} {item.variant_title ? `(${item.variant_title})` : ''}
                      </span>
                      <span className="text-neutral-400">{formatBDT(item.total_price_bdt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.length === 0 ? (
            <div className="col-span-3 p-12 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center font-mono text-xs text-neutral-400 space-y-3">
              <p>Your wishlist is empty.</p>
              <button
                onClick={() => onNavigate('shop')}
                className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold uppercase cursor-pointer"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            wishlist.map((prod) => (
              <div
                key={prod.id}
                className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex gap-4 items-center backdrop-blur-sm"
              >
                <img
                  src={prod.primary_image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&q=80'}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover bg-neutral-950 shrink-0 border border-white/5"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-white truncate font-mono">{prod.name}</h4>
                  <p className="text-xs font-mono text-amber-400 font-bold mt-1">{formatBDT(prod.base_price_bdt)}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => onNavigate('product', prod.slug)}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[10px] font-mono text-neutral-300 hover:text-white cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      onClick={() => toggleWishlist(prod)}
                      className="text-neutral-500 hover:text-red-400 text-xs font-mono cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-mono text-neutral-400 uppercase">SAVED BANGLADESH DELIVERY ADDRESSES</h3>
            <button
              onClick={() => setShowAddressModal(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Address</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 font-mono text-xs backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-white/[0.06] text-amber-400 font-bold text-[10px]">
                    {addr.label}
                  </span>
                  <button
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-neutral-500 hover:text-red-400 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="font-bold text-white text-sm">{addr.recipient_name}</p>
                <p className="text-neutral-400">{addr.phone}</p>
                <p className="text-neutral-300 leading-relaxed">
                  {addr.full_address}, {addr.area}, {addr.district} {addr.postal_code ? `- ${addr.postal_code}` : ''}
                </p>
              </div>
            ))}
          </div>

          {/* Add Address Modal */}
          {showAddressModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <div className="w-full max-w-md bg-[#090b10] border border-white/10 rounded-2xl p-6 space-y-4 font-mono text-xs shadow-2xl">
                <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
                  <h3 className="font-bold text-white text-sm">ADD BANGLADESH DELIVERY ADDRESS</h3>
                  <button onClick={() => setShowAddressModal(false)} className="text-neutral-400 hover:text-white cursor-pointer">✕</button>
                </div>

                <form onSubmit={handleSaveAddress} className="space-y-3">
                  <div>
                    <label className="block text-neutral-400 mb-1">LABEL (e.g. Home / Office)</label>
                    <input
                      type="text"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">RECIPIENT FULL NAME</label>
                    <input
                      type="text"
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">MOBILE NUMBER</label>
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-neutral-400 mb-1">DISTRICT</label>
                      <input
                        type="text"
                        required
                        value={addrDistrict}
                        onChange={(e) => setAddrDistrict(e.target.value)}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-400 mb-1">AREA / THANA</label>
                      <input
                        type="text"
                        required
                        value={addrArea}
                        onChange={(e) => setAddrArea(e.target.value)}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">FULL STREET ADDRESS</label>
                    <textarea
                      rows={2}
                      required
                      value={addrFull}
                      onChange={(e) => setAddrFull(e.target.value)}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold uppercase tracking-wider hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
