import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext.js';
import { Product, ProductLaunch } from '../types.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import { Hero3DCanvas } from '../components/3d/Hero3DCanvas.js';
import {
  ArrowRight,
  Sparkles,
  Zap,
  ShieldCheck,
  Cpu,
  Truck,
  Heart,
  Clock,
  Bell,
  Star,
  CheckCircle2,
  ChevronRight,
  Flame,
  Layers
} from 'lucide-react';
import { motion } from 'motion/react';

interface HomeViewProps {
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const { addToCart, toggleWishlist, isWishlisted, showToast } = useStore();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [launches, setLaunches] = useState<ProductLaunch[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [homepageData, setHomepageData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [launchNotifyEmail, setLaunchNotifyEmail] = useState('');
  const [notifyTargetId, setNotifyTargetId] = useState<string | null>(null);

  useEffect(() => {
    async function loadHome() {
      try {
        const [prodRes, launchRes, catRes, homeRes] = await Promise.all([
          apiRequest<{ products: Product[] }>('/products'),
          apiRequest<{ launches: ProductLaunch[] }>('/launches'),
          apiRequest<{ categories: any[] }>('/categories'),
          apiRequest<{ sections: Record<string, any> }>('/homepage')
        ]);

        const prods = prodRes.products || [];
        setFeaturedProducts(prods.filter((p) => p.is_featured === 1));
        setNewProducts(prods.filter((p) => p.is_new === 1));
        setLaunches(launchRes.launches || []);
        setCategories(catRes.categories || []);
        setHomepageData(homeRes.sections || null);
      } catch (err) {
        console.error('Failed to load home page data', err);
      } finally {
        setLoading(false);
      }
    }
    loadHome();
  }, []);

  const handleNotifyLaunch = async (productId: string) => {
    if (!launchNotifyEmail) {
      showToast('Please enter your email to receive launch notification', 'info');
      return;
    }
    try {
      await apiRequest(`/launches/${productId}/notify`, {
        method: 'POST',
        body: JSON.stringify({ email: launchNotifyEmail }),
      });
      showToast("Registered for priority launch radar notification!");
      setLaunchNotifyEmail('');
      setNotifyTargetId(null);
    } catch (e: any) {
      showToast(e.message || 'Notification registration failed', 'error');
    }
  };

  const heroConfig = homepageData?.hero || {};

  return (
    <div className="space-y-16 sm:space-y-24 pb-20 overflow-hidden">
      
      {/* 1. HERO SECTION WITH 3D CANVAS */}
      <section className="relative pt-6 sm:pt-12 pb-12 sm:pb-20 border-b border-white/[0.06] bg-gradient-to-b from-[#0a0c10] via-[#050505] to-[#050505]">
        {/* Ambient Glow Orbs */}
        <div className="absolute top-10 left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Brand Statement & CTA */}
            <div className="lg:col-span-6 space-y-6 text-left z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>{heroConfig?.config?.badge_text || 'ORIGINAL PRODUCT BRAND • EST. 2026'}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white font-mono leading-[1.1]">
                {heroConfig?.title || 'PRECISION ARCHITECTED IN DHAKA.'}
              </h1>

              <p className="text-neutral-400 text-sm sm:text-base leading-relaxed max-w-xl">
                {heroConfig?.subtitle ||
                  'BLEZ is an original Bangladeshi digital hardware brand. We forge monolithic acoustics, cybernetic timepieces, and high-performance tactile gear for the next generation.'}
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => onNavigate('shop')}
                  className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black font-bold text-xs font-mono tracking-wider uppercase hover:brightness-110 shadow-xl shadow-amber-500/20 flex items-center gap-2.5 transition-all cursor-pointer"
                >
                  <span>{heroConfig?.cta_text || 'EXPLORE BLEZ CREATIONS'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById('launches');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                    else onNavigate('launches');
                  }}
                  className="px-5 py-3.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-cyan-400/40 text-cyan-300 font-bold text-xs font-mono tracking-wider uppercase backdrop-blur-sm transition-all cursor-pointer flex items-center gap-2"
                >
                  <Flame className="w-4 h-4 text-cyan-400" />
                  <span>UPCOMING LAUNCHES</span>
                </button>
              </div>

              {/* Fast Trust Indicators */}
              <div className="pt-6 border-t border-white/[0.06] grid grid-cols-3 gap-4 text-left font-mono">
                <div>
                  <p className="text-base sm:text-lg font-black text-white">100%</p>
                  <p className="text-[10px] text-neutral-400">Original Tooling</p>
                </div>
                <div>
                  <p className="text-base sm:text-lg font-black text-cyan-400">48-Hour</p>
                  <p className="text-[10px] text-neutral-400">Dhaka Dispatch</p>
                </div>
                <div>
                  <p className="text-base sm:text-lg font-black text-amber-400">৳0</p>
                  <p className="text-[10px] text-neutral-400">Hidden Fees</p>
                </div>
              </div>
            </div>

            {/* Right Column: 3D Interactive Canvas */}
            <div className="lg:col-span-6 z-10">
              <Hero3DCanvas />
            </div>

          </div>
        </div>
      </section>

      {/* 2. FEATURED BLEZ ORIGINALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-amber-400 uppercase tracking-wider mb-1">
              <Zap className="w-3.5 h-3.5" />
              <span>Flagship Hardware</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-wide">
              FEATURED BLEZ ORIGINALS
            </h2>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="text-xs font-mono text-neutral-400 hover:text-amber-400 flex items-center gap-1 transition-colors self-start sm:self-auto"
          >
            <span>View all products</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.slice(0, 3).map((product) => (
            <div
              key={product.id}
              className="group relative bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden hover:border-white/15 transition-all duration-300 flex flex-col justify-between shadow-xl backdrop-blur-sm"
            >
              {/* Top Media Area */}
              <div className="relative aspect-[4/3] bg-neutral-950 overflow-hidden cursor-pointer" onClick={() => onNavigate('product', product.slug)}>
                <img
                  src={product.primary_image || product.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80'}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {product.discount_percent > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-black font-mono font-bold text-[10px] uppercase tracking-wider shadow-sm">
                      -{product.discount_percent}% OFF
                    </span>
                  )}
                  {product.is_new === 1 && (
                    <span className="px-2.5 py-1 rounded-lg bg-cyan-500 text-black font-mono font-bold text-[10px] uppercase tracking-wider shadow-sm">
                      NEW LAUNCH
                    </span>
                  )}
                </div>

