# EcommerceProduction update notes

## Email notifications (Brevo SMTP)

The project uses the existing Nodemailer service in `backend/services/email.services.js`.
It accepts Nodemailer attachment objects through `sendEmail({ ..., attachments: [...] })`, including PDF buffers such as the generated invoice attachment.

Existing email flows retained:
- Registration email verification and resend verification
- Forgot-password link
- Order confirmation with generated PDF invoice
- Admin order-status changes
- Delivery assignment, pickup, out-for-delivery and delivered updates
- Delivery OTP email
- Refund request, processed-refund and rejected-refund updates

Additional email notification:
- Password-change confirmation after a successful password reset
- Separate delivery-partner notification when an order is assigned (does not include customer OTP)

Configure Brevo SMTP with `backend/.env.example`. Use the SMTP key (not the Brevo API key), a verified sender address, and authorize the production host's outbound IP/CIDR in Brevo. Keep real `.env` files out of source control and deployment archives.

## Search coverage

The customer product catalogue already had debounced product-name/brand search, category filtering, sorting and URL query synchronization; that behavior is retained. Navbar search is available on desktop and mobile. Customer order history now supports order ID/status/payment search.

Admin list search is available for:
- Products (name, brand, category, slug and ID)
- Customers/users (name, email, phone, role and verification state)
- Orders (order ID, customer, payment/order/delivery status and Razorpay IDs)
- Categories (name, slug and ID)
- Coupons (code, discount type/value and status)
- Payments (payment/order IDs, customer and status)
- Refunds (order, customer, reason, status and payment ID)
- Delivery assignment queue (order, customer and status)

Delivery partner search is available for assigned orders, completed deliveries and dashboard assignments.

The admin and delivery search controls filter the records returned by their existing APIs; the existing API contracts and permissions are unchanged. For very large datasets, server-side pagination/search can be introduced as a separate scaling step.

## Files and secrets

- Real backend/frontend `.env` files are intentionally not included.
- Safe variable templates are provided as `backend/.env.example` and `fronted/.env.example`.
- `.git` history and nested backup ZIPs are not included in the delivery archive.
- Existing source files and application upload assets are retained.

## Validation performed

- Backend JavaScript syntax check: passed (`node --check` across backend JS files).
- Frontend JavaScript syntax check: passed (`node --check` across frontend JS files).
- Frontend JSX syntax parse: passed across JSX/TSX source files.
- Full dependency install and Vite production build were not completed in this environment: package installation timed out and the offline cache did not contain all locked packages. Run `npm ci` and `npm run build` in `fronted/` before deployment, and `npm ci` in `backend/`.
- No live Brevo SMTP, MongoDB, Google OAuth or Razorpay transaction was executed as part of this archive update.
