# Tawseela Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **PII Isolation (`users/{userId}`)**: User documents store `email`, `phone`, `homeAddress`, and `workAddress`. Only the document owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may `get` or `update` a user document. Non-admins may never `list` `users`.
2. **Role Integrity & No Self-Assigned Admin**: Users may only register with `role in ['rider', 'captain']`. Admin privileges are verified strictly through `/admins/{uid}` or the verified bootstrap admin email (`email_verified == true`). A non-admin user may never modify their `role` after creation or escalate privileges.
3. **Captain Public Split Collection (`captains_public/{captainId}`)**: Non-PII captain vehicle & availability data lives in `captains_public/{captainId}` where `captainId == request.auth.uid`. Creating a captain public record requires the matching `/users/{uid}` document to exist (atomically via batch write `existsAfter` or existing doc) with `role == 'captain'`.
4. **Strict Keys, Types, Sizes & Server Timestamps**: Every document enforces exact `hasAll` and `hasOnly` key allowlists, strict string `.size()` bounds, regex-checked IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).
5. **Verified Identity for Writes**: All client writes require verified identity (`email_verified == true` or verified SMS `phone` sign-in provider).
6. **Immutable Fields**: `uid`, `createdAt`, and `authProvider` are immutable after creation; `role` is immutable for non-admins.
7. **Rider Ratings Integrity (`users/{userId}`)**: `riderRatingAverage` (0..5), `riderRatingCount` (0..1000000), and `riderRatingSum` (0..5000000) initialize to `(5.0, 0, 0)` on account creation. Non-admin owners may never modify their own rider rating fields; only verified administrators (`isAdmin()`) may update rider rating aggregates in `/users/{userId}`.
8. **Live Support Chat PII Isolation & Master Gate (`/support_chats/{chatId}` & `/messages/{messageId}`)**: Each support thread contains `customerPhone` and private messages. Only the thread owner (`resource.data.customerUid == request.auth.uid`) or verified admin (`isAdmin()`) may read or list a thread. Message subcollection reads/creates strictly enforce the Master Gate via `get(/databases/$(database)/documents/support_chats/$(chatId))`. Customers may only create `senderRole == 'customer'` messages on their own `open` thread (`senderUid == request.auth.uid`). Only admins may send `senderRole == 'agent'` messages or change status on resolved threads. Messages are append-only (no client edits/deletes by non-admins).
9. **Department Employees System Admin Full Authority & PII Isolation (`/department_employees/{employeeId}`)**: Department employee records store internal staff `email`, `phone`, `jobTitle`, and `notes`. Verified System Administrators (`isAdmin()` for `get`/`create`/`update`/`delete`, `isBootstrapAdmin()` for zero-lookup `list`) have full authority to add, edit, transfer, suspend, and delete employees in any department. Non-admin users and unauthenticated callers are strictly denied all read/write access. Every write validates exact `hasAll`/`hasOnly` keys, `isValidId(employeeId)`, string length bounds synced with `firebase-blueprint.json`, immutable `id`/`addedByUid`/`createdAt`, and server timestamps (`request.time`).
10. **Ride Pricing & Lifecycle Tamper Prevention (`/rides/{rideId}`)**: Only the ride's rider (`riderUid == request.auth.uid`), assigned captain (`captainUid == request.auth.uid`), or a verified admin (`isAdmin()`) may read a ride. Creating rides and mutating `fareAmount`, `distanceKm`, `surgeMultiplier`, `status`, `captainUid`, or `pinVerified` is strictly restricted to verified admins / trusted backend services — clients can NEVER forge or alter trip fares or ride statuses. A rider may only submit a single `riderRating` (1..5) once `status == 'completed'`, with all pricing and lifecycle fields proven unchanged.
11. **Driver KYC Document Isolation & Admin-Only Approval (`/kyc_submissions/{captainId}`)**: Only the captain owner or a verified admin may read a KYC submission. Captains may submit their own KYC with `status == 'pending'` (and resubmit only if `rejected`, resetting to `pending`). Non-admins may NEVER set `status` to `'approved'` or `'rejected'`; only verified administrators (`isAdmin()`) may review and approve/reject KYC documents.
12. **Pricing Config & Emergency SOS Integrity (`/pricing_config/{configId}`, `/sos_alerts/{alertId}`)**: Authenticated users may read pricing documents by ID (`get`), while all writes to `/pricing_config` require `isAdmin()`. Verified users may create `open` SOS alerts with `reporterUid == request.auth.uid` and read their own alerts; only verified admins (`isAdmin()`) may update/resolve SOS alerts.
13. **Global Country Configs & Service Zones (`/country_configs/{countryCode}`, `/service_zones/{zoneId}`)**: Authenticated users may read country tariff/currency configurations (`get`) and active service zones (`list` where `active == true`). Only verified administrators (`isAdmin()`) may create, update, or delete country configs and service zones, with strict ISO 4217 currency (`^[A-Z]{3}$`), ISO country code (`^[A-Z]{2,6}$`), `distanceUnit in ['km', 'mi']`, and bounded tax/commission rates.

