import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Heart, MessageCircle, ShoppingBag, Star, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Review } from '../types/moose';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ProductDetailModalProps {
  product: Product | null;
  reviews: Review[];
  user: User | null;
  isSaved?: boolean;
  onToggleWishlist?: (productId: string) => void;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onKnockProduct: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  reviews,
  user,
  isSaved = false,
  onToggleWishlist,
  onSignIn,
  onClose,
  onAddToCart,
  onKnockProduct,
}) => {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedEdition, setSelectedEdition] = useState<'Standard' | 'Gift Boxed'>('Standard');
  const [imgFailed, setImgFailed] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  if (!product) return null;

  const activeColor = product.colors[selectedColorIdx] || product.colors[0] || 'Signature';
  const activeColorHex = product.colorHexes[selectedColorIdx] || product.colorHexes[0] || '#181715';
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const outOfStock = product.stock <= 0;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewNotice(null);
    try {
      await addDoc(collection(db, 'reviews'), {
        productId: product.id,
        authorId: user.uid,
        authorName: (user.displayName || user.email || 'Moose Client').slice(0, 80),
        rating: reviewRating,
        comment: reviewComment.trim().slice(0, 800),
        createdAt: serverTimestamp(),
      });
      setReviewComment('');
      setReviewRating(5);
      setReviewNotice('Thank you. Your review is now live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reviews');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="relative w-full max-w-4xl bg-white border border-[#E5E0D8] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6]">
          <div className="flex items-center gap-2 text-xs text-[#6E6A63]">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{product.sku}</span>
          </div>
          <div className="flex items-center gap-2">
            {onToggleWishlist && (
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border border-[#D7D2C9] hover:border-[#181715] transition-colors"
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    isSaved ? 'fill-[#D95D41] text-[#D95D41]' : 'text-[#5A564F]'
                  }`}
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-[#6E6A63] hover:text-[#181715] hover:bg-[#EFECE6] transition-colors"
              aria-label="Close product details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Left Gallery */}
            <div className="md:col-span-6">
              <div
                className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E0D8] flex items-center justify-center"
                style={{ backgroundColor: product.backdropTint || '#F2EFEA' }}
              >
                {!imgFailed ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center text-[#6E6A63]">
                    <ShoppingBag className="w-10 h-10 mb-2 opacity-40" />
                    <span className="font-display text-lg text-[#181715]">{product.name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="md:col-span-6 space-y-5">
              <div>
                <h2 id="pdp-title" className="font-display text-3xl sm:text-4xl font-semibold text-[#181715]">
                  {product.name}
                </h2>
                <p className="text-sm text-[#6E6A63] mt-1">{product.subtitle}</p>
              </div>

              <div className="flex items-center justify-between border-y border-[#F2EFEA] py-3">
                <div className="flex items-baseline gap-2.5 tabular-nums">
                  <span className="text-2xl font-semibold text-[#181715]">
                    ${product.price.toFixed(2)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-sm text-[#8C877E] line-through">
                      ${product.originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#4A4742]">
                  <Star className="w-3.5 h-3.5 fill-[#D95D41] text-[#D95D41]" />
                  <span className="font-medium tabular-nums">
                    {(product.rating ?? 4.9).toFixed(1)}
                  </span>
                  <span className="text-[#8C877E] tabular-nums">
                    ({(product.reviewCount ?? 0) + productReviews.length} reviews)
                  </span>
                </div>
              </div>

              {/* Color Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#181715]">Finish</span>
                  <span className="text-[#6E6A63]">{activeColor}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  {product.colors.map((color, idx) => {
                    const hex = product.colorHexes[idx] || '#181715';
                    const isSelected = idx === selectedColorIdx;
                    return (
                      <button
                        key={`${color}-${idx}`}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        title={color}
                        aria-label={`Select color ${color}`}
                        className={`w-7 h-7 rounded-full border transition-transform ${
                          isSelected
                            ? 'ring-2 ring-offset-2 ring-[#181715] scale-105 border-white'
                            : 'border-[#D7D2C9] hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Edition Selector */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#181715] block">Presentation</span>
                <div className="inline-flex p-1 bg-[#F2EFEA] rounded-lg gap-1">
                  {(['Standard', 'Gift Boxed'] as const).map((ed) => (
                    <button
                      key={ed}
                      type="button"
                      onClick={() => setSelectedEdition(ed)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        selectedEdition === ed
                          ? 'bg-white text-[#181715] shadow-xs'
                          : 'text-[#6E6A63] hover:text-[#181715]'
                      }`}
                    >
                      {ed}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-xs text-[#5A564F] space-y-1.5 leading-relaxed bg-[#FAF9F6] border border-[#E5E0D8] rounded-lg p-3.5">
                <p>
                  <strong className="text-[#181715]">Dimensions:</strong> {product.dimensions}
                </p>
                {product.capacityNote && (
                  <p>
                    <strong className="text-[#181715]">What Fits Inside:</strong>{' '}
                    {product.capacityNote}
                  </p>
                )}
                <p>{product.description}</p>
                <p className="text-[#6E6A63]">
                  Availability:{' '}
                  <span className={outOfStock ? 'text-[#B91C1C] font-medium' : 'text-[#181715] font-medium'}>
                    {outOfStock ? 'Sold Out' : `${product.stock} pieces ready to dispatch`}
                  </span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, activeColor, activeColorHex);
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D95D41] text-white text-sm font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{outOfStock ? 'Currently Sold Out' : 'Add to Bag'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onKnockProduct(product);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#181715] text-white text-sm font-medium rounded-full hover:bg-[#2E2C28] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Knock Seller</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bag Reviews Section */}
          <div className="border-t border-[#E5E0D8] pt-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-semibold text-[#181715]">Bag Reviews</h3>
              <span className="text-xs text-[#6E6A63]">
                Verified Moose client impressions
              </span>
            </div>

            {productReviews.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#181715]">{rev.authorName}</span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-[#D95D41] text-[#D95D41]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#4A4742] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6E6A63]">
                Be the first verified buyer to share an impression of {product.name}.
              </p>
            )}

            {user ? (
              <form
                onSubmit={handleSubmitReview}
                className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#181715]">
                    Write a review as {user.displayName || user.email}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating
                              ? 'fill-[#D95D41] text-[#D95D41]'
                              : 'text-[#D7D2C9]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    maxLength={800}
                    placeholder="Share leather feel, capacity, or finish details..."
                    className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview || reviewComment.trim().length < 3}
                    className="px-4 py-2 text-xs font-medium bg-[#181715] text-white rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {submittingReview ? 'Posting...' : 'Post Review'}
                  </button>
                </div>
                {reviewNotice && <p className="text-xs text-[#16A34A]">{reviewNotice}</p>}
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4">
                <span className="text-xs text-[#6E6A63]">
                  Sign in with Google to leave a verified bag review.
                </span>
                <GoogleSignInButton onClick={onSignIn} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
