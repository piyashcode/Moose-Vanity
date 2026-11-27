import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Inbox,
  Layout,
  LogOut,
  Mail,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import { INITIAL_CATALOG_SEEDS, STUDIO_IMAGE_PRESETS } from '../data/initialCatalog';
import {
  ADMIN_EMAIL,
  db,
  fetchRecentGmailNotifications,
  handleFirestoreError,
  OperationType,
  sendGmailMessage,
} from '../lib/firebase';
import {
  BAG_CATEGORIES,
  BagCategory,
  ChatMessage,
  ChatThread,
  GmailMessagePreview,
  LookbookItem,
  NotificationLog,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteContent,
  Subscriber,
} from '../types/moose';
import { ConfirmDialog } from './ConfirmDialog';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PageContentEditor } from './PageContentEditor';
import { ReviewsModerator } from './ReviewsModerator';

export type DashboardTab = 'inventory' | 'page' | 'orders' | 'knocks' | 'gmail';

interface PendingGmailSend {
  to: string;
  subject: string;
  bodyText: string;
  kind: 'knock_alert' | 'order_alert' | 'customer_reply';
  relatedId?: string;
}

interface SellerDashboardProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  hasFirestoreProducts: boolean;
  siteContent: SiteContent;
  lookbookItems: LookbookItem[];
  reviews: Review[];
  requestedTab?: DashboardTab;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  gmailEmail: string | null;
  gmailConnected: boolean;
  onConnectGmail: () => Promise<void>;
  onDisconnectGmail: () => Promise<void>;
  onNavigateStorefront: () => void;
}