## 2. The "Dirty Dozen" Attack Payloads (Must All Be Denied)

1. **Unauthenticated Read of Private User PII**: Anonymous caller executes `get(/users/userA)` -> DENIED.
2. **Cross-User PII Read**: Authenticated `userB` executes `get(/users/userA)` -> DENIED.
3. **Blanket User Collection List**: Authenticated non-admin executes `list(/users)` -> DENIED.
4. **Admin Self-Escalation on Create**: `userA` creates `/users/userA` with `{ role: "admin" }` -> DENIED (`role in ['rider', 'captain']`).
5. **Shadow / Ghost Field Injection on Create**: `userA` creates `/users/userA` with extra field `isAdmin: true` -> DENIED (`hasOnly`).
6. **Identity Spoofing on Create**: `userA` creates `/users/userA` with `{ uid: "userB" }` -> DENIED (`incoming().uid == request.auth.uid`).
7. **Unverified Email Spoofing Admin**: Caller with `email: "eslam.madany91@gmail.com"` and `email_verified: false` attempts admin read/write -> DENIED (`email_verified == true`).
8. **Role Tampering on Update**: Non-admin `userA` updates `/users/userA` changing `role` from `"rider"` to `"captain"` -> DENIED (`affectedKeys().hasOnly(...)` & `incoming().role == existing().role`).
9. **Client Timestamp Forgery**: `userA` creates `/users/userA` with backdated `createdAt` != `request.time` -> DENIED.
10. **ID Poisoning Attack**: `userA` writes `/captains_public/invalid$id!with*badchars` or 200-char ID -> DENIED (`isValidId`).
11. **Value Poisoning (Denial of Wallet)**: `userA` updates `/users/userA` with 5000-character `name` string -> DENIED (`size() <= 80`).
12. **Client Write to `/admins/{uid}`**: Non-admin attempts `create(/admins/userA)` -> DENIED (`allow write: if false`).
13. **Rider Rating Self-Inflation**: Non-admin `userA` attempts `update(/users/userA)` modifying `riderRatingAverage`, `riderRatingCount`, or `riderRatingSum`, or creates `/users/userA` with forged `riderRatingCount: 500` -> DENIED.
14. **Wallet Balance Self-Inflation**: Non-admin `userA` attempts `update(/users/userA)` setting `walletBalance: 1000000` (exceeding `+250` per update or `5000` ceiling) -> DENIED.
15. **Support Chat Cross-Customer Snooping**: Authenticated `userB` attempts `get` or `list` on `/support_chats/chat_userA` or `/support_chats/chat_userA/messages/msg_1` -> DENIED.
16. **Support Agent Impersonation**: Non-admin `userA` posts to `/support_chats/chat_userA/messages/msg_2` with `{ senderRole: "agent" }` -> DENIED.
17. **Oversized Message / Terminal Lock Bypass**: Non-admin `userA` sends a 5000-char message or posts to a `resolved` support thread -> DENIED.
18. **Non-Admin Employee Injection**: Authenticated rider/captain attempts `create` or `get` on `/department_employees/emp-1` -> DENIED (`isAdmin()` required).
19. **Department Employee Shadow Field / Oversized Payload**: Admin or caller attempts `create(/department_employees/emp-1)` with extra field `salary: 99999` or 500-char `notes` -> DENIED (`hasOnly` & `size() <= 240`).
20. **Department Employee Forged Creator UID**: Caller attempts `create(/department_employees/emp-2)` with `addedByUid != request.auth.uid` or forged `createdAt != request.time` -> DENIED.
21. **Client Ride Price Tampering**: Rider or captain attempts `update(/rides/ride-1)` modifying `fareAmount` from `120` to `10` or `surgeMultiplier` to `0.5` -> DENIED.
22. **Client Ride Status Forgery**: Rider or captain attempts `update(/rides/ride-1)` changing `status` to `'completed'` or `pinVerified` to `true` from the client -> DENIED.
23. **Cross-User Ride Snooping**: Unrelated authenticated `userC` executes `get(/rides/ride-1)` -> DENIED.
24. **Captain KYC Self-Approval**: Captain attempts `create` or `update` on `/kyc_submissions/{uid}` setting `status: "approved"` -> DENIED.
25. **Non-Admin Pricing Override**: Rider or captain attempts `update(/pricing_config/default)` setting `baseFare: 1` -> DENIED.
26. **Non-Admin SOS Resolution**: Non-admin attempts `update(/sos_alerts/sos-1)` setting `status: "resolved"` -> DENIED.
27. **Non-Admin Country Tariff Tampering**: Non-admin attempts `update(/country_configs/US)` setting `baseFare: 0.01` or invalid currency `"$$$"` -> DENIED.


