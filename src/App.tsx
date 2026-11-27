/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { Bell, X } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { CompareDrawer } from './components/CompareDrawer';
import { FooterNewsletter } from './components/FooterNewsletter';
import { KnockChatWidget } from './components/KnockChatWidget';
import { LoginPage } from './components/LoginPage';
import { MooseLogo } from './components/MooseLogo';
import { AppView, Navbar } from './components/Navbar';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { DashboardTab, SellerDashboard } from './components/SellerDashboard';
import { Storefront } from './components/Storefront';
import { INITIAL_CATALOG_SEEDS } from './data/initialCatalog';
import {
  ADMIN_EMAIL,
  auth,
  connectGmailWorkspace,
  db,
  disconnectGmailWorkspace,
  handleFirestoreError,
  initGmailAuthListener,
  OperationType,
  signInWithGoogle,
  signOutStore,
} from './lib/firebase';
import { playKnockChime } from './lib/sound';
import {
  CartItem,
  ChatThread,
  DEFAULT_SITE_CONTENT,
  LookbookItem,
  Product,
  Review,
  SiteContent,
} from './types/moose';

const WISHLIST_STORAGE_KEY = 'moose_wishlist_ids';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Gmail Workspace OAuth state (access token stored strictly in memory)
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);

  // Catalog, Reviews, Page Content & Lookbook
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [lookbookItems, setLookbookItems] = useState<LookbookItem[]>([]);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('inventory');

  // Buyer Decision Tools: Wishlist & Side-by-Side Compare
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Cart, Order Tracker & Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Customer Knock Widget
  const [knockOpen, setKnockOpen] = useState(false);
  const [knockProduct, setKnockProduct] = useState<Product | null>(null);

  // Seller Live Knock Alert Banner
  const [unreadAdminKnocks, setUnreadAdminKnocks] = useState(0);
  const [liveKnockBanner, setLiveKnockBanner] = useState<{
    customerName: string;
    message: string;
  } | null>(null);
  const prevUnreadCountRef = useRef(0);
  const autoSeedAttemptedRef = useRef(false);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Persist non-sensitive wishlist product IDs
  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  // Auth State Listeners
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    const unsubGmail = initGmailAuthListener(
      (email) => {
        setGmailConnected(true);
        setGmailEmail(email);
      },
      () => {
        setGmailConnected(false);
        setGmailEmail(null);
      }
    );
    return () => {
      unsubAuth();
      unsubGmail();
    };
  }, []);

  // Subscribe to Public Catalog & Reviews
  useEffect(() => {
    const prodQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(
      prodQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setFirestoreProducts(list);
        setLoadingProducts(false);
      },
      (err) => {
        setLoadingProducts(false);
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );

    const revQuery = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const unsubReviews = onSnapshot(
      revQuery,
      (snap) => {
        setReviews(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Review, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
    );

    const lookbookQuery = query(collection(db, 'lookbook'), orderBy('createdAt', 'desc'));
    const unsubLookbook = onSnapshot(
      lookbookQuery,
      (snap) => {
        setLookbookItems(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LookbookItem, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'lookbook')
    );

    const unsubSiteContent = onSnapshot(
      doc(db, 'siteContent', 'main'),
      (snap) => {
        if (snap.exists()) {
          setSiteContent({
            ...DEFAULT_SITE_CONTENT,
            ...(snap.data() as Partial<SiteContent>),
          });
        } else {
          setSiteContent(DEFAULT_SITE_CONTENT);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'siteContent/main')
    );

    return () => {
      unsubProducts();
      unsubReviews();
      unsubLookbook();
      unsubSiteContent();
    };
  }, []);

  // Auto-seed starter collection once when Admin signs in and DB is empty
  useEffect(() => {
    if (!authReady || !isAdmin || loadingProducts || autoSeedAttemptedRef.current) return;
    if (firestoreProducts.length > 0) return;

    autoSeedAttemptedRef.current = true;
    const seedAll = async () => {
      for (const seed of INITIAL_CATALOG_SEEDS) {
        await setDoc(doc(db, 'products', seed.id), {
          name: seed.name,
          subtitle: seed.subtitle,
          category: seed.category,
          price: seed.price,
          originalPrice: seed.originalPrice ?? seed.price,
          stock: seed.stock,
          sku: seed.sku,
          description: seed.description,
          dimensions: seed.dimensions,
          capacityNote: seed.capacityNote,
          imageUrl: seed.imageUrl,
          backdropTint: seed.backdropTint,
          colors: seed.colors,
          colorHexes: seed.colorHexes,
          rating: seed.rating,
          reviewCount: seed.reviewCount,
          featured: seed.featured,
          active: seed.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    };
    void seedAll().catch((err) => handleFirestoreError(err, OperationType.WRITE, 'products'));
  }, [authReady, isAdmin, loadingProducts, firestoreProducts.length]);

  // Listen for live customer knock notifications when Moderator is signed in
  useEffect(() => {
    if (!isAdmin) {
      setUnreadAdminKnocks(0);
      prevUnreadCountRef.current = 0;
      return;
    }

    const chatsQuery = query(collection(db, 'chats'), orderBy('updatedAt', 'desc'));
    const unsub = onSnapshot(
      chatsQuery,
      (snap) => {
        const threads = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        const totalUnread = threads.reduce((sum, t) => sum + (t.unreadByAdmin || 0), 0);
        setUnreadAdminKnocks(totalUnread);

        if (totalUnread > prevUnreadCountRef.current) {
          const newest = threads.find((t) => (t.unreadByAdmin || 0) > 0);
          if (newest) {
            setLiveKnockBanner({
              customerName: newest.customerName,
              message: newest.lastMessage,
            });
            playKnockChime('knock');
          }
        }
        prevUnreadCountRef.current = totalUnread;
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    return () => unsub();
  }, [isAdmin]);

  const products: Product[] = useMemo(() => {
    if (firestoreProducts.length > 0) return firestoreProducts;
    return INITIAL_CATALOG_SEEDS.map((s) => ({ ...s }));
  }, [firestoreProducts]);

  const comparedProducts = useMemo(
    () => products.filter((p) => compareIds.includes(p.id)),
    [products, compareIds]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleToggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const handleToggleCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  }, []);

  const handleSignIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutStore();
    setGmailConnected(false);
    setGmailEmail(null);
  }, []);

  const handleConnectGmail = useCallback(async () => {
    const res = await connectGmailWorkspace();
    setGmailConnected(true);
    setGmailEmail(res.email);
  }, []);

  const handleDisconnectGmail = useCallback(async () => {
    await disconnectGmailWorkspace();
    setGmailConnected(false);
    setGmailEmail(null);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, selectedColor: string, selectedColorHex: string) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.product.id === product.id && i.selectedColor === selectedColor
        );
        if (idx >= 0) {
          const updated = [...prev];
          const maxAllowed = Math.max(1, product.stock);
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(maxAllowed, updated[idx].quantity + 1),
          };
          return updated;
        }
        return [...prev, { product, selectedColor, selectedColorHex, quantity: 1 }];
      });
      setCartOpen(true);
    },
    []
  );

  const handleUpdateCartQty = useCallback((productId: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.selectedColor === color) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return {
              ...item,
              quantity: Math.min(Math.max(1, item.product.stock), nextQty),
            };
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  }, []);

  const handleRemoveCartItem = useCallback((productId: string, color: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.selectedColor === color))
    );
  }, []);

  const handleNavigateView = useCallback((view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenKnockChat = useCallback((product?: Product) => {
    setKnockProduct(product || null);
    setKnockOpen(true);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#181715]">
      {siteContent.promoBannerEnabled && siteContent.promoBannerText.trim() && (
        <div className="bg-[#181715] text-[#FAF9F6] text-[11px] tracking-[0.06em] px-4 py-2 text-center">
          {siteContent.promoBannerText}
        </div>
      )}

      <Navbar
        activeView={activeView}
        onNavigateView={handleNavigateView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        unreadAdminKnocks={unreadAdminKnocks}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
        brandName={siteContent.brandName}
      />

      {/* Live Seller Knock Toast Banner */}
      {isAdmin && liveKnockBanner && (
        <div className="bg-[#181715] text-white px-5 py-2.5 border-t border-white/10">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-3.5 h-3.5 text-[#D95D41] shrink-0" />
              <span className="truncate">
                <strong>New Knock from {liveKnockBanner.customerName}:</strong> “
                {liveKnockBanner.message}”
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDashboardTab('knocks');
                  setActiveView('dashboard');
                  setLiveKnockBanner(null);
                }}
                className="underline font-medium hover:text-[#D95D41]"
              >
                Open Inbox
              </button>
              <button
                type="button"
                onClick={() => setLiveKnockBanner(null)}
                aria-label="Dismiss notification"
                className="text-white/70 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1">
        {activeView === 'storefront' && (
          <Storefront
            products={products}
            reviews={reviews}
            lookbookItems={lookbookItems}
            siteContent={siteContent}
            isAdmin={isAdmin}
            loading={loadingProducts}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => setCompareOpen(true)}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={handleAddToCart}
            onOpenKnockChat={handleOpenKnockChat}
            onOpenOrderTracker={() => setTrackerOpen(true)}
            onQuickEditSection={(tab) => {
              setDashboardTab(tab);
              handleNavigateView('dashboard');
            }}
          />
        )}

        {activeView === 'login' && (
          <LoginPage
            user={user}
            isAdmin={isAdmin}
            products={products}
            wishlistIds={wishlistIds}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onOpenModerator={() => handleNavigateView('dashboard')}
            onNavigateStorefront={() => handleNavigateView('storefront')}
            onAskAboutOrder={() => handleOpenKnockChat()}
          />
        )}

        {activeView === 'dashboard' && (
          <SellerDashboard
            user={user}
            isAdmin={isAdmin}
            products={products}
            hasFirestoreProducts={firestoreProducts.length > 0}
            siteContent={siteContent}
            lookbookItems={lookbookItems}
            reviews={reviews}
            requestedTab={dashboardTab}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            gmailEmail={gmailEmail}
            gmailConnected={gmailConnected}
            onConnectGmail={handleConnectGmail}
            onDisconnectGmail={handleDisconnectGmail}
            onNavigateStorefront={() => handleNavigateView('storefront')}
          />
        )}
      </div>

      <footer className="border-t border-[#E5E0D8] bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start justify-between">
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-3">
              <MooseLogo className="w-8 h-8" />
              <div>
                <span className="font-display text-2xl font-semibold text-[#181715] block leading-none">
                  {siteContent.brandName || 'Moose'}
                </span>
                <span className="text-xs text-[#6E6A63] block mt-1">
                  {siteContent.footerTagline || 'Luxury Vanity Bags & Studio Boutique'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#6E6A63]">
              <button
                type="button"
                onClick={() => handleNavigateView('storefront', 'collection')}
                className="hover:text-[#181715] transition-colors"
              >
                Collection
              </button>
              <button
                type="button"
                onClick={() => handleNavigateView('storefront', 'gallery')}
                className="hover:text-[#181715] transition-colors"
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                className="hover:text-[#181715] transition-colors"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => handleOpenKnockChat()}
                className="hover:text-[#181715] transition-colors"
              >
                Concierge Chat
              </button>
              <button
                type="button"
                onClick={() => handleNavigateView('login')}
                className="hover:text-[#181715] transition-colors"
              >
                {user ? 'Account' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => handleNavigateView('dashboard')}
                className="hover:text-[#181715] transition-colors"
              >
                Moderator
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 lg:flex lg:justify-end">
            <FooterNewsletter
              eyebrow={siteContent.newsletterEyebrow}
              title={siteContent.newsletterTitle}
              description={siteContent.newsletterDescription}
            />
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        reviews={reviews}
        user={user}
        isSaved={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onSignIn={handleSignIn}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onKnockProduct={handleOpenKnockChat}
      />

      <CompareDrawer
        open={compareOpen}
        products={comparedProducts}
        onClose={() => setCompareOpen(false)}
        onRemoveCompare={handleToggleCompare}
        onAddToCart={handleAddToCart}
        onKnockProduct={handleOpenKnockChat}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        user={user}
        onSignIn={handleSignIn}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onTrackOrder={() => {
          setCartOpen(false);
          setTrackerOpen(true);
        }}
      />

      <OrderTrackerModal
        open={trackerOpen}
        user={user}
        onSignIn={handleSignIn}
        onClose={() => setTrackerOpen(false)}
        onAskAboutOrder={() => handleOpenKnockChat()}
      />

      {activeView !== 'dashboard' && (
        <KnockChatWidget
          open={knockOpen}
          onToggle={setKnockOpen}
          user={user}
          onSignIn={handleSignIn}
          attachedProduct={knockProduct}
          onClearAttachedProduct={() => setKnockProduct(null)}
        />
      )}
    </div>
  );
}
