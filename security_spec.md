# Cuppi — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User emails and private settings live strictly under `/users/{userId}` and are readable/writable only by `request.auth.uid == userId`. No `list` access is permitted on `/users`.
2. **Zero-Scraping Invite Lookup**: Invite codes live under `/inviteCodes/{code}` with `allow list: if false`. Only an authenticated user who knows the exact code can `get` it to resolve `spaceId`.
3. **Space Membership Master Gate**: Every subcollection under `/spaces/{spaceId}` (`members`, `messages`, `games`, `challenges`, `memories`, `moods`, `notifications`) strictly requires the caller to be a verified member of `/spaces/{spaceId}` (`memberIds`, capped at 6 members).
4. **Identity Integrity**: Every document with an author/sender/owner UID (`ownerId`, `senderId`, `authorId`, `createdBy`, `uid`, `actorUid`) must match `request.auth.uid` on creation and remain immutable on update.
5. **Terminal State Locking**: Finished game sessions (`status == 'finished'`) cannot be mutated back to active or altered.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read on `/users/{uid}` -> `PERMISSION_DENIED`.
2. Authenticated User B reading `/users/{userA}` (PII leak) -> `PERMISSION_DENIED`.
3. Authenticated user listing `/users` or `/inviteCodes` -> `PERMISSION_DENIED`.
4. Creating a space with `ownerId` spoofed to another UID -> `PERMISSION_DENIED`.
5. Creating a space with `memberIds.size() > 6` -> `PERMISSION_DENIED`.
6. Shadow field injection (`isAdmin: true`) on `/users/{uid}` or `/spaces/{spaceId}` -> `PERMISSION_DENIED`.
7. Updating a finished game session (`status == 'finished'`) -> `PERMISSION_DENIED`.
8. Non-member creating or reading `/spaces/{spaceId}/messages/{msgId}` -> `PERMISSION_DENIED`.
9. Spoofing `senderId` on a chat message -> `PERMISSION_DENIED`.
10. Injecting a 2KB document ID (Resource Poisoning) -> `PERMISSION_DENIED`.
11. Sending a forged past `createdAt` timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. Modifying another member's `/spaces/{spaceId}/members/{otherUid}` profile -> `PERMISSION_DENIED`.
