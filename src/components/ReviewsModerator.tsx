import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { Edit3, Plus, Star, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Review } from '../types/moose';
import { ConfirmDialog } from './ConfirmDialog';

interface ReviewsModeratorProps {
  user: User;
  reviews: Review[];
  products: Product[];
}

export const ReviewsModerator: React.FC<ReviewsModeratorProps> = ({
  user,
  reviews,
  products,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingAuthorId, setEditingAuthorId] = useState<string>(user.uid);
  const [formProductId, setFormProductId] = useState(products[0]?.id || 'moose-magissa-vanity');
  const [formAuthorName, setFormAuthorName] = useState('');
  const [formRating, setFormRating] = useState(5);
  const [formComment, setFormComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setEditingAuthorId(user.uid);
    setFormProductId(products[0]?.id || 'moose-magissa-vanity');
    setFormAuthorName('');
    setFormRating(5);
    setFormComment('');
    setShowForm(true);
  };

  const openEdit = (rev: Review) => {
    setEditingId(rev.id);
    setEditingAuthorId(rev.authorId);
    setFormProductId(rev.productId);
    setFormAuthorName(rev.authorName);
    setFormRating(rev.rating);
    setFormComment(rev.comment);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formComment.trim() || !formAuthorName.trim()) return;
    setSaving(true);
    setNotice(null);

    try {
      if (editingId) {
        await updateDoc(doc(db, 'reviews', editingId), {
          productId: formProductId,
          authorId: editingAuthorId,
          authorName: formAuthorName.trim().slice(0, 80),
          rating: Math.min(5, Math.max(1, Math.round(formRating))),
          comment: formComment.trim().slice(0, 800),
        });
        setNotice('Review updated.');
      } else {
        await addDoc(collection(db, 'reviews'), {
          productId: formProductId,
          authorId: user.uid,
          authorName: formAuthorName.trim().slice(0, 80),
          rating: Math.min(5, Math.max(1, Math.round(formRating))),
          comment: formComment.trim().slice(0, 800),
          createdAt: serverTimestamp(),
        });
        setNotice('New bag review added to storefront.');
      }
      setShowForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'reviews');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!reviewToDelete) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'reviews', reviewToDelete.id));
      setNotice('Review removed.');
      setReviewToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewToDelete.id}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#181715]">
            Bag Reviews Moderation ({reviews.length})
          </h2>
          <p className="text-xs text-[#6E6A63]">
            Add featured client reviews, edit wording or star ratings, or remove unwanted comments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Review</span>
        </button>
      </div>

      {notice && (
        <div className="p-3.5 bg-[#DCFCE7]/70 border border-[#86EFAC] rounded-xl text-xs text-[#166534]">
          {notice}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#181715]">
              {editingId ? 'Edit Review' : 'Add Client Review'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#6E6A63] hover:text-[#181715]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-[#6E6A63]">Product</span>
              <select
                value={formProductId}
                onChange={(e) => setFormProductId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[#6E6A63]">Client Name</span>
              <input
                type="text"
                required
                maxLength={80}
                value={formAuthorName}
                onChange={(e) => setFormAuthorName(e.target.value)}
                placeholder="e.g. Nadia Rahman"
                className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#6E6A63]">Star Rating</span>
              <select
                value={formRating}
                onChange={(e) => setFormRating(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[#6E6A63]">Review Comment</span>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={800}
              value={formComment}
              onChange={(e) => setFormComment(e.target.value)}
              placeholder="Write verified review text..."
              className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#D95D41] text-white font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Save Review' : 'Publish Review'}
            </button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-xs text-[#6E6A63] py-4">
          No live Firestore reviews posted yet. Buyers can review bags from any product modal, or you can add one above.
        </p>
      ) : (
        <div className="divide-y divide-[#F2EFEA]">
          {reviews.map((rev) => {
            const bagName = products.find((p) => p.id === rev.productId)?.name || rev.productId;
            return (
              <div
                key={rev.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#181715]">{rev.authorName}</span>
                    <span className="text-[#8C877E]">· {bagName}</span>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3 h-3 fill-[#D95D41] text-[#D95D41]" />
                      ))}
                    </span>
                  </div>
                  <p className="text-[#4A4742] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(rev)}
                    className="p-1.5 rounded-lg border border-[#E5E0D8] text-[#5A564F] hover:text-[#181715]"
                    aria-label="Edit review"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewToDelete(rev)}
                    className="p-1.5 rounded-lg border border-[#E5E0D8] text-[#5A564F] hover:text-[#B91C1C]"
                    aria-label="Delete review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reviewToDelete)}
        title="Delete Customer Review?"
        description="Are you sure you want to permanently remove this review from the storefront?"
        detailLines={
          reviewToDelete
            ? [
                { label: 'Client', value: reviewToDelete.authorName },
                { label: 'Rating', value: `${reviewToDelete.rating} / 5` },
              ]
            : undefined
        }
        confirmLabel="Delete Review"
        destructive
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setReviewToDelete(null)}
      />
    </div>
  );
};
