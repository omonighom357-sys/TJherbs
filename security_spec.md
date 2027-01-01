# TJ Herbs Firestore Security Specification

## 1. Data Invariants
1. Admin access is granted exclusively to verified email `omonighom1@gmail.com` (`email_verified == true`) or a document in `/admins/{uid}`. Users can never self-assign admin roles.
2. Customers can only read, create, and update their own `/users/{userId}` profile. No cross-user PII reads are permitted.
3. Public storefront reads on `/products` are restricted to `status == 'published'`. Draft and archived products are visible only to admins.
4. Orders in `/orders/{orderId}` always start at `status == 'Pending Payment'` and `paymentStatus == 'Pending'`. Only admins can confirm payment or advance fulfillment statuses.
5. Guest checkout can write a new order with `isGuest == true` and `userId == 'guest'`, plus a non-PII tracking snapshot in `/orderTracking/{orderNumber}`. Guests cannot read or list `/orders`.
6. `/orderTracking/{orderNumber}` contains zero PII (no name, email, phone, or street address) and permits single-doc `get` only (no public `list`).
7. Product reviews start at `status == 'pending'` and `verifiedPurchase == false`. Only approved reviews are publicly readable.
8. All document IDs match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters. All strings and arrays enforce explicit size bounds.

## 2. Adversarial Test Scenarios ("Dirty Dozen")
1. **Unverified Admin Email Spoof**: User signs in with `omonighom1@gmail.com` and `email_verified: false` -> attempt admin write on `/products/p1` -> DENIED.
2. **Self-Assigned Admin Record**: Regular user writes `/admins/{uid}` with `role: 'super_admin'` -> DENIED.
3. **Price / Payment Tampering on Order Create**: Customer creates `/orders/o1` with `paymentStatus: 'Paid'` or `status: 'Payment Confirmed'` -> DENIED.
4. **Shadow Field Injection on Product Create**: Admin or attacker adds `isVerified: true` to `/products/p1` -> DENIED by `hasOnly()`.
5. **Cross-User PII Profile Read**: Signed-in user A reads `/users/userB` -> DENIED.
6. **Unauthorized Order List Scraping**: Signed-in customer lists `/orders` without `userId == auth.uid` filter -> DENIED.
7. **ID Poisoning Attack**: Attacker creates `/products/<200-char-junk-id>` -> DENIED by `isValidId()`.
8. **Customer Order Status Jump**: Customer updates own order `status` from `'Pending Payment'` to `'Delivered'` -> DENIED.
9. **Draft Product Read by Public**: Unauthenticated visitor reads `/products/draft_1` where `status == 'draft'` -> DENIED.
10. **Fake Verified Review Injection**: Signed-in user creates `/reviews/r1` with `verifiedPurchase: true` and `status: 'approved'` -> DENIED.
11. **Public Newsletter / Contact Message Harvesting**: Non-admin lists `/newsletter` or `/contactMessages` -> DENIED.
12. **OrderTracking List Enumeration**: Public visitor lists `/orderTracking` -> DENIED.
