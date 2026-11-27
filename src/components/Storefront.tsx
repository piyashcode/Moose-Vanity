import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  Heart,
  MessageCircle,
  Scale,
  Search,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { SAMPLE_CURATED_REVIEWS } from '../data/initialCatalog';
import {
  BAG_CATEGORIES,
  BagCategory,
  DEFAULT_SITE_CONTENT,
  LookbookItem,
  Product,
  Review,
  SiteContent,
} from '../types/moose';
import { LookbookGallery } from './LookbookGallery';

type PriceRange = 'all' | 'under-250' | '250-320' | 'over-320';

interface StorefrontProps {
  products: Product[];
  reviews: Review[];
  lookbookItems?: LookbookItem[];
  siteContent?: SiteContent;
  isAdmin?: boolean;
  loading: boolean;
  wishlistIds: string[];
  compareIds: string[];
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onOpenKnockChat: (product?: Product) => void;
  onOpenOrderTracker: () => void;
  onQuickEditSection?: (tab: 'inventory' | 'page' | 'knocks') => void;
}

export const Storefront: React.FC<StorefrontProps> = ({
  products,
  reviews,
  lookbookItems = [],
  siteContent = DEFAULT_SITE_CONTENT,
  isAdmin = false,
  loading,
  wishlistIds,
  compareIds,
  onToggleWishlist,
  onToggleCompare,
  onOpenCompare,
  onSelectProduct,
  onAddToCart,
  onOpenKnockChat,
  onOpenOrderTracker,
  onQuickEditSection,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Saved' | BagCategory>('All');
  const [priceRange, setPriceRange] = useState<PriceRange>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [selectedSwatches, setSelectedSwatches] = useState<Record<string, number>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeProducts.filter((item) => {
      if (selectedCategory === 'Saved') {
        if (!wishlistIds.includes(item.id)) return false;
      } else if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }

      if (inStockOnly && item.stock <= 0) return false;

      if (priceRange === 'under-250' && item.price >= 250) return false;
      if (priceRange === '250-320' && (item.price < 250 || item.price > 320)) return false;
      if (priceRange === 'over-320' && item.price <= 320) return false;

      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.capacityNote || '').toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.colors.some((c) => c.toLowerCase().includes(q));
      return matchesQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [
    activeProducts,
    searchQuery,
    selectedCategory,
    priceRange,
    inStockOnly,
    wishlistIds,
    sortBy,
  ]);

  const highlightVanity = useMemo(
    () => activeProducts.find((p) => p.category === 'Vanity Cases') || activeProducts[0],
    [activeProducts]
  );

  return (
    <main className="pb-20">
      {/* 1. Storefront Hero Section */}
      <section id="hero" className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
                  {siteContent.heroEyebrow}
                </p>
                {isAdmin && onQuickEditSection && (
                  <button
                    type="button"
                    onClick={() => onQuickEditSection('page')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#FAF9F6] border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                  >
                    <Edit3 className="w-3 h-3 text-[#D95D41]" />
                    <span>Edit Page</span>
                  </button>
                )}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#181715] leading-[1.06] text-balance">
                {siteContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-[#5A564F] leading-relaxed max-w-md">
                {siteContent.heroSubtitle}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#collection"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#181715] text-white text-sm font-medium rounded-full hover:bg-[#D95D41] transition-colors whitespace-nowrap"
                >
                  <span>{siteContent.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onOpenKnockChat(highlightVanity)}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#FAF9F6] border border-[#D7D2C9] text-[#181715] text-sm font-medium rounded-full hover:bg-[#F2EFEA] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#D95D41]" />
                  <span>{siteContent.heroSecondaryCta}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#F2EFEA] text-xs text-[#6E6A63]">
                <span>{activeProducts.length} Active Silhouettes</span>
                <span aria-hidden="true">·</span>
                <span>Side-by-Side Compare</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenOrderTracker}
                  className="font-medium text-[#181715] underline underline-offset-4 hover:text-[#D95D41] transition-colors"
                >
                  Track Your Order
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[400px] bg-[#EFEBE4]">
            <img
              src={siteContent.heroImageUrl}
              alt={siteContent.heroTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end justify-between gap-4">
              <div className="text-white">
                <p className="text-xs tracking-wider uppercase text-white/80">
                  {siteContent.heroFeaturedLabel}
                </p>
                <p className="font-display text-2xl font-medium">
                  {siteContent.heroFeaturedTitle}
                </p>
              </div>
              {highlightVanity && (
                <button
                  type="button"
                  onClick={() => onSelectProduct(highlightVanity)}
                  className="px-4 py-2 bg-white text-[#181715] text-xs font-medium rounded-full hover:bg-[#FAF9F6] transition-colors whitespace-nowrap shrink-0"
                >
                  View Piece
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Collection & Buyer Choice Tools */}
      <section id="collection" className="max-w-7xl mx-auto px-5 sm:px-8 py-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
              {siteContent.collectionEyebrow}
            </p>
            <div className="flex items-center gap-3 mt-1">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181715]">
                {siteContent.collectionTitle}
              </h2>
              {isAdmin && onQuickEditSection && (
                <button
                  type="button"
                  onClick={() => onQuickEditSection('inventory')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                >
                  <Edit3 className="w-3 h-3 text-[#D95D41]" />
                  <span>Manage Bags</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-[#8C877E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bags, fits, colors..."
                className="w-full sm:w-56 pl-9 pr-4 py-2 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
              />
            </div>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as PriceRange)}
              aria-label="Filter by price range"
              className="px-3.5 py-2 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
            >
              <option value="all">All Prices</option>
              <option value="under-250">Under $250</option>
              <option value="250-320">$250 – $320</option>
              <option value="over-320">Over $320</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
              aria-label="Sort products"
              className="px-3.5 py-2 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Tabs + In-Stock Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE6] rounded-xl">
            {(['All', ...BAG_CATEGORIES, 'Saved'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-white text-[#181715] shadow-xs'
                    : 'text-[#6E6A63] hover:text-[#181715]'
                }`}
              >
                {cat === 'Saved' ? `Saved (${wishlistIds.length})` : cat}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#5A564F] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-[#D7D2C9]"
            />
            <span>Ready to Ship (In Stock Only)</span>
          </label>
        </div>

        {/* 3-Column Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#E5E0D8] rounded-2xl p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EFECE6] rounded-xl" />
                <div className="h-4 bg-[#EFECE6] rounded w-2/3" />
                <div className="h-3 bg-[#EFECE6] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E0D8] rounded-2xl p-12 text-center space-y-3">
            <p className="font-display text-2xl font-semibold text-[#181715]">
              No matching vanity bags found
            </p>
            <p className="text-sm text-[#6E6A63]">
              Try clearing your filters or ask our concierge for custom studio stock.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setPriceRange('all');
                setInStockOnly(false);
              }}
              className="px-5 py-2 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const lowStock = product.stock > 0 && product.stock <= 5;
              const swatchIdx = selectedSwatches[product.id] ?? 0;
              const activeColor = product.colors[swatchIdx] || product.colors[0] || 'Signature';
              const activeHex = product.colorHexes[swatchIdx] || product.colorHexes[0] || '#181715';
              const hasImgError = failedImages[product.id];
              const isSaved = wishlistIds.includes(product.id);
              const isCompared = compareIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E5E0D8] rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div
                      className="w-full aspect-[4/3] rounded-xl overflow-hidden relative"
                      style={{ backgroundColor: product.backdropTint || '#F2EFEA' }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="w-full h-full block text-left"
                      >
                        {!hasImgError ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                            }
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#6E6A63]">
                            <ShoppingBag className="w-8 h-8 mb-2 opacity-40" />
                            <span className="font-display text-lg text-[#181715]">
                              {product.name}
                            </span>
                          </div>
                        )}
                      </button>

                      {/* Wishlist Heart Button */}
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                        className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 hover:bg-white shadow-xs transition-colors"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            isSaved ? 'fill-[#D95D41] text-[#D95D41]' : 'text-[#5A564F]'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="pt-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6E6A63]">
                        <span>{product.category}</span>
                        <span
                          className={`tabular-nums ${
                            outOfStock
                              ? 'text-[#B91C1C] font-medium'
                              : lowStock
                              ? 'text-[#D95D41] font-medium'
                              : ''
                          }`}
                        >
                          {outOfStock
                            ? 'Sold Out'
                            : lowStock
                            ? `Low Stock · ${product.stock} left`
                            : `${product.stock} in stock`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left block w-full"
                      >
                        <h3 className="text-base font-semibold text-[#181715] group-hover:text-[#D95D41] transition-colors truncate">
                          {product.name}
                        </h3>
                      </button>

                      <p className="text-xs text-[#5A564F] line-clamp-1">{product.subtitle}</p>
                      <p className="text-[11px] text-[#8C877E] line-clamp-1">
                        {product.capacityNote || product.dimensions}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#F2EFEA] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-[15px] font-semibold text-[#181715]">
                          ${product.price.toFixed(2)}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-xs text-[#8C877E] line-through">
                            ${product.originalPrice.toFixed(2)}
                          </span>
                        )}
                      </div>

                      {/* Interactive Finish Swatch Selector */}
                      <div className="flex items-center gap-1.5">
                        {product.colorHexes.slice(0, 4).map((hex, idx) => (
                          <button
                            key={`${hex}-${idx}`}
                            type="button"
                            onClick={() =>
                              setSelectedSwatches((prev) => ({ ...prev, [product.id]: idx }))
                            }
                            title={product.colors[idx] || ''}
                            aria-label={`Select ${product.colors[idx] || 'color'} for ${product.name}`}
                            className={`w-4 h-4 rounded-full border transition-transform ${
                              idx === swatchIdx
                                ? 'ring-2 ring-offset-1 ring-[#181715] border-white scale-105'
                                : 'border-black/15 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        <span className="text-[11px] text-[#6E6A63] ml-1 truncate max-w-[70px]">
                          {activeColor}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(product.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                            isCompared
                              ? 'bg-[#181715] text-white border-[#181715]'
                              : 'bg-[#FAF9F6] text-[#5A564F] border-[#D7D2C9] hover:border-[#181715]'
                          }`}
                        >
                          <Scale className="w-3 h-3" />
                          <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenKnockChat(product)}
                          className="p-1.5 rounded-full border border-[#D7D2C9] text-[#5A564F] hover:text-[#181715] hover:bg-[#FAF9F6] transition-colors"
                          title={`Knock seller about ${product.name}`}
                          aria-label={`Ask seller about ${product.name}`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onAddToCart(product, activeColor, activeHex)}
                        className="px-4 py-2 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {outOfStock ? 'Sold Out' : 'Add to Bag'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Image & Video Lookbook Gallery */}
      <LookbookGallery
        products={products}
        lookbookItems={lookbookItems}
        siteContent={siteContent}
        isAdmin={isAdmin}
        onEditGallery={onQuickEditSection ? () => onQuickEditSection('page') : undefined}
        onSelectProduct={onSelectProduct}
      />

      {/* 4. Bag Reviews Section */}
      <section id="reviews" className="max-w-7xl mx-auto px-5 sm:px-8 py-6">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
                {siteContent.reviewsEyebrow}
              </p>
              <div className="flex items-center gap-3 mt-1">
                <h2 className="font-display text-3xl font-semibold text-[#181715]">
                  {siteContent.reviewsTitle}
                </h2>
                {isAdmin && onQuickEditSection && (
                  <button
                    type="button"
                    onClick={() => onQuickEditSection('knocks')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                  >
                    <Edit3 className="w-3 h-3 text-[#D95D41]" />
                    <span>Moderate Reviews</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[#6E6A63]">{siteContent.reviewsSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_CURATED_REVIEWS.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#D95D41] text-[#D95D41]" />
                    ))}
                  </div>
                  <span className="text-xs text-[#8C877E]">{item.dateLabel}</span>
                </div>
                <p className="text-sm text-[#4A4742] leading-relaxed">“{item.comment}”</p>
                <div className="pt-2 border-t border-[#F2EFEA] text-xs font-medium text-[#181715]">
                  {item.authorName}
                </div>
              </div>
            ))}

            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#D95D41] text-[#D95D41]" />
                    ))}
                  </div>
                  <span className="text-xs text-[#8C877E]">Verified Client</span>
                </div>
                <p className="text-sm text-[#4A4742] leading-relaxed">“{rev.comment}”</p>
                <div className="pt-2 border-t border-[#F2EFEA] text-xs font-medium text-[#181715]">
                  {rev.authorName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Compare Pill Bar (Left side, compact) */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40">
          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-2 px-4 py-3 bg-white border border-[#181715] text-[#181715] text-xs font-semibold rounded-full shadow-lg hover:bg-[#FAF9F6] transition-colors tabular-nums"
          >
            <Scale className="w-3.5 h-3.5 text-[#D95D41]" />
            <span>Compare Selected ({compareIds.length}/3)</span>
          </button>
        </div>
      )}
    </main>
  );
};
