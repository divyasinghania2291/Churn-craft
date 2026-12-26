# Churn & Craft
Use Node 24, npm ci, npm run build and npm start. In managed HTTP proxy environments run NODE_USE_ENV_PROXY=1 npm start.

## Setup
Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and separate random JWT_SECRET and COLDFRONT_API_KEY values (openssl rand -hex 32 for each) in .env.local. Set DATABASE_URL to a TLS Postgres URI for migrations. Run node --env-file=.env.local migrate.mjs. This installs schema.sql and api.sql with the server key digest. Alternatively run schema.sql followed by api.sql with SERVER_KEY_SHA256 replaced by the SHA-256 hex digest of the literal COLDFRONT_API_KEY string. Never distribute server secrets. The live database is already configured. Keep COLDFRONT_API_KEY enabled for the shop.

## Access
/account supports registration, sign-in and logout. /reserve opens the dashboard for the session role. JWTs expire in one hour with renewal during their final 15 minutes and a seven-day session limit. Registration always creates a user. Assign staff or admin only after independently verifying account ownership. In the Supabase SQL editor, use a verified account UUID in this statement.

    update coldfront_private.users set role='staff' where id='<verified UUID>';

Staff and admins see all reservations and may mark orders completed and paid independently. Payments are recorded manually. Use Refresh for new orders. Admins can add, edit or retire products in Products. Retired products disappear from the menu and order history keeps original names and prices. The six editorial forecasts are static artwork from the reference. New products use a choice of six cone images.

Customers book one-hour slots at noon through 8 pm UTC within 90 days. Six dining tables accommodate two, four or six guests. A customer can place one multi-item order per reservation until its end. Prices and access are checked in PostgreSQL. No email delivery or payment processor is configured. Before public launch configure rate limiting, email verification and retention policies.

## Table service and cash orders
Open /order for authenticated delivery and takeaway. Customers enter a name and ten-digit phone number, plus an address for delivery. Checkout uses active menu products and cash settlement only. The custom cone preview remains separate.
Admins can view registered users and generate six QR codes under /reserve → Tables. Print them from the permanent HTTPS site. QR links use the current origin and a random per-table token. Anyone with a copied link can order for that table. Confirm guests are present before preparing food. Staff and admins can change order status and record cash collection. The queue refreshes every four seconds on staff and admin dashboard tabs. For an existing database apply fulfillment.sql and reinstall the current api.sql with the configured key digest.
Pending orders appear in the shared unread panel until accepted or cancelled. Click Enable sound on each dashboard to allow the order chime. Background tabs may be throttled by the browser.

Admins can create accounts and assign User, Staff or Admin in Dashboard → Users. Use a unique password of at least 12 characters and at most 72 bytes. Deliver it privately. Role changes revoke existing sessions and admins cannot change their own role. Public registration always defaults to User.
