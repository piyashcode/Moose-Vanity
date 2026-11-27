import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { PackageSearch, Search, ShieldCheck, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Order } from '../types/moose';
import { GoogleSignInButton } from './GoogleSignInButton';
import { OrderTrackingTimeline } from './OrderTrackingTimeline';

interface OrderTrackerModalProps {
  open: boolean;
  user: User | null;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onAskAboutOrder: (order: Order) => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  open,
  user,
  onSignIn,
  onClose,
  onAskAboutOrder,
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');

  useEffect(() => {
    if (!open || !user) {
      setOrders([]);
      return;
    }

    setLoading(true);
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
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    return () => unsub();
  }, [open, user]);

  const filteredOrders = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      const code = (o.trackingCode || `MOOSE-${o.id.slice(0, 6)}`).toLowerCase();
      return (
        code.includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.itemSummary.toLowerCase().includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
      );
    });
  }, [orders, lookupQuery]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order Tracking"
    >
      <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E5E0D8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PackageSearch className="w-5 h-5 text-[#D95D41]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181715] leading-none">
                Live Order Tracking
              </h2>
              <p className="text-[11px] text-[#6E6A63] mt-1">
                Real-time Moose Atelier dispatch & courier milestones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6E6A63] hover:text-[#181715] hover:bg-[#EFECE6] transition-colors"
            aria-label="Close order tracker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!user ? (
            <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center space-y-4">
              <ShieldCheck className="w-9 h-9 text-[#D95D41] mx-auto" />
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-semibold text-[#181715]">
                  Sign in to track your orders
                </h3>
                <p className="text-xs text-[#5A564F] leading-relaxed">
                  For privacy, delivery addresses and live courier tracking are only visible to the verified Google account that placed the order.
                </p>
              </div>
              <div className="flex justify-center">
                <GoogleSignInButton onClick={onSignIn} label="Verify Google Account" />
              </div>
            </div>
          ) : (
            <>
              {/* Search Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8C877E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="Filter by tracking code (e.g. MOOSE-...), waybill #, or bag name..."
                    className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                  />
                </div>
                <span className="text-xs text-[#6E6A63] tabular-nums shrink-0">
                  {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>

              {loading ? (
                <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center text-xs text-[#6E6A63]">
                  Syncing your live orders from Firestore...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="bg-white border border-[#E5E0D8] rounded-2xl p-10 text-center space-y-2">
                  <PackageSearch className="w-9 h-9 text-[#C9C2B6] mx-auto" />
                  <p className="font-display text-2xl font-semibold text-[#181715]">
                    {orders.length === 0 ? 'No orders placed yet' : 'No matching orders found'}
                  </p>
                  <p className="text-xs text-[#6E6A63]">
                    {orders.length === 0
                      ? 'Once you check out from your shopping bag, live dispatch milestones appear here automatically.'
                      : 'Try clearing your tracking search filter.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <OrderTrackingTimeline
                      key={order.id}
                      order={order}
                      onAskAboutOrder={(selected) => {
                        onClose();
                        onAskAboutOrder(selected);
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
