# Security Specification & Test Matrix — Module 2 (Login & Security)

> **Status:** Rules authored in `firestore.rules`; **runtime emulator testing has NOT yet been run** (Firebase Emulator Suite / Firestore database not provisioned in this environment).

## 1. Data Invariants

1. **Deny by default:** Any collection or subcollection outside `allowedUsers/{emailId}` and `users/{userId}` is denied for both read and write.
2. **Verified email gate:** Every rule requires `request.auth != null`, `request.auth.token.email is string`, and `request.auth.token.email_verified == true`.
3. **Authoritative allowlist:** `allowedUsers/{normalizedEmail}` is the single source of truth for whether an account may enter the app and whether its role is `teacher` or `student`.
4. **No self-escalation:** Clients can never set or modify `role`, `isActive`, or `createdByUid` on their own `allowedUsers` or `users` record.
5. **Teacher privilege containment:** An authorized Teacher can create `allowedUsers` entries and toggle `isActive` on `student` entries, but cannot modify their own record or alter another `teacher` record.
6. **PII isolation:** Students can only `get` their own `allowedUsers/{email}` and `users/{uid}` documents; `list` queries on `allowedUsers` and `users` are restricted to authorized Teachers.

## 2. Adversarial Test Matrix ("Dirty Dozen" & Module 2 Cases)

| # | Case / Attack Scenario | Target Path & Operation | Expected Rules Result |
|---|------------------------|-------------------------|-----------------------|
| 1 | Signed-out user reads allowlist or user profile | `GET /allowedUsers/a@b.com`, `GET /users/u1` | `DENY` |
| 2 | Unverified email token (`email_verified == false`) attempts read | `GET /allowedUsers/a@b.com` | `DENY` |
| 3 | Signed-in user NOT in `allowedUsers` reads own `users` or lists `allowedUsers` | `LIST /allowedUsers`, `GET /users/u1` | `DENY` |
| 4 | Student attempts to list all `allowedUsers` or `users` | `LIST /allowedUsers`, `LIST /users` | `DENY` |
| 5 | Student attempts to read another student's `allowedUsers` or `users` | `GET /allowedUsers/other@b.com`, `GET /users/u2` | `DENY` |
| 6 | Non-allowlisted user tries to create `users/{uid}` with `role: "teacher"` | `CREATE /users/{uid}` | `DENY` |
| 7 | Allowlisted `student` tries to create `users/{uid}` with `role: "teacher"` | `CREATE /users/{uid}` | `DENY` |
| 8 | Student tries to update own `users/{uid}` `role` or `isActive` | `UPDATE /users/{uid}` | `DENY` |
| 9 | Student tries to add an email to `allowedUsers` | `CREATE /allowedUsers/new@b.com` | `DENY` |
| 10 | Teacher tries to change their own `role` or `isActive` in `allowedUsers` or `users` | `UPDATE /allowedUsers/{self}`, `UPDATE /users/{self}` | `DENY` |
| 11 | Teacher tries to deactivate or alter another Teacher's `allowedUsers` or `users` | `UPDATE /allowedUsers/{otherTeacher}` | `DENY` |
| 12 | Client sends shadow field (`isAdmin: true`) or forged `createdAt` / `createdByUid` | `CREATE /allowedUsers/...`, `UPDATE /users/...` | `DENY` |
| 13 | Active allowlisted Teacher signs in, reads own `allowedUsers` and `users`, lists `allowedUsers` | `GET /allowedUsers/{self}`, `LIST /allowedUsers` | `ALLOW` |
| 14 | Active allowlisted Teacher creates `allowedUsers/{studentEmail}` with `request.time` & own `uid` | `CREATE /allowedUsers/{studentEmail}` | `ALLOW` |
| 15 | Active allowlisted Student reads own `allowedUsers` and creates matching `users/{uid}` | `GET /allowedUsers/{self}`, `CREATE /users/{self}` | `ALLOW` |

## 3. Module 3 Invariants & Test Matrix (Courses, Enrollments, Groups)

| # | Scenario | Target Path & Operation | Expected Result |
|---|----------|-------------------------|-----------------|
| 16 | Student attempts to create, edit, or delete a course | `CREATE/UPDATE /courses/{id}` | `DENY` |
| 17 | Teacher creates course without their own UID in `teacherIds` or forged `createdBy` | `CREATE /courses/{id}` | `DENY` |
| 18 | Teacher tries to edit or enroll students in another Teacher's course (not in `teacherIds`) | `UPDATE /courses/{id}`, `CREATE /enrollments/{id}` | `DENY` |
| 19 | Student reads enrollments or groups for a course they are NOT enrolled in | `LIST /enrollments (courseId=other)`, `LIST /groups (courseId=other)` | `DENY` |
| 20 | Student attempts to create a group or change `leaderUid` / `memberUids` | `CREATE/UPDATE /groups/{id}` | `DENY` |
| 21 | Student links their own `studentUid` on matching `enrollments` (`studentUid == null`) and swaps `pending:email` to `uid` in `groups` on login | `UPDATE /enrollments/{id}`, `UPDATE /groups/{id}` | `ALLOW` |
| 22 | Student tries to swap another student's `pending:email` token or alter `name`/`courseId` in `groups` | `UPDATE /groups/{id}` | `DENY` |

