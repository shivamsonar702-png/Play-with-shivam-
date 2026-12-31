# Security Specification — Play with Shivam

## Data Invariants
1. Every document in `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and `incoming().ownerId == request.auth.uid`.
2. No PII (email, phone, address) is stored in `/users/{userId}`.
3. Write operations require a verified Google account (`request.auth.token.email_verified == true`).
4. `list` access on `/users` is completely forbidden — each signed-in user can only `get` their own document.
5. `ownerId` and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. Strings, arrays, and integer counters have strict type and boundary checks matching `firebase-blueprint.json`.
7. Shadow/unknown fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## Dirty Dozen Adversarial Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read**: `GET /users/alice` with `auth = null`.
2. **Cross-user read**: `GET /users/alice` with `auth.uid = "bob"`.
3. **Collection scraping**: `LIST /users` with `auth.uid = "alice"`.
4. **Owner spoofing on create**: `CREATE /users/alice` with `ownerId: "bob"` as `alice`.
5. **Unverified email write**: `CREATE /users/alice` with `email_verified: false`.
6. **Shadow field on create**: `CREATE /users/alice` containing extra key `isAdmin: true`.
7. **Shadow field on update**: `UPDATE /users/alice` changing `stars` plus ghost key `role: "admin"`.
8. **Immutable owner mutation**: `UPDATE /users/alice` modifying `ownerId: "bob"`.
9. **Client timestamp forgery**: `CREATE /users/alice` with `createdAt` set to a past client date instead of `request.time`.
10. **ID poisoning**: `GET /users/bad!id$with*symbols`.
11. **Value poisoning (type/size)**: `UPDATE /users/alice` with `childName: "A".repeat(200)` or `stars: -50`.
12. **Unbounded array injection**: `UPDATE /users/alice` with `poemsCompleted` containing 25 items (`> 20`).
