import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { CartItem, PaymentMethod } from '../types/moose';
import { GoogleSignInButton } from './GoogleSignInButton';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  user: User | null;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onUpdateQty: (productId: string, color: string, delta: number) => void;
  onRemoveItem: (productId: string, color: string) => void;
  onClearCart: () => void;
  onTrackOrder?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  user,
  onSignIn,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onTrackOrder,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    trackingCode: string;
    total: number;
    summary: string;
  } | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const discount = useMemo(
    () => (appliedPromo === 'MOOSE10' ? Number((subtotal * 0.1).toFixed(2)) : 0),
    [appliedPromo, subtotal]
  );

  const shipping = subtotal >= 250 || subtotal === 0 ? 0 : 15;
  const total = Math.max(0, Number((subtotal - discount + shipping).toFixed(2)));

  if (!open) return null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'MOOSE10') {
      setAppliedPromo('MOOSE10');
      setPromoError(null);
    } else {
      setAppliedPromo(null);
      setPromoError('Try code MOOSE10 for 10% boutique privilege.');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (items.length === 0) return;

    const cleanName = (customerName.trim() || user.displayName || 'Moose Client').slice(0, 100);
    const cleanPhone = phone.trim().slice(0, 40);
    const cleanAddress = address.trim().slice(0, 300);

    if (cleanName.length < 2 || cleanPhone.length < 5 || cleanAddress.length < 5) {
      setCheckoutError('Please enter your full name, phone number, and delivery address.');
      return;
    }

    setSubmitting(true);
    setCheckoutError(null);

    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const itemSummary = items
      .map((i) => `${i.quantity}x ${i.product.name} (${i.selectedColor})`)
      .join(', ')
      .slice(0, 500);

    const trackingCode = `MOOSE-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now()
      .toString(36)
      .slice(-2)
      .toUpperCase()}`.replace(/[^A-Z0-9\-]/g, '');

    try {
      const orderRef = await addDoc(collection(db, 'orders'), {
        userId: user.uid,
        customerName: cleanName,
        customerEmail: (user.email || 'client@moose.boutique').slice(0, 160),
        phone: cleanPhone,
        address: cleanAddress,
        paymentMethod,
        itemSummary,
        itemCount,
        subtotal,
        discount,
        total,
        status: 'pending',
        trackingCode,
        carrier: 'Moose Atelier Courier',
        estimatedDelivery: '3–5 Business Days',
        statusNote: 'Order received at Moose Atelier. Quality inspection queued.',
        gmailNotified: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Decrement live Firestore inventory when product exists in Firestore
      for (const item of items) {
        const prodRef = doc(db, 'products', item.product.id);
        const snap = await getDoc(prodRef);
        if (snap.exists()) {
          const currentStock = Number(snap.data().stock ?? 0);
          const decrement = Math.min(10, Math.max(1, item.quantity));
          const nextStock = Math.max(0, currentStock - decrement);
          if (nextStock < currentStock) {
            await updateDoc(prodRef, {
              stock: nextStock,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      setConfirmedOrder({
        id: orderRef.id.slice(0, 8).toUpperCase(),
        trackingCode,
        total,
        summary: itemSummary,
      });
      onClearCart();
    } catch (err) {
      setCheckoutError('Could not complete checkout. Please verify your details and try again.');
      handleFirestoreError(err, OperationType.WRITE, 'orders');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="w-full max-w-md bg-white h-full border-l border-[#E5E0D8] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#181715]" />
            <h2 className="font-display text-2xl font-semibold text-[#181715]">My Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="p-2 rounded-full text-[#6E6A63] hover:text-[#181715] hover:bg-[#EFECE6] transition-colors"
            aria-label="Close bag"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrder ? (
            <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-2xl p-6 space-y-4 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-widest text-[#6E6A63]">Order Confirmed</p>
                <h3 className="font-display text-2xl font-semibold text-[#181715]">
                  {confirmedOrder.trackingCode}
                </h3>
                <p className="text-xs text-[#6E6A63]">
                  Ref #{confirmedOrder.id} · Quality Inspection Queued
                </p>
              </div>
              <div className="bg-white border border-[#E5E0D8] rounded-xl p-4 text-left text-xs space-y-2">
                <p className="text-[#6E6A63]">Items</p>
                <p className="text-[#181715] font-medium">{confirmedOrder.summary}</p>
                <div className="pt-2 border-t border-[#F2EFEA] flex justify-between font-semibold tabular-nums">
                  <span>Total Paid</span>
                  <span>${confirmedOrder.total.toFixed(2)}</span>
                </div>
              </div>
              <div className="space-y-2">
                {onTrackOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      onTrackOrder();
                    }}
                    className="w-full py-2.5 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors"
                  >
                    Track Order Live
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    onClose();
                  }}
                  className="w-full py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#2E2C28] transition-colors"
                >
                  Continue Exploring
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#C9C2B6] mx-auto" />
              <p className="font-display text-2xl font-semibold text-[#181715]">Your bag is empty</p>
              <p className="text-xs text-[#6E6A63]">
                Select a vanity case or leather tote to begin your order.
              </p>
            </div>
          ) : (
            <>
              {/* Line Items */}
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.selectedColor}`}
                    className="flex gap-3.5 pb-4 border-b border-[#F2EFEA]"
                  >
                    <div
                      className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#E5E0D8]"
                      style={{ backgroundColor: item.product.backdropTint || '#F2EFEA' }}
                    >
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-[#181715] truncate">
                            {item.product.name}
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-[#6E6A63] mt-0.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: item.selectedColorHex }}
                            />
                            <span>{item.selectedColor}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.selectedColor)}
                          className="p-1 text-[#8C877E] hover:text-[#B91C1C] transition-colors"
                          aria-label={`Remove ${item.product.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center border border-[#D7D2C9] rounded-full">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.selectedColor, -1)}
                            className="p-1.5 text-[#181715] hover:bg-[#F2EFEA] rounded-l-full"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.selectedColor, 1)}
                            className="p-1.5 text-[#181715] hover:bg-[#F2EFEA] rounded-r-full"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#181715] tabular-nums">
                          ${(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. MOOSE10)"
                    className="flex-1 px-3.5 py-2 text-xs bg-[#FAF9F6] border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#181715] text-white rounded-full hover:bg-[#D95D41] transition-colors whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
                {appliedPromo && (
                  <p className="text-xs text-[#16A34A]">Promo {appliedPromo} applied (10% off).</p>
                )}
                {promoError && <p className="text-xs text-[#6E6A63]">{promoError}</p>}
              </form>

              {/* Totals */}
              <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#6E6A63] tabular-nums">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#16A34A] tabular-nums">
                    <span>Privilege Discount</span>
                    <span>-${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#6E6A63] tabular-nums">
                  <span>Courier Shipping</span>
                  <span>{shipping === 0 ? 'Complimentary' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="pt-2 border-t border-[#E5E0D8] flex justify-between text-sm font-semibold text-[#181715] tabular-nums">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              {/* Checkout Details */}
              {!user ? (
                <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4 space-y-3">
                  <p className="text-xs text-[#4A4742]">
                    Sign in with Google to verify your order and receive live dispatch tracking.
                  </p>
                  <GoogleSignInButton onClick={onSignIn} label="Sign in to Checkout" />
                </div>
              ) : (
                <form onSubmit={handleCheckout} className="space-y-3">
                  <p className="text-xs font-semibold text-[#181715]">Delivery Details</p>
                  <input
                    type="text"
                    required
                    value={customerName || user.displayName || ''}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2 text-xs bg-white border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full px-3.5 py-2 text-xs bg-white border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street Address, City, Postal Code"
                    className="w-full px-3.5 py-2 text-xs bg-white border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    {(['Cash on Delivery', 'Card Express'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                          paymentMethod === method
                            ? 'border-[#181715] bg-[#181715] text-white'
                            : 'border-[#D7D2C9] bg-white text-[#5A564F] hover:text-[#181715]'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  {checkoutError && <p className="text-xs text-[#B91C1C]">{checkoutError}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-[#D95D41] text-white text-sm font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Confirming Order...' : `Place Order · $${total.toFixed(2)}`}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
