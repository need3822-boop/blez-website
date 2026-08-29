import React, { useState, useEffect } from 'react';
import { StoreProvider } from './context/StoreContext.js';
import { AnnouncementBar } from './components/layout/AnnouncementBar.js';
import { Navbar } from './components/layout/Navbar.js';
import { Footer } from './components/layout/Footer.js';
import { CartDrawer } from './components/cart/CartDrawer.js';
import { AuthModal } from './components/auth/AuthModal.js';
import { ToastContainer } from './components/common/ToastContainer.js';

// Views
import { HomeView } from './views/HomeView.js';
import { ShopView } from './views/ShopView.js';
import { ProductDetailView } from './views/ProductDetailView.js';
import { CheckoutView } from './views/CheckoutView.js';
import { OrderTrackView } from './views/OrderTrackView.js';
import { AccountView } from './views/AccountView.js';
import { AboutView } from './views/AboutView.js';
import { AdminDashboard } from './views/admin/AdminDashboard.js';

function AppContent() {
  const [currentView, setCurrentView] = useState<string>('home');
  const [productSlug, setProductSlug] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  // Sync with browser hash if user uses back/forward
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (!hash) {
        setCurrentView('home');
        return;
      }
      const parts = hash.split('/');
      const view = parts[0];
      const param = parts[1];

      if (view === 'product' && param) {
        setProductSlug(param);
        setCurrentView('product');
      } else if (view === 'track') {
        if (param) setOrderNumber(param);
        setCurrentView('track');
      } else if (
        ['home', 'shop', 'radar', 'checkout', 'track', 'account', 'about', 'admin'].includes(view)
      ) {
        setCurrentView(view);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (view: string, slugOrId?: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'product' && slugOrId) {
      setProductSlug(slugOrId);
      setCurrentView('product');
      window.location.hash = `#/product/${slugOrId}`;
      return;
    }

    if (view === 'track') {
      if (slugOrId) setOrderNumber(slugOrId);
      setCurrentView('track');
      window.location.hash = slugOrId ? `#/track/${slugOrId}` : '#/track';
      return;
    }

    setCurrentView(view);
    window.location.hash = `#/${view}`;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#e0e0e0] flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      
      {/* Top Ticker */}
      <AnnouncementBar />

      {/* Main Navigation */}
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      {/* Main Content Area */}
      <main className="flex-1">
        {currentView === 'home' && <HomeView onNavigate={handleNavigate} />}
        
        {currentView === 'shop' && (
          <ShopView initialFilter="all" onNavigate={handleNavigate} />
        )}

        {currentView === 'radar' && (
          <ShopView initialFilter="radar" onNavigate={handleNavigate} />
        )}

        {currentView === 'product' && productSlug && (
          <ProductDetailView slug={productSlug} onNavigate={handleNavigate} />
        )}

        {currentView === 'checkout' && (
          <CheckoutView onNavigate={handleNavigate} />
        )}

        {currentView === 'track' && (
          <OrderTrackView initialOrderNumber={orderNumber || undefined} onNavigate={handleNavigate} />
        )}

        {currentView === 'account' && (
          <AccountView onNavigate={handleNavigate} />
        )}

        {currentView === 'about' && (
          <AboutView onNavigate={handleNavigate} />
        )}

        {currentView === 'admin' && (
          <AdminDashboard onNavigate={handleNavigate} />
        )}
      </main>

      {/* Global Modals & Drawers */}
      <CartDrawer onNavigate={handleNavigate} />
      <AuthModal />
      <ToastContainer />

      {/* Footer */}
      <Footer onNavigate={handleNavigate} />

    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
