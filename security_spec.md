# InternTrack Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership Isolation**: All student profiles (`/users/{userId}/private/profile`), tracked internships (`/users/{userId}/internships/{internshipId}`), and application records (`/users/{userId}/applications/{applicationId}`) are readable and writable strictly by the verified authenticated user whose `request.auth.uid == userId`.
2. **PII Isolation**: Student email, university, CGPA, and resume links live exclusively inside `/users/{userId}/private/profile` with zero cross-user read or list permissions.
3. **Immutable Ownership & Creation Timestamps**: `uid` / `ownerId` and `createdAt` are locked on creation (`request.time`) and cannot be altered on update. `updatedAt` must equal `request.time` on every write.
4. **Strict Payload Keys & Bounds**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)` and every update uses action-scoped `affectedKeys().hasOnly(...)` alongside full entity validation.
5. **Email Verification Mandate**: All write operations require `request.auth.token.email_verified == true`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/u1/private/profile`.
2. **Cross-User Profile Read**: `uid = "u2"` reading `/users/u1/private/profile`.
3. **Unverified Email Write**: `uid = "u1", email_verified = false` creating `/users/u1/internships/int1`.
4. **Identity Spoofing on Create**: `uid = "u1"` creating `/users/u1/internships/int1` with `ownerId: "u2"`.
5. **Shadow / Ghost Field Injection**: Creating profile with extra field `isAdmin: true`.
6. **Document ID Poisoning**: Creating `/users/u1/internships/bad$id!with/chars` or >128 chars.
7. **Client Timestamp Forgery**: Creating an application with `createdAt` set to a past client timestamp instead of `request.time`.
8. **Immutable Field Mutation**: Updating an internship to change `ownerId` or `createdAt`.
9. **Out-of-Range CGPA Poisoning**: Saving `cgpa: 15.0` or `cgpa: -1` on profile or internship.
10. **Oversized Array / String DoS**: Submitting 100 skills (`skills.size() > 40`) or a 10KB `description` string (`> 2000`).
11. **Invalid Enum Status Injection**: Setting application `status: "HiredImmediately"`.
12. **Blanket List Query Scraping**: `uid = "u2"` listing `/users/u1/applications`.
