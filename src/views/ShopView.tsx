import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext.js';
import { Product, Category } from '../types.js';
import { apiRequest, formatBDT } from '../lib/api.js';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Heart,
  Eye,
  Check,
  ShoppingBag,
  Sparkles,
  Zap,
  ArrowUpDown,
  RotateCcw
} from 'lucide-react';

interface ShopViewProps {
  initialCategorySlug?: string;
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({ initialCategorySlug, onNavigate }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug || 'all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_low' | 'price_high'>('featured');
  const [maxPrice, setMaxPrice] = useState<number>(25000);

  useEffect(() => {
    if (initialCategorySlug) {
      setSelectedCategory(initialCategorySlug);
    }
  }, [initialCategorySlug]);

  useEffect(() => {
    async function loadShopData() {
      try {
        const [prodRes, catRes] = await Promise.all([
          apiRequest<{ products: Product[] }>('/products'),
          apiRequest<{ categories: Category[] }>('/categories'),
        ]);
        setProducts(prodRes.products || []);
        setCategories(catRes.categories || []);
      } catch (e) {
        console.error('Failed to load shop data', e);
      } finally {
        setLoading(false);
      }
    }
    loadShopData();
  }, []);

  // Filter & Sort Logic
  const filteredProducts = products.filter((product) => {
    // Category match
    if (selectedCategory !== 'all') {
      if (product.category_slug !== selectedCategory && product.category_id !== selectedCategory) {
        return false;
      }
    }

    // Status filter
    if (selectedStatus === 'in_stock' && product.total_stock <= 0) return false;
    if (selectedStatus === 'coming_soon' && product.is_coming_soon !== 1) return false;
    if (selectedStatus === 'new' && product.is_new !== 1) return false;
    if (selectedStatus === 'featured' && product.is_featured !== 1) return false;

    // Price filter
    if (product.base_price_bdt > maxPrice) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = product.name.toLowerCase().includes(q);
      const matchDesc = product.description.toLowerCase().includes(q);
      const matchSku = product.sku?.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchSku) return false;
    }

    return true;
  });

  // Sort
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === 'price_low') {
      return a.base_price_bdt - b.base_price_bdt;
    }
    if (sortBy === 'price_high') {
      return b.base_price_bdt - a.base_price_bdt;
    }
    // Default: Featured first
    return (b.is_featured || 0) - (a.is_featured || 0);
  });

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedStatus('all');
    setSearchQuery('');
    setMaxPrice(25000);
    setSortBy('featured');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ORIGINAL CATALOG • BANGLADESH</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white font-mono tracking-tight">
            BLEZ PRODUCT STORE
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
            Explore authentic BLEZ acoustic systems, smart wearables, and cybernetic apparatus. All prices in BDT (৳).
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs self-start md:self-auto">
          <div className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-neutral-300">
            <span className="text-neutral-500 block text-[10px]">TOTAL DESIGNS</span>
            <strong className="text-white font-bold text-sm">{products.length} Products</strong>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-cyan-400">
            <span className="text-neutral-500 block text-[10px]">CURRENCY</span>
            <strong className="font-bold text-sm">BDT (৳)</strong>
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Category Chips & Sort */}
      <div className="space-y-4">
        
        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, SKU, specs..."
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-amber-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Filters & Sorting */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            
            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-[#0e1017] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-neutral-300 focus:outline-none focus:border-white/20"
            >
              <option value="all">All Statuses</option>
              <option value="in_stock">In Stock Now</option>
              <option value="new">New Launches</option>
              <option value="featured">Flagship Featured</option>
              <option value="coming_soon">Coming Soon</option>
            </select>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#0e1017] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-neutral-300">
              <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="bg-transparent text-xs font-mono text-neutral-200 focus:outline-none cursor-pointer"
              >
                <option value="featured" className="bg-neutral-900">Featured First</option>
                <option value="newest" className="bg-neutral-900">Newest First</option>
                <option value="price_low" className="bg-neutral-900">Price: Low to High</option>
                <option value="price_high" className="bg-neutral-900">Price: High to Low</option>
              </select>
            </div>

            {(selectedCategory !== 'all' || selectedStatus !== 'all' || searchQuery || maxPrice < 25000) && (
              <button
                onClick={resetFilters}
                className="p-2 rounded-xl bg-white/[0.03] border border-white/10 text-neutral-400 hover:text-amber-400 transition-colors"
                title="Reset All Filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pill Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                : 'bg-white/[0.03] border border-white/10 text-neutral-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            ALL CREATIONS ({products.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                  : 'bg-white/[0.03] border border-white/10 text-neutral-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {cat.name.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Price Slider Filter */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 text-neutral-300">
            <SlidersHorizontal className="w-4 h-4 text-amber-400" />
            <span>Filter Max Price: <strong className="text-amber-400">{formatBDT(maxPrice)}</strong></span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-64">
            <span className="text-[10px] text-neutral-500">৳0</span>
            <input
              type="range"
              min="1000"
              max="25000"
              step="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer bg-neutral-800"
            />
            <span className="text-[10px] text-neutral-500">৳25k</span>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {sortedProducts.length === 0 ? (
        <div className="p-16 rounded-3xl bg-white/[0.02] border border-white/[0.06] text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/10 mx-auto flex items-center justify-center text-neutral-500">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white font-mono">No BLEZ Products Found</h3>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto">
            No items matched your current filter criteria. Try clearing search keywords or raising the price ceiling.
          </p>
          <button
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs font-mono uppercase tracking-wider hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sortedProducts.map((product) => (
            <div
              key={product.id}
              className="group relative bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden hover:border-white/15 transition-all duration-300 flex flex-col justify-between shadow-xl backdrop-blur-sm"
            >
              {/* Media Preview */}
              <div
                className="relative aspect-square bg-neutral-950 overflow-hidden cursor-pointer"
                onClick={() => onNavigate('product', product.slug)}
              >
                <img
                  src={product.primary_image || product.images?.[0]?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80'}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
                  {product.discount_percent > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500 text-black font-mono font-bold text-[10px] uppercase">
                      -{product.discount_percent}% OFF
                    </span>
                  )}
                  {product.is_coming_soon === 1 && (
                    <span className="px-2 py-0.5 rounded-md bg-pink-500 text-white font-mono font-bold text-[10px] uppercase">
                      COMING SOON
                    </span>
                  )}
                  {product.is_new === 1 && product.is_coming_soon !== 1 && (
                    <span className="px-2 py-0.5 rounded-md bg-cyan-500 text-black font-mono font-bold text-[10px] uppercase">
                      NEW
                    </span>
                  )}
                </div>

                {/* 3D Indicator */}
                <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-cyan-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>3D Interactive</span>
                </div>

                {/* Wishlist Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(product);
                  }}
                  className={`absolute top-2.5 right-2.5 p-2 rounded-xl backdrop-blur-md border transition-all z-10 ${
                    isWishlisted(product.id)
                      ? 'bg-pink-500/20 border-pink-500/50 text-pink-400'
                      : 'bg-black/60 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isWishlisted(product.id) ? 'fill-pink-400' : ''}`} />
                </button>
              </div>

              {/* Info Details */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 mb-1">
                    <span>{product.category_name || 'BLEZ'}</span>
                    <span className="text-neutral-500">SKU: {product.sku}</span>
                  </div>

                  <h3
                    onClick={() => onNavigate('product', product.slug)}
                    className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1 cursor-pointer font-mono"
                  >
                    {product.name}
                  </h3>

                  <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5 leading-relaxed">
                    {product.tag_line || product.description}
                  </p>
                </div>

                {/* Variants Preview Tag */}
                {product.variants && product.variants.length > 0 && (
                  <div className="flex items-center gap-1 text-[10px] font-mono text-neutral-400">
                    <span>{product.variants.length} Variants Available</span>
                  </div>
                )}

                {/* Price and Add to Bag */}
                <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between">
                  <div>
                    <div className="text-sm sm:text-base font-black text-white font-mono">
                      {formatBDT(product.base_price_bdt)}
                    </div>
                    {product.compare_at_price_bdt && (
                      <div className="text-[10px] text-neutral-500 line-through font-mono">
                        {formatBDT(product.compare_at_price_bdt)}
                      </div>
                    )}
                  </div>

                  {product.is_coming_soon === 1 ? (
                    <button
                      onClick={() => onNavigate('product', product.slug)}
                      className="px-3 py-1.5 rounded-lg bg-pink-500/20 text-pink-300 border border-pink-500/30 text-[10px] font-mono font-bold hover:bg-pink-500/30 transition-colors"
                    >
                      Radar View
                    </button>
                  ) : product.total_stock <= 0 ? (
                    <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] text-neutral-500 text-[10px] font-mono border border-white/5">
                      Sold Out
                    </span>
                  ) : (
                    <button
                      onClick={() => addToCart(product)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold text-[11px] font-mono hover:bg-amber-400 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer shadow-sm shadow-amber-500/10"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
