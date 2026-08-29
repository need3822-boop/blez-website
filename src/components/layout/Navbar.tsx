import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../context/StoreContext.js';
import { Product } from '../../types.js';
import { apiRequest, formatBDT } from '../../lib/api.js';
import {
  ShoppingBag,
  Heart,
  User as UserIcon,
  Search,
  Menu,
  X,
  Shield,
  Layers,
  Sparkles,
  Truck,
  LogOut,
  ChevronDown
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, slugOrId?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const {
    user,
    isAdmin,
    logout,
    cartCount,
    setIsCartOpen,
    setIsAuthModalOpen,
    setAuthModalTab,
    wishlistIds,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search autocomplete
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await apiRequest<{ products: Product[] }>(`/products?search=${encodeURIComponent(searchQuery)}`);
        setSearchResults(data.products || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const navLinks = [
    { label: 'HOME', view: 'home' },
    { label: 'ORIGINAL PRODUCTS', view: 'shop' },
    { label: 'LAUNCH RADAR', view: 'launches' },
    { label: 'TRACK ORDER', view: 'track' },
    { label: 'BRAND MANIFESTO', view: 'about' },
  ];

  return (
    <header id="blez-main-navbar" className="sticky top-0 z-40 bg-[#050505]/80 backdrop-blur-xl border-b border-white/[0.06] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 sm:h-20">
          
          {/* Left: Mobile Menu Toggle & Brand Logo */}
          <div className="flex items-center gap-4 sm:gap-8">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            {/* BLEZ Brand Logo */}
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 group text-left cursor-pointer focus:outline-none"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-500 via-amber-600 to-cyan-500 p-[1.5px] shadow-lg shadow-amber-500/10 group-hover:shadow-amber-500/25 transition-all">
                <div className="w-full h-full bg-[#08080a] rounded-[10px] flex items-center justify-center">
                  <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-white via-neutral-100 to-amber-400 font-mono tracking-tighter text-base sm:text-lg">
                    BLZ
                  </span>
                </div>
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-black tracking-[0.25em] text-white font-mono block leading-none">
                  BLEZ
                </span>
                <span className="text-[9px] font-mono text-neutral-400 tracking-widest block mt-0.5">
                  DHAKA ORIGINALS
                </span>
              </div>
            </button>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2 ml-4">
              {navLinks.map((link) => (
                <button
                  key={link.view}
                  onClick={() => onNavigate(link.view)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono tracking-wider transition-all cursor-pointer ${
                    currentView === link.view
                      ? 'bg-white/[0.08] text-amber-400 border border-amber-500/30 font-bold shadow-inner'
                      : 'text-neutral-300 hover:text-white hover:bg-white/[0.04] font-medium'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Search Trigger / Input */}
            <div className="relative">
              {searchOpen ? (
                <div className="flex items-center bg-white/[0.04] border border-white/10 rounded-xl px-3 py-1.5 w-48 sm:w-64 transition-all backdrop-blur-md">
                  <Search className="w-4 h-4 text-neutral-400 shrink-0 mr-2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search BLEZ products..."
                    className="w-full bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none font-mono"
                    autoFocus
                  />
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="text-neutral-400 hover:text-white p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="p-2.5 text-neutral-300 hover:text-white rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5"
                  title="Search products"
                >
                  <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}

              {/* Search Dropdown Results */}
              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[#0a0c10]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 p-2 space-y-1">
                  {searching ? (
                    <div className="p-4 text-center text-xs font-mono text-neutral-400 animate-pulse">
                      Searching BLEZ catalog...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-4 text-center text-xs font-mono text-neutral-400">
                      No BLEZ products matching "{searchQuery}"
                    </div>
                  ) : (
                    searchResults.slice(0, 5).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          onNavigate('product', p.slug);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full p-2 rounded-xl hover:bg-white/5 flex items-center gap-3 text-left transition-colors"
                      >
                        <img
                          src={p.primary_image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&q=80'}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-neutral-950 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                          <p className="text-[11px] font-mono text-amber-400">{formatBDT(p.base_price_bdt)}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Wishlist Button */}
            <button
              onClick={() => {
                if (user) {
                  onNavigate('account');
                } else {
                  setAuthModalTab('login');
                  setIsAuthModalOpen(true);
                }
              }}
              className="relative p-2.5 text-neutral-300 hover:text-white rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5"
              title="Saved Wishlist"
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlistIds.size > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-pink-500 text-white text-[10px] font-mono font-bold rounded-full flex items-center justify-center shadow-sm">
                  {wishlistIds.size}
                </span>
              )}
            </button>

            {/* Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative px-3 sm:px-4 py-2 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-500/40 flex items-center gap-2 transition-all cursor-pointer group hover:bg-white/[0.06]"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-mono font-bold text-white">
                {cartCount}
              </span>
            </button>

            {/* Admin Portal Quick Link Badge (If logged in as admin) */}
            {isAdmin && (
              <button
                onClick={() => onNavigate('admin')}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold transition-all ${
                  currentView.startsWith('admin')
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-300 hover:bg-cyan-900/40'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-cyan-400" />
                <span>ADMIN</span>
              </button>
            )}

            {/* User Account / Sign In */}
            <div className="relative" ref={dropdownRef}>
              {user ? (
                <div>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-amber-500 to-cyan-500 flex items-center justify-center text-black font-bold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden md:inline text-xs font-medium text-neutral-200 truncate max-w-[100px]">
                      {user.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3 h-3 text-neutral-400" />
                  </button>

                  {/* User Dropdown */}
                  {userDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-[#0a0c10]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl p-2 z-50 space-y-1">
                      <div className="p-3 border-b border-white/5">
                        <p className="text-xs font-bold text-white truncate">{user.name}</p>
                        <p className="text-[11px] font-mono text-neutral-400 truncate">{user.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-white/5 text-amber-400">
                          {user.role}
                        </span>
                      </div>

                      {isAdmin && (
                        <button
                          onClick={() => {
                            onNavigate('admin');
                            setUserDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-mono text-cyan-300 hover:bg-cyan-950/40 flex items-center gap-2 transition-colors"
                        >
                          <Shield className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Admin Control Center</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          onNavigate('account');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs text-neutral-300 hover:bg-white/5 flex items-center gap-2 transition-colors"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-neutral-400" />
                        <span>My Profile & Orders</span>
                      </button>

                      <button
                        onClick={() => {
                          onNavigate('track');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs text-neutral-300 hover:bg-white/5 flex items-center gap-2 transition-colors"
                      >
                        <Truck className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Track Bangladesh Delivery</span>
                      </button>

                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => {
                    setAuthModalTab('login');
                    setIsAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs font-mono hover:bg-amber-400 transition-colors uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-amber-500/10"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">SIGN IN</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-white/5 space-y-2 bg-[#050505]/95 backdrop-blur-xl">
            {navLinks.map((link) => (
              <button
                key={link.view}
                onClick={() => {
                  onNavigate(link.view);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-3 rounded-xl text-left text-sm font-mono tracking-wider transition-colors ${
                  currentView === link.view
                    ? 'bg-white/10 text-amber-400 font-bold'
                    : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                {link.label}
              </button>
            ))}

            {isAdmin && (
              <button
                onClick={() => {
                  onNavigate('admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-sm font-mono text-cyan-400 bg-cyan-950/30 border border-cyan-500/30 flex items-center gap-2"
              >
                <Shield className="w-4 h-4" />
                <span>ADMIN CONTROL CENTER</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
