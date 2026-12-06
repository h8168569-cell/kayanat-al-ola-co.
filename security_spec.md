# Kayanat PMS Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Email Verification**: All reads and writes require `request.auth != null`, and all writes require `request.auth.token.email_verified == true`.
2. **Shared Approved-Member Workspace Isolation**: Every workspace record (`workspaces`, `projects`, `milestones`, `tasks`, `wirs`, `mirs`, `submittals`, `drawings`, `documents`, `team_members`, `attachments`, `record_notes`, `audit_logs`) carries an immutable creator `ownerId` matching `request.auth.uid` on creation AND a bounded `memberUids` array (`size >= 1 && size <= 100`) synced by the workspace admin. Queries (`list`) strictly require `resource.data.ownerId == request.auth.uid || request.auth.uid in resource.data.memberUids` with zero `get()`/`exists()` lookups inside `allow list`.
3. **PII Isolation**: `/users/{userId}` contains private account PII and is strictly restricted to `isOwner()` or `isAdmin()` (`isBootstrappedAdmin()` for list). Blanket `isSignedIn()` reads are forbidden.
4. **Admin-Gated Workspace Access & Permissions**: Non-admin users self-registering on `/users/{userId}` are locked to `role: 'member'`, `accessStatus: 'pending'`, and all permissions `false`. Only an admin can grant `accessStatus: 'approved'`, revoke access, or assign granular permissions (`canCreateProjects`, `canApproveRegisters`, `canManageTasks`, `canUploadDocuments`, `canPostNotes`). Approving or revoking a user atomically updates `/workspaces/kayanat_main` and syncs `memberUids` across workspace records. Unapproved (`pending` or `revoked`) users are denied all workspace writes and excluded from `memberUids`.
5. **Master Gate Relational Integrity**: Project-scoped entities (`milestones`, `tasks`, `wirs`, `mirs`, `submittals`, `drawings`, `documents`, `attachments`, `record_notes`) must reference an existing or atomically created (`existsAfter` / `getAfter`) `/projects/{projectId}` document where the user is a member (`ownerId == request.auth.uid || request.auth.uid in memberUids || isAdmin()`), and non-admin creates must mirror the parent project's `memberUids` verbatim. Deleting a project via `canCreateProjects` may cascade-delete linked child records only when the parent `/projects/{projectId}` is deleted in the same atomic batch (`!existsAfter(...)`).
6. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on updates; `ownerId`, `projectId`, and `createdAt` are immutable. Audit logs, attachments, and record notes cannot have their content edited; admins may only sync `memberUids`.
7. **Terminal State Locking**: Once a WIR/MIR/Submittal/Drawing reaches `'rejected'`, a Task reaches `'completed'`, or a Project reaches `'completed'`, non-admin updates are blocked.
8. **Strict Key & Size Validation**: Every write must pass `keys().hasAll(...)` and `keys().hasOnly(...)` and enforce `.size()` bounds on all strings (including `inlineData <= 460000` and `message <= 2000`) and arrays (`memberUids.size() <= 100`).

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Project Create**: `{ code: "KYN-1", ownerId: "anon" }` with `auth == null`.
2. **Unverified Email Write**: Creating a project with `auth.token.email_verified == false`.
3. **Identity Spoofing on Project Create**: Signed in as `userA`, sending `{ ownerId: "userB", ... }`.
4. **Privilege Escalation on User Profile**: Signed in as `userA` (non-admin), creating `/users/userA` with `{ role: "admin" }`.
5. **PII Cross-User Read**: Signed in as `userA`, reading `/users/userB`.
6. **Blanket List Query Scraping**: Querying `/projects` or `/wirs` without `where('memberUids', 'array-contains', auth.uid)` or `where('ownerId', '==', auth.uid)`.
7. **Shadow Field Injection**: Creating a project with an extra ghost key `{ isVerified: true }`.
8. **Orphaned WIR Creation**: Creating `/wirs/w1` with `projectId: "non-existent-project"`.
9. **Cross-Tenant Master Gate Bypass**: User A creating a WIR pointing to `projectId` where User A is not in `memberUids`, or altering `memberUids` to omit workspace members.
10. **Client Timestamp Forgery**: Creating a WIR with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Terminal State Overwrite**: Non-admin updating a `rejected` WIR or `completed` Task back to `under_review` / `in_progress`.
12. **ID Poisoning / Resource Exhaustion**: Writing to `/projects/` with a 200-char ID or invalid characters (`prj$bad`), or a 2,000-char project title string.
13. **Unauthorized Department Access (`accounts`, `procurement`, `attendance`)**: An approved engineering user without `canManageAccounts`, `canManageProcurement`, or `canManageAttendance` (and not Admin/CEO/Project Director) attempting to `list`, `get`, `create`, or `update` `/accounts_entries`, `/procurement_orders`, or `/attendance_records`.
14. **Unassigned Site Engineer Cross-Project Access**: An approved `site_engineer` reading, querying, or writing a `/projects/{projectId}` or child record (`wirs`, `mirs`, `tasks`, `milestones`, etc.) whose `projectId` is not present in `/users/{uid}.assignedProjectIds`.
