# Moose — Luxury Vanity Bags & Moderator Studio

**Moose** is a vanity bag e-commerce storefront and moderator dashboard built on the **Firebase Free (Spark) Tier** (Firestore + Google Auth) and client-side Gmail notifications.

## Features
- **Storefront for Buyers**:
  - Search, category filters (`Vanity Cases`, `Totes`, `Mini Pouches`, `Crossbody`), price range filter, and ready-to-ship stock filter.
  - Interactive color swatches on every card, **What Fits Inside** capacity guides, **Save / Wishlist**, and **Side-by-Side Compare (up to 3 bags)**.
  - **Image & Atelier Films Lookbook Gallery** with lightbox photo zoom and studio film reel player.
  - **Live Order Tracking** (`orders` collection in Firestore) with 4-stage visual progress, tracking code (`MOOSE-...`), courier waybill, ETA, and real-time atelier updates.
  - **Footer Mailing List** saving subscriber emails to the Firestore `subscribers` collection for new luxury arrivals.
  - Detailed product modal with verified buyer reviews and a slide-over shopping bag supporting promo code `MOOSE10` and Cash on Delivery / Card Express checkout.
- **Dedicated Login & Account Page**:
  - Google Sign-In for buyers to view saved favorites, order history, and live shipment tracking.
- **Moderator Tab (`mahfuzpiyash20@gmail.com` Verified Gmail Only)**:
  - Add new vanity bags with live storefront preview, duplicate existing listings, edit any product field (name, price, discount, stock, colors, dimensions, capacity guide, image), or toggle visibility/delete.
  - Real-time Customer Knock Inbox with instant replies and chime alerts.
  - Order fulfillment & tracking management (`pending` → `confirmed` → `shipped` → `delivered`) with courier, waybill number, ETA, and status note updates.
  - Gmail notification integration to read recent Gmail messages, send confirmed email alerts, and view/notify `subscribers`.

---

## Run Locally From GitHub

1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd <repo-folder>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   ```

---

## Deploy From GitHub (Free Tier)

1. Push all files (including `src/`, `firebase-applet-config.json`, `firestore.rules`, `vercel.json`, and `.github/`) to your GitHub repository.
2. Connect the repository to **Vercel** or **Netlify** (build command: `npm run build`, output directory: `dist`). `vercel.json` is already configured for SPA routing.
3. **Important for Google Sign-In**: In the [Firebase Console](https://console.firebase.google.com/), open **Authentication → Settings → Authorized domains** and add your deployed domain (e.g., `your-app.vercel.app`) so Google Sign-In works from your live URL.

## Firebase Free Tier & Security
- Runs completely on **Firebase Spark (Free)** — uses Firestore, Google Authentication, and client-side Gmail REST API (no Blaze Functions required).
- `firestore.rules` enforces verified Gmail access for Moderator writes (`mahfuzpiyash20@gmail.com`), schema validation, and PII isolation on orders and chats.
