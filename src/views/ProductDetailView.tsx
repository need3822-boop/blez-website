import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext.js';
import { Product, ProductVariant, Review } from '../types.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import { Product3DViewer } from '../components/3d/Product3DViewer.js';
import {
  Heart,
  ShoppingBag,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  Sparkles,
  CheckCircle2,
  Clock,
  Bell,
  ArrowRight,
  Layers,
  Cpu,
  ChevronRight,
  Send
} from 'lucide-react';

interface ProductDetailViewProps {
  slug: string;
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({ slug, onNavigate }) => {
  const { addToCart, toggleWishlist, isWishlisted, user, showToast } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMediaTab, setActiveMediaTab] = useState<'photos' | '3d'>('photos');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [notifyEmail, setNotifyEmail] = useState('');
  
  // Review Form State
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewName, setReviewName] = useState(user?.name || '');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const data = await apiRequest<{ product: Product }>(`/products/${slug}`);
        if (data.product) {
          setProduct(data.product);
          if (data.product.variants && data.product.variants.length > 0) {
            setSelectedVariant(data.product.variants[0]);
          }
        }
      } catch (err: any) {
        showToast(err.message || 'Product not found', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center font-mono text-xs text-neutral-400 animate-pulse">
        Accessing BLEZ Product Telemetry...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-white font-mono">Product not found</h2>
        <button
          onClick={() => onNavigate('shop')}
          className="px-4 py-2 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs"
        >
          Return to Store
        </button>
      </div>
    );
  }

  // Derived specs & features
  let specsObj: Record<string, string> = {};
  if (typeof product.detailed_specs === 'string') {
    try {
      specsObj = JSON.parse(product.detailed_specs);
    } catch {}
  } else if (product.detailed_specs) {
    specsObj = product.detailed_specs;
  }

  let featuresList: string[] = [];
  if (typeof product.features_json === 'string') {
    try {
      featuresList = JSON.parse(product.features_json);
    } catch {}
  } else if (Array.isArray(product.features_json)) {
    featuresList = product.features_json;
  }

  const images = product.images && product.images.length > 0
    ? product.images
    : [{ id: '1', product_id: product.id, image_url: product.primary_image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80', is_primary: 1, sort_order: 0 }];

  const currentPrice = selectedVariant?.price_override_bdt || product.base_price_bdt;
  const availableStock = selectedVariant ? selectedVariant.stock : product.total_stock;

  const handleBuyNow = () => {
    addToCart(product, selectedVariant, quantity);
    onNavigate('checkout');
  };

  const handleNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail) return;
    try {
      await apiRequest(`/launches/${product.id}/notify`, {
        method: 'POST',
        body: JSON.stringify({ email: notifyEmail }),
      });
      showToast('You are registered for VIP launch alerts!');
      setNotifyEmail('');
    } catch (err: any) {
      showToast(err.message || 'Notification failed', 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      await apiRequest(`/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle,
          review_text: reviewText,
          customer_name: reviewName || 'Verified BLEZ Owner',
        }),
      });
      showToast('Thank you! Your verified review has been submitted for moderation.');
      setReviewText('');
      setReviewTitle('');
    } catch (e: any) {
      showToast(e.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">
      
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs font-mono text-neutral-400">
        <button onClick={() => onNavigate('home')} className="hover:text-white">HOME</button>
        <ChevronRight className="w-3 h-3 text-neutral-600" />
        <button onClick={() => onNavigate('shop')} className="hover:text-white">STORE</button>
        {product.category_name && (
          <>
            <ChevronRight className="w-3 h-3 text-neutral-600" />
            <button onClick={() => onNavigate('shop', product.category_slug)} className="hover:text-white">
              {product.category_name.toUpperCase()}
            </button>
          </>
        )}
        <ChevronRight className="w-3 h-3 text-neutral-600" />
        <span className="text-amber-400 truncate max-w-[200px]">{product.name}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        
        {/* Left Col: Media Gallery / 3D Canvas */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Media Mode Tabs */}
          <div className="flex items-center gap-2 p-1 bg-white/[0.03] rounded-xl border border-white/10 font-mono text-xs w-fit">
            <button
              onClick={() => setActiveMediaTab('photos')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all ${
                activeMediaTab === 'photos'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              HIGH-RES GALLERY ({images.length})
            </button>
            <button
              onClick={() => setActiveMediaTab('3d')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeMediaTab === '3d'
                  ? 'bg-cyan-500 text-black shadow-md'
                  : 'text-cyan-400 hover:text-cyan-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>3D INTERACTIVE VIEWER</span>
            </button>
          </div>

          {/* Active Display */}
          {activeMediaTab === 'photos' ? (
            <div className="space-y-4">
              {/* Main Photo */}
              <div className="relative aspect-[4/3] sm:aspect-[16/11] bg-neutral-950 rounded-2xl border border-white/[0.06] overflow-hidden shadow-2xl">
                <img
                  src={images[activeImageIndex]?.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />

                {/* Floating Badges */}
                <div className="absolute top-4 left-4 flex flex-col gap-1.5">
                  {product.discount_percent > 0 && (
                    <span className="px-3 py-1 rounded-lg bg-amber-500 text-black font-mono font-bold text-xs uppercase shadow-sm">
                      -{product.discount_percent}% OFF
                    </span>
                  )}
                  {product.is_coming_soon === 1 && (
                    <span className="px-3 py-1 rounded-lg bg-pink-500 text-white font-mono font-bold text-xs uppercase shadow-sm">
                      COMING SOON
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {images.map((img, idx) => (
                    <button
                      key={img.id || idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-20 h-20 rounded-xl bg-neutral-950 border overflow-hidden shrink-0 transition-all ${
                        activeImageIndex === idx
                          ? 'border-amber-500 ring-2 ring-amber-500/30 scale-105'
                          : 'border-white/10 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img.image_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Product3DViewer
              modelType={product.three_d_model_type || 'cyber_cube'}
              primaryColor={product.three_d_primary_color || '#06b6d4'}
              productName={product.name}
            />
          )}

          {/* Quick Fast Facts */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] grid grid-cols-3 gap-4 text-center font-mono text-xs backdrop-blur-sm">
            <div>
              <span className="text-neutral-500 block text-[10px]">ORIGIN</span>
              <strong className="text-neutral-200">Dhaka Engineered</strong>
            </div>
            <div>
              <span className="text-neutral-500 block text-[10px]">WARRANTY</span>
              <strong className="text-cyan-400">1-Year Rapid Repair</strong>
            </div>
            <div>
              <span className="text-neutral-500 block text-[10px]">CURRENCY</span>
              <strong className="text-amber-400">BDT (৳) Official</strong>
            </div>
          </div>
        </div>

        {/* Right Col: Product Info & Order Action Box */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">
                {product.category_name || 'BLEZ ORIGINAL'}
              </span>
              <span className="text-[11px] font-mono text-neutral-500">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
              {product.name}
            </h1>

            {product.tag_line && (
              <p className="text-sm text-neutral-300 font-mono">
                {product.tag_line}
              </p>
            )}

            {/* Ratings Bar */}
            <div className="flex items-center gap-2 pt-1">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(product.average_rating || 5) ? 'fill-amber-400' : 'text-neutral-700'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-mono text-neutral-400">
                {product.average_rating ? product.average_rating.toFixed(1) : '5.0'} ({product.review_count || 3} verified reviews)
              </span>
            </div>
          </div>

          {/* Pricing Box */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between backdrop-blur-sm">
            <div>
              <span className="text-[10px] font-mono text-neutral-400 block">PRICE (BDT)</span>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                  {formatBDT(currentPrice)}
                </span>
                {product.compare_at_price_bdt && (
                  <span className="text-sm text-neutral-500 line-through font-mono">
                    {formatBDT(product.compare_at_price_bdt)}
                  </span>
                )}
              </div>
            </div>

            {product.discount_percent > 0 && (
              <div className="text-right">
                <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono font-bold text-xs">
                  Save {product.discount_percent}%
                </span>
              </div>
            )}
          </div>

          {/* Coming Soon Radar Box (If Product is scheduled) */}
          {product.is_coming_soon === 1 && (
            <div className="p-5 rounded-2xl bg-pink-950/20 border border-pink-500/30 space-y-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-pink-400 font-mono text-xs font-bold">
                <Clock className="w-4 h-4" />
                <span>SCHEDULED LAUNCH: {product.launch_date} @ {product.launch_time || '20:00'} BST</span>
              </div>
              <p className="text-xs text-neutral-400">
                This item is currently undergoing factory calibration in Dhaka. Register below to be notified instantly when stock drops.
              </p>
              <form onSubmit={handleNotify} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter email for VIP alert"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  className="flex-1 bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-pink-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-pink-500 text-white font-mono font-bold text-xs hover:bg-pink-400 transition-colors uppercase tracking-wider"
                >
                  Notify Me
                </button>
              </form>
            </div>
          )}

          {/* Variants Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <label className="block text-xs font-mono text-neutral-400">
                SELECT HARDWARE VARIANT:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => setSelectedVariant(variant)}
                    className={`p-3 rounded-xl border text-left transition-all font-mono text-xs ${
                      selectedVariant?.id === variant.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 shadow-md ring-1 ring-amber-500/30'
                        : 'bg-white/[0.02] border-white/[0.06] text-neutral-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{variant.title}</span>
                      {variant.color_hex && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-neutral-700"
                          style={{ backgroundColor: variant.color_hex }}
                        />
                      )}
                    </div>
                    <div className="text-[10px] text-neutral-500 mt-1 flex items-center justify-between">
                      <span>Stock: {variant.stock} units</span>
                      {variant.price_override_bdt && (
                        <span className="text-amber-400 font-bold">{formatBDT(variant.price_override_bdt)}</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Stock Status */}
          {product.is_coming_soon !== 1 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-400">ORDER QUANTITY:</span>
                <span className={availableStock > 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                  {availableStock > 0 ? `In Stock (${availableStock} available)` : 'Sold Out'}
                </span>
              </div>

              {availableStock > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-white/10 rounded-xl bg-white/[0.03] p-1">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-1.5 text-neutral-400 hover:text-white font-mono text-sm"
                    >
                      -
                    </button>
                    <span className="px-4 text-xs font-mono font-bold text-white">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(Math.min(availableStock, quantity + 1))}
                      className="px-3 py-1.5 text-neutral-400 hover:text-white font-mono text-sm"
                    >
                      +
                    </button>
                  </div>

                  <span className="text-xs font-mono text-neutral-400">
                    Total: <strong className="text-amber-400 font-bold">{formatBDT(currentPrice * quantity)}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Primary Action Buttons */}
          {product.is_coming_soon !== 1 && availableStock > 0 ? (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => addToCart(product, selectedVariant, quantity)}
                  className="py-3.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-500 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                  <span>ADD TO BAG</span>
                </button>

                <button
                  onClick={handleBuyNow}
                  className="py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black font-mono font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 hover:brightness-110 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>BUY NOW</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => toggleWishlist(product)}
                className={`w-full py-2.5 rounded-xl border text-xs font-mono transition-all flex items-center justify-center gap-2 ${
                  isWishlisted(product.id)
                    ? 'bg-pink-500/10 border-pink-500/40 text-pink-300'
                    : 'bg-white/[0.02] border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isWishlisted(product.id) ? 'fill-pink-400 text-pink-400' : ''}`} />
                <span>{isWishlisted(product.id) ? 'Saved in BLEZ Wishlist' : 'Add to Wishlist'}</span>
              </button>
            </div>
          ) : null}

          {/* Trust Guarantees */}
          <div className="pt-4 border-t border-white/[0.06] space-y-2.5 text-xs font-mono text-neutral-400">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>1-Year Official Replacement Warranty in Bangladesh</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Instant bKash & Nagad Transaction Verification</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Next-Day Dispatch in Dhaka Metro (48h Nationwide)</span>
            </div>
          </div>
        </div>

      </div>

      {/* Product Description & Technical Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 border-t border-white/[0.06]">
        
        {/* Left: Narrative & Features */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white font-mono uppercase tracking-wider mb-3">
              PRODUCT ARCHITECTURE & DESIGN
            </h3>
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {featuresList.length > 0 && (
            <div className="space-y-3 pt-4">
              <h4 className="text-sm font-bold text-amber-400 font-mono uppercase tracking-wider">
                KEY HARDWARE HIGHLIGHTS
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {featuresList.map((feat, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-neutral-300 leading-snug">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Technical Specs Table */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-lg font-bold text-white font-mono uppercase tracking-wider">
            TECHNICAL SPECIFICATIONS
          </h3>

          <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] overflow-hidden divide-y divide-white/[0.06] text-xs font-mono">
            {Object.keys(specsObj).length > 0 ? (
              Object.entries(specsObj).map(([key, val]) => (
                <div key={key} className="p-3.5 flex items-center justify-between gap-4">
                  <span className="text-neutral-400 capitalize">{key.replace(/_/g, ' ')}</span>
                  <span className="text-white font-semibold text-right">{String(val)}</span>
                </div>
              ))
            ) : (
              <>
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-neutral-400">Architecture</span>
                  <span className="text-white">Custom BLEZ Tooling</span>
                </div>
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-neutral-400">Origin</span>
                  <span className="text-white">Dhaka, Bangladesh</span>
                </div>
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-neutral-400">Warranty</span>
                  <span className="text-cyan-400">12 Months Doorstep</span>
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* Customer Reviews Section */}
      <div className="pt-10 border-t border-white/[0.06] space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-white font-mono uppercase tracking-wider">
              VERIFIED OWNER REVIEWS ({product.reviews?.length || 0})
            </h3>
            <p className="text-xs text-neutral-400 font-mono mt-1">
              Feedback strictly from genuine BLEZ purchasers in Bangladesh.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400" />
              ))}
            </div>
            <span className="text-sm font-mono font-bold text-white">
              {product.average_rating ? product.average_rating.toFixed(1) : '5.0'} / 5.0
            </span>
          </div>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map((rev) => (
              <div key={rev.id} className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex text-amber-400">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Verified Purchase
                  </span>
                </div>

                {rev.title && (
                  <h5 className="text-sm font-bold text-white font-mono">{rev.title}</h5>
                )}

                <p className="text-xs text-neutral-300 leading-relaxed">
                  {rev.review_text}
                </p>

                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-neutral-500">
                  <span className="text-neutral-300 font-semibold">{rev.customer_name}</span>
                  <span>{new Date(rev.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center font-mono text-xs text-neutral-400 col-span-2">
              Be the first to review this original BLEZ creation after purchase!
            </div>
          )}
        </div>

        {/* Submit Review Form */}
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] max-w-xl space-y-4 backdrop-blur-sm">
          <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
            SUBMIT PRODUCT FEEDBACK
          </h4>

          <form onSubmit={handleReviewSubmit} className="space-y-3 font-mono text-xs">
            <div>
              <label className="block text-neutral-400 mb-1">RATING</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">YOUR NAME</label>
              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="e.g. Tanvir Ahmed"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">REVIEW HEADLINE</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g. Flawless audio precision"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">FEEDBACK DETAILS</label>
              <textarea
                rows={3}
                required
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with build quality, battery, performance in Bangladesh..."
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold uppercase tracking-wider hover:bg-amber-400 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm shadow-amber-500/10"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submittingReview ? 'Submitting...' : 'Post Review'}</span>
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};
