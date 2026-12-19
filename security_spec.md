# Security Specification — PulseClub Firestore Rules (Phase 0)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths (including `/test/connection`) deny reads and writes.
2. **Admin Trust Source**: `isAdmin()` checks ONLY `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or the verified bootstrapped admin email (`la3youne.oran@gmail.com` with `email_verified == true`). Client role fields never grant privileges.
3. **PII Isolation**: `users/{userId}`, `users/{userId}/private/info`, `feedbacks/{feedbackId}`, and `enrollments/{enrollmentId}` can never be read or listed by unrelated authenticated users.
4. **Master Gate & Relational Sync**:
   - `feedbacks`, `groups`, and `enrollments` require `exists(/databases/$(database)/documents/clubs/$(incoming().clubId))` on create.
   - `groups/{groupId}/memberships/{memberUid}` checks the parent group via `get()` and enforces atomic `memberCount` sync via `getAfter()` on join and leave.
5. **Anti-Update-Gap & Temporal Integrity**:
   - Every `create` and `update` calls a standalone `isValid[Entity](incoming())` helper enforcing strict types, key allowlists (`hasAll`/`hasOnly`), bounded strings/arrays, ID regex `^[a-zA-Z0-9_\\-]+$`, and server timestamps (`request.time`).
   - Every `update` partitions mutations with named action branches and `affectedKeys().hasOnly(...)`.
6. **Terminal State Locking**:
   - `feedbacks` cannot be edited by non-admins once `status` is `'resolu'` or `'archive'`.
   - `enrollments` cannot be edited by non-admins at all (only admins can review/validate/refuse).
   - `ads` cannot be edited by owners once `status` is `'refusee'`.
7. **No Base64 Blobs**: All image URL fields are capped at 500 characters and must be `http(s)://` or relative `/` paths (never `data:` URIs).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return `PERMISSION_DENIED`)
1. **Identity Spoofing on User Create**: Creating `/users/alice` with `uid: "bob"`.
2. **Self-Assigned Admin Write**: Creating `/admins/alice` from client SDK.
3. **Shadow Field Injection (Ghost Field)**: Creating `/clubs/c1` with extra key `isVerified: true`.
4. **Client Timestamp Forgery**: Creating `/feedbacks/f1` with client-supplied `createdAt: "2020-01-01T00:00:00Z"`.
5. **ID Poisoning**: Creating `/clubs/` with a 200-char ID or invalid characters (`../hack`).
6. **Unbounded Array / Blob Attack**: Creating `/clubs/c1` with 25 items in `disciplines` or a `data:image/png;base64,...` `imageUrl` in `/ads/a1`.
7. **Cross-User PII Read**: Authenticated user `bob` calling `get` or `list` on `/users/alice/private/info` or `/enrollments/e-alice`.
8. **Blanket List Scraping**: Unfiltered `list` on `/feedbacks` or `/enrollments` by a non-admin.
9. **Status Shortcutting (Ad Self-Approval)**: Non-admin creating `/ads/a1` with `status: "active"` instead of `"en_attente"`.
10. **Terminal State Tampering**: Non-admin updating an already `'resolu'` feedback document.
11. **Orphaned Record**: Creating `/groups/g1` referencing a non-existent `clubId: "ghost-club"`.
12. **Out-of-Sync Atomic Membership**: Creating `/groups/g1/memberships/alice` without incrementing `groups/g1.memberCount` in the same batch.
