import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext.js';
import {
  Product,
  Order,
  Category,
  Coupon,
  Review,
  AdminMetrics,
  InventoryItem,
  ProductLaunch
} from '../../types.js';
import { apiRequest, formatBDT } from '../../lib/api.js';
import {
  LayoutDashboard,
  Package,
  Boxes,
  Clock,
  ShoppingBag,
  Users,
  Tag,
  Star,
  Settings,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Shield,
  Eye,
  Search,
  RotateCcw,
  Sparkles,
  Save,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Truck,
  Check,
  X
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { user, isAdmin, showToast, refreshSettings } = useStore();
  
  const [activeTab, setActiveTab] = useState<
    'overview' | 'products' | 'inventory' | 'launches' | 'orders' | 'customers' | 'coupons' | 'reviews' | 'cms'
  >('overview');

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [launches, setLaunches] = useState<ProductLaunch[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Product Form Modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodSlug, setProdSlug] = useState('');
  const [prodTagLine, setProdTagLine] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState<number>(3999);
  const [prodComparePrice, setProdComparePrice] = useState<number>(4999);
  const [prodCategory, setProdCategory] = useState('');
  const [prodStatus, setProdStatus] = useState<string>('published');
  const [prodIsFeatured, setProdIsFeatured] = useState(false);
  const [prodIsNew, setProdIsNew] = useState(false);
  const [prodIsComingSoon, setProdIsComingSoon] = useState(false);
  const [prodLaunchDate, setProdLaunchDate] = useState('');
  const [prodLaunchTime, setProdLaunchTime] = useState('20:00');
  const [prod3DType, setProd3DType] = useState('cyber_cube');
  const [prod3DColor, setProd3DColor] = useState('#06b6d4');
  const [prodSku, setProdSku] = useState('BLZ-NEW');
  const [prodStock, setProdStock] = useState<number>(50);
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodSpecsText, setProdSpecsText] = useState('{"driver": "11mm Beryllium", "battery": "38 Hours", "warranty": "1-Year Official"}');
  const [prodFeaturesText, setProdFeaturesText] = useState('["Custom Tooling in Dhaka", "Active Noise Cancellation", "bKash Verified Order"]');

  // Coupon Modal
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState<number>(10);
  const [couponMinOrder, setCouponMinOrder] = useState<number>(2000);
  const [couponMaxDiscount, setCouponMaxDiscount] = useState<number>(1000);
  const [couponLimit, setCouponLimit] = useState<number>(100);

  // Settings Form State
  const [cmsHeroTitle, setCmsHeroTitle] = useState('');
  const [cmsHeroSubtitle, setCmsHeroSubtitle] = useState('');
  const [cmsAnnouncement, setCmsAnnouncement] = useState('');
  const [cmsBkash, setCmsBkash] = useState('');
  const [cmsNagad, setCmsNagad] = useState('');
  const [cmsDeliveryDhaka, setCmsDeliveryDhaka] = useState('80');
  const [cmsDeliveryOutside, setCmsDeliveryOutside] = useState('150');

  // Order Details Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadAllAdminData = async () => {
    try {
      const [
        metricsRes,
        prodRes,
        catRes,
        ordersRes,
        invRes,
        launchRes,
        custRes,
        coupRes,
        revRes,
        setRes,
      ] = await Promise.all([
        apiRequest<{ metrics: AdminMetrics }>('/admin/metrics'),
        apiRequest<{ products: Product[] }>('/admin/products'),
        apiRequest<{ categories: Category[] }>('/categories'),
        apiRequest<{ orders: Order[] }>('/admin/orders'),
        apiRequest<{ inventory: InventoryItem[] }>('/admin/inventory'),
        apiRequest<{ launches: ProductLaunch[] }>('/launches'),
        apiRequest<{ customers: any[] }>('/admin/customers'),
        apiRequest<{ coupons: Coupon[] }>('/admin/coupons'),
        apiRequest<{ reviews: Review[] }>('/admin/reviews'),
        apiRequest<{ settings: Record<string, string> }>('/settings'),
      ]);

      setMetrics(metricsRes.metrics || null);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setOrders(ordersRes.orders || []);
      setInventory(invRes.inventory || []);
      setLaunches(launchRes.launches || []);
      setCustomers(custRes.customers || []);
      setCoupons(coupRes.coupons || []);
      setReviews(revRes.reviews || []);
      
      const s = setRes.settings || {};
      setSiteSettings(s);
      setCmsHeroTitle(s.homepage_hero_title || 'PRECISION ARCHITECTED IN DHAKA.');
      setCmsHeroSubtitle(s.homepage_hero_subtitle || 'BLEZ is an original Bangladeshi digital hardware brand.');
      setCmsAnnouncement(s.announcement_bar_text || '⚡ FREE EXPRESS DELIVERY ACROSS BANGLADESH ON ORDERS OVER ৳5,000');
      setCmsBkash(s.bkash_merchant_number || '01711-000000');
      setCmsNagad(s.nagad_merchant_number || '01811-000000');
      setCmsDeliveryDhaka(s.delivery_fee_dhaka || '80');
      setCmsDeliveryOutside(s.delivery_fee_outside || '150');
    } catch (err: any) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 mx-auto flex items-center justify-center text-red-400">
          <Shield className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white font-mono">Restricted Admin Portal</h2>
        <p className="text-xs text-neutral-400">
          You must be logged in as an official BLEZ Administrator to access product launches and orders.
        </p>
        <button
          onClick={() => onNavigate('home')}
          className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase"
        >
          Return to Storefront
        </button>
      </div>
    );
  }

  // --- Handlers ---
  const handleOpenNewProduct = () => {
    setEditingProductId(null);
    setProdName('');
    setProdSlug('');
    setProdTagLine('');
    setProdDesc('');
    setProdPrice(3999);
    setProdComparePrice(4999);
    setProdCategory(categories[0]?.id || '');
    setProdStatus('published');
    setProdIsFeatured(false);
    setProdIsNew(true);
    setProdIsComingSoon(false);
    setProdLaunchDate('');
    setProdLaunchTime('20:00');
    setProd3DType('cyber_cube');
    setProd3DColor('#06b6d4');
    setProdSku(`BLZ-${Math.floor(1000 + Math.random() * 9000)}`);
    setProdStock(50);
    setProdImageUrl('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80');
    setShowProductModal(true);
  };

  const handleEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdSlug(p.slug);
    setProdTagLine(p.tag_line || '');
    setProdDesc(p.description);
    setProdPrice(p.base_price_bdt);
    setProdComparePrice(p.compare_at_price_bdt || 0);
    setProdCategory(p.category_id || categories[0]?.id || '');
    setProdStatus(p.status);
    setProdIsFeatured(p.is_featured === 1);
    setProdIsNew(p.is_new === 1);
    setProdIsComingSoon(p.is_coming_soon === 1);
    setProdLaunchDate(p.launch_date || '');
    setProdLaunchTime(p.launch_time || '20:00');
    setProd3DType(p.three_d_model_type || 'cyber_cube');
    setProd3DColor(p.three_d_primary_color || '#06b6d4');
    setProdSku(p.sku);
    setProdStock(p.total_stock);
    setProdImageUrl(p.primary_image || p.images?.[0]?.image_url || '');
    setProdSpecsText(
      typeof p.detailed_specs === 'string'
        ? p.detailed_specs
        : JSON.stringify(p.detailed_specs || {})
    );
    setProdFeaturesText(
      typeof p.features_json === 'string'
        ? p.features_json
        : JSON.stringify(p.features_json || [])
    );
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: prodName,
        slug: prodSlug || prodName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        tag_line: prodTagLine,
        description: prodDesc,
        detailed_specs: prodSpecsText,
        features_json: prodFeaturesText,
        base_price_bdt: Number(prodPrice),
        compare_at_price_bdt: prodComparePrice ? Number(prodComparePrice) : undefined,
        category_id: prodCategory,
        status: prodStatus,
        is_featured: prodIsFeatured ? 1 : 0,
        is_new: prodIsNew ? 1 : 0,
        is_coming_soon: prodIsComingSoon ? 1 : 0,
        launch_date: prodLaunchDate || undefined,
        launch_time: prodLaunchTime || undefined,
        three_d_model_type: prod3DType,
        three_d_primary_color: prod3DColor,
        sku: prodSku,
        total_stock: Number(prodStock),
        images: prodImageUrl ? [{ image_url: prodImageUrl, is_primary: 1 }] : [],
      };

      if (editingProductId) {
        await apiRequest(`/admin/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('BLEZ Product updated successfully!');
      } else {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New BLEZ Original Product created and launched!');
      }

      setShowProductModal(false);
      loadAllAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save product', 'error');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
      showToast(`Product ${name} removed`);
      loadAllAdminData();
    } catch (e: any) {
      showToast(e.message || 'Failed to delete', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ order_status: newStatus }),
      });
      showToast(`Order status updated to ${newStatus}`);
      loadAllAdminData();
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, order_status: newStatus as any });
      }
    } catch (e: any) {
      showToast(e.message || 'Status update failed', 'error');
    }
  };

  const handleVerifyPayment = async (orderId: string, status: string) => {
    try {
      await apiRequest(`/admin/orders/${orderId}/verify-payment`, {
        method: 'PUT',
        body: JSON.stringify({
          payment_status: status,
          admin_notes: 'Verified via Dhaka BLEZ Gateway',
        }),
      });
      showToast(`Payment verified as ${status}!`);
      loadAllAdminData();
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, payment_status: status as any });
      }
    } catch (e: any) {
      showToast(e.message || 'Payment verification failed', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          homepage_hero_title: cmsHeroTitle,
          homepage_hero_subtitle: cmsHeroSubtitle,
          announcement_bar_text: cmsAnnouncement,
          bkash_merchant_number: cmsBkash,
          nagad_merchant_number: cmsNagad,
          delivery_fee_dhaka: cmsDeliveryDhaka,
          delivery_fee_outside: cmsDeliveryOutside,
        }),
      });
      showToast('Store settings & CMS updated!');
      refreshSettings();
    } catch (e: any) {
      showToast(e.message || 'Settings update failed', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponCode.toUpperCase().trim(),
          discount_type: couponType,
          discount_value: Number(couponValue),
          min_order_bdt: Number(couponMinOrder),
          max_discount_bdt: couponType === 'percentage' ? Number(couponMaxDiscount) : undefined,
          usage_limit: Number(couponLimit),
        }),
      });
      showToast(`Coupon ${couponCode} created!`);
      setShowCouponModal(false);
      loadAllAdminData();
    } catch (e: any) {
      showToast(e.message || 'Failed to create coupon', 'error');
    }
  };

  const handleReviewAction = async (revId: string, status: string) => {
    try {
      await apiRequest(`/admin/reviews/${revId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      showToast(`Review marked as ${status}`);
      loadAllAdminData();
    } catch (e: any) {
      showToast(e.message || 'Failed to moderate review', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Admin Portal Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] flex flex-col md:flex-row md:items-center justify-between gap-6 backdrop-blur-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>BLEZ MASTER CONTROL CENTER • DHAKA HQ</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
            ORIGINAL PRODUCT MANAGEMENT SYSTEM
          </h1>
          <p className="text-xs text-neutral-400 font-mono mt-1">
            Complete authority over original tooling, pricing in ৳, launches, inventory & bKash/Nagad verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenNewProduct}
            className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/10 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Launch New BLEZ Product</span>
          </button>

          <button
            onClick={() => onNavigate('home')}
            className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/20 text-neutral-300 text-xs font-mono transition-colors cursor-pointer"
          >
            View Live Site
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3 overflow-x-auto scrollbar-none">
        {[
          { id: 'overview', label: 'OVERVIEW', icon: LayoutDashboard },
          { id: 'products', label: `PRODUCTS (${products.length})`, icon: Package },
          { id: 'inventory', label: 'INVENTORY TRACKER', icon: Boxes },
          { id: 'launches', label: `LAUNCH RADAR (${launches.length})`, icon: Clock },
          { id: 'orders', label: `ORDERS (${orders.length})`, icon: ShoppingBag },
          { id: 'customers', label: `CUSTOMERS (${customers.length})`, icon: Users },
          { id: 'coupons', label: `COUPONS (${coupons.length})`, icon: Tag },
          { id: 'reviews', label: `REVIEWS (${reviews.length})`, icon: Star },
          { id: 'cms', label: 'SETTINGS & CMS', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-neutral-400 hover:text-white bg-white/[0.03] border border-white/5 hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-2">
              <span className="text-neutral-500 font-mono text-[10px] block">TOTAL REVENUE (BDT)</span>
              <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono">
                {formatBDT(metrics?.total_sales_bdt || 0)}
              </div>
              <p className="text-[11px] font-mono text-neutral-400 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Today: {formatBDT(metrics?.today_sales_bdt || 0)}</span>
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-2">
              <span className="text-neutral-500 font-mono text-[10px] block">TOTAL BLEZ ORDERS</span>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                {metrics?.total_orders || 0}
              </div>
              <p className="text-[11px] font-mono text-cyan-400">
                Pending Verification: {metrics?.orders_by_status?.Pending || 0}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-2">
              <span className="text-neutral-500 font-mono text-[10px] block">ORIGINAL PRODUCTS</span>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                {metrics?.total_products || 0}
              </div>
              <p className="text-[11px] font-mono text-emerald-400">
                Active in Store: {products.filter((p) => p.status === 'published').length}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-2">
              <span className="text-neutral-500 font-mono text-[10px] block">LOW STOCK ALERTS</span>
              <div className="text-2xl sm:text-3xl font-black text-pink-400 font-mono">
                {metrics?.low_stock_products || 0}
              </div>
              <p className="text-[11px] font-mono text-neutral-400">
                Registered Customers: {metrics?.total_customers || 0}
              </p>
            </div>
          </div>

          {/* Recent Orders Overview Table */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                RECENT BANGLADESH CUSTOMER ORDERS
              </h3>
              <button
                onClick={() => setActiveTab('orders')}
                className="text-xs font-mono text-amber-400 hover:underline cursor-pointer"
              >
                View all orders →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06] text-neutral-400">
                    <th className="pb-3">ORDER #</th>
                    <th className="pb-3">CUSTOMER</th>
                    <th className="pb-3">LOCATION</th>
                    <th className="pb-3">GATEWAY</th>
                    <th className="pb-3">TOTAL (৳)</th>
                    <th className="pb-3">PAYMENT</th>
                    <th className="pb-3">STATUS</th>
                    <th className="pb-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {orders.slice(0, 5).map((ord) => (
                    <tr key={ord.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 font-bold text-white">#{ord.order_number}</td>
                      <td className="py-3 text-neutral-300">{ord.customer_name}</td>
                      <td className="py-3 text-neutral-400">{ord.district}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded bg-white/[0.04] text-neutral-200 border border-white/[0.06]">
                          {ord.payment_method}
                        </span>
                      </td>
                      <td className="py-3 font-bold text-amber-400">{formatBDT(ord.total_bdt)}</td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ord.payment_status === 'Paid' || ord.payment_status === 'Manually verified'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {ord.payment_status}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-white text-[10px]">
                          {ord.order_status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedOrder(ord);
                            setActiveTab('orders');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 text-[10px] border border-white/[0.06] cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT CATALOG CRUD */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-white font-mono">BLEZ ORIGINAL PRODUCT CATALOG</h3>
              <p className="text-xs font-mono text-neutral-400">Add, edit, set BDT pricing, launch dates, and 3D properties.</p>
            </div>

            <button
              onClick={handleOpenNewProduct}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase flex items-center gap-1.5 hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Product</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video rounded-xl bg-black/60 overflow-hidden mb-3 border border-white/5">
                    <img
                      src={p.primary_image || p.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80'}
                      alt=""
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 left-2 flex gap-1">
                      <span className="px-2 py-0.5 rounded bg-black/80 backdrop-blur-sm text-amber-400 border border-amber-500/30 font-mono text-[10px] font-bold">
                        {p.status.toUpperCase()}
                      </span>
                      {p.is_featured === 1 && (
                        <span className="px-2 py-0.5 rounded bg-cyan-500/80 text-black font-mono text-[10px] font-bold">
                          FEATURED
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono text-neutral-400">{p.category_name || 'Original'} • SKU: {p.sku}</span>
                      <h4 className="text-sm font-bold text-white font-mono truncate">{p.name}</h4>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-sm font-bold text-amber-400">{formatBDT(p.base_price_bdt)}</span>
                      {p.compare_at_price_bdt && (
                        <span className="block text-[10px] text-neutral-500 line-through">
                          {formatBDT(p.compare_at_price_bdt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-neutral-400 line-clamp-2 mt-2 font-sans">
                    {p.tag_line || p.description}
                  </p>

                  <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-400">
                    <span>Stock: <strong className="text-white">{p.total_stock} units</strong></span>
                    <span>3D: <strong className="text-cyan-400">{p.three_d_model_type || 'Cube'}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => handleEditProduct(p)}
                    className="flex-1 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-neutral-200 font-mono text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Specs</span>
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(p.id, p.name)}
                    className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] hover:bg-red-500/20 text-neutral-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INVENTORY TRACKER */}
      {activeTab === 'inventory' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-white font-mono">WAREHOUSE INVENTORY (DHAKA HUB)</h3>
              <p className="text-xs font-mono text-neutral-400">Real-time stock deduction, variant SKUs, and low-stock thresholds.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] text-neutral-400">
                  <th className="pb-3">PRODUCT</th>
                  <th className="pb-3">SKU</th>
                  <th className="pb-3">VARIANT</th>
                  <th className="pb-3">LOCATION</th>
                  <th className="pb-3">AVAILABLE STOCK</th>
                  <th className="pb-3">THRESHOLD</th>
                  <th className="pb-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 font-bold text-white">{item.product_name}</td>
                    <td className="py-3 text-neutral-400">{item.variant_sku || item.product_sku}</td>
                    <td className="py-3 text-cyan-400">{item.variant_title || 'Standard'}</td>
                    <td className="py-3 text-neutral-400">{item.location}</td>
                    <td className="py-3">
                      <span
                        className={`font-bold ${
                          item.stock_quantity <= item.low_stock_threshold ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {item.stock_quantity} units
                      </span>
                    </td>
                    <td className="py-3 text-neutral-500">{item.low_stock_threshold}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={async () => {
                          const newQty = prompt('Enter new stock quantity:', String(item.stock_quantity));
                          if (newQty !== null && !isNaN(Number(newQty))) {
                            await apiRequest(`/admin/inventory/${item.id}/adjust`, {
                              method: 'PUT',
                              body: JSON.stringify({ stock_quantity: Number(newQty) }),
                            });
                            showToast('Stock adjusted');
                            loadAllAdminData();
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] text-neutral-300 text-[10px] cursor-pointer"
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: LAUNCH RADAR */}
      {activeTab === 'launches' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white font-mono">PRODUCT LAUNCH RADAR MANAGER</h3>
            <p className="text-xs font-mono text-neutral-400">
              Manage scheduled hardware releases, countdown timers, and VIP subscriber notifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {launches.map((launch) => (
              <div key={launch.id} className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4">
                <div className="flex gap-4">
                  <img
                    src={launch.primary_image || 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=200&q=80'}
                    alt=""
                    className="w-20 h-20 rounded-xl object-cover bg-white/[0.04] shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <span className="px-2 py-0.5 rounded bg-pink-500/20 border border-pink-500/30 text-pink-400 text-[10px] font-mono font-bold">
                      SCHEDULED LAUNCH
                    </span>
                    <h4 className="text-base font-bold text-white font-mono mt-1">{launch.name}</h4>
                    <p className="text-xs font-mono text-amber-400 font-bold">{formatBDT(launch.base_price_bdt)}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] flex justify-between items-center text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-neutral-500 block">LAUNCH TIME</span>
                    <span className="text-cyan-400 font-bold">{launch.launch_date} @ {launch.launch_time || '20:00'} BST</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-neutral-500 block">VIP RADAR SUBSCRIBERS</span>
                    <span className="text-emerald-400 font-bold">{launch.notify_subscribers_count} signed up</span>
                  </div>
                </div>

                <button
                  onClick={async () => {
                    if (confirm(`Instantly publish ${launch.name} to the store right now?`)) {
                      await apiRequest(`/admin/products/${launch.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: 'published', is_coming_soon: 0 }),
                      });
                      showToast(`${launch.name} is now LIVE on BLEZ store!`);
                      loadAllAdminData();
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-300 font-mono font-bold text-xs uppercase transition-colors cursor-pointer"
                >
                  ⚡ Trigger Immediate Launch
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: ORDERS & PAYMENT VERIFICATION */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-white font-mono">BANGLADESH ORDERS & PAYMENT VERIFICATION</h3>
              <p className="text-xs font-mono text-neutral-400">Verify customer bKash & Nagad TrxIDs, change status, and dispatch couriers.</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] text-neutral-400">
                  <th className="pb-3">ORDER #</th>
                  <th className="pb-3">CUSTOMER & PHONE</th>
                  <th className="pb-3">ADDRESS</th>
                  <th className="pb-3">PAYMENT</th>
                  <th className="pb-3">TRX ID</th>
                  <th className="pb-3">TOTAL (৳)</th>
                  <th className="pb-3">STATUS</th>
                  <th className="pb-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 font-bold text-white">#{ord.order_number}</td>
                    <td className="py-3.5">
                      <span className="font-bold text-neutral-200 block">{ord.customer_name}</span>
                      <span className="text-[11px] text-neutral-400">{ord.customer_phone}</span>
                    </td>
                    <td className="py-3.5 text-neutral-400 max-w-[160px] truncate">
                      {ord.delivery_address}, {ord.area}, {ord.district}
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded bg-white/[0.04] text-neutral-200 border border-white/[0.06]">
                        {ord.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 font-bold text-amber-400">
                      {ord.payment?.transaction_id || 'N/A'}
                    </td>
                    <td className="py-3.5 font-bold text-white">{formatBDT(ord.total_bdt)}</td>
                    <td className="py-3.5">
                      <select
                        value={ord.order_status}
                        onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                        className="bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none"
                      >
                        <option value="Pending" className="bg-[#050505] text-white">Pending</option>
                        <option value="Confirmed" className="bg-[#050505] text-white">Confirmed</option>
                        <option value="Processing" className="bg-[#050505] text-white">Processing</option>
                        <option value="Shipped" className="bg-[#050505] text-white">Shipped</option>
                        <option value="Delivered" className="bg-[#050505] text-white">Delivered</option>
                        <option value="Cancelled" className="bg-[#050505] text-white">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3.5 text-right space-x-2">
                      {ord.payment_status !== 'Paid' && (
                        <button
                          onClick={() => handleVerifyPayment(ord.id, 'Paid')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black font-bold text-[10px] hover:bg-emerald-400 cursor-pointer"
                        >
                          Verify Paid
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06] text-neutral-300 text-[10px] hover:bg-white/[0.08] cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Selected Order Drawer / Modal */}
          {selectedOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
              <div className="w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 font-mono text-xs max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
                  <div>
                    <h3 className="font-bold text-white text-base">ORDER #{selectedOrder.order_number}</h3>
                    <p className="text-neutral-400 text-[11px]">{new Date(selectedOrder.created_at).toLocaleString()}</p>
                  </div>
                  <button onClick={() => setSelectedOrder(null)} className="text-neutral-400 hover:text-white text-base cursor-pointer">✕</button>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Customer:</span>
                    <strong className="text-white">{selectedOrder.customer_name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Phone:</span>
                    <strong className="text-cyan-400">{selectedOrder.customer_phone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Email:</span>
                    <span className="text-neutral-300">{selectedOrder.customer_email || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Address:</span>
                    <span className="text-neutral-200 text-right max-w-xs">{selectedOrder.delivery_address}, {selectedOrder.area}, {selectedOrder.district}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Gateway:</span>
                    <strong className="text-white">{selectedOrder.payment_method}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">TrxID:</span>
                    <strong className="text-amber-400 text-sm">{selectedOrder.payment?.transaction_id || 'N/A'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Sender Mobile:</span>
                    <span className="text-white">{selectedOrder.payment?.sender_phone || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Payment Status:</span>
                    <strong className="text-emerald-400">{selectedOrder.payment_status}</strong>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-neutral-400 block">ORDERED HARDWARE:</span>
                  {selectedOrder.items?.map((item) => (
                    <div key={item.id} className="flex justify-between items-center p-2 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                      <span>{item.quantity}x {item.product_name} {item.variant_title ? `(${item.variant_title})` : ''}</span>
                      <strong className="text-white">{formatBDT(item.total_price_bdt)}</strong>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-2 border-t border-white/[0.06] font-bold text-sm">
                  <span>TOTAL BDT:</span>
                  <span className="text-amber-400 text-base">{formatBDT(selectedOrder.total_bdt)}</span>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleVerifyPayment(selectedOrder.id, 'Paid')}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-black font-bold uppercase cursor-pointer hover:bg-emerald-400 transition-colors"
                  >
                    Confirm Paid
                  </button>
                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Shipped')}
                    className="flex-1 py-2.5 rounded-xl bg-cyan-500 text-black font-bold uppercase cursor-pointer hover:bg-cyan-400 transition-colors"
                  >
                    Mark Shipped
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white font-mono">REGISTERED CUSTOMER DIRECTORY</h3>
            <p className="text-xs font-mono text-neutral-400">Customer account profiles, verified orders, and total lifetime spend in BDT.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] text-neutral-400">
                  <th className="pb-3">NAME</th>
                  <th className="pb-3">EMAIL</th>
                  <th className="pb-3">PHONE</th>
                  <th className="pb-3">ORDERS</th>
                  <th className="pb-3">TOTAL SPEND (৳)</th>
                  <th className="pb-3">JOINED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 font-bold text-white">{c.name}</td>
                    <td className="py-3 text-neutral-300">{c.email}</td>
                    <td className="py-3 text-neutral-400">{c.phone || 'N/A'}</td>
                    <td className="py-3 text-cyan-400 font-bold">{c.order_count || 0}</td>
                    <td className="py-3 text-amber-400 font-bold">{formatBDT(c.total_spend_bdt || 0)}</td>
                    <td className="py-3 text-neutral-500">{new Date(c.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: COUPONS */}
      {activeTab === 'coupons' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-white font-mono">PROMO CODES & DISCOUNT VOUCHERS</h3>
              <p className="text-xs font-mono text-neutral-400">Create percentage or flat BDT discount codes with minimum spend limits.</p>
            </div>

            <button
              onClick={() => setShowCouponModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs uppercase flex items-center gap-1.5 hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Promo Code</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {coupons.map((coup) => (
              <div key={coup.id} className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold text-sm">
                    {coup.code}
                  </span>
                  <span className="text-neutral-500">Used: {coup.times_used} / {coup.usage_limit}</span>
                </div>

                <div className="space-y-1 text-neutral-300">
                  <p>
                    Discount:{' '}
                    <strong className="text-white font-bold">
                      {coup.discount_type === 'percentage' ? `${coup.discount_value}%` : formatBDT(coup.discount_value)}
                    </strong>
                  </p>
                  <p>Min Order: {formatBDT(coup.min_order_bdt)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Coupon Modal */}
          {showCouponModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
              <div className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 space-y-4 font-mono text-xs shadow-2xl">
                <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
                  <h3 className="font-bold text-white text-sm">CREATE BLEZ PROMO CODE</h3>
                  <button onClick={() => setShowCouponModal(false)} className="text-neutral-400 hover:text-white cursor-pointer">✕</button>
                </div>

                <form onSubmit={handleCreateCoupon} className="space-y-3">
                  <div>
                    <label className="block text-neutral-400 mb-1">COUPON CODE</label>
                    <input
                      type="text"
                      required
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BLEZDHAKA"
                      className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-amber-400 font-bold uppercase focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-400 mb-1">TYPE</label>
                      <select
                        value={couponType}
                        onChange={(e: any) => setCouponType(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                      >
                        <option value="percentage" className="bg-[#050505] text-white">Percentage (%)</option>
                        <option value="fixed" className="bg-[#050505] text-white">Fixed BDT (৳)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-neutral-400 mb-1">VALUE</label>
                      <input
                        type="number"
                        required
                        value={couponValue}
                        onChange={(e) => setCouponValue(Number(e.target.value))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-400 mb-1">MIN ORDER (৳)</label>
                      <input
                        type="number"
                        value={couponMinOrder}
                        onChange={(e) => setCouponMinOrder(Number(e.target.value))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-400 mb-1">USAGE LIMIT</label>
                      <input
                        type="number"
                        value={couponLimit}
                        onChange={(e) => setCouponLimit(Number(e.target.value))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold uppercase tracking-wider hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    Save Promo Code
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 8: REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white font-mono">PRODUCT REVIEWS MODERATION</h3>
            <p className="text-xs font-mono text-neutral-400">Approve or reject customer submitted reviews.</p>
          </div>

          <div className="space-y-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white font-mono text-xs">{rev.customer_name}</span>
                    <span className="text-amber-400 font-mono text-xs">★ {rev.rating}/5</span>
                    <span className="text-neutral-500 text-[10px] font-mono">{rev.product_name}</span>
                  </div>
                  {rev.title && <h5 className="font-bold text-xs text-neutral-200">{rev.title}</h5>}
                  <p className="text-xs text-neutral-400">{rev.review_text}</p>
                </div>

                <div className="flex gap-2 shrink-0">
                  {rev.status !== 'approved' && (
                    <button
                      onClick={() => handleReviewAction(rev.id, 'approved')}
                      className="px-3 py-1 rounded-lg bg-emerald-500 text-black font-mono font-bold text-xs cursor-pointer hover:bg-emerald-400"
                    >
                      Approve
                    </button>
                  )}
                  {rev.status !== 'rejected' && (
                    <button
                      onClick={() => handleReviewAction(rev.id, 'rejected')}
                      className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 font-mono font-bold text-xs cursor-pointer hover:bg-red-500/30"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: SETTINGS & CMS */}
      {activeTab === 'cms' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white font-mono">STORE CONFIGURATION & CMS</h3>
            <p className="text-xs font-mono text-neutral-400">Modify store headline, announcement ticker, bKash & Nagad merchant numbers, and delivery pricing.</p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-6 font-mono text-xs max-w-2xl">
            <div className="space-y-4 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
              <h4 className="font-bold text-amber-400 text-sm">HOMEPAGE HERO CMS</h4>
              <div>
                <label className="block text-neutral-400 mb-1">HERO HEADLINE</label>
                <input
                  type="text"
                  value={cmsHeroTitle}
                  onChange={(e) => setCmsHeroTitle(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">HERO SUBTITLE</label>
                <textarea
                  rows={2}
                  value={cmsHeroSubtitle}
                  onChange={(e) => setCmsHeroSubtitle(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">ANNOUNCEMENT BAR TEXT</label>
                <input
                  type="text"
                  value={cmsAnnouncement}
                  onChange={(e) => setCmsAnnouncement(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="space-y-4 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
              <h4 className="font-bold text-cyan-400 text-sm">PAYMENT GATEWAY CONFIGURATION</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-400 mb-1">bKash MERCHANT / RECIPIENT NUMBER</label>
                  <input
                    type="text"
                    value={cmsBkash}
                    onChange={(e) => setCmsBkash(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Nagad MERCHANT / RECIPIENT NUMBER</label>
                  <input
                    type="text"
                    value={cmsNagad}
                    onChange={(e) => setCmsNagad(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
              <h4 className="font-bold text-pink-400 text-sm">BANGLADESH COURIER DELIVERY FEES</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-400 mb-1">INSIDE DHAKA DELIVERY FEE (৳)</label>
                  <input
                    type="number"
                    value={cmsDeliveryDhaka}
                    onChange={(e) => setCmsDeliveryDhaka(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">OUTSIDE DHAKA DELIVERY FEE (৳)</label>
                  <input
                    type="number"
                    value={cmsDeliveryOutside}
                    onChange={(e) => setCmsDeliveryOutside(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-amber-500 text-black font-bold uppercase tracking-wider hover:bg-amber-400 flex items-center gap-2 cursor-pointer transition-colors shadow-lg shadow-amber-500/20"
            >
              <Save className="w-4 h-4" />
              <span>Save CMS & Payment Settings</span>
            </button>
          </form>
        </div>
      )}

      {/* CREATE / EDIT PRODUCT MODAL */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 font-mono text-xs my-8 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">
                  {editingProductId ? 'EDIT BLEZ ORIGINAL PRODUCT' : 'LAUNCH NEW BLEZ ORIGINAL PRODUCT'}
                </h3>
                <p className="text-neutral-400 text-[11px]">Configure tooling parameters, 3D model properties, and pricing in ৳.</p>
              </div>
              <button onClick={() => setShowProductModal(false)} className="text-neutral-400 hover:text-white text-base cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-400 mb-1">PRODUCT NAME *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Zenith-X Monolith"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="e.g. BLZ-ZENITH-01"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500 uppercase"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-400 mb-1">TAGLINE / SHORT HOOK</label>
                  <input
                    type="text"
                    value={prodTagLine}
                    onChange={(e) => setProdTagLine(e.target.value)}
                    placeholder="e.g. Flagship Spatial Beryllium Acoustic System"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-400 mb-1">DETAILED ARCHITECTURAL DESCRIPTION *</label>
                  <textarea
                    rows={3}
                    required
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Engineering story, driver characteristics, tactile materials..."
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">BASE PRICE (BDT ৳) *</label>
                  <input
                    type="number"
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-amber-400 font-bold text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">COMPARE-AT PRICE (BDT ৳ FOR DISCOUNT)</label>
                  <input
                    type="number"
                    value={prodComparePrice}
                    onChange={(e) => setProdComparePrice(Number(e.target.value))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-neutral-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">CATEGORY *</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#050505] text-white">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">TOTAL INVENTORY STOCK *</label>
                  <input
                    type="number"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">PUBLICATION STATUS</label>
                  <select
                    value={prodStatus}
                    onChange={(e) => setProdStatus(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                  >
                    <option value="published" className="bg-[#050505] text-white">Published (Live in Store)</option>
                    <option value="coming_soon" className="bg-[#050505] text-white">Coming Soon (Radar Only)</option>
                    <option value="draft" className="bg-[#050505] text-white">Draft (Admin Only)</option>
                    <option value="unpublished" className="bg-[#050505] text-white">Unpublished</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">3D MODEL TYPE</label>
                  <select
                    value={prod3DType}
                    onChange={(e) => setProd3DType(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-cyan-400 font-bold focus:outline-none"
                  >
                    <option value="audio_pod" className="bg-[#050505] text-cyan-400">Audio Pod / TWS Earbuds</option>
                    <option value="smart_watch" className="bg-[#050505] text-cyan-400">Smart Watch Dial</option>
                    <option value="speaker_cylinder" className="bg-[#050505] text-cyan-400">Acoustic Cylinder Speaker</option>
                    <option value="drone_cyber" className="bg-[#050505] text-cyan-400">Cybernetic Drone Quad</option>
                    <option value="cyber_cube" className="bg-[#050505] text-cyan-400">Tactical Cyber Monolith</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-400 mb-1">HIGH-RES IMAGE URL</label>
                  <input
                    type="url"
                    value={prodImageUrl}
                    onChange={(e) => setProdImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodIsFeatured}
                      onChange={(e) => setProdIsFeatured(e.target.checked)}
                      className="accent-amber-500 w-4 h-4"
                    />
                    <span>Featured on Homepage</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodIsNew}
                      onChange={(e) => setProdIsNew(e.target.checked)}
                      className="accent-cyan-500 w-4 h-4"
                    />
                    <span>Mark as New Launch</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodIsComingSoon}
                      onChange={(e) => setProdIsComingSoon(e.target.checked)}
                      className="accent-pink-500 w-4 h-4"
                    />
                    <span>Scheduled Coming Soon</span>
                  </label>
                </div>

                {prodIsComingSoon && (
                  <>
                    <div>
                      <label className="block text-neutral-400 mb-1">LAUNCH DATE (YYYY-MM-DD)</label>
                      <input
                        type="date"
                        value={prodLaunchDate}
                        onChange={(e) => setProdLaunchDate(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-400 mb-1">LAUNCH TIME (HH:MM)</label>
                      <input
                        type="text"
                        value={prodLaunchTime}
                        onChange={(e) => setProdLaunchTime(e.target.value)}
                        placeholder="20:00"
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="flex-1 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-neutral-400 font-bold uppercase hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-amber-500 text-black font-bold uppercase tracking-wider hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  Save & Publish to Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
