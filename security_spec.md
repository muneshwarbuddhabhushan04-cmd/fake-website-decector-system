# AI FITYSTYLE Security Specification

## 1. Data Invariants
- Every user account (`/users/{userId}`) and style profile (`/user_profiles/{userId}`) belongs strictly to the authenticated user matching `request.auth.uid == userId`.
- Users may never self-assign `role: 'admin'` on creation or escalate their `role` on update.
- Every photo record, face analysis, body analysis, skin analysis, saved outfit, virtual try-on job, and chat conversation must carry `uid == request.auth.uid`, and `uid` is immutable after creation.
- Chat messages (`/chat_conversations/{conversationId}/messages/{messageId}`) validate parent ownership via `get()` on `/chat_conversations/{conversationId}` so only the conversation owner can read or append messages.
- Unbounded arrays are disallowed; every array field is capped by strict `.size()` limits, and all string fields enforce upper `.size()` bounds.
- Every `allow list` rule evaluates `resource.data.uid == request.auth.uid` so no user can list another user's private records.
- Timestamps (`createdAt`, `updatedAt`) are validated against `request.time`.

## 2. Adversarial Test Matrix ("Dirty Dozen")
1. **Cross-User Profile Read**: User B attempts `get(/user_profiles/userA)` -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin Escalation**: User A creates `/users/userA` with `role: 'admin'` -> `PERMISSION_DENIED`.
3. **Role Mutation Shadow Update**: User A updates `/users/userA` adding `role: 'admin'` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection**: User A creates `/saved_outfits/outfit1` with extra `isFeatured: true` -> `PERMISSION_DENIED`.
5. **UID Spoofing on Create**: User A creates `/face_analyses/a1` with `uid: 'userB'` -> `PERMISSION_DENIED`.
6. **Immutable UID Tampering**: User A updates `/user_profiles/userA` changing `uid` -> `PERMISSION_DENIED`.
7. **Unscoped List Query**: User A runs `collection('saved_outfits')` without `where('uid', '==', uid)` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User A writes `/saved_outfits/bad$id` or >128 chars -> `PERMISSION_DENIED`.
9. **Oversized Array Exhaustion**: User A submits `stylePreferences` with 50 items -> `PERMISSION_DENIED`.
10. **Cross-User Subcollection Message Injection**: User B posts to `/chat_conversations/convA/messages/m1` -> `PERMISSION_DENIED`.
11. **Terminal Job State Tampering**: User A overwrites a `completed` or `failed` virtual try-on job status back to `processing` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: User A submits `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
