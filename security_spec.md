# Moose Boutique Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped store owner (`mahfuzpiyash20@gmail.com` with `email_verified == true`) or entries in `/admins/{uid}` may create, edit, or delete catalog products, update order fulfillment statuses, or view all customer orders and knock threads.
2. **Product Inventory Integrity**: Products require strict schema validation, bounded color arrays (`<= 8`), positive pricing, and non-negative integer stock. Verified buyers may only decrement stock by `1..10` units per transaction via an explicit `checkoutStockDecrement` action; all other fields are immutable to non-admins.
3. **PII Isolation**: Orders (`/orders/{orderId}`), chat threads (`/chats/{chatId}`), and chat messages (`/chats/{chatId}/messages/{messageId}`) contain customer names, emails, phones, and addresses. Non-admin users may only read or list documents where `userId == request.auth.uid` or `customerUid == request.auth.uid`.
4. **Master Gate & Subcollection Sync**: Messages under `/chats/{chatId}/messages/{messageId}` verify parent thread existence (`exists(...)`) and ownership (`get(.../chats/$(chatId)).data.customerUid == incoming().customerUid`) on `get` and `create`, while `allow list` uses `resource.data.customerUid == request.auth.uid` or `isAdminEmail()` with zero `get()`/`exists()` calls.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`. `createdAt` and owner UIDs are immutable after creation.

## 2. The "Dirty Dozen" Payloads
1. **Shadow Field Injection on Product Create**: `{ ...validProduct, isAdminOverride: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects unknown key).
2. **Unverified Email Spoofing**: Admin email `mahfuzpiyash20@gmail.com` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Oversized Document ID Poisoning**: Creating `/products/` + `'a'.repeat(200)` -> `PERMISSION_DENIED` (`isValidId` fails).
4. **Cross-Tenant Order Snooping (Get)**: Customer B reading Customer A's `/orders/orderA` -> `PERMISSION_DENIED`.
5. **Blanket Order List Scraping**: Customer A running `collection(db, 'orders')` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
6. **Privilege Escalation via Review Author Spoof**: Customer B creating review with `authorId: 'customerA'` -> `PERMISSION_DENIED`.
7. **Unauthorized Stock Manipulation**: Non-admin attempting to increase `stock` or change `price` on `/products/bag1` -> `PERMISSION_DENIED`.
8. **Fake Server Timestamp**: Creating an order with backdated `createdAt` -> `PERMISSION_DENIED`.
9. **Chat Thread Hijack**: Customer B posting a message under `/chats/chatA/messages/m1` -> `PERMISSION_DENIED`.
10. **Role Forgery in Chat Message**: Customer A sending a message with `senderRole: 'seller'` -> `PERMISSION_DENIED`.
11. **Terminal Order Tampering**: Non-admin attempting to update `/orders/orderA` status from `'pending'` to `'delivered'` -> `PERMISSION_DENIED`.
12. **Unbounded Array Bomb**: Admin or attacker sending `colors` array with 50 items or non-string element -> `PERMISSION_DENIED`.