                {/* Wishlist Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(product);
                  }}
                  className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md border transition-all ${
                    isWishlisted(product.id)
                      ? 'bg-pink-500/20 border-pink-500/50 text-pink-400'
                      : 'bg-black/60 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-pink-400' : ''}`} />
                </button>
              </div>

              {/* Content Area */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-[11px] font-mono text-neutral-400 mb-1">
                    {product.category_name || 'BLEZ Original'}
                  </div>
                  <h3
                    onClick={() => onNavigate('product', product.slug)}
                    className="text-base font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1 cursor-pointer"
                  >
                    {product.name}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                    {product.tag_line || product.description}
                  </p>
                </div>

                {/* Price & Actions */}
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <div>
                    <div className="text-lg font-black text-white font-mono">
                      {formatBDT(product.base_price_bdt)}
                    </div>
                    {product.compare_at_price_bdt && (
                      <div className="text-xs text-neutral-500 line-through font-mono">
                        {formatBDT(product.compare_at_price_bdt)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onNavigate('product', product.slug)}
                      className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-neutral-200 text-xs font-mono transition-colors border border-white/5"
                    >
                      3D & Specs
                    </button>
                    <button
                      onClick={() => addToCart(product)}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs font-mono hover:bg-amber-400 transition-colors uppercase tracking-wider shadow-sm shadow-amber-500/10"
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. PRODUCT LAUNCH RADAR & COUNTDOWNS */}
      <section id="launches" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-cyan-950/20 via-[#0a0c10] to-[#050505] border border-cyan-500/20 relative overflow-hidden backdrop-blur-sm">
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs mb-2">
                <Clock className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                <span>OFFICIAL BLEZ LAUNCH RADAR</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-white font-mono tracking-tight">
                UPCOMING LIMITED DROPS
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl">
                Strict limited original batches manufactured in Dhaka. Once the countdown timer reaches zero, the product becomes purchasable instantly.
              </p>
            </div>

            <button
              onClick={() => onNavigate('launches')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-mono text-neutral-300 hover:text-white hover:border-white/20 transition-all self-start md:self-auto"
            >
              All Scheduled Launches
            </button>
          </div>

          {launches.length === 0 ? (
            <div className="p-8 text-center bg-white/[0.02] rounded-2xl border border-white/[0.06] text-xs font-mono text-neutral-400">
              No upcoming drops scheduled currently. All existing BLEZ products are in stock!
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {launches.slice(0, 2).map((launch) => (
                <div
                  key={launch.id}
                  className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex flex-col sm:flex-row gap-6 items-center backdrop-blur-sm"
                >
                  <div className="w-full sm:w-40 aspect-square rounded-xl bg-neutral-900 border border-white/5 overflow-hidden shrink-0">
                    <img
                      src={launch.primary_image || 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=600&q=80'}
                      alt={launch.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-pink-500/20 text-pink-400 border border-pink-500/30 text-[10px] font-mono font-bold uppercase">
                        COMING SOON
                      </span>
                      <h4 className="text-base font-bold text-white font-mono mt-1 truncate">
                        {launch.name}
                      </h4>
                      <p className="text-xs text-neutral-400 line-clamp-2 mt-0.5">
                        {launch.tag_line || launch.description}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between font-mono text-xs">
                      <div>
                        <span className="text-[10px] text-neutral-500 block">TARGET LAUNCH</span>
                        <span className="text-cyan-400 font-bold">
                          {launch.launch_date} @ {launch.launch_time || '20:00'} BST
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-neutral-500 block">EST. PRICE</span>
                        <span className="text-amber-400 font-bold">{formatBDT(launch.base_price_bdt)}</span>
                      </div>
                    </div>

                    {/* Notify Form */}
                    {notifyTargetId === launch.id ? (
                      <div className="flex gap-2">
                        <input
                          type="email"
                          placeholder="Your email address"
                          value={launchNotifyEmail}
                          onChange={(e) => setLaunchNotifyEmail(e.target.value)}
                          className="flex-1 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-cyan-400"
                        />
                        <button
                          onClick={() => handleNotifyLaunch(launch.id)}
                          className="px-3 py-1.5 rounded-xl bg-cyan-500 text-black font-mono font-bold text-xs hover:bg-cyan-400 transition-colors"
                        >
                          Notify
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <button
                          onClick={() => setNotifyTargetId(launch.id)}
                          className="flex-1 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-semibold hover:bg-cyan-500/20 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          <span>Get VIP Launch Alert</span>
                        </button>
                        <button
                          onClick={() => onNavigate('product', launch.slug)}
                          className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-mono text-neutral-300 hover:text-white"
                        >
                          Preview
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. PRODUCT CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Product Divisions</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-wide">
            BLEZ PRODUCT FAMILIES
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => onNavigate('shop', cat.slug)}
              className="group relative h-72 rounded-2xl bg-neutral-900 border border-white/[0.06] overflow-hidden cursor-pointer shadow-xl hover:border-white/20 transition-all"
            >
              <img
                src={cat.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80'}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-60 group-hover:opacity-80"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/50 to-transparent" />

              <div className="absolute bottom-0 inset-x-0 p-6 flex flex-col justify-end">
                <span className="text-[10px] font-mono text-amber-400 uppercase tracking-widest mb-1">
                  BLEZ DIVISION
                </span>
                <h3 className="text-xl font-bold text-white font-mono group-hover:text-amber-400 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                  {cat.description}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-mono text-cyan-400 font-bold group-hover:translate-x-1 transition-transform">
                  <span>Explore Division</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. WHY BLEZ (BRAND MANIFESTO) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-white/[0.02] border border-white/[0.06] text-neutral-100 backdrop-blur-sm">
          <div className="max-w-3xl space-y-4 mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs">
              <Cpu className="w-3.5 h-3.5" />
              <span>THE BLEZ ENGINEERING STANDARD</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black font-mono tracking-tight text-white">
              WHY WE REJECT GENERIC DROPSHIPPING.
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              We started BLEZ with a singular mission: to forge a genuine Bangladeshi digital hardware house. Every driver curve, milled enclosure, and firmware telemetry is engineered specifically for our community with uncompromising craftsmanship.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Cpu className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-white font-mono">Original Tooling</h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Zero white-label rebadges. Every unit comes from custom CAD dies and beryllium acoustic driver configurations.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-white font-mono">1-Year Rapid Warranty</h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Direct doorstep replacement warranty across Bangladesh with zero hassle and verified tracking.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 font-mono font-bold">
                ৳
              </div>
              <h4 className="font-bold text-sm text-white font-mono">bKash & Nagad Verified</h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Seamless real-time mobile banking verification with automated SMS alerts and tamper-proof digital receipts.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Truck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-white font-mono">Dhaka Fast Courier</h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Next-day delivery in Dhaka Metro and 48-72h nationwide courier in tamper-evident BLEZ security boxes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. VERIFIED CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 font-mono text-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <span>VERIFIED OWNER FEEDBACK</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-mono">
            VOICES OF THE BLEZ COMMUNITY
          </h2>
          <p className="text-xs text-neutral-400">
            Real reviews from verified purchasers across Dhaka, Chattogram, Sylhet, and beyond.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" /> Verified Buyer
              </span>
            </div>
            <h4 className="text-sm font-bold text-white font-mono">
              "Outstanding Soundstage & ANC for Dhaka Commute"
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              "I was blown away by the clarity and ANC depth of the Zenith-X. Better sound tuning than many imported 15k TWS. Delivered to Banani in 24 hours via bKash payment verification."
            </p>
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-500">
              <span className="text-neutral-300">Fahim Rahman</span>
              <span>Dhaka, BD</span>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" /> Verified Buyer
              </span>
            </div>
            <h4 className="text-sm font-bold text-white font-mono">
              "Cyberpunk masterpiece on the wrist"
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              "The stainless steel chassis is heavy and feels luxurious. The AMOLED screen is super sharp under direct Bangladesh sunlight. Battery easily lasts 12+ days."
            </p>
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-500">
              <span className="text-neutral-300">Saadman Sakib</span>
              <span>Chattogram, BD</span>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" /> Verified Buyer
              </span>
            </div>
            <h4 className="text-sm font-bold text-white font-mono">
              "Bespoke packaging and instant bKash processing"
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              "The unboxing experience feels like high-end Scandinavian hardware. Love the dark metallic finish on the Quantum 360 speaker cylinder."
            </p>
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-500">
              <span className="text-neutral-300">Nusrat Jahan</span>
              <span>Sylhet, BD</span>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
