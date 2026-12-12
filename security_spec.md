# BLEPP 2027 Reviewer & Mock Exam — Security Specification

## 1. Data Invariants
1. **No Plaintext Passwords**: User passwords are managed solely by Firebase Authentication and never exist in Firestore documents.
2. **PII Isolation**: User email addresses (`users/{userId}`) can only be read (`get`) by the owning user or an administrator, and `list` on `users` is strictly restricted to verified administrators.
3. **Unique Username Claim**: Usernames are claimed in `/usernames/{usernameLower}` with `uid == request.auth.uid`; listing `/usernames` is denied to prevent enumeration.
4. **Role & Suspension Integrity**: Users cannot set `role: "admin"` on registration, cannot escalate their own `role`, and cannot reactivate a `suspended` account.
5. **Verified User & Guest Separation**: Guest users (`request.auth == null`) cannot read or write `users`, `examAttempts`, `bookmarks`, `flags`, `notes`, or `studyProgress`. Standard registered user writes require `request.auth.token.email_verified == true` and `accountStatus == "active"`.
6. **Immutable Exam Attempts**: Once submitted, `examAttempts` cannot be updated or deleted by users, preventing post-submission score tampering; `score == correctCount` and `correctCount + incorrectCount + unansweredCount == totalQuestions` are enforced at creation.
7. **Flag Workflow Isolation**: Users can only create flags with `status: "Pending"` and `adminNotes: ""`; only verified administrators can transition flags to `Under Review`, `Resolved`, or `Rejected`.
8. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and all `createdAt` / `updatedAt` / `completedAt` / `lastStudiedAt` timestamps must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Role Escalation on Registration**: `POST /users/{uid}` with `role: "admin"`.
2. **Self-Promotion on Profile Update**: `PATCH /users/{uid}` changing `role` from `"user"` to `"admin"`.
3. **Suspended Account Bypass**: Suspended user (`accountStatus: "suspended"`) attempting `PATCH /users/{uid}` to reset `accountStatus: "active"` or creating a bookmark.
4. **PII Blanket Read**: Non-admin authenticated user executing `list` on `/users` or `get` on `/users/{otherUid}`.
5. **Email Spoofing Admin Bypass**: User with unverified email (`email_verified: false`) matching admin email attempting to write `/questions/{id}`.
6. **Guest Writing Exam Attempt**: Unauthenticated guest attempting `create` on `/examAttempts/{attemptId}`.
7. **Score Tampering Post-Submission**: Registered user attempting `update` on `/examAttempts/{attemptId}` to inflate `score` or `percentage`.
8. **Score Arithmetic Forgery**: Creating `/examAttempts/{attemptId}` where `score != correctCount` or counts do not sum to `totalQuestions`.
9. **Flag Status Shortcutting**: Registered user creating `/flags/{flagId}` with `status: "Resolved"` or updating `adminNotes`.
10. **Shadow Field Injection**: Updating `/notes/{noteId}` with extra unexpected key `isOfficial: true`.
11. **ID Poisoning / Resource Exhaustion**: Writing `/bookmarks/{2000_char_id}` or `content` exceeding `5000` characters.
12. **Client Timestamp Forgery**: Creating `/notes/{noteId}` with backdated `createdAt` not equal to `request.time`.
