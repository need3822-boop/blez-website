import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, CartItem, Product, ProductVariant } from '../types.js';
import { apiRequest } from '../lib/api.js';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreContextType {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  cart: CartItem[];
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  updateCartQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: Set<string>;
  toggleWishlist: (product: Product) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
  siteSettings: Record<string, string>;
  refreshSettings: () => Promise<void>;
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('blez_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('blez_auth_token'));
  
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('blez_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Save cart to local storage
  useEffect(() => {
    localStorage.setItem('blez_cart', JSON.stringify(cart));
  }, [cart]);

  // Load settings & wishlist
  const refreshSettings = async () => {
    try {
      const data = await apiRequest<{ settings: Record<string, string> }>('/settings');
      if (data && data.settings) {
        setSiteSettings(data.settings);
      }
    } catch (e) {
      console.warn('Failed to load settings', e);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  useEffect(() => {
    if (token && user) {
      apiRequest<{ wishlist: Product[] }>('/wishlist')
        .then((res) => {
          if (res.wishlist) {
            setWishlistIds(new Set(res.wishlist.map((p) => p.id)));
          }
        })
        .catch(() => {});
    } else {
      setWishlistIds(new Set());
    }
  }, [token, user]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ success: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (data.token && data.user) {
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('blez_auth_token', data.token);
      localStorage.setItem('blez_user', JSON.stringify(data.user));
      showToast(`Welcome back, ${data.user.name}!`);
      setIsAuthModalOpen(false);
    }
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    const data = await apiRequest<{ success: boolean; token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone }),
    });

    if (data.token && data.user) {
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('blez_auth_token', data.token);
      localStorage.setItem('blez_user', JSON.stringify(data.user));
      showToast(`Welcome to BLEZ, ${data.user.name}!`);
      setIsAuthModalOpen(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('blez_auth_token');
    localStorage.removeItem('blez_user');
    showToast('Logged out of BLEZ account', 'info');
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('blez_user', JSON.stringify(updatedUser));
  };

  const addToCart = (product: Product, variant?: ProductVariant, quantity: number = 1) => {
    if (product.status !== 'published' || product.is_coming_soon === 1) {
      showToast(`${product.name} is coming soon and cannot be ordered yet.`, 'error');
      return;
    }

    const availableStock = variant ? variant.stock : product.total_stock;
    if (availableStock <= 0) {
      showToast(`${product.name} is currently Sold Out.`, 'error');
      return;
    }

    const unitPrice = variant?.price_override_bdt || product.base_price_bdt;

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product.id === product.id && item.variant?.id === variant?.id
      );

      if (existingIndex > -1) {
        const newCart = [...prev];
        const newQty = Math.min(newCart[existingIndex].quantity + quantity, availableStock);
        newCart[existingIndex] = {
          ...newCart[existingIndex],
          quantity: newQty,
          unit_price_bdt: unitPrice
        };
        return newCart;
      } else {
        return [
          ...prev,
          {
            product,
            variant,
            quantity: Math.min(quantity, availableStock),
            unit_price_bdt: unitPrice
          }
        ];
      }
    });

    showToast(`Added ${product.name} to cart`);
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string, variantId?: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.variant?.id === variantId))
    );
    showToast('Item removed from cart', 'info');
  };

  const updateCartQuantity = (productId: string, variantId: string | undefined, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId && item.variant?.id === variantId) {
          const maxStock = item.variant ? item.variant.stock : item.product.total_stock;
          return { ...item, quantity: Math.min(quantity, maxStock) };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.unit_price_bdt * item.quantity, 0);

  const toggleWishlist = async (product: Product) => {
    if (!token) {
      showToast('Please sign in to save items to your BLEZ Wishlist', 'info');
      setAuthModalTab('login');
      setIsAuthModalOpen(true);
      return;
    }

    try {
      const res = await apiRequest<{ success: boolean; in_wishlist: boolean; message: string }>('/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ product_id: product.id }),
      });

      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (res.in_wishlist) {
          next.add(product.id);
        } else {
          next.delete(product.id);
        }
        return next;
      });

      showToast(res.message);
    } catch (e: any) {
      showToast(e.message || 'Wishlist update failed', 'error');
    }
  };

  const isWishlisted = (productId: string) => wishlistIds.has(productId);

  return (
    <StoreContext.Provider
      value={{
        user,
        token,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateUser,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        isCartOpen,
        setIsCartOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        siteSettings,
        refreshSettings,
        toasts,
        showToast,
        removeToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
