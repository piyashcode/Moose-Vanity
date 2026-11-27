import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Edit3,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../data/initialCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_SITE_CONTENT,
  LookbookItem,
  Product,
  SiteContent,
} from '../types/moose';
import { ConfirmDialog } from './ConfirmDialog';

interface PageContentEditorProps {
  siteContent: SiteContent;
  lookbookItems: LookbookItem[];
  products: Product[];
}

export const PageContentEditor: React.FC<PageContentEditorProps> = ({
  siteContent,
  lookbookItems,
  products,
}) => {
  const [draft, setDraft] = useState<SiteContent>(siteContent);
  const [savingContent, setSavingContent] = useState(false);
  const [contentNotice, setContentNotice] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Lookbook Add / Edit State
  const [showMediaForm, setShowMediaForm] = useState(false);
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<'photo' | 'video'>('photo');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaSubtitle, setMediaSubtitle] = useState('');
  const [mediaImageUrl, setMediaImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [mediaVideoUrl, setMediaVideoUrl] = useState('');
  const [mediaDuration, setMediaDuration] = useState('12');
  const [mediaLinkedProductId, setMediaLinkedProductId] = useState('');
  const [mediaActive, setMediaActive] = useState(true);
  const [savingMedia, setSavingMedia] = useState(false);
  const [seedingLookbook, setSeedingLookbook] = useState(false);
  const [mediaToDelete, setMediaToDelete] = useState<LookbookItem | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContent(true);
    setContentNotice(null);

    try {
      await setDoc(doc(db, 'siteContent', 'main'), {
        promoBannerEnabled: Boolean(draft.promoBannerEnabled),
        promoBannerText: draft.promoBannerText.trim().slice(0, 180),
        heroEyebrow: (draft.heroEyebrow.trim() || DEFAULT_SITE_CONTENT.heroEyebrow).slice(0, 80),
        heroTitle: (draft.heroTitle.trim() || DEFAULT_SITE_CONTENT.heroTitle).slice(0, 140),
        heroSubtitle: (draft.heroSubtitle.trim() || DEFAULT_SITE_CONTENT.heroSubtitle).slice(0, 400),
        heroPrimaryCta: (draft.heroPrimaryCta.trim() || DEFAULT_SITE_CONTENT.heroPrimaryCta).slice(0, 50),
        heroSecondaryCta: (draft.heroSecondaryCta.trim() || DEFAULT_SITE_CONTENT.heroSecondaryCta).slice(0, 50),
        heroImageUrl: (draft.heroImageUrl.trim() || DEFAULT_SITE_CONTENT.heroImageUrl).slice(0, 500),
        heroFeaturedLabel: (draft.heroFeaturedLabel.trim() || DEFAULT_SITE_CONTENT.heroFeaturedLabel).slice(0, 60),
        heroFeaturedTitle: (draft.heroFeaturedTitle.trim() || DEFAULT_SITE_CONTENT.heroFeaturedTitle).slice(0, 120),
        collectionEyebrow: (draft.collectionEyebrow.trim() || DEFAULT_SITE_CONTENT.collectionEyebrow).slice(0, 80),
        collectionTitle: (draft.collectionTitle.trim() || DEFAULT_SITE_CONTENT.collectionTitle).slice(0, 120),
        galleryEyebrow: (draft.galleryEyebrow.trim() || DEFAULT_SITE_CONTENT.galleryEyebrow).slice(0, 80),
        galleryTitle: (draft.galleryTitle.trim() || DEFAULT_SITE_CONTENT.galleryTitle).slice(0, 120),
        reviewsEyebrow: (draft.reviewsEyebrow.trim() || DEFAULT_SITE_CONTENT.reviewsEyebrow).slice(0, 80),
        reviewsTitle: (draft.reviewsTitle.trim() || DEFAULT_SITE_CONTENT.reviewsTitle).slice(0, 120),
        reviewsSubtitle: (draft.reviewsSubtitle.trim() || DEFAULT_SITE_CONTENT.reviewsSubtitle).slice(0, 200),
        brandName: (draft.brandName.trim() || DEFAULT_SITE_CONTENT.brandName).slice(0, 40),
        footerTagline: (draft.footerTagline.trim() || DEFAULT_SITE_CONTENT.footerTagline).slice(0, 160),
        newsletterEyebrow: (draft.newsletterEyebrow.trim() || DEFAULT_SITE_CONTENT.newsletterEyebrow).slice(0, 80),
        newsletterTitle: (draft.newsletterTitle.trim() || DEFAULT_SITE_CONTENT.newsletterTitle).slice(0, 120),
        newsletterDescription: (draft.newsletterDescription.trim() || DEFAULT_SITE_CONTENT.newsletterDescription).slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      setContentNotice('All storefront page elements saved and published live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSavingContent(false);
    }
  };

  const handleResetDefaults = async () => {
    setSavingContent(true);
    try {
      await setDoc(doc(db, 'siteContent', 'main'), {
        ...DEFAULT_SITE_CONTENT,
        updatedAt: serverTimestamp(),
      });
      setConfirmResetOpen(false);
      setContentNotice('Storefront page elements restored to studio defaults.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSavingContent(false);
    }
  };

  const openCreateMedia = () => {
    setEditingMediaId(null);
    setMediaKind('photo');
    setMediaTitle('');
    setMediaSubtitle('');
    setMediaImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setMediaVideoUrl('');
    setMediaDuration('12');
    setMediaLinkedProductId(products[0]?.id || '');
    setMediaActive(true);
    setShowMediaForm(true);
  };

  const openEditMedia = (item: LookbookItem) => {
    setEditingMediaId(item.id);
    setMediaKind(item.kind);
    setMediaTitle(item.title);
    setMediaSubtitle(item.subtitle);
    setMediaImageUrl(item.imageUrl);
    setMediaVideoUrl(item.videoUrl || '');
    setMediaDuration(String(item.durationSec || 12));
    setMediaLinkedProductId(item.linkedProductId || '');
    setMediaActive(item.active);
    setShowMediaForm(true);
  };

  const handleSaveMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaTitle.trim() || !mediaImageUrl.trim()) return;
    setSavingMedia(true);
    setContentNotice(null);

    const payload = {
      kind: mediaKind,
      title: mediaTitle.trim().slice(0, 120),
      subtitle: (mediaSubtitle.trim() || 'Moose Atelier Feature').slice(0, 180),
      imageUrl: mediaImageUrl.trim().slice(0, 500),
      ...(mediaVideoUrl.trim() ? { videoUrl: mediaVideoUrl.trim().slice(0, 500) } : {}),
      durationSec: Math.min(600, Math.max(1, Math.round(Number(mediaDuration) || 12))),
      ...(mediaLinkedProductId.trim()
        ? { linkedProductId: mediaLinkedProductId.trim().slice(0, 128) }
        : {}),
      active: mediaActive,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingMediaId) {
        await updateDoc(doc(db, 'lookbook', editingMediaId), payload);
        setContentNotice(`Updated gallery item "${payload.title}".`);
      } else {
        await addDoc(collection(db, 'lookbook'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setContentNotice(`Added "${payload.title}" to the Lookbook Gallery.`);
      }
      setShowMediaForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'lookbook');
    } finally {
      setSavingMedia(false);
    }
  };

  const handleSeedLookbook = async () => {
    setSeedingLookbook(true);
    try {
      const starterItems: Array<{
        id: string;
        kind: 'photo' | 'video';
        title: string;
        subtitle: string;
        imageUrl: string;
        durationSec: number;
        linkedProductId: string;
      }> = [
        {
          id: 'reel-magissa-craft',
          kind: 'video',
          title: '01. The Magissa Craft',
          subtitle: 'Full-grain oxblood calfskin & brass clasp study',
          imageUrl: '/src/assets/images/hero_moose_vanity_1795811644189.jpg',
          durationSec: 12,
          linkedProductId: products[0]?.id || '',
        },
        {
          id: 'reel-sage-tote',
          kind: 'video',
          title: '02. Everyday Studio Tote',
          subtitle: 'Supple gathered silhouette in motion',
          imageUrl: '/src/assets/images/bag_sage_tote_1795811643471.jpg',
          durationSec: 10,
          linkedProductId: products[1]?.id || '',
        },
        {
          id: 'reel-evening-chain',
          kind: 'video',
          title: '03. Evening Chain & Pouch',
          subtitle: 'Butter cream & noir quilted night silhouettes',
          imageUrl: '/src/assets/images/bag_noir_quilted_1795811644958.jpg',
          durationSec: 10,
          linkedProductId: products[4]?.id || '',
        },
        ...STUDIO_IMAGE_PRESETS.map((preset, idx) => ({
          id: `photo-studio-${idx + 1}`,
          kind: 'photo' as const,
          title: preset.label,
          subtitle: 'Moose Studio Photography',
          imageUrl: preset.url,
          durationSec: 10,
          linkedProductId: products[idx]?.id || '',
        })),
      ];

      for (const item of starterItems) {
        await setDoc(doc(db, 'lookbook', item.id), {
          kind: item.kind,
          title: item.title,
          subtitle: item.subtitle,
          imageUrl: item.imageUrl,
          durationSec: item.durationSec,
          ...(item.linkedProductId ? { linkedProductId: item.linkedProductId } : {}),
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setContentNotice('Starter Lookbook photos & reels published to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'lookbook');
    } finally {
      setSeedingLookbook(false);
    }
  };

  const confirmDeleteMedia = async () => {
    if (!mediaToDelete) return;
    setDeletingMedia(true);
    try {
      await deleteDoc(doc(db, 'lookbook', mediaToDelete.id));
      setContentNotice(`Deleted "${mediaToDelete.title}" from Lookbook Gallery.`);
      setMediaToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `lookbook/${mediaToDelete.id}`);
    } finally {
      setDeletingMedia(false);
    }
  };

  return (
    <section className="space-y-8">
      {contentNotice && (
        <div className="p-4 bg-[#DCFCE7]/70 border border-[#86EFAC] rounded-xl text-xs text-[#166534] flex items-center justify-between gap-3">
          <span>{contentNotice}</span>
          <button
            type="button"
            onClick={() => setContentNotice(null)}
            className="text-[#166534] underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Storefront Page Elements Editor */}
      <form
        onSubmit={handleSaveSiteContent}
        className="bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2EFEA] pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              Edit All Storefront Page Elements
            </h2>
            <p className="text-xs text-[#6E6A63]">
              Modify announcement banner, brand name, hero headline, button labels, hero photo, section titles, and footer text live.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D7D2C9] rounded-full hover:border-[#181715]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="submit"
              disabled={savingContent}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingContent ? 'Saving...' : 'Publish Page Changes'}</span>
            </button>
          </div>
        </div>

        {/* Announcement Strip */}
        <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#181715]">
              Top Announcement / Promo Bar
            </span>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={draft.promoBannerEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, promoBannerEnabled: e.target.checked }))
                }
                className="rounded border-[#D7D2C9]"
              />
              <span>Visible</span>
            </label>
          </div>
          <input
            type="text"
            maxLength={180}
            value={draft.promoBannerText}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, promoBannerText: e.target.value }))
            }
            placeholder="Promo announcement banner text..."
            className="w-full px-3 py-2 text-xs bg-white border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
          />
        </div>

        {/* Hero Section Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63]">
              Hero Banner Content
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Brand Name</span>
                <input
                  type="text"
                  maxLength={40}
                  required
                  value={draft.brandName}
                  onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Hero Eyebrow</span>
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={draft.heroEyebrow}
                  onChange={(e) => setDraft((p) => ({ ...p, heroEyebrow: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-[#6E6A63]">Hero Main Headline</span>
              <input
                type="text"
                maxLength={140}
                required
                value={draft.heroTitle}
                onChange={(e) => setDraft((p) => ({ ...p, heroTitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-[#6E6A63]">Hero Subtitle</span>
              <textarea
                rows={2}
                maxLength={400}
                required
                value={draft.heroSubtitle}
                onChange={(e) => setDraft((p) => ({ ...p, heroSubtitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Primary CTA</span>
                <input
                  type="text"
                  maxLength={50}
                  required
                  value={draft.heroPrimaryCta}
                  onChange={(e) => setDraft((p) => ({ ...p, heroPrimaryCta: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Secondary CTA</span>
                <input
                  type="text"
                  maxLength={50}
                  required
                  value={draft.heroSecondaryCta}
                  onChange={(e) => setDraft((p) => ({ ...p, heroSecondaryCta: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Overlay Label</span>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={draft.heroFeaturedLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, heroFeaturedLabel: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Overlay Title</span>
                <input
                  type="text"
                  maxLength={120}
                  required
                  value={draft.heroFeaturedTitle}
                  onChange={(e) => setDraft((p) => ({ ...p, heroFeaturedTitle: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
                />
              </label>
            </div>
          </div>

          {/* Hero Image Picker + Preview */}
          <div className="lg:col-span-4 space-y-2.5 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#6E6A63] block">
              Hero Photograph
            </span>
            <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#E5E0D8] bg-[#EFEBE4]">
              <img
                src={draft.heroImageUrl}
                alt="Hero preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <input
              type="text"
              maxLength={500}
              required
              value={draft.heroImageUrl}
              onChange={(e) => setDraft((p) => ({ ...p, heroImageUrl: e.target.value }))}
              placeholder="Image URL or /src/assets/images/..."
              className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
            />
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, heroImageUrl: preset.url }))}
                  className={`px-2.5 py-1 text-[11px] rounded-full border ${
                    draft.heroImageUrl === preset.url
                      ? 'bg-[#181715] text-white border-[#181715]'
                      : 'bg-[#FAF9F6] text-[#5A564F] border-[#D7D2C9]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section Headings & Footer */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#F2EFEA] text-xs">
          <div className="space-y-2.5">
            <h4 className="font-semibold uppercase tracking-wider text-[#6E6A63]">
              Collection & Gallery
            </h4>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Collection Eyebrow</span>
              <input
                type="text"
                maxLength={80}
                value={draft.collectionEyebrow}
                onChange={(e) => setDraft((p) => ({ ...p, collectionEyebrow: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Collection Heading</span>
              <input
                type="text"
                maxLength={120}
                value={draft.collectionTitle}
                onChange={(e) => setDraft((p) => ({ ...p, collectionTitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Gallery Eyebrow</span>
              <input
                type="text"
                maxLength={80}
                value={draft.galleryEyebrow}
                onChange={(e) => setDraft((p) => ({ ...p, galleryEyebrow: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Gallery Heading</span>
              <input
                type="text"
                maxLength={120}
                value={draft.galleryTitle}
                onChange={(e) => setDraft((p) => ({ ...p, galleryTitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-semibold uppercase tracking-wider text-[#6E6A63]">
              Reviews Section
            </h4>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Reviews Eyebrow</span>
              <input
                type="text"
                maxLength={80}
                value={draft.reviewsEyebrow}
                onChange={(e) => setDraft((p) => ({ ...p, reviewsEyebrow: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Reviews Heading</span>
              <input
                type="text"
                maxLength={120}
                value={draft.reviewsTitle}
                onChange={(e) => setDraft((p) => ({ ...p, reviewsTitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Reviews Sub-caption</span>
              <input
                type="text"
                maxLength={200}
                value={draft.reviewsSubtitle}
                onChange={(e) => setDraft((p) => ({ ...p, reviewsSubtitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-semibold uppercase tracking-wider text-[#6E6A63]">
              Footer & Newsletter
            </h4>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Footer Tagline</span>
              <input
                type="text"
                maxLength={160}
                value={draft.footerTagline}
                onChange={(e) => setDraft((p) => ({ ...p, footerTagline: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Newsletter Eyebrow</span>
              <input
                type="text"
                maxLength={80}
                value={draft.newsletterEyebrow}
                onChange={(e) => setDraft((p) => ({ ...p, newsletterEyebrow: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Newsletter Title</span>
              <input
                type="text"
                maxLength={120}
                value={draft.newsletterTitle}
                onChange={(e) => setDraft((p) => ({ ...p, newsletterTitle: e.target.value }))}
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#6E6A63]">Newsletter Description</span>
              <input
                type="text"
                maxLength={300}
                value={draft.newsletterDescription}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, newsletterDescription: e.target.value }))
                }
                className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg"
              />
            </label>
          </div>
        </div>
      </form>

      {/* 2. Lookbook Photos & Videos Manager */}
      <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              Lookbook Photos & Video Reels ({lookbookItems.length})
            </h2>
            <p className="text-xs text-[#6E6A63]">
              Add, edit, hide, or delete studio photos and atelier video reels displayed in the Lookbook Gallery.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lookbookItems.length === 0 && (
              <button
                type="button"
                disabled={seedingLookbook}
                onClick={handleSeedLookbook}
                className="px-4 py-2 text-xs font-medium bg-[#FAF9F6] border border-[#D7D2C9] rounded-full hover:border-[#181715]"
              >
                {seedingLookbook ? 'Publishing...' : 'Publish Starter Gallery to DB'}
              </button>
            )}
            <button
              type="button"
              onClick={openCreateMedia}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Photo or Video</span>
            </button>
          </div>
        </div>

        {showMediaForm && (
          <form
            onSubmit={handleSaveMedia}
            className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#181715]">
                {editingMediaId ? 'Edit Lookbook Media' : 'Add New Lookbook Media'}
              </h3>
              <button
                type="button"
                onClick={() => setShowMediaForm(false)}
                className="text-[#6E6A63] hover:text-[#181715]"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Media Type</span>
                <select
                  value={mediaKind}
                  onChange={(e) => setMediaKind(e.target.value as 'photo' | 'video')}
                  className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                >
                  <option value="photo">Studio Photo</option>
                  <option value="video">Atelier Video Reel</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#6E6A63]">Title</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="e.g. Autumn Oxblood Craft"
                  className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#6E6A63]">Linked Bag (Optional)</span>
                <select
                  value={mediaLinkedProductId}
                  onChange={(e) => setMediaLinkedProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                >
                  <option value="">None</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[#6E6A63]">Subtitle / Caption</span>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={mediaSubtitle}
                  onChange={(e) => setMediaSubtitle(e.target.value)}
                  placeholder="Short editorial caption..."
                  className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#6E6A63]">Poster / Image URL</span>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={mediaImageUrl}
                  onChange={(e) => setMediaImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setMediaImageUrl(preset.url)}
                  className={`px-2.5 py-1 text-[11px] rounded-full border ${
                    mediaImageUrl === preset.url
                      ? 'bg-[#181715] text-white border-[#181715]'
                      : 'bg-white text-[#5A564F] border-[#D7D2C9]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {mediaKind === 'video' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-[#6E6A63]">MP4 Video URL (Optional — leave blank for Cinema Photo Reel)</span>
                  <input
                    type="text"
                    maxLength={500}
                    value={mediaVideoUrl}
                    onChange={(e) => setMediaVideoUrl(e.target.value)}
                    placeholder="https://.../studio-reel.mp4"
                    className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6A63]">Duration (seconds)</span>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={mediaDuration}
                    onChange={(e) => setMediaDuration(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D7D2C9] rounded-lg tabular-nums"
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mediaActive}
                  onChange={(e) => setMediaActive(e.target.checked)}
                  className="rounded border-[#D7D2C9]"
                />
                <span>Visible in Storefront Gallery</span>
              </label>

              <button
                type="submit"
                disabled={savingMedia}
                className="px-5 py-2 bg-[#D95D41] text-white font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50"
              >
                {savingMedia ? 'Saving...' : editingMediaId ? 'Save Media' : 'Add to Gallery'}
              </button>
            </div>
          </form>
        )}

        {lookbookItems.length === 0 ? (
          <p className="text-xs text-[#6E6A63] py-4">
            Showing default studio gallery items on the storefront. Click &ldquo;Publish Starter Gallery to DB&rdquo; or &ldquo;Add Photo or Video&rdquo; to customize.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {lookbookItems.map((item) => (
              <div
                key={item.id}
                className="border border-[#E5E0D8] rounded-xl overflow-hidden bg-[#FAF9F6] flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#EFECE6] relative">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-black/75 text-white">
                    {item.kind === 'video' ? (
                      <>
                        <Film className="w-3 h-3 text-[#D95D41]" />
                        <span>Video</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-3 h-3" />
                        <span>Photo</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#181715] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#6E6A63] truncate">{item.subtitle}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E5E0D8]">
                    <button
                      type="button"
                      onClick={() =>
                        void updateDoc(doc(db, 'lookbook', item.id), {
                          active: !item.active,
                          updatedAt: serverTimestamp(),
                        }).catch((err) =>
                          handleFirestoreError(err, OperationType.UPDATE, `lookbook/${item.id}`)
                        )
                      }
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        item.active ? 'text-[#16A34A]' : 'text-[#8C877E]'
                      }`}
                    >
                      {item.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{item.active ? 'Visible' : 'Hidden'}</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditMedia(item)}
                        className="p-1.5 rounded-lg text-[#5A564F] hover:text-[#181715] hover:bg-white"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaToDelete(item)}
                        className="p-1.5 rounded-lg text-[#5A564F] hover:text-[#B91C1C] hover:bg-white"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Page Text & Images?"
        description="Restore all storefront headlines, announcement banner, hero image, and footer copy back to the default Moose Studio copy?"
        confirmLabel="Reset to Defaults"
        destructive
        busy={savingContent}
        onConfirm={handleResetDefaults}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(mediaToDelete)}
        title="Delete Gallery Item?"
        description="Remove this photo or video reel permanently from the Lookbook Gallery?"
        detailLines={
          mediaToDelete
            ? [
                { label: 'Title', value: mediaToDelete.title },
                { label: 'Type', value: mediaToDelete.kind },
              ]
            : undefined
        }
        confirmLabel="Delete Media"
        destructive
        busy={deletingMedia}
        onConfirm={confirmDeleteMedia}
        onCancel={() => setMediaToDelete(null)}
      />
    </section>
  );
};
