import React from 'react';
import { MessageCircle, ShoppingBag, Star, X } from 'lucide-react';
import { Product } from '../types/moose';

interface CompareDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveCompare: (productId: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onKnockProduct: (product: Product) => void;
}

export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  open,
  products,
  onClose,
  onRemoveCompare,
  onAddToCart,
  onKnockProduct,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Vanity Bags"
    >
      <div className="w-full max-w-5xl bg-white border border-[#E5E0D8] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              Compare Vanity Bags
            </h2>
            <p className="text-xs text-[#6E6A63]">
              Side-by-side dimensions, interior capacity, finishes, and live stock
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6E6A63] hover:text-[#181715] hover:bg-[#EFECE6]"
            aria-label="Close comparison"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto p-6">
          {products.length === 0 ? (
            <p className="text-sm text-[#6E6A63] text-center py-8">
              Select up to 3 vanity bags from the collection to compare side-by-side.
            </p>
          ) : (
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#E5E0D8]">
                  <th className="py-3 pr-4 text-xs font-medium text-[#6E6A63] w-36 align-top">
                    Silhouette
                  </th>
                  {products.map((p) => (
                    <th key={p.id} className="pb-4 px-3 align-top min-w-[200px]">
                      <div className="space-y-2.5">
                        <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E0D8] bg-[#F2EFEA]">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveCompare(p.id)}
                            className="absolute top-2 right-2 p-1 rounded-full bg-white/90 text-[#181715] hover:bg-white shadow-xs"
                            aria-label={`Remove ${p.name} from compare`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#181715]">{p.name}</p>
                          <p className="text-xs font-normal text-[#6E6A63]">{p.category}</p>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFEA] text-xs">
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">Price</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3 font-semibold text-sm tabular-nums">
                      ${p.price.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">Dimensions</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-[#181715]">
                      {p.dimensions}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">What Fits Inside</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-[#4A4742] leading-relaxed">
                      {p.capacityNote || p.subtitle}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">Finishes</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.colors.map((c, idx) => (
                          <span key={c} className="inline-flex items-center gap-1 text-[11px]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: p.colorHexes[idx] || '#181715' }}
                            />
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">Availability</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3 tabular-nums">
                      {p.stock > 0 ? `${p.stock} in stock` : 'Sold Out'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E6A63]">Rating</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#D95D41] text-[#D95D41]" />
                        {(p.rating ?? 4.9).toFixed(1)}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-medium text-[#6E6A63]">Action</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-4 px-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={p.stock <= 0}
                          onClick={() => {
                            onAddToCart(p, p.colors[0] || 'Signature', p.colorHexes[0] || '#181715');
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#181715] text-white text-[11px] font-medium rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-45"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onKnockProduct(p);
                          }}
                          className="p-2 rounded-full border border-[#D7D2C9] text-[#5A564F] hover:text-[#181715]"
                          title="Knock seller"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
