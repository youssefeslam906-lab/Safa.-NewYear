# Security Specification — هدية السنة الجديدة لصفا

## 1. Data Invariants
1. **Gift Settings (`/settings/gift`)**: Publicly readable non-PII display configuration. Only verified admin (`youssefeslam906@gmail.com` with `email_verified == true` or `/admins/{uid}`) may create, update, or delete.
2. **Memories (`/memories/{memoryId}`)**: Publicly readable Polaroid cards. Only verified admin may create, update, or delete. `order` must be a number in `[0, 999]`, `themeVariant` in `['rose', 'gold', 'twilight', 'crimson', 'moon', 'spark']`.
3. **Responses (`/responses/{responseId}`)**: Safaa (unauthenticated visitor) may strictly `create` a valid response (`choice` in `['yes','thinking','no']`, `hesitationCount` int `0..500`, `createdAt == request.time`). No visitor may `get`, `list`, `update`, or `delete` responses. Only verified admin may read, list, update, or delete.
4. **Messages (`/messages/{messageId}`)**: Safaa (unauthenticated visitor) may strictly `create` a message (`body` 1..2000 chars, `mood` in `['yes','thinking','no','love']`, `senderName` 1..60 chars, `isRead == false`, `createdAt == request.time`). No visitor may `get`, `list`, `update`, or `delete` messages. Only verified admin may read, list, update (`isRead`), or delete.
5. **Admins (`/admins/{uid}`)**: Locked against client writes; only admin can read their own record.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `list` on `/messages` -> DENIED (private inbox).
2. Unauthenticated `list` on `/responses` -> DENIED (private answers).
3. Unauthenticated `update` on `/settings/gift` -> DENIED (admin only).
4. Unauthenticated `create` on `/memories/mem1` -> DENIED (admin only).
5. Unauthenticated `create` on `/messages/msg1` with `isRead: true` -> DENIED (must start unread).
6. Unauthenticated `create` on `/messages/msg1` with extra ghost field `isAdmin: true` -> DENIED (`hasOnly` key allowlist).
7. Unauthenticated `create` on `/messages/msg1` with 2500-char `body` -> DENIED (`size() <= 2000`).
8. Unauthenticated `create` on `/messages/msg1` with spoofed past `createdAt` -> DENIED (`createdAt == request.time`).
9. Unauthenticated `create` on `/responses/res1` with `choice: "hacked"` -> DENIED (enum check).
10. Unauthenticated `create` on `/responses/res1` with `hesitationCount: -5` or `99999` -> DENIED (range check).
11. Authenticated non-admin user `get` on `/messages/msg1` -> DENIED (strict admin email + `email_verified == true`).
12. Authenticated admin email spoof with `email_verified: false` -> DENIED (`email_verified == true` required).