export const SellerDashboard: React.FC<SellerDashboardProps> = ({
  user,
  isAdmin,
  products,
  hasFirestoreProducts,
  siteContent,
  lookbookItems,
  reviews,
  requestedTab,
  onSignIn,
  onSignOut,
  gmailEmail,
  gmailConnected,
  onConnectGmail,
  onDisconnectGmail,
  onNavigateStorefront,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>(requestedTab || 'inventory');
  const [knocksSubView, setKnocksSubView] = useState<'chats' | 'reviews'>('chats');

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  // Admin Data States
  const [orders, setOrders] = useState<Order[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [copiedEmails, setCopiedEmails] = useState(false);

  // Gmail Inbox States
  const [gmailMessages, setGmailMessages] = useState<GmailMessagePreview[]>([]);
  const [loadingGmail, setLoadingGmail] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [gmailStatusNotice, setGmailStatusNotice] = useState<string | null>(null);

  // Add/Edit Product Form State
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formCategory, setFormCategory] = useState<BagCategory>('Vanity Cases');
  const [formPrice, setFormPrice] = useState('290');
  const [formOriginalPrice, setFormOriginalPrice] = useState('');
  const [formStock, setFormStock] = useState('10');
  const [formSku, setFormSku] = useState('');
  const [formDimensions, setFormDimensions] = useState('25 x 12 x 19 cm');
  const [formCapacityNote, setFormCapacityNote] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImageUrl, setFormImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [formBackdrop, setFormBackdrop] = useState(STUDIO_IMAGE_PRESETS[0].backdrop);
  const [formColorsText, setFormColorsText] = useState('Oxblood, Noir, Cream');
  const [formHexesText, setFormHexesText] = useState('#4B1D24, #181715, #EFECE6');
  const [formFeatured, setFormFeatured] = useState(true);
  const [formActive, setFormActive] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productNotice, setProductNotice] = useState<string | null>(null);
  const [seedingCatalog, setSeedingCatalog] = useState(false);

  // Inbox Reply State
  const [chatSearch, setChatSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Custom Gmail Alert Composer
  const [customEmailTo, setCustomEmailTo] = useState(ADMIN_EMAIL);
  const [customEmailSubject, setCustomEmailSubject] = useState('Moose Studio Alert');
  const [customEmailBody, setCustomEmailBody] = useState('');

  // Order Tracking & Fulfillment Editor State
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [orderDraftStatus, setOrderDraftStatus] = useState<OrderStatus>('pending');
  const [orderDraftCarrier, setOrderDraftCarrier] = useState('Moose Atelier Courier');
  const [orderDraftTrackingNumber, setOrderDraftTrackingNumber] = useState('');
  const [orderDraftEta, setOrderDraftEta] = useState('3–5 Business Days');
  const [orderDraftNote, setOrderDraftNote] = useState('');
  const [savingOrderTracking, setSavingOrderTracking] = useState(false);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  // Confirmation Dialog States
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<ChatThread | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const [subscriberToDelete, setSubscriberToDelete] = useState<Subscriber | null>(null);
  const [deletingSubscriber, setDeletingSubscriber] = useState(false);
  const [pendingGmailSend, setPendingGmailSend] = useState<PendingGmailSend | null>(null);
  const [sendingGmail, setSendingGmail] = useState(false);

  // Load Admin Collections or Customer's Own Orders
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setChats([]);
      setNotificationLogs([]);
      setSubscribers([]);
      return;
    }

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
      : query(
          collection(db, 'orders'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );

    const unsubOrders = onSnapshot(
      ordersQuery,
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

    if (!isAdmin) {
      return () => unsubOrders();
    }

    const chatsQuery = query(collection(db, 'chats'), orderBy('updatedAt', 'desc'));
    const unsubChats = onSnapshot(
      chatsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        setChats(list);
        if (!selectedChatId && list.length > 0) {
          setSelectedChatId(list[0].id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    const logsQuery = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        setNotificationLogs(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<NotificationLog, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const subsQuery = query(collection(db, 'subscribers'), orderBy('createdAt', 'desc'));
    const unsubSubscribers = onSnapshot(
      subsQuery,
      (snap) => {
        setSubscribers(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Subscriber, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'subscribers')
    );

    return () => {
      unsubOrders();
      unsubChats();
      unsubLogs();
      unsubSubscribers();
    };
  }, [user, isAdmin]);

  // Listen to messages of the active chat thread in Seller Inbox
  useEffect(() => {
    if (!isAdmin || !selectedChatId) {
      setChatMessages([]);
      return;
    }

    const msgQuery = query(
      collection(db, 'chats', selectedChatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(
      msgQuery,
      (snap) => {
        setChatMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `chats/${selectedChatId}/messages`)
    );

    // Clear unreadByAdmin when seller views thread
    const current = chats.find((c) => c.id === selectedChatId);
    if (current && current.unreadByAdmin > 0) {
      void updateDoc(doc(db, 'chats', selectedChatId), {
        unreadByAdmin: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    return () => unsub();
  }, [isAdmin, selectedChatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const totalUnitsInStock = useMemo(
    () => products.reduce((sum, p) => sum + p.stock, 0),
    [products]
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= 5).length,
    [products]
  );
  const totalUnreadKnocks = useMemo(
    () => chats.reduce((sum, c) => sum + (c.unreadByAdmin || 0), 0),
    [chats]
  );

  const selectedChat = useMemo(
    () => chats.find((c) => c.id === selectedChatId) || null,
    [chats, selectedChatId]
  );

  const filteredChats = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.customerName.toLowerCase().includes(q) ||
        c.customerEmail.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [chats, chatSearch]);

  const handleSeedStarterCatalog = async () => {
    if (!isAdmin) return;
    setSeedingCatalog(true);
    setProductNotice(null);
    try {
      for (const seed of INITIAL_CATALOG_SEEDS) {
        await setDoc(doc(db, 'products', seed.id), {
          name: seed.name,
          subtitle: seed.subtitle,
          category: seed.category,
          price: seed.price,
          originalPrice: seed.originalPrice ?? seed.price,
          stock: seed.stock,
          sku: seed.sku,
          description: seed.description,
          dimensions: seed.dimensions,
          capacityNote: seed.capacityNote,
          imageUrl: seed.imageUrl,
          backdropTint: seed.backdropTint,
          colors: seed.colors,
          colorHexes: seed.colorHexes,
          rating: seed.rating,
          reviewCount: seed.reviewCount,
          featured: seed.featured,
          active: seed.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setProductNotice('Starter Moose vanity catalog published to live inventory.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSeedingCatalog(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setFormName('');
    setFormSubtitle('');
    setFormCategory('Vanity Cases');
    setFormPrice('290');
    setFormOriginalPrice('');
    setFormStock('10');
    setFormSku(`MOOSE-${Math.floor(100 + Math.random() * 899)}`);
    setFormDimensions('25 x 12 x 19 cm');
    setFormCapacityNote('Fits daily skincare essentials, compact mirror & brushes');
    setFormDescription('');
    setFormImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setFormBackdrop(STUDIO_IMAGE_PRESETS[0].backdrop);
    setFormColorsText('Oxblood, Noir');
    setFormHexesText('#4B1D24, #181715');
    setFormFeatured(true);
    setFormActive(true);
  };

  const openCreateForm = () => {
    resetProductForm();
    setShowProductForm(true);
    setProductNotice(null);
  };

  const openEditForm = (p: Product) => {
    setEditingProductId(p.id);
    setFormName(p.name);
    setFormSubtitle(p.subtitle);
    setFormCategory(p.category);
    setFormPrice(String(p.price));
    setFormOriginalPrice(p.originalPrice ? String(p.originalPrice) : '');
    setFormStock(String(p.stock));
    setFormSku(p.sku);
    setFormDimensions(p.dimensions);
    setFormCapacityNote(p.capacityNote || '');
    setFormDescription(p.description);
    setFormImageUrl(p.imageUrl);
    setFormBackdrop(p.backdropTint || '#F2EFEA');
    setFormColorsText(p.colors.join(', '));
    setFormHexesText(p.colorHexes.join(', '));
    setFormFeatured(Boolean(p.featured));
    setFormActive(p.active);
    setShowProductForm(true);
    setProductNotice(null);
  };

  const openDuplicateForm = (p: Product) => {
    setEditingProductId(null);
    setFormName(`${p.name} Edition`);
    setFormSubtitle(p.subtitle);
    setFormCategory(p.category);
    setFormPrice(String(p.price));
    setFormOriginalPrice(p.originalPrice ? String(p.originalPrice) : '');
    setFormStock(String(p.stock));
    setFormSku(`${p.sku}-NEW`);
    setFormDimensions(p.dimensions);
    setFormCapacityNote(p.capacityNote || '');
    setFormDescription(p.description);
    setFormImageUrl(p.imageUrl);
    setFormBackdrop(p.backdropTint || '#F2EFEA');
    setFormColorsText(p.colors.join(', '));
    setFormHexesText(p.colorHexes.join(', '));
    setFormFeatured(Boolean(p.featured));
    setFormActive(true);
    setShowProductForm(true);
    setProductNotice(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    const cleanName = formName.trim().slice(0, 120);
    const cleanSubtitle = formSubtitle.trim().slice(0, 160);
    const cleanSku = formSku
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '-')
      .slice(0, 40);
    const cleanDesc = formDescription.trim().slice(0, 1500);
    const cleanDims = formDimensions.trim().slice(0, 120);
    const cleanCapacity = formCapacityNote.trim().slice(0, 160);
    const cleanImg = formImageUrl.trim().slice(0, 500);
    const priceNum = Number(formPrice);
    const originalPriceNum = formOriginalPrice.trim() ? Number(formOriginalPrice) : undefined;
    const stockNum = Math.max(0, Math.floor(Number(formStock) || 0));

    const colors = formColorsText
      .split(',')
      .map((s) => s.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 8);
    const hexes = formHexesText
      .split(',')
      .map((s) => s.trim().slice(0, 20))
      .filter(Boolean)
      .slice(0, 8);

    if (
      cleanName.length < 2 ||
      cleanSubtitle.length < 2 ||
      cleanSku.length < 3 ||
      cleanDesc.length < 10 ||
      !Number.isFinite(priceNum) ||
      priceNum <= 0
    ) {
      setProductNotice(
        'Please complete Name, Subtitle, SKU (3+ chars), Price (> $0), and Description (10+ chars).'
      );
      return;
    }

    setSavingProduct(true);
    setProductNotice(null);

    const payload = {
      name: cleanName,
      subtitle: cleanSubtitle,
      category: formCategory,
      price: priceNum,
      ...(originalPriceNum && originalPriceNum >= priceNum
        ? { originalPrice: originalPriceNum }
        : {}),
      stock: stockNum,
      sku: cleanSku,
      description: cleanDesc,
      dimensions: cleanDims || '24 x 12 x 18 cm',
      ...(cleanCapacity.length >= 3 ? { capacityNote: cleanCapacity } : {}),
      imageUrl: cleanImg || STUDIO_IMAGE_PRESETS[0].url,
      backdropTint: formBackdrop || '#F2EFEA',
      colors: colors.length > 0 ? colors : ['Signature'],
      colorHexes: hexes.length > 0 ? hexes : ['#181715'],
      rating: 5,
      reviewCount: 0,
      featured: formFeatured,
      active: formActive,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProductId) {
        await updateDoc(doc(db, 'products', editingProductId), payload);
        setProductNotice(`Updated "${cleanName}" in live customer catalog.`);
      } else {
        const docId = `${cleanSku.toLowerCase()}-${Date.now().toString(36)}`;
        await setDoc(doc(db, 'products', docId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setProductNotice(`Published "${cleanName}" — now live for customers.`);
      }
      setShowProductForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleAdjustStock = async (p: Product, delta: number) => {
    if (!isAdmin) return;
    if (!p.createdAt) {
      await handleSeedStarterCatalog();
      return;
    }
    const nextStock = Math.max(0, p.stock + delta);
    try {
      await updateDoc(doc(db, 'products', p.id), {
        stock: nextStock,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${p.id}`);
    }
  };

  const handleToggleActive = async (p: Product) => {
    if (!isAdmin) return;
    if (!p.createdAt) {
      await handleSeedStarterCatalog();
      return;
    }
    try {
      await updateDoc(doc(db, 'products', p.id), {
        active: !p.active,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${p.id}`);
    }
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete || !isAdmin) return;
    setDeletingProduct(true);
    try {
      await deleteDoc(doc(db, 'products', productToDelete.id));
      setProductNotice(`Removed "${productToDelete.name}" from inventory.`);
      setProductToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productToDelete.id}`);
    } finally {
      setDeletingProduct(false);
    }
  };

  const confirmDeleteOrder = async () => {
    if (!orderToDelete || !isAdmin) return;
    setDeletingOrder(true);
    try {
      await deleteDoc(doc(db, 'orders', orderToDelete.id));
      if (editingOrderId === orderToDelete.id) {
        setEditingOrderId(null);
      }
      setOrderNotice(
        `Deleted order ${orderToDelete.trackingCode || `#${orderToDelete.id.slice(0, 6).toUpperCase()}`}.`
      );
      setOrderToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderToDelete.id}`);
    } finally {
      setDeletingOrder(false);
    }
  };

  const handleToggleChatStatus = async (thread: ChatThread) => {
    if (!isAdmin) return;
    const nextStatus = thread.status === 'resolved' ? 'open' : 'resolved';
    try {
      await updateDoc(doc(db, 'chats', thread.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `chats/${thread.id}`);
    }
  };

  const confirmDeleteChat = async () => {
    if (!chatToDelete || !isAdmin) return;
    setDeletingChat(true);
    try {
      await deleteDoc(doc(db, 'chats', chatToDelete.id));
      if (selectedChatId === chatToDelete.id) {
        setSelectedChatId(null);
      }
      setChatToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `chats/${chatToDelete.id}`);
    } finally {
      setDeletingChat(false);
    }
  };

  const confirmDeleteSubscriber = async () => {
    if (!subscriberToDelete || !isAdmin) return;
    setDeletingSubscriber(true);
    try {
      await deleteDoc(doc(db, 'subscribers', subscriberToDelete.id));
      setGmailStatusNotice(`Removed ${subscriberToDelete.email} from the mailing list.`);
      setSubscriberToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `subscribers/${subscriberToDelete.id}`);
    } finally {
      setDeletingSubscriber(false);
    }
  };

  const handleSendSellerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !user || !selectedChat) return;
    const text = replyText.trim().slice(0, 1200);
    if (!text) return;

    setSendingReply(true);
    try {
      await updateDoc(doc(db, 'chats', selectedChat.id), {
        lastMessage: text.slice(0, 600),
        lastSenderRole: 'seller',
        unreadByAdmin: 0,
        unreadByCustomer: (selectedChat.unreadByCustomer || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'chats', selectedChat.id, 'messages'), {
        chatId: selectedChat.id,
        customerUid: selectedChat.customerUid,
        senderUid: user.uid,
        senderName: 'Moose Studio',
        senderRole: 'seller',
        text,
        createdAt: serverTimestamp(),
      });

      setReplyText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${selectedChat.id}/messages`);
    } finally {
      setSendingReply(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      const code = (o.trackingCode || `MOOSE-${o.id.slice(0, 6)}`).toLowerCase();
      return (
        code.includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.itemSummary.toLowerCase().includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const openOrderTrackingEditor = (order: Order) => {
    if (editingOrderId === order.id) {
      setEditingOrderId(null);
      return;
    }
    setEditingOrderId(order.id);
    setOrderDraftStatus(order.status);
    setOrderDraftCarrier(order.carrier || 'Moose Atelier Courier');
    setOrderDraftTrackingNumber(order.trackingNumber || '');
    setOrderDraftEta(order.estimatedDelivery || '3–5 Business Days');
    setOrderDraftNote(order.statusNote || '');
    setOrderNotice(null);
  };

  const handleUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    if (!isAdmin) return;
    const defaultNotes: Record<OrderStatus, string> = {
      pending: 'Order received at Moose Atelier. Quality inspection queued.',
      confirmed: 'Verified & carefully boxed in your Moose satin dust bag.',
      shipped: 'Dispatched with courier and en route to your address.',
      delivered: 'Delivered safely. Enjoy your Moose vanity bag.',
      cancelled: 'Order cancelled as requested.',
    };
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        statusNote: defaultNotes[nextStatus].slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      if (editingOrderId === order.id) {
        setOrderDraftStatus(nextStatus);
        setOrderDraftNote(defaultNotes[nextStatus]);
      }
      setOrderNotice(
        `Updated ${order.trackingCode || `#${order.id.slice(0, 8).toUpperCase()}`} to ${nextStatus}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleSaveOrderTracking = async (order: Order, notifyAfterSave = false) => {
    if (!isAdmin) return;
    setSavingOrderTracking(true);
    setOrderNotice(null);

    const trackingCode = order.trackingCode || `MOOSE-${order.id.slice(0, 6).toUpperCase()}`;
    const carrier = (orderDraftCarrier.trim() || 'Moose Atelier Courier').slice(0, 80);
    const trackingNumber = orderDraftTrackingNumber.trim().slice(0, 80);
    const estimatedDelivery = orderDraftEta.trim().slice(0, 80);
    const statusNote = orderDraftNote.trim().slice(0, 300);

    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: orderDraftStatus,
        trackingCode,
        carrier,
        trackingNumber,
        estimatedDelivery,
        statusNote,
        updatedAt: serverTimestamp(),
      });

      setOrderNotice(`Saved tracking & status (${orderDraftStatus}) for ${trackingCode}.`);
      setEditingOrderId(null);

      if (notifyAfterSave) {
        setPendingGmailSend({
          to: order.customerEmail,
          subject: `Moose Order Tracking (${trackingCode}) — ${orderDraftStatus.toUpperCase()}`,
          bodyText: `Hello ${order.customerName},\n\nYour Moose order (${order.itemSummary}) has been updated to: ${orderDraftStatus.toUpperCase()}.\n\nTracking Code: ${trackingCode}\nCourier: ${carrier}${trackingNumber ? `\nWaybill / Tracking #: ${trackingNumber}` : ''}${estimatedDelivery ? `\nEstimated Delivery: ${estimatedDelivery}` : ''}${statusNote ? `\nAtelier Note: ${statusNote}` : ''}\n\nYou can also view live step-by-step progress anytime via "Track Order" on Moose Boutique.\n\nWarm regards,\nMoose Atelier`,
          kind: 'order_alert',
          relatedId: order.id,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setSavingOrderTracking(false);
    }
  };

  const handleLoadGmailMessages = async () => {
    setLoadingGmail(true);
    setGmailError(null);
    try {
      const msgs = await fetchRecentGmailNotifications(8);
      setGmailMessages(msgs);
    } catch (err) {
      setGmailError(err instanceof Error ? err.message : 'Unable to fetch Gmail inbox.');
    } finally {
      setLoadingGmail(false);
    }
  };

  const handleConfirmSendGmail = async () => {
    if (!pendingGmailSend || !user) return;
    setSendingGmail(true);
    setGmailError(null);
    setGmailStatusNotice(null);
    try {
      await sendGmailMessage({
        to: pendingGmailSend.to,
        subject: pendingGmailSend.subject,
        bodyText: pendingGmailSend.bodyText,
      });

      await addDoc(collection(db, 'notifications'), {
        recipientEmail: pendingGmailSend.to.slice(0, 160),
        subject: pendingGmailSend.subject.slice(0, 200),
        kind: pendingGmailSend.kind,
        ...(pendingGmailSend.relatedId ? { relatedId: pendingGmailSend.relatedId } : {}),
        sentByUid: user.uid,
        createdAt: serverTimestamp(),
      });

      if (pendingGmailSend.kind === 'order_alert' && pendingGmailSend.relatedId) {
        await updateDoc(doc(db, 'orders', pendingGmailSend.relatedId), {
          gmailNotified: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      setGmailStatusNotice(`Gmail notification sent to ${pendingGmailSend.to}.`);
      setPendingGmailSend(null);
      setCustomEmailBody('');
    } catch (err) {
      setGmailError(err instanceof Error ? err.message : 'Failed to send Gmail notification.');
      setPendingGmailSend(null);
    } finally {
      setSendingGmail(false);
    }
  };

  // Unauthenticated View
  if (!user) {
    return (
      <main className="max-w-4xl mx-auto px-5 sm:px-8 py-16">
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 sm:p-12 text-center space-y-6">
          <div className="space-y-2 max-w-md mx-auto">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D95D41]">
              Moderator Verification Required
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181715]">
              Moderator Tab — Verified Gmail Only
            </h1>
            <p className="text-sm text-[#5A564F] leading-relaxed">
              Only the verified store owner Gmail (<strong>{ADMIN_EMAIL}</strong>) can sign in here to add products, edit inventory, reply to knocks, and send Gmail alerts.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <GoogleSignInButton onClick={onSignIn} label="Verify Moderator Gmail" />
            <button
              type="button"
              onClick={onNavigateStorefront}
              className="px-5 py-2.5 text-xs font-medium text-[#181715] border border-[#D7D2C9] rounded-full hover:bg-[#FAF9F6] transition-colors"
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Authenticated Non-Moderator View (Blocked from Moderator Controls)
  if (!isAdmin) {
    return (
      <main className="max-w-4xl mx-auto px-5 sm:px-8 py-16">
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 sm:p-10 space-y-6 text-center">
          <ShieldAlert className="w-10 h-10 text-[#D95D41] mx-auto" />
          <div className="space-y-2 max-w-lg mx-auto">
            <p className="text-xs uppercase tracking-widest text-[#B91C1C] font-medium">
              Moderator Access Restricted
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#181715]">
              Signed in as {user.email}
            </h1>
            <p className="text-sm text-[#5A564F] leading-relaxed">
              This Moderator tab is locked exclusively to the verified owner Gmail{' '}
              <strong>{ADMIN_EMAIL}</strong>. Switch to your moderator Google account or return to the storefront.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await onSignOut();
                await onSignIn();
              }}
              className="px-5 py-2.5 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors"
            >
              Switch to Moderator Gmail
            </button>
            <button
              type="button"
              onClick={onNavigateStorefront}
              className="px-5 py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#2E2C28] transition-colors"
            >
              Browse Storefront
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#D7D2C9] text-xs font-medium rounded-full hover:bg-[#FAF9F6]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Full Admin Seller Studio
  return (
    <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      {/* Top Workspace Header */}
      <div className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#6E6A63]">
            <span>Moose Studio</span>
            <span aria-hidden="true">·</span>
            <span>{user.email}</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#181715] mt-0.5">
            Inventory & Customer Concierge
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!hasFirestoreProducts && (
            <button
              type="button"
              onClick={handleSeedStarterCatalog}
              disabled={seedingCatalog}
              className="px-4 py-2 text-xs font-medium bg-[#D95D41] text-white rounded-full hover:bg-[#C24C31] transition-colors whitespace-nowrap"
            >
              {seedingCatalog ? 'Publishing...' : 'Publish Starter Catalog to DB'}
            </button>
          )}

          {gmailConnected ? (
            <button
              type="button"
              onClick={onDisconnectGmail}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#F2EFEA] text-[#181715] rounded-full hover:bg-[#E5E0D8] transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Gmail Connected ({gmailEmail || ADMIN_EMAIL})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnectGmail}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#181715] text-white rounded-full hover:bg-[#D95D41] transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Connect Gmail Alerts</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateStorefront}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#D7D2C9] text-[#181715] rounded-full hover:bg-[#FAF9F6] transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View Storefront</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#6E6A63] hover:text-[#181715] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-4">
          <span className="text-xs text-[#6E6A63]">Catalog Silhouettes</span>
          <p className="text-2xl font-semibold text-[#181715] tabular-nums mt-1">
            {products.length}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-4">
          <span className="text-xs text-[#6E6A63]">Total Units in Stock</span>
          <p className="text-2xl font-semibold text-[#181715] tabular-nums mt-1">
            {totalUnitsInStock}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-4">
          <span className="text-xs text-[#6E6A63]">Low Stock Warnings</span>
          <p className="text-2xl font-semibold text-[#D95D41] tabular-nums mt-1">
            {lowStockCount}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-4">
          <span className="text-xs text-[#6E6A63]">Unread Customer Knocks</span>
          <p className="text-2xl font-semibold text-[#181715] tabular-nums mt-1">
            {totalUnreadKnocks}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFECE6] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'inventory'
              ? 'bg-white text-[#181715] shadow-xs'
              : 'text-[#5A564F] hover:text-[#181715]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Inventory & Products</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('page')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'page'
              ? 'bg-white text-[#181715] shadow-xs'
              : 'text-[#5A564F] hover:text-[#181715]'
          }`}
        >
          <Layout className="w-3.5 h-3.5" />
          <span>Page & Gallery</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-white text-[#181715] shadow-xs'
              : 'text-[#5A564F] hover:text-[#181715]'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Orders ({orders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('knocks')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'knocks'
              ? 'bg-white text-[#181715] shadow-xs'
              : 'text-[#5A564F] hover:text-[#181715]'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Knocks & Reviews ({totalUnreadKnocks})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gmail')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'gmail'
              ? 'bg-white text-[#181715] shadow-xs'
              : 'text-[#5A564F] hover:text-[#181715]'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Gmail & List ({subscribers.length})</span>
        </button>
      </div>

      {/* TAB 1: INVENTORY & ADD PRODUCT */}
      {activeTab === 'inventory' && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181715]">
                Vanity Bag Inventory
              </h2>
              <p className="text-xs text-[#6E6A63]">
                Add new products with live customer storefront preview or adjust stock levels.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product for Customers</span>
            </button>
          </div>

          {productNotice && (
            <div className="px-4 py-3 bg-white border border-[#E5E0D8] rounded-xl text-xs text-[#181715] flex items-center justify-between">
              <span>{productNotice}</span>
              <button
                type="button"
                onClick={() => setProductNotice(null)}
                className="text-[#6E6A63] hover:text-[#181715]"
              >
                Dismiss
              </button>
            </div>
          )}

          {showProductForm && (
            <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleSaveProduct} className="lg:col-span-8 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F2EFEA] pb-3">
                  <h3 className="font-display text-2xl font-semibold text-[#181715]">
                    {editingProductId ? 'Edit Vanity Bag' : 'Publish New Vanity Bag'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="text-xs text-[#6E6A63] hover:text-[#181715]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Product Name</span>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Celine Structured Vanity"
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Category</span>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as BagCategory)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg bg-white focus:outline-none focus:border-[#181715]"
                    >
                      {BAG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="space-y-1 text-xs block">
                  <span className="font-medium text-[#181715]">Editorial Subtitle</span>
                  <input
                    type="text"
                    required
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    placeholder="e.g. Smooth pebble leather with brass clasp"
                    className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Price ($)</span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg tabular-nums focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Compare ($)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formOriginalPrice}
                      onChange={(e) => setFormOriginalPrice(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg tabular-nums focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Stock Qty</span>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formStock}
                      onChange={(e) => setFormStock(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg tabular-nums focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">SKU</span>
                    <input
                      type="text"
                      required
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg font-mono focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Dimensions</span>
                    <input
                      type="text"
                      required
                      value={formDimensions}
                      onChange={(e) => setFormDimensions(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Colors (comma-separated)</span>
                    <input
                      type="text"
                      value={formColorsText}
                      onChange={(e) => setFormColorsText(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#181715]">Hex Swatches</span>
                    <input
                      type="text"
                      value={formHexesText}
                      onChange={(e) => setFormHexesText(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg font-mono focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                </div>

                <label className="space-y-1 text-xs block">
                  <span className="font-medium text-[#181715]">What Fits Inside (Buyer Guide)</span>
                  <input
                    type="text"
                    value={formCapacityNote}
                    onChange={(e) => setFormCapacityNote(e.target.value)}
                    placeholder="e.g. Fits 6 skincare bottles, brush roll & built-in mirror"
                    className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                </label>

                <label className="space-y-1 text-xs block">
                  <span className="font-medium text-[#181715]">Craftsmanship Description</span>
                  <textarea
                    rows={3}
                    required
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Describe leather grain, interior mirror/pockets, and hardware..."
                    className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                </label>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#181715] block">
                    Studio Photography Preset or Custom URL
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setFormImageUrl(preset.url);
                          setFormBackdrop(preset.backdrop);
                        }}
                        className={`px-3 py-1.5 text-[11px] rounded-full border transition-colors ${
                          formImageUrl === preset.url
                            ? 'bg-[#181715] text-white border-[#181715]'
                            : 'bg-[#FAF9F6] text-[#4A4742] border-[#D7D2C9] hover:border-[#181715]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://... or /src/assets/images/..."
                    className="w-full px-3 py-2 text-xs border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      className="rounded border-[#D7D2C9]"
                    />
                    <span>Visible to Customers on Storefront</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFeatured}
                      onChange={(e) => setFormFeatured(e.target.checked)}
                      className="rounded border-[#D7D2C9]"
                    />
                    <span>Feature in Top Collection</span>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="px-6 py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-50"
                  >
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                      ? 'Save Changes'
                      : 'Publish to Customer Storefront'}
                  </button>
                </div>
              </form>

              {/* Live Customer Card Preview */}
              <div className="lg:col-span-4 space-y-3">
                <p className="text-xs font-medium text-[#6E6A63]">Live Customer View Preview</p>
                <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-2xl p-4 space-y-3">
                  <div
                    className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E0D8]"
                    style={{ backgroundColor: formBackdrop }}
                  >
                    <img
                      src={formImageUrl}
                      alt={formName || 'Preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-[#6E6A63]">
                      <span>{formCategory}</span>
                      <span className="tabular-nums">{formStock || 0} in stock</span>
                    </div>
                    <h4 className="text-base font-semibold text-[#181715] truncate">
                      {formName || 'Untitled Vanity Bag'}
                    </h4>
                    <p className="text-xs text-[#6E6A63] truncate">
                      {formSubtitle || 'Crafted leather silhouette'}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E5E0D8] flex items-center justify-between">
                    <span className="text-sm font-semibold tabular-nums">
                      ${Number(formPrice || 0).toFixed(2)}
                    </span>
                    <span className="px-3.5 py-1.5 bg-[#181715] text-white text-[11px] font-medium rounded-full">
                      Add to Bag
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Inventory Data Table */}
          <div className="bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D8] bg-[#FAF9F6] text-[11px] font-medium text-[#6E6A63]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-center">Stock</th>
                    <th className="py-3 px-4">Storefront</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFEA] text-xs">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-lg object-cover border border-[#E5E0D8] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#181715] truncate max-w-[200px]">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-[#6E6A63] truncate max-w-[200px]">
                              {p.dimensions}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#5A564F] whitespace-nowrap">
                        {p.sku}
                      </td>
                      <td className="py-3 px-4 text-[#5A564F] whitespace-nowrap">{p.category}</td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                        ${p.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(p, -1)}
                            className="p-1 rounded border border-[#D7D2C9] hover:bg-[#F2EFEA]"
                            aria-label={`Decrease stock for ${p.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`w-8 text-center font-medium tabular-nums ${
                              p.stock <= 5 ? 'text-[#D95D41] font-semibold' : 'text-[#181715]'
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(p, 1)}
                            className="p-1 rounded border border-[#D7D2C9] hover:bg-[#F2EFEA]"
                            aria-label={`Increase stock for ${p.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`text-xs font-medium ${
                            p.active ? 'text-[#16A34A]' : 'text-[#8C877E]'
                          }`}
                        >
                          {p.active ? 'Live' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(p)}
                            className="p-1.5 rounded-lg text-[#5A564F] hover:text-[#181715] hover:bg-[#EFECE6]"
                            title={`Edit ${p.name}`}
                            aria-label={`Edit ${p.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDuplicateForm(p)}
                            className="p-1.5 rounded-lg text-[#5A564F] hover:text-[#181715] hover:bg-[#EFECE6]"
                            title={`Duplicate ${p.name}`}
                            aria-label={`Duplicate ${p.name}`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductToDelete(p)}
                            disabled={!p.createdAt}
                            className="p-1.5 rounded-lg text-[#5A564F] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 disabled:opacity-40"
                            title={`Delete ${p.name}`}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: PAGE ELEMENTS & LOOKBOOK GALLERY */}
      {activeTab === 'page' && (
        <PageContentEditor
          siteContent={siteContent}
          lookbookItems={lookbookItems}
          products={products}
        />
      )}

      {/* TAB 3: CUSTOMER KNOCKS & REVIEWS */}
      {activeTab === 'knocks' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setKnocksSubView('chats')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border transition-colors ${
                knocksSubView === 'chats'
                  ? 'bg-[#181715] text-white border-[#181715]'
                  : 'bg-white text-[#4A4742] border-[#D7D2C9] hover:border-[#181715]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Customer Knocks ({chats.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setKnocksSubView('reviews')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border transition-colors ${
                knocksSubView === 'reviews'
                  ? 'bg-[#181715] text-white border-[#181715]'
                  : 'bg-white text-[#4A4742] border-[#D7D2C9] hover:border-[#181715]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Bag Reviews ({reviews.length})</span>
            </button>
          </div>

          {knocksSubView === 'reviews' ? (
            <ReviewsModerator user={user} reviews={reviews} products={products} />
          ) : (
            <div className="bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
              {/* Left Thread List */}
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E0D8] flex flex-col">
                <div className="p-4 border-b border-[#E5E0D8] space-y-2.5 bg-[#FAF9F6]">
                  <h2 className="font-display text-xl font-semibold text-[#181715]">
                    Customer Knock Inbox
                  </h2>
                  <input
                    type="search"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder="Filter by customer or message..."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                  />
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-[#F2EFEA]">
                  {filteredChats.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <Inbox className="w-8 h-8 text-[#C9C2B6] mx-auto" />
                      <p className="text-xs text-[#6E6A63]">
                        No customer knock messages yet. When a shopper knocks from the storefront, their thread appears here instantaneously.
                      </p>
                    </div>
                  ) : (
                    filteredChats.map((thread) => {
                      const isSelected = thread.id === selectedChatId;
                      return (
                        <button
                          key={thread.id}
                          type="button"
                          onClick={() => setSelectedChatId(thread.id)}
                          className={`w-full text-left p-4 transition-colors ${
                            isSelected ? 'bg-[#FAF9F6]' : 'hover:bg-[#FAF9F6]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#181715] truncate">
                              {thread.customerName}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              {thread.status === 'resolved' && (
                                <span className="text-[10px] font-medium text-[#16A34A]">
                                  Resolved
                                </span>
                              )}
                              {thread.unreadByAdmin > 0 && (
                                <span className="text-[11px] font-semibold text-[#D95D41] tabular-nums">
                                  {thread.unreadByAdmin} new
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] text-[#8C877E] truncate">{thread.customerEmail}</p>
                          {thread.productName && (
                            <p className="text-[11px] text-[#D95D41] mt-1 truncate">
                              Bag: {thread.productName}
                            </p>
                          )}
                          <p className="text-xs text-[#5A564F] truncate mt-1">{thread.lastMessage}</p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Instant Reply Thread */}
              <div className="lg:col-span-8 flex flex-col">
                {!selectedChat ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2">
                    <MessageCircle className="w-10 h-10 text-[#C9C2B6]" />
                    <p className="font-display text-2xl font-semibold text-[#181715]">
                      Select a Customer Knock
                    </p>
                    <p className="text-xs text-[#6E6A63] max-w-sm">
                      View inquiries, send instant live replies, resolve threads, or dispatch a Gmail notification directly from this studio.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#181715]">
                          {selectedChat.customerName}
                        </h3>
                        <p className="text-xs text-[#6E6A63]">
                          {selectedChat.customerEmail}
                          {selectedChat.productName ? ` · Asking about ${selectedChat.productName}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleChatStatus(selectedChat)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap ${
                            selectedChat.status === 'resolved'
                              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
                              : 'bg-white border-[#D7D2C9] text-[#181715] hover:border-[#181715]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {selectedChat.status === 'resolved' ? 'Reopen Thread' : 'Mark Resolved'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingGmailSend({
                              to: selectedChat.customerEmail,
                              subject: `Moose Studio Reply — ${selectedChat.productName || 'Your Inquiry'}`,
                              bodyText: `Hello ${selectedChat.customerName},\n\nThank you for knocking on Moose Atelier regarding ${selectedChat.productName || 'our vanity bag collection'}.\n\nLatest message: "${selectedChat.lastMessage}"\n\nReply directly in our live chat or respond to this email.\n\nWarm regards,\nMoose Boutique`,
                              kind: 'customer_reply',
                              relatedId: selectedChat.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715] transition-colors whitespace-nowrap"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#D95D41]" />
                          <span>Send Gmail Follow-Up</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setChatToDelete(selectedChat)}
                          aria-label="Delete conversation thread"
                          className="p-1.5 text-[#6E6A63] hover:text-[#B91C1C] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#FAF9F6] max-h-[380px]">
                      {chatMessages.map((msg) => {
                        const isSeller = msg.senderRole === 'seller';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isSeller ? 'items-end' : 'items-start'}`}
                          >
                            {msg.productName && (
                              <span className="text-[11px] text-[#6E6A63] mb-0.5">
                                Attached: {msg.productName}
                              </span>
                            )}
                            <div
                              className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                                isSeller
                                  ? 'bg-[#181715] text-white rounded-br-sm'
                                  : 'bg-white border border-[#E5E0D8] text-[#181715] rounded-bl-sm'
                              }`}
                            >
                              {msg.text}
                            </div>
                            <span className="text-[10px] text-[#8C877E] mt-1">
                              {isSeller ? 'Moose Studio (You)' : msg.senderName}
                            </span>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Reply Chips + Input */}
                    <div className="p-4 bg-white border-t border-[#E5E0D8] space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Yes, this piece is in stock and ready for same-day dispatch.',
                          'Complimentary satin dust bag & gift box included with your order.',
                          'Let me reserve one in our studio for you right now.',
                        ].map((tpl) => (
                          <button
                            key={tpl}
                            type="button"
                            onClick={() => setReplyText(tpl)}
                            className="px-3 py-1 text-[11px] bg-[#FAF9F6] border border-[#E5E0D8] rounded-full text-[#4A4742] hover:border-[#181715]"
                          >
                            {tpl}
                          </button>
                        ))}
                      </div>
                      <form onSubmit={handleSendSellerReply} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          maxLength={1200}
                          placeholder={`Send instant reply to ${selectedChat.customerName}...`}
                          className="flex-1 px-4 py-2.5 text-xs bg-[#FAF9F6] border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                        />
                        <button
                          type="submit"
                          disabled={sendingReply || !replyText.trim()}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-45 whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Reply Instantly</span>
                        </button>
                      </form>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ORDERS & FULFILLMENT */}
      {activeTab === 'orders' && (
        <section className="space-y-4">
          {orderNotice && (
            <div className="p-4 bg-[#DCFCE7]/70 border border-[#86EFAC] rounded-xl text-xs text-[#166534]">
              {orderNotice}
            </div>
          )}

          <div className="bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#181715]">
                    Orders & Tracking Control
                  </h2>
                  <p className="text-xs text-[#6E6A63]">
                    Update fulfillment milestones, courier waybills, and buyer-visible status notes in real time.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#8C877E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search tracking code, buyer, item..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map(
                  (st) => {
                    const count =
                      st === 'all'
                        ? orders.length
                        : orders.filter((o) => o.status === st).length;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors capitalize tabular-nums ${
                          orderStatusFilter === st
                            ? 'bg-[#181715] text-white border-[#181715]'
                            : 'bg-white text-[#5A564F] border-[#D7D2C9] hover:border-[#181715]'
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#6E6A63]">
                {orders.length === 0
                  ? 'No customer orders placed yet.'
                  : 'No orders match the current filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E0D8] bg-[#FAF9F6] text-[11px] font-medium text-[#6E6A63]">
                      <th className="py-3 px-4">Tracking & Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Delivery & Courier</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EFEA] text-xs">
                    {filteredOrders.map((order) => {
                      const code = order.trackingCode || `MOOSE-${order.id.slice(0, 6).toUpperCase()}`;
                      const isEditing = editingOrderId === order.id;

                      return (
                        <React.Fragment key={order.id}>
                          <tr className={`hover:bg-[#FAF9F6]/60 ${isEditing ? 'bg-[#FAF9F6]' : ''}`}>
                            <td className="py-3 px-4">
                              <span className="inline-block font-mono text-[11px] font-semibold text-[#D95D41] mb-0.5">
                                {code}
                              </span>
                              <p className="font-semibold text-[#181715]">{order.customerName}</p>
                              <p className="text-[11px] text-[#6E6A63]">{order.customerEmail}</p>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <p className="text-[#181715] line-clamp-2">{order.itemSummary}</p>
                              <p className="text-[11px] text-[#8C877E]">{order.paymentMethod}</p>
                            </td>
                            <td className="py-3 px-4 max-w-[220px]">
                              <p className="text-[#4A4742] truncate">{order.address}</p>
                              <p className="text-[11px] text-[#8C877E] truncate">
                                {order.carrier || 'Moose Atelier Courier'}
                                {order.trackingNumber ? ` · #${order.trackingNumber}` : ''}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                              ${order.total.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  handleUpdateOrderStatus(order, e.target.value as OrderStatus)
                                }
                                aria-label={`Order status for ${order.customerName}`}
                                className="px-2.5 py-1 text-xs border border-[#D7D2C9] rounded-lg bg-white"
                              >
                                {(
                                  ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const
                                ).map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openOrderTrackingEditor(order)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-full border transition-colors ${
                                    isEditing
                                      ? 'bg-[#181715] text-white border-[#181715]'
                                      : 'bg-white text-[#181715] border-[#D7D2C9] hover:border-[#181715]'
                                  }`}
                                >
                                  <Truck className="w-3 h-3" />
                                  <span>{isEditing ? 'Close' : 'Update Tracking'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingGmailSend({
                                      to: order.customerEmail,
                                      subject: `Moose Order Tracking (${code}) — ${order.status.toUpperCase()}`,
                                      bodyText: `Hello ${order.customerName},\n\nYour Moose order (${order.itemSummary}) is currently marked as: ${order.status.toUpperCase()}.\n\nTracking Code: ${code}\nCourier: ${order.carrier || 'Moose Atelier Courier'}${order.trackingNumber ? `\nWaybill #: ${order.trackingNumber}` : ''}${order.estimatedDelivery ? `\nEstimated Delivery: ${order.estimatedDelivery}` : ''}${order.statusNote ? `\nAtelier Note: ${order.statusNote}` : ''}\n\nTotal: $${order.total.toFixed(2)} (${order.paymentMethod})\nDelivery Address: ${order.address}\n\nThank you for choosing Moose Atelier.`,
                                      kind: 'order_alert',
                                      relatedId: order.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                                >
                                  <Mail className="w-3 h-3 text-[#D95D41]" />
                                  <span>{order.gmailNotified ? 'Resend' : 'Email'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOrderToDelete(order)}
                                  aria-label={`Delete order ${code}`}
                                  className="p-1.5 text-[#6E6A63] hover:text-[#B91C1C] transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isEditing && (
                            <tr className="bg-[#FAF9F6]">
                              <td colSpan={6} className="p-5 border-b border-[#E5E0D8]">
                                <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <h3 className="text-sm font-semibold text-[#181715]">
                                        Update Fulfillment & Tracking · {code}
                                      </h3>
                                      <p className="text-[11px] text-[#6E6A63]">
                                        Changes appear immediately on {order.customerName}&apos;s Live Order Tracker.
                                      </p>
                                    </div>
                                    <span className="text-[11px] font-mono text-[#6E6A63]">
                                      Phone: {order.phone}
                                    </span>
                                  </div>

                                  {/* Quick Status Step Buttons */}
                                  <div className="space-y-1.5">
                                    <span className="text-[11px] font-medium text-[#6E6A63] block">
                                      Fulfillment Stage
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                      {(
                                        [
                                          'pending',
                                          'confirmed',
                                          'shipped',
                                          'delivered',
                                          'cancelled',
                                        ] as const
                                      ).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => setOrderDraftStatus(st)}
                                          className={`px-3.5 py-1.5 text-xs font-medium rounded-full border capitalize transition-colors ${
                                            orderDraftStatus === st
                                              ? st === 'cancelled'
                                                ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                                                : 'bg-[#D95D41] text-white border-[#D95D41]'
                                              : 'bg-[#FAF9F6] text-[#4A4742] border-[#D7D2C9] hover:border-[#181715]'
                                          }`}
                                        >
                                          {st}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <label className="block space-y-1 text-xs">
                                      <span className="text-[#6E6A63]">Courier / Carrier</span>
                                      <input
                                        type="text"
                                        value={orderDraftCarrier}
                                        onChange={(e) => setOrderDraftCarrier(e.target.value)}
                                        maxLength={80}
                                        placeholder="e.g. DHL Express"
                                        className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                                      />
                                    </label>

                                    <label className="block space-y-1 text-xs">
                                      <span className="text-[#6E6A63]">
                                        Waybill / Tracking Number
                                      </span>
                                      <input
                                        type="text"
                                        value={orderDraftTrackingNumber}
                                        onChange={(e) =>
                                          setOrderDraftTrackingNumber(e.target.value)
                                        }
                                        maxLength={80}
                                        placeholder="e.g. DHL-9940218"
                                        className="w-full px-3 py-2 font-mono border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                                      />
                                    </label>

                                    <label className="block space-y-1 text-xs">
                                      <span className="text-[#6E6A63]">Estimated Delivery</span>
                                      <input
                                        type="text"
                                        value={orderDraftEta}
                                        onChange={(e) => setOrderDraftEta(e.target.value)}
                                        maxLength={80}
                                        placeholder="e.g. Dec 2 – Dec 4"
                                        className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                                      />
                                    </label>
                                  </div>

                                  <div className="space-y-1.5">
                                    <label className="block space-y-1 text-xs">
                                      <span className="text-[#6E6A63]">
                                        Buyer Status Update Note
                                      </span>
                                      <input
                                        type="text"
                                        value={orderDraftNote}
                                        onChange={(e) => setOrderDraftNote(e.target.value)}
                                        maxLength={300}
                                        placeholder="Message visible on buyer tracking timeline..."
                                        className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                                      />
                                    </label>
                                    <div className="flex flex-wrap gap-1.5">
                                      {[
                                        'Hand-inspected & boxed in satin dust bag.',
                                        'Dispatched via express courier; tracking active.',
                                        'Out for delivery today — rider will call shortly.',
                                        'Delivered safely to recipient.',
                                      ].map((tpl) => (
                                        <button
                                          key={tpl}
                                          type="button"
                                          onClick={() => setOrderDraftNote(tpl)}
                                          className="px-2.5 py-1 text-[11px] bg-[#FAF9F6] border border-[#E5E0D8] rounded-full text-[#4A4742] hover:border-[#181715]"
                                        >
                                          {tpl}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#F2EFEA]">
                                    <button
                                      type="button"
                                      onClick={() => setEditingOrderId(null)}
                                      className="px-4 py-2 text-xs font-medium text-[#6E6A63] hover:text-[#181715]"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingOrderTracking}
                                      onClick={() => handleSaveOrderTracking(order, false)}
                                      className="px-5 py-2 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#2E2C28] transition-colors disabled:opacity-50"
                                    >
                                      {savingOrderTracking
                                        ? 'Saving...'
                                        : 'Save Status & Tracking'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingOrderTracking}
                                      onClick={() => handleSaveOrderTracking(order, true)}
                                      className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#D95D41] text-white text-xs font-medium rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-50"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      <span>Save & Email Buyer</span>
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: GMAIL MESSAGE NOTIFICATIONS */}
      {activeTab === 'gmail' && (
        <section className="space-y-6">
          {gmailError && (
            <div className="p-4 bg-[#FEE2E2]/60 border border-[#FCA5A5] rounded-xl text-xs text-[#991B1B]">
              {gmailError}
            </div>
          )}
          {gmailStatusNotice && (
            <div className="p-4 bg-[#DCFCE7]/70 border border-[#86EFAC] rounded-xl text-xs text-[#166534]">
              {gmailStatusNotice}
            </div>
          )}

          {!gmailConnected ? (
            <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center space-y-4">
              <Mail className="w-9 h-9 text-[#D95D41] mx-auto" />
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-display text-2xl font-semibold text-[#181715]">
                  Connect Gmail Message Notifications
                </h2>
                <p className="text-xs text-[#6E6A63] leading-relaxed">
                  Authorize your Google Gmail account to inspect incoming notification messages and send instant Gmail alerts to yourself or customers.
                </p>
              </div>
              <button
                type="button"
                onClick={onConnectGmail}
                className="px-6 py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors"
              >
                Connect Gmail Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Live Gmail Inbox Feed */}
              <div className="lg:col-span-7 bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#181715]">
                      Recent Gmail Messages
                    </h3>
                    <p className="text-[11px] text-[#6E6A63]">{gmailEmail || ADMIN_EMAIL}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadGmailMessages}
                    disabled={loadingGmail}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingGmail ? 'animate-spin' : ''}`} />
                    <span>{loadingGmail ? 'Syncing...' : 'Fetch Gmail Inbox'}</span>
                  </button>
                </div>

                <div className="divide-y divide-[#F2EFEA] max-h-[420px] overflow-y-auto">
                  {gmailMessages.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#6E6A63]">
                      Click “Fetch Gmail Inbox” to load your latest Gmail messages.
                    </div>
                  ) : (
                    gmailMessages.map((msg) => (
                      <div key={msg.id} className="p-4 space-y-1 hover:bg-[#FAF9F6]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#181715] truncate">
                            {msg.subject}
                          </span>
                          <span className="text-[10px] text-[#8C877E] shrink-0">{msg.date}</span>
                        </div>
                        <p className="text-[11px] text-[#6E6A63] truncate">{msg.from}</p>
                        <p className="text-xs text-[#4A4742] line-clamp-2">{msg.snippet}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right: Send Gmail Alert Composer & Log */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-3.5">
                  <h3 className="font-display text-xl font-semibold text-[#181715]">
                    Send Gmail Notification
                  </h3>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#6E6A63]">Recipient Email</span>
                    <input
                      type="email"
                      value={customEmailTo}
                      onChange={(e) => setCustomEmailTo(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#6E6A63]">Subject</span>
                    <input
                      type="text"
                      value={customEmailSubject}
                      onChange={(e) => setCustomEmailSubject(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#6E6A63]">Message</span>
                    <textarea
                      rows={3}
                      value={customEmailBody}
                      onChange={(e) => setCustomEmailBody(e.target.value)}
                      placeholder="Write notification summary..."
                      className="w-full px-3 py-2 border border-[#D7D2C9] rounded-lg focus:outline-none focus:border-[#181715]"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!customEmailTo.trim() || !customEmailBody.trim()}
                    onClick={() =>
                      setPendingGmailSend({
                        to: customEmailTo.trim(),
                        subject: customEmailSubject.trim() || 'Moose Studio Notification',
                        bodyText: customEmailBody.trim(),
                        kind: 'knock_alert',
                      })
                    }
                    className="w-full py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-45"
                  >
                    Review & Send via Gmail
                  </button>
                </div>

                <div className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs font-semibold text-[#181715]">Dispatched Alert Log</h4>
                  {notificationLogs.length === 0 ? (
                    <p className="text-xs text-[#6E6A63]">No Gmail alerts dispatched yet.</p>
                  ) : (
                    <div className="divide-y divide-[#F2EFEA] max-h-48 overflow-y-auto">
                      {notificationLogs.map((log) => (
                        <div key={log.id} className="py-2 text-xs">
                          <p className="font-medium text-[#181715] truncate">{log.subject}</p>
                          <p className="text-[11px] text-[#6E6A63] truncate">
                            To: {log.recipientEmail} · {log.kind}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Luxury Arrivals Mailing List (Firestore subscribers) */}
          <div className="bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#181715]">
                  Luxury Arrivals Mailing List
                </h3>
                <p className="text-[11px] text-[#6E6A63]">
                  Newsletter signups saved in Firestore ({subscribers.length} subscribers)
                </p>
              </div>
              {subscribers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const list = subscribers.map((s) => s.email).join(', ');
                    void navigator.clipboard?.writeText(list);
                    setCopiedEmails(true);
                    window.setTimeout(() => setCopiedEmails(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                >
                  {copiedEmails ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedEmails ? 'Copied All Emails' : 'Copy All Emails'}</span>
                </button>
              )}
            </div>

            {subscribers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6E6A63]">
                No newsletter subscribers yet. Signups from the storefront footer will appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-[#F2EFEA] max-h-64 overflow-y-auto">
                {subscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-xs hover:bg-[#FAF9F6]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#181715] truncate">{sub.email}</p>
                      <p className="text-[11px] text-[#8C877E]">Source: {sub.source}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {gmailConnected && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingGmailSend({
                              to: sub.email,
                              subject: 'Moose Atelier — New Luxury Vanity Bag Arrivals',
                              bodyText:
                                'Hello from Moose Atelier,\n\nOur latest limited-edition structured vanity cases and studio totes have just arrived in the boutique.\n\nVisit the Moose storefront to inspect sizes, finishes, and reserve your piece.\n\nWarm regards,\nMoose Boutique',
                              kind: 'knock_alert',
                              relatedId: sub.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium border border-[#D7D2C9] rounded-full hover:border-[#181715]"
                        >
                          <Mail className="w-3 h-3 text-[#D95D41]" />
                          <span>Notify Arrivals</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSubscriberToDelete(sub)}
                        aria-label={`Remove subscriber ${sub.email}`}
                        className="p-1.5 text-[#6E6A63] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Confirmation Dialog: Delete Product */}
      <ConfirmDialog
        open={Boolean(productToDelete)}
        title="Remove Vanity Bag?"
        description="Are you sure you want to permanently remove this product from your Moose inventory? Customers will no longer see it on the storefront."
        detailLines={
          productToDelete
            ? [
                { label: 'Product', value: productToDelete.name },
                { label: 'SKU', value: productToDelete.sku },
                { label: 'Stock', value: `${productToDelete.stock} units` },
              ]
            : undefined
        }
        confirmLabel="Delete Product"
        destructive
        busy={deletingProduct}
        onConfirm={confirmDeleteProduct}
        onCancel={() => setProductToDelete(null)}
      />

      {/* Confirmation Dialog: Delete Order */}
      <ConfirmDialog
        open={Boolean(orderToDelete)}
        title="Delete Customer Order?"
        description="This permanently removes the order record from Firestore and the customer's My Orders history."
        detailLines={
          orderToDelete
            ? [
                {
                  label: 'Tracking',
                  value:
                    orderToDelete.trackingCode ||
                    `MOOSE-${orderToDelete.id.slice(0, 6).toUpperCase()}`,
                },
                { label: 'Buyer', value: orderToDelete.customerName },
                { label: 'Total', value: `$${orderToDelete.total.toFixed(2)}` },
              ]
            : undefined
        }
        confirmLabel="Delete Order"
        destructive
        busy={deletingOrder}
        onConfirm={confirmDeleteOrder}
        onCancel={() => setOrderToDelete(null)}
      />

      {/* Confirmation Dialog: Delete Chat Thread */}
      <ConfirmDialog
        open={Boolean(chatToDelete)}
        title="Delete Knock Conversation?"
        description="Are you sure you want to delete this customer knock thread from your inbox?"
        detailLines={
          chatToDelete
            ? [
                { label: 'Customer', value: chatToDelete.customerName },
                { label: 'Email', value: chatToDelete.customerEmail },
                { label: 'Last Message', value: chatToDelete.lastMessage.slice(0, 80) },
              ]
            : undefined
        }
        confirmLabel="Delete Thread"
        destructive
        busy={deletingChat}
        onConfirm={confirmDeleteChat}
        onCancel={() => setChatToDelete(null)}
      />

      {/* Confirmation Dialog: Remove Newsletter Subscriber */}
      <ConfirmDialog
        open={Boolean(subscriberToDelete)}
        title="Remove Mailing List Subscriber?"
        description="Remove this email address from the Moose Luxury Arrivals mailing list."
        detailLines={
          subscriberToDelete
            ? [{ label: 'Email', value: subscriberToDelete.email }]
            : undefined
        }
        confirmLabel="Remove Subscriber"
        destructive
        busy={deletingSubscriber}
        onConfirm={confirmDeleteSubscriber}
        onCancel={() => setSubscriberToDelete(null)}
      />

      {/* Confirmation Dialog: Send Gmail Email */}
      <ConfirmDialog
        open={Boolean(pendingGmailSend)}
        title="Send Gmail Notification?"
        description="Please review the recipient and subject below before sending this email from your connected Gmail account."
        detailLines={
          pendingGmailSend
            ? [
                { label: 'Recipient', value: pendingGmailSend.to },
                { label: 'Subject', value: pendingGmailSend.subject },
                { label: 'Preview', value: pendingGmailSend.bodyText.slice(0, 120) },
              ]
            : undefined
        }
        confirmLabel="Send Email"
        busy={sendingGmail}
        onConfirm={handleConfirmSendGmail}
        onCancel={() => setPendingGmailSend(null)}
      />
    </main>
  );
};
