# Security Specification — LinguaBridge AI

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`. Listing `/users` is strictly forbidden.
2. Every sub-resource (`vocabulary`, `translations`, `conversations`, `messages`, `activities`) under `/users/{userId}` requires `userId == request.auth.uid`, valid ID regex `^[a-zA-Z0-9_\-]+$`, and parent document existence via `exists(...)` on creation.
3. Immutable identity and temporal fields (`uid`, `userId`, `id`, `conversationId`, `createdAt`) cannot be altered after creation, and `createdAt`/`updatedAt` must equal `request.time`.
4. All strings have explicit `.size()` upper bounds and all arrays (`languagesLearning`, `unlockedBadges`, `alternatives`, `vocabularyUsed`) have strict `.size()` caps and first-element type validation.
5. Every `allow list` rule explicitly evaluates `resource.data.userId == request.auth.uid` without `get()`/`exists()` calls.

## 2. Dirty Dozen Attack Payloads
1. **Unauthenticated Profile Read**: Unauthenticated client requests `get(/users/user_1)` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Signed-in token with `email_verified: false` attempts `create(/users/user_1)` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Authenticated `user_2` requests `get(/users/user_1)` -> `PERMISSION_DENIED`.
4. **Users Collection Scrape**: Authenticated `user_1` requests `list(/users)` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Profile**: `user_1` creates `/users/user_1` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `user_1` creates `/users/user_1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: `user_1` creates `/users/user_1/vocabulary/bad$id` with invalid characters -> `PERMISSION_DENIED`.
8. **Vocabulary Ownership Spoofing**: `user_1` creates `/users/user_1/vocabulary/v1` with `userId: "user_2"` -> `PERMISSION_DENIED`.
9. **Immutable Field Mutation**: `user_1` updates `/users/user_1/vocabulary/v1` trying to change `createdAt` or `userId` -> `PERMISSION_DENIED`.
10. **Unbounded Array / Payload Exhaustion**: `user_1` creates `/users/user_1/translations/t1` with 20KB `sourceText` or 50 `alternatives` -> `PERMISSION_DENIED`.
11. **Orphaned Message Creation**: `user_1` creates a message in `/users/user_1/conversations/nonexistent/messages/m1` -> `PERMISSION_DENIED`.
12. **Cross-User Subcollection List**: `user_2` queries `list(/users/user_1/vocabulary)` -> `PERMISSION_DENIED`.
