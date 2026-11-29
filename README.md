# Ecommerce MERN Project

A React + Express + MongoDB e-commerce application with customer, admin and delivery workflows.

## Runtime requirements

- Node.js `>=20.19.0 <25` (Node 22 LTS is recommended)
- MongoDB connection string
- SMTP email credentials for email verification, password reset, order notifications and delivery OTP
- Razorpay test/live keys for online payments and a webhook secret for payment/refund webhooks

## Project structure

- `fronted/` – React + Vite storefront, customer account pages, admin dashboard and delivery dashboard
- `backend/` – Express API, MongoDB models, authentication, payments, notifications, invoices, Socket.IO and scheduled inventory-reservation cleanup

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and fill in the required values. At minimum:

- `MONGO_URL`
- `JWT_SECRET_KEY` (at least 32 random characters)
- `FRONTEND_URL`
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` for payment functionality
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` for the first admin account

Create the first administrator once:

```bash
npm run seed:admin
```

The seed script creates an email-verified `admin` account. It will not promote an existing normal user automatically. Public registration always creates `role: "user"`; an administrator can promote an email-verified user to `delivery` from Admin → Customers & Users.

Start the API:

```bash
npm run dev
```

Health check: `GET http://localhost:3500/api/health`.

### 2. Frontend

In a second terminal:

```bash
cd fronted
npm install
```

Copy `fronted/.env.example` to `fronted/.env` and configure:

- `VITE_API_URL=http://localhost:3500/api`
- `VITE_SERVER_URL=http://localhost:3500`
- `VITE_RAZORPAY_KEY_ID` (same public key ID as backend)
- `VITE_GOOGLE_OAUTH_ENABLED=true` only if Google OAuth is configured in the backend; otherwise leave it `false`

Start Vite:

```bash
npm run dev
```

## Authentication and roles

- Registration is public and always creates a normal `user` account.
- Email verification uses a cryptographically random token. Only a SHA-256 hash is stored in MongoDB; the token expires after 15 minutes.
- The verification page asks the user to click a confirmation button before sending the token to the API. This avoids email security scanners automatically consuming the link.
- Password login is blocked until email verification is complete.
- Password reset and logout increment `tokenVersion`, invalidating previous JWTs.
- Protected API requests load the current user and role from MongoDB; a role in the browser or registration payload is never trusted.
- Initial admin creation is through `npm run seed:admin`. Delivery role assignment is admin-only.
- Google OAuth is optional and uses Passport, not the email verification flow. The frontend Google buttons are hidden unless `VITE_GOOGLE_OAUTH_ENABLED=true`.

## Main workflows

### Customer

- Use the customer account dashboard; browse products and active categories, search/sort products, and view product details and verified-purchase reviews.
- Add/remove cart and wishlist items; edit profile and saved delivery addresses.
- Apply coupon codes at checkout.
- Checkout reserves available product stock for up to 30 minutes. Successful payment commits the reservation; failed, cancelled or expired unpaid orders release it.
- Razorpay payment verification checks the signature and fetches the payment from Razorpay before marking the order paid.
- View order history, live delivery status, download paid invoices, cancel unpaid orders and request full refunds for paid orders.

### Admin

- View dashboard metrics, monthly paid revenue and top-selling products.
- Manage products, categories, coupons, orders, payments and refund requests.
- Promote verified users to delivery partners and assign paid orders to active, verified delivery partners.
- Admin APIs cannot directly mark an order delivered; delivery completion requires the delivery OTP workflow.

### Delivery partner

- View assigned and completed deliveries.
- Accept/reject assigned jobs, update pickup and out-for-delivery stages, send a customer delivery OTP and verify it before marking an order delivered.
- Update delivery partner profile details.

## Important API groups

All API paths below are mounted under `/api`:

- `/auth` – registration, login, email verification/resend, password reset, profile, logout, optional Google OAuth and legacy email OTP endpoints
- `/products`, `/categories`, `/carts`, `/wishlist`, `/address`, `/review`
- `/orders` – create, list, details, tracking and unpaid-order cancellation
- `/payment` and `/webhook` – Razorpay order creation, payment verification and signed webhooks
- `/coupon` – coupon lookup, application and admin management
- `/admin` – stats, users/roles, orders, products, payments, delivery partners and analytics
- `/delivery` – assignment, partner workflow, delivery OTP and history
- `/refund` – customer refund requests and admin approval/rejection
- `/invoice` – owner/admin-authorized PDF invoice download

## Operational notes

- Do not commit real `.env` files, SMTP passwords, JWT secrets, Razorpay secrets or Google OAuth secrets.
- The included rate limiter is process-local memory-based. For a multi-instance production deployment, replace it with a shared store such as Redis.
- Stock reservation cleanup runs every minute in the API process. Run only trusted backend instances against the production database and monitor the worker logs.
- Refund requests currently support full-order refunds only.
- The generated invoice is a standard payment invoice and explicitly is not a GST tax invoice. Configure your legal business details and tax calculations before using it for real commerce.
- Razorpay, SMTP/Brevo, Google OAuth and MongoDB must be configured with valid credentials before those external integrations can be considered live-tested.

## Verification performed for this handoff

- Backend JavaScript syntax checks passed.
- Frontend JavaScript/JSX parser checks passed.
- Relative import path scan found no unresolved source imports.
- Third-party authentication SDK/configuration scan found no unused integration references.
- A production Vite build and live MongoDB/payment/email integration tests could not be run in this environment because frontend dependencies could not be installed (`vite: not found` after the package installation attempt). Run `npm install` in both folders and perform the manual checklist with your own `.env` values before submission.
