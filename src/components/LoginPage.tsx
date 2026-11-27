import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { Heart, LogOut, ShieldCheck, ShoppingBag, UserCheck } from 'lucide-react';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Order, Product } from '../types/moose';
import { GoogleSignInButton } from './GoogleSignInButton';
import { OrderTrackingTimeline } from './OrderTrackingTimeline';

interface LoginPageProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  wishlistIds: string[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSelectProduct: (product: Product) => void;
  onOpenModerator: () => void;
  onNavigateStorefront: () => void;
  onAskAboutOrder?: (order: Order) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  user,
  isAdmin,
  products,
  wishlistIds,
  onSignIn,
  onSignOut,
  onSelectProduct,
  onOpenModerator,
  onNavigateStorefront,
  onAskAboutOrder,
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const activeOrdersCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'shipped'
  ).length;
  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'active') {
      return o.status === 'pending' || o.status === 'confirmed' || o.status === 'shipped';
    }
    if (orderFilter === 'delivered') return o.status === 'delivered';
    if (orderFilter === 'cancelled') return o.status === 'cancelled';
    return true;
  });

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }

    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Order, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    return () => unsub();
  }, [user]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In did not complete.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!user) {
    return (
      <main className="max-w-5xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-[#E5E0D8] rounded-2xl p-8 sm:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
                Moose Boutique Access
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#181715] leading-[1.08] text-balance">
                Sign in to shop, track orders, or moderate Moose
              </h1>
              <p className="text-sm text-[#5A564F] leading-relaxed">
                Verified Google Sign-In keeps your orders, concierge knock history, and store moderator privileges protected on Firebase free Spark infrastructure.
              </p>
            </div>

            <div className="space-y-4">
              <GoogleSignInButton
                onClick={handleGoogleLogin}
                disabled={signingIn}
                label={signingIn ? 'Verifying Google Account...' : 'Sign in with Google'}
              />
              {authError && <p className="text-xs text-[#B91C1C]">{authError}</p>}
              <p className="text-xs text-[#8C877E]">
                Moderator access is automatically unlocked only when verified with{' '}
                <span className="font-medium text-[#181715]">{ADMIN_EMAIL}</span>.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F2EFEA] border border-[#E5E0D8] rounded-2xl p-8 space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#181715]">
                  <ShoppingBag className="w-4 h-4 text-[#D95D41]" />
                  <span>For Buyers</span>
                </div>
                <p className="text-xs text-[#5A564F] leading-relaxed">
                  Place Cash on Delivery or Card Express orders, track shipment progress, post verified bag reviews, and knock the seller for instant chat replies.
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5E0D8] space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#181715]">
                  <ShieldCheck className="w-4 h-4 text-[#181715]" />
                  <span>For Store Moderator</span>
                </div>
                <p className="text-xs text-[#5A564F] leading-relaxed">
                  Add new vanity bags, edit prices, photos, and stock counts, view live customer knock messages, and send Gmail notifications.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateStorefront}
              className="w-full py-2.5 bg-white border border-[#D7D2C9] text-xs font-medium text-[#181715] rounded-full hover:bg-[#FAF9F6] transition-colors"
            >
              Continue Browsing Collection
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Signed-in Profile Card */}
      <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#16A34A] font-medium">
            <UserCheck className="w-4 h-4" />
            <span>
              {user.emailVerified ? 'Verified Google Account' : 'Unverified Email'}
              {isAdmin ? ' · Store Moderator' : ' · Client Account'}
            </span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#181715]">
            {user.displayName || user.email}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E6A63] pt-0.5">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{orders.length} Orders</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{activeOrdersCount} Active</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{savedProducts.length} Saved</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenModerator}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Open Moderator Tab</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateStorefront}
            className="px-4 py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#2E2C28] transition-colors"
          >
            Shop Collection
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#D7D2C9] text-xs font-medium rounded-full hover:bg-[#FAF9F6] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Saved Favorites + Order History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              Saved Bags ({savedProducts.length})
            </h2>
            <Heart className="w-4 h-4 text-[#D95D41]" />
          </div>
          {savedProducts.length === 0 ? (
            <p className="text-xs text-[#6E6A63] leading-relaxed">
              Tap the heart icon on any vanity bag in the collection to save favorites for quick comparison.
            </p>
          ) : (
            <div className="space-y-3">
              {savedProducts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-[#F2EFEA] hover:border-[#D7D2C9] text-left transition-colors"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#181715] truncate">{item.name}</p>
                    <p className="text-xs text-[#6E6A63] truncate">{item.dimensions}</p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums">
                    ${item.price.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181715]">
                My Orders ({orders.length})
              </h2>
              <p className="text-xs text-[#6E6A63]">
                Previous orders and real-time fulfillment status directly in your profile
              </p>
            </div>
            {orders.length > 0 && (
              <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl text-xs">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'In Progress' },
                    { id: 'delivered', label: 'Delivered' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                      orderFilter === tab.id
                        ? 'bg-white text-[#181715] shadow-xs'
                        : 'text-[#6E6A63] hover:text-[#181715]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 text-xs text-[#6E6A63]">
              {orders.length === 0
                ? 'You have not placed any orders with this account yet.'
                : 'No orders match this status filter.'}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <OrderTrackingTimeline
                  key={order.id}
                  order={order}
                  compact
                  onAskAboutOrder={onAskAboutOrder}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
