import { Timestamp } from 'firebase/firestore';

export type BagCategory = 'Vanity Cases' | 'Totes' | 'Mini Pouches' | 'Crossbody';

export const BAG_CATEGORIES: BagCategory[] = [
  'Vanity Cases',
  'Totes',
  'Mini Pouches',
  'Crossbody',
];

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: BagCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  sku: string;
  description: string;
  dimensions: string;
  capacityNote?: string;
  imageUrl: string;
  backdropTint?: string;
  colors: string[];
  colorHexes: string[];
  rating?: number;
  reviewCount?: number;
  featured?: boolean;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Review {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'Cash on Delivery' | 'Card Express';

export const ORDER_STATUS_STEPS: {
  key: Exclude<OrderStatus, 'cancelled'>;
  label: string;
  hint: string;
}[] = [
  { key: 'pending', label: 'Order Placed', hint: 'Received by Moose Atelier' },
  { key: 'confirmed', label: 'Confirmed', hint: 'Quality check & dust-bag packing' },
  { key: 'shipped', label: 'Shipped', hint: 'In transit with courier' },
  { key: 'delivered', label: 'Delivered', hint: 'Arrived at destination' },
];

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  itemSummary: string;
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  trackingCode?: string;
  carrier?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  statusNote?: string;
  gmailNotified?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChatThread {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  productId?: string;
  productName?: string;
  lastMessage: string;
  lastSenderRole: 'customer' | 'seller';
  unreadByAdmin: number;
  unreadByCustomer: number;
  status: 'open' | 'resolved';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  customerUid: string;
  senderUid: string;
  senderName: string;
  senderRole: 'customer' | 'seller';
  text: string;
  productId?: string;
  productName?: string;
  createdAt?: Timestamp;
}

export interface NotificationLog {
  id: string;
  recipientEmail: string;
  subject: string;
  kind: 'knock_alert' | 'order_alert' | 'customer_reply';
  relatedId?: string;
  sentByUid: string;
  createdAt?: Timestamp;
}

export interface Subscriber {
  id: string;
  email: string;
  source: 'footer_newsletter';
  createdAt?: Timestamp;
}

export interface SiteContent {
  promoBannerEnabled: boolean;
  promoBannerText: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  heroFeaturedLabel: string;
  heroFeaturedTitle: string;
  collectionEyebrow: string;
  collectionTitle: string;
  galleryEyebrow: string;
  galleryTitle: string;
  reviewsEyebrow: string;
  reviewsTitle: string;
  reviewsSubtitle: string;
  brandName: string;
  footerTagline: string;
  newsletterEyebrow: string;
  newsletterTitle: string;
  newsletterDescription: string;
  updatedAt?: Timestamp;
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  promoBannerEnabled: true,
  promoBannerText: 'Complimentary Express Courier over $250 · Use code MOOSE10 for 10% off',
  heroEyebrow: 'Moose Vanity Atelier',
  heroTitle: 'Designed for elegance. Built for life.',
  heroSubtitle:
    'Structured leather vanity cases, supple studio totes, and evening pouches—compare capacity side-by-side and knock our concierge for instant answers.',
  heroPrimaryCta: 'Explore Collection',
  heroSecondaryCta: 'Knock Seller',
  heroImageUrl: '/src/assets/images/hero_moose_vanity_1795811644189.jpg',
  heroFeaturedLabel: 'Featured Duo',
  heroFeaturedTitle: 'Magissa & Smooth Sage Tote',
  collectionEyebrow: 'Curated Inventory',
  collectionTitle: 'The Vanity Collection',
  galleryEyebrow: 'Visual Archive',
  galleryTitle: 'Image & Video Lookbook',
  reviewsEyebrow: 'Client Impressions',
  reviewsTitle: 'Bag Reviews',
  reviewsSubtitle: 'Real impressions across our vanity bag studio',
  brandName: 'Moose',
  footerTagline: 'Luxury Vanity Bags & Studio Boutique',
  newsletterEyebrow: 'Private Luxury Arrivals',
  newsletterTitle: 'Join the Moose Mailing List',
  newsletterDescription:
    'Receive early invitations for limited-edition vanity cases and seasonal studio releases.',
};

export interface LookbookItem {
  id: string;
  kind: 'photo' | 'video';
  title: string;
  subtitle: string;
  imageUrl: string;
  videoUrl?: string;
  durationSec?: number;
  linkedProductId?: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CartItem {
  product: Product;
  selectedColor: string;
  selectedColorHex: string;
  quantity: number;
}

export interface GmailMessagePreview {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

export const FIELD_LIMITS = {
  productNameMax: 120,
  productSubtitleMax: 160,
  productDescriptionMax: 1500,
  productDimensionsMax: 120,
  productSkuPattern: /^[a-zA-Z0-9_\-]+$/,
  reviewCommentMax: 800,
  chatMessageMax: 1200,
};
