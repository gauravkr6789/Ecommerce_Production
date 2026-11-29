# Project audit and implementation record

This file records the changes made to the supplied `Ecommerce-main` project. Existing storefront, order, Razorpay, delivery, email notification, invoice, admin and Socket.IO functionality has been retained and extended rather than rewritten wholesale.

## Changes in this handoff

### Authentication and account security

- Public registration always assigns `user`; client-supplied `role` values are ignored.
- Added/retained backend email verification with hashed random tokens and 15-minute expiry. The frontend verification page now requires an explicit click before posting the token, avoiding GET-link prefetch verification.
- Login and protected API access require a verified, active account.
- Added resend-verification UI/API, profile update API, initial admin seed script and admin-only delivery-role promotion.
- JWTs include issuer, audience and token version. Password reset, logout and role changes invalidate prior tokens.
- Added process-local rate limits for login, registration, password reset, resend verification, generic email OTP and delivery OTP endpoints.
- Google OAuth remains optional and uses Passport separately from email verification. The frontend Google buttons are hidden unless explicitly enabled.

### Backend/API improvements

- Added health endpoint and common security headers, request size limits, CORS allowlist and generic 404/error responses.
- Restricted category mutations to admins; category deletion is blocked while products reference the category.
- Corrected coupon/cart field mismatches, validity-window checks, per-user/global usage validation and idempotent coupon usage recording after successful payment.
- Added order tracking route and unpaid-order cancellation route.
- Product sorting now honors an allowlisted sort parameter. Product search is bounded and regex-escaped.
- Product updates validate price/discount/stock combinations; image upload accepts only supported image MIME types and limits each file to 5 MB (maximum two new files per upload).
- Address updates use an explicit field allowlist, validate ownership and maintain default-address behavior.
- Wishlist operations validate product IDs and active products. Cart retrieval removes inactive products.
- Reviews are restricted to users with a paid, delivered order containing the product.
- Added inventory reservation at order creation, a 30-minute reservation expiry, release on cancellation/payment failure/expiry and stock commitment after captured payment. The cleanup worker runs every minute.
- Razorpay verification checks the HMAC signature with a timing-safe comparison and fetches the payment to verify order, amount and currency. Authorized payments are captured before order confirmation.
- Webhook signatures are verified against the raw body; webhook event IDs are recorded for duplicate processing protection. Payment/refund webhooks update order/payment/refund state.
- Admin cannot mark orders delivered directly; delivery OTP verification is the completion gate.

### Frontend integration and UI

- Added a customer account dashboard, profile/address management and category browsing pages/routes.
- Added admin category management, coupon editing, real admin profile settings and verified-user status in the Customers page.
- Added product review/rating UI and customer refund-request UI.
- Added order progress details with polling against the tracking API, unpaid-order cancellation controls and payment-failure cancellation.
- Corrected Buy Now navigation, discounted price calculation in cart/checkout and asset URL handling.
- Cart/wishlist queries are disabled when the user is logged out; expired JWTs are cleared client-side.
- Added mobile navigation behavior and removed unused mock-only admin components that were not routed into the application.

## External authentication scan

No third-party authentication SDK or cloud-auth integration is present in the final source, manifests or lockfiles. Google OAuth remains a separate optional Passport integration.

## Checks performed

- `node --check` across backend `.js` files: passed.
- TypeScript parser parse-check across frontend `.js`/`.jsx` files: passed.
- Relative import existence scan across backend and frontend source: no unresolved relative imports found.
- Third-party authentication SDK/configuration scan found no unused integration references.
- `npm run build` was attempted but could not run because frontend dependencies were not installed in this environment (`vite: not found`). A successful production build is therefore not claimed.
- MongoDB, SMTP/Brevo, Razorpay, Google OAuth and Socket.IO end-to-end tests require the user's real `.env` credentials and running services and have not been represented as live-tested.

## Required pre-submission smoke test

1. Configure backend and frontend `.env` files from the examples.
2. Run `npm install` in both `backend` and `fronted`.
3. Run `npm run seed:admin` once and log in as the seeded admin.
4. Register a normal user, verify the email using the button on the verification page, then log in.
5. Promote a verified user to delivery from Admin → Customers & Users.
6. Add a product/category, create a cart, apply a valid coupon and place a Razorpay test order.
7. Confirm stock decreases during reservation, then remains reduced after captured payment; verify cart clears and the paid order appears.
8. Assign the paid order to a verified delivery partner; accept, pick up, send OTP and verify OTP to complete delivery.
9. Download the invoice, submit a full refund request and approve it from Admin; confirm webhook updates the refund state.
10. Test invalid credentials, unverified login, role-protected APIs, wrong delivery OTP, expired reservation, unpaid cancellation and invalid coupon.
