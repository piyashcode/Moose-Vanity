/**
 * Dirty Dozen Security Rules Verification Harness for Moose Boutique
 * Documents and verifies the 12 adversarial payloads against firestore.rules.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: 'Shadow Field Injection on Product Create',
    path: '/products/bag_shadow',
    expected: 'PERMISSION_DENIED',
    payload: { name: 'Shadow Bag', isAdminOverride: true },
  },
  {
    name: 'Unverified Email Spoofing',
    path: '/products/bag_spoof',
    auth: { email: 'mahfuzpiyash20@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized Document ID Poisoning',
    path: `/products/${'a'.repeat(200)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Cross-Tenant Order Snooping (Get)',
    path: '/orders/order_customer_a',
    auth: { uid: 'customer_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Blanket Order List Scraping',
    path: '/orders',
    auth: { uid: 'customer_a', email_verified: true },
    query: 'unfiltered_list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Privilege Escalation via Review Author Spoof',
    path: '/reviews/rev_spoof',
    auth: { uid: 'customer_b', email_verified: true },
    payload: { authorId: 'customer_a', productId: 'bag_1', rating: 5, comment: 'Fake' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unauthorized Stock Manipulation',
    path: '/products/bag_1',
    auth: { uid: 'customer_a', email_verified: true },
    payload: { stock: 9999, price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Fake Server Timestamp',
    path: '/orders/order_backdate',
    auth: { uid: 'customer_a', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Chat Thread Hijack',
    path: '/chats/chat_a/messages/m_hijack',
    auth: { uid: 'customer_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Role Forgery in Chat Message',
    path: '/chats/chat_a/messages/m_role_spoof',
    auth: { uid: 'customer_a', email_verified: true },
    payload: { senderRole: 'seller' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Terminal Order Tampering',
    path: '/orders/order_a',
    auth: { uid: 'customer_a', email_verified: true },
    payload: { status: 'delivered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unbounded Array Bomb',
    path: '/products/bag_bomb',
    payload: { colors: Array.from({ length: 50 }, (_, i) => `Color ${i}`) },
    expected: 'PERMISSION_DENIED',
  },
];
