# Yoroma (`yoroma.in`)

Full-stack cosmetic e-commerce platform built for **Yoroma** (fulfilled via **MADHAV CO B2C**). Designed around a mobile-first shopping experience, maroon-and-gold heritage branding, frictionless guest ordering, reliable webhook-driven Razorpay payments, and Delhivery shipping integration.

---

## Motive & Problem Statement

Traditional Indian beauty and cosmetic buyers often drop off at checkout due to forced account creation, clunky mobile interfaces, and a lack of trust in online payment or delivery tracking.

**Yoroma** was built to solve this by combining:
- A fast, culturally resonant brand storefront (`yoroma.in`) that highlights natural ingredients and shade/pack clarity.
- A low-friction checkout supporting both **Prepaid** and **Partial Cash-on-Delivery (COD)** to reduce RTO (Return to Origin) while keeping buyers comfortable.
- Reliable, automated backend order confirmation and shipping readiness so the business can scale without manual order reconciliation.

---

## Key Benefits

### For Customers
- **No Forced Login:** Browse, buy, and check order status easily via phone-number order lookup.
- **Mobile-First Experience:** Clean, fast interface with minimalist maroon/gold styling, clear shade/pack selectors, and visible customer reviews for higher trust.
- **Flexible Payments:** Pay securely online via Razorpay (UPI, cards, netbanking) or opt for Partial COD.
- **Instant Support:** Floating WhatsApp support widget for quick pre- and post-order help.

### For Business & Operations (`MADHAV CO B2C`)
- **Lower RTO Risk:** Partial COD collects an upfront commitment amount (`paidNow`) while tracking the remaining balance (`payOnDelivery`).
- **Zero Missed Orders:** Razorpay webhooks confirm orders on the backend even if a customer closes their browser right after paying.
- **Streamlined Fulfillment:** Delhivery One API integration connects checkout orders to warehouse pickups, AWB generation, and tracking.
- **Cost-Effective Cloud Stack:** Runs smoothly on modern managed platforms (Vercel, Render, MongoDB Atlas, Cloudinary) with low maintenance overhead.

---

## Tech Stack

- **Frontend:** React, Vite (`vite.config.js`), custom mobile-first UI/UX
- **Backend:** Node.js, Express (`server.js`)
- **Database:** MongoDB (Mongoose)
- **Media Storage:** Cloudinary
- **Payments:** Razorpay Checkout + Webhooks (`payment.captured`, `order.paid`, `payment.failed`)
- **Shipping & Logistics:** Delhivery One API (serviceability, AWB/waybill creation, tracking, cancellations)
- **Hosting & Domain:** Vercel (`vercel.json` for frontend), Render (backend API), Hostinger (`yoroma.in`, `www.yoroma.in`)

---

## Key Features

- **Storefront & Variants:** Product detail views (e.g., natural sindoor and cosmetic SKUs), shade/weight selection, offer banners, and verified customer reviews.
- **Admin Module:** Dedicated `src/admin/` views alongside customer storefront pages.
- **Checkout & Partial COD:** Handles full prepaid and partial COD flows cleanly in the database.
- **Webhook-Verified Payments:** Verifies Razorpay HMAC signatures against the raw request body so order states (`confirmed`) update accurately with duplicate protection.
- **Delhivery Shipping Workflow:** Supports warehouse configuration, pincode serviceability checks, live AWB generation, and pre-pickup cancellation handling.
- **Brand Assets & Favicon:** Square/circular metallic gold `Y` emblem in `client/public/` referenced cleanly from `client/index.html` with cache-busting support.

---

## Project Structure

```text
Cosmetic-Aoroma/
├── client/                      # React + Vite frontend (deployed on Vercel)
│   ├── public/                  # Static assets & favicon
│   ├── src/
│   │   ├── admin/               # Admin panel screens/components
│   │   ├── api/                 # Frontend API client modules
│   │   ├── assets/              # Images, logos, and media assets
│   │   ├── components/          # Reusable UI components
│   │   ├── context/             # React context providers
│   │   ├── data/                # Static product/catalog data
│   │   ├── pages/               # Route/page views
│   │   ├── utils/               # Frontend helper utilities
│   │   ├── App.jsx              # Root React component
│   │   ├── index.css            # Global styles
│   │   └── main.jsx             # Vite entry point
│   ├── .env                     # Frontend environment variables (gitignored)
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html               # Meta tags & tab icon link
│   ├── package.json
│   ├── package-lock.json
│   ├── README.md                # Move to repo root if you want GitHub to render it on the main page
│   ├── vercel.json              # Vercel build/routing config
│   └── vite.config.js
│
└── server/                      # Node.js backend API (deployed on Render)
    ├── config/                  # DB, Cloudinary, and service config
    ├── controllers/             # Request handlers (orders, payments, shipping)
    ├── middleware/              # Auth, raw-body webhook, and error handlers
    ├── models/                  # Mongoose schemas
    ├── routes/                  # Express API & webhook routes
    ├── scripts/                 # Maintenance / seed / utility scripts
    ├── services/                # Razorpay & Delhivery integrations
    ├── utils/                   # Backend helper utilities
    ├── .env                     # Backend environment variables (gitignored)
    ├── .gitignore
    ├── package.json
    ├── package-lock.json
    └── server.js                # Express server entry point
