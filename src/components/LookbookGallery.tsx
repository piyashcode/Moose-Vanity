import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { LookbookItem, Product, SiteContent } from '../types/moose';

interface LookbookGalleryProps {
  products: Product[];
  lookbookItems?: LookbookItem[];
  siteContent?: SiteContent;
  isAdmin?: boolean;
  onEditGallery?: () => void;
  onSelectProduct: (product: Product) => void;
}

interface FilmReel {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  productId: string;
  videoUrl?: string;
  frames: { imageUrl: string; caption: string }[];
}

export const LookbookGallery: React.FC<LookbookGalleryProps> = ({
  products,
  lookbookItems = [],
  siteContent,
  isAdmin = false,
  onEditGallery,
  onSelectProduct,
}) => {
  const [filter, setFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const [lightboxImageIdx, setLightboxImageIdx] = useState<number | null>(null);
  const [activeReel, setActiveReel] = useState<FilmReel | null>(null);
  const [reelPlaying, setReelPlaying] = useState(true);
  const [reelProgress, setReelProgress] = useState(0);

  const activeDbItems = useMemo(
    () => lookbookItems.filter((item) => item.active),
    [lookbookItems]
  );

  const photoItems = useMemo(() => {
    const dbPhotos = activeDbItems.filter((i) => i.kind === 'photo');
    if (dbPhotos.length > 0) {
      return dbPhotos.map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        imageUrl: item.imageUrl,
        product:
          products.find((p) => p.id === item.linkedProductId) || products[0],
      }));
    }
    return products
      .filter((p) => p.active)
      .map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: p.category,
        imageUrl: p.imageUrl,
        product: p,
      }));
  }, [activeDbItems, products]);

  const videoReels: FilmReel[] = useMemo(() => {
    const dbVideos = activeDbItems.filter((i) => i.kind === 'video');
    if (dbVideos.length > 0) {
      return dbVideos.map((v) => ({
        id: v.id,
        title: v.title,
        subtitle: v.subtitle,
        durationSec: v.durationSec || 12,
        productId: v.linkedProductId || products[0]?.id || '',
        videoUrl: v.videoUrl,
        frames: [
          { imageUrl: v.imageUrl, caption: v.subtitle },
          {
            imageUrl:
              products.find((p) => p.id === v.linkedProductId)?.imageUrl ||
              v.imageUrl,
            caption: v.title,
          },
        ],
      }));
    }

    const p0 = products[0];
    const p1 = products[1] || p0;
    const p2 = products[2] || p0;
    const p3 = products[3] || p0;
    const p4 = products[4] || p0;

    return [
      {
        id: 'reel-magissa',
        title: '01. The Magissa Craft',
        subtitle: 'Full-grain oxblood calfskin & brass clasp study',
        durationSec: 12,
        productId: p0?.id || '',
        frames: [
          {
            imageUrl: '/src/assets/images/hero_moose_vanity_1795811644189.jpg',
            caption: 'Morning travertine studio light — Autumn Atelier',
          },
          {
            imageUrl: '/src/assets/images/bag_oxblood_vanity_1795811643957.jpg',
            caption: 'Hand-fitted brass lock & structured vanity frame',
          },
          {
            imageUrl: p1?.imageUrl || '/src/assets/images/bag_sage_tote_1795811643471.jpg',
            caption: 'Paired effortlessly with supple sage leather',
          },
        ],
      },
      {
        id: 'reel-sage',
        title: '02. Everyday Studio Tote',
        subtitle: 'Supple gathered silhouette in motion',
        durationSec: 10,
        productId: p1?.id || '',
        frames: [
          {
            imageUrl: '/src/assets/images/bag_sage_tote_1795811643471.jpg',
            caption: 'Softly pleated calfskin gussets',
          },
          {
            imageUrl: p2?.imageUrl || '/src/assets/images/bag_sky_mini_1795811643990.jpg',
            caption: 'Modular interior tailored for daily cosmetics',
          },
        ],
      },
      {
        id: 'reel-evening',
        title: '03. Evening Chain & Pouch',
        subtitle: 'Butter cream & noir quilted night silhouettes',
        durationSec: 10,
        productId: p4?.id || p3?.id || '',
        frames: [
          {
            imageUrl: '/src/assets/images/bag_butter_pouch_1795811644847.jpg',
            caption: 'Heritage belt clasp in warm butter leather',
          },
          {
            imageUrl: '/src/assets/images/bag_noir_quilted_1795811644958.jpg',
            caption: 'Diamond-quilted lambskin with weighted gold chain',
          },
        ],
      },
    ];
  }, [activeDbItems, products]);

  // Animate Video Reel timeline when Cinema Player is open
  useEffect(() => {
    if (!activeReel || activeReel.videoUrl || !reelPlaying) return;
    const interval = window.setInterval(() => {
      setReelProgress((prev) => {
        const next = prev + 100 / (activeReel.durationSec * 10);
        return next >= 100 ? 0 : next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [activeReel, reelPlaying]);

  const activeFrameIndex = useMemo(() => {
    if (!activeReel || activeReel.frames.length === 0) return 0;
    const idx = Math.floor((reelProgress / 100) * activeReel.frames.length);
    return Math.min(activeReel.frames.length - 1, Math.max(0, idx));
  }, [activeReel, reelProgress]);

  const activeReelProduct = useMemo(
    () => products.find((p) => p.id === activeReel?.productId) || products[0],
    [products, activeReel]
  );

  const showVideos = filter === 'all' || filter === 'videos';
  const showPhotos = filter === 'all' || filter === 'photos';

  return (
    <section id="gallery" className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
            {siteContent?.galleryEyebrow || 'Visual Archive'}
          </p>
          <div className="flex items-center gap-3 mt-1">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181715]">
              {siteContent?.galleryTitle || 'Image & Video Lookbook'}
            </h2>
            {isAdmin && onEditGallery && (
              <button
                type="button"
                onClick={onEditGallery}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715]"
              >
                <Edit3 className="w-3 h-3 text-[#D95D41]" />
                <span>Edit Gallery</span>
              </button>
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl w-fit">
          {(
            [
              { id: 'all', label: 'All Media' },
              { id: 'videos', label: 'Atelier Films' },
              { id: 'photos', label: 'Studio Photos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#181715] shadow-xs'
                  : 'text-[#6E6A63] hover:text-[#181715]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Atelier Video Reels Strip */}
      {showVideos && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {videoReels.map((reel) => (
            <button
              key={reel.id}
              type="button"
              onClick={() => {
                setActiveReel(reel);
                setReelProgress(0);
                setReelPlaying(true);
              }}
              className="group relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E5E0D8] bg-[#181715] text-left"
            >
              <img
                src={reel.frames[0].imageUrl}
                alt={reel.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90">
                    <Film className="w-3.5 h-3.5 text-[#D95D41]" />
                    <span>Studio Reel</span>
                  </span>
                  <span className="text-[11px] font-mono text-white/80 tabular-nums">
                    00:{String(reel.durationSec).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-white">
                      {reel.title}
                    </h3>
                    <p className="text-xs text-white/75 line-clamp-1">{reel.subtitle}</p>
                  </div>
                  <span className="w-10 h-10 rounded-full bg-white text-[#181715] flex items-center justify-center shrink-0 group-hover:bg-[#D95D41] group-hover:text-white transition-colors">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Studio Photography Grid */}
      {showPhotos && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {photoItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxImageIdx(idx)}
              className="group relative aspect-square rounded-xl overflow-hidden border border-[#E5E0D8] bg-[#F2EFEA] text-left"
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-between">
                <ImageIcon className="w-3.5 h-3.5 text-white/90 self-end" />
                <div>
                  <p className="text-xs font-medium text-white truncate">{item.title}</p>
                  <p className="text-[10px] text-white/75">{item.subtitle}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxImageIdx !== null && photoItems[lightboxImageIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Photo Viewer"
        >
          <div className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden border border-[#E5E0D8] shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E0D8] bg-[#FAF9F6]">
              <div>
                <p className="text-sm font-semibold text-[#181715]">
                  {photoItems[lightboxImageIdx].title}
                </p>
                <p className="text-xs text-[#6E6A63]">
                  {photoItems[lightboxImageIdx].subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const prod = photoItems[lightboxImageIdx].product;
                    setLightboxImageIdx(null);
                    onSelectProduct(prod);
                  }}
                  className="px-4 py-1.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors"
                >
                  Inspect Bag
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImageIdx(null)}
                  className="p-2 rounded-full text-[#6E6A63] hover:text-[#181715] hover:bg-[#EFECE6]"
                  aria-label="Close photo viewer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative aspect-[16/10] bg-[#EFECE6]">
              <img
                src={photoItems[lightboxImageIdx].imageUrl}
                alt={photoItems[lightboxImageIdx].title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setLightboxImageIdx(
                    (lightboxImageIdx - 1 + photoItems.length) % photoItems.length
                  )
                }
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-[#181715] hover:bg-white shadow-md"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxImageIdx((lightboxImageIdx + 1) % photoItems.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-[#181715] hover:bg-white shadow-md"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Atelier Video Reel Cinema Player */}
      {activeReel && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activeReel.title}
        >
          <div className="max-w-4xl w-full bg-[#181715] text-white rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <h3 className="font-display text-xl font-semibold">{activeReel.title}</h3>
                <p className="text-xs text-white/70">{activeReel.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveReel(null)}
                className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10"
                aria-label="Close video player"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative aspect-[16/9] overflow-hidden bg-black">
              {activeReel.videoUrl ? (
                <video
                  src={activeReel.videoUrl}
                  poster={activeReel.frames[0]?.imageUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <img
                    key={activeReel.frames[activeFrameIndex]?.imageUrl}
                    src={activeReel.frames[activeFrameIndex]?.imageUrl}
                    alt={activeReel.frames[activeFrameIndex]?.caption}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-[4000ms] ease-out ${
                      reelPlaying ? 'scale-110' : 'scale-100'
                    }`}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/30 to-transparent">
                    <p className="text-sm font-medium text-white">
                      {activeReel.frames[activeFrameIndex]?.caption}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Scrubber & Controls */}
            <div className="p-4 space-y-3 bg-[#181715]">
              {!activeReel.videoUrl && (
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={reelProgress}
                  onChange={(e) => setReelProgress(Number(e.target.value))}
                  aria-label="Video timeline"
                  className="w-full accent-[#D95D41] cursor-pointer"
                />
              )}
              <div className="flex items-center justify-between gap-4">
                {!activeReel.videoUrl ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setReelPlaying((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#181715] text-xs font-medium rounded-full hover:bg-[#FAF9F6]"
                    >
                      {reelPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Play</span>
                        </>
                      )}
                    </button>
                    <span className="text-xs font-mono text-white/75 tabular-nums">
                      {Math.round((reelProgress / 100) * activeReel.durationSec)}s /{' '}
                      {activeReel.durationSec}s
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-white/75">{activeReel.subtitle}</span>
                )}

                {activeReelProduct && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReel(null);
                      onSelectProduct(activeReelProduct);
                    }}
                    className="px-4 py-2 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors"
                  >
                    Shop {activeReelProduct.name}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
