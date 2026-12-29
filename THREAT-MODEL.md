# Threat model: Tryout App (ABDI Institute)
<!-- threat-model-format: 1 -->

## System
Tryout App is an internet-facing single-tenant online learning and SKD/CPNS CAT simulation web application built with Next.js 16 (App Router, Server Actions, Route Handlers), Auth.js v5 (`next-auth`), and Prisma 7 on PostgreSQL.
It runs in a Docker container (`Dockerfile`, Node.js 22 standalone, `AUTH_TRUST_HOST=true`) behind a TLS-terminating reverse proxy (assumed), storing uploaded banners, payment/requirement proofs, and private module PDFs on a persistent local volume (`STORAGE_LOCAL_DIR`, `/app/storage_uploads`) with optional Supabase Storage integration (`STORAGE_PROVIDER=supabase`).
Platform staff (`ADMIN`) operate the service from `/dashboard` and `/admin`; participants (`PARTICIPANT`) self-register via Email/Password or Google OAuth.
Files under `.agents/**`, `.vscode/**`, `prisma/migrations/**`, `README.md`, and `fiturtyoutfree.md` are development/planning artifacts and do not execute as runtime endpoints.

## Principals
- P1 Unauthenticated visitor: Anyone reaching the public web app before signing in. Controls: HTTP requests, query parameters (`callbackUrl`, `q`, `claim`), forwarded IP headers if proxy stripping is misconfigured (assumed), login/register/reset-password form fields, and requests to `/uploads/**` or `/api/**`. Trusted for: nothing.
- P2 Regular authenticated participant: A signed-in non-banned user (`role = PARTICIPANT`, `isPremium = false`, no active scoped free plan). Controls: Server Action arguments, multipart uploads to `/api/upload` (`folder = proofs`), chat messages/attachments, paid order checkouts, conditional-free plan claims, and tryout attempt requests. Trusted for: nothing beyond their own account, orders, support conversation, and free-tier preview limits.
- P3 Conditional-free participant: A signed-in participant (`role = PARTICIPANT`, `isPremium = false`) holding an active `Subscription` whose `Plan` has `coversAll = false` (`totalAmount = 0`). Controls: same inputs as P2. Trusted for: accessing full questions and submitting attempts only for `Tryout` IDs linked via `PlanItem` on their active `coversAll = false` subscription before `endsAt`; trusted for nothing on PDF modules or other tryouts.
- P4 Pro subscriber: A signed-in participant (`role = PARTICIPANT`, `isPremium = true`) holding an active paid/granted `Subscription` with `coversAll = true`. Controls: same inputs as P2. Trusted for: reading published module chapters/PDFs and taking published tryouts before `endsAt`; trusted for nothing on other users' data or administrative actions.
- P5 Platform administrator: A signed-in staff account (`role = ADMIN`, promoted via `ADMIN_EMAILS` or `changeUserRoleAction`). Controls: plans (`coversAll`, `PlanItem`, `requirementsText`), order verification, direct plan grants, modules/PDFs, tryout questions, user bans/roles, chat inbox deletion, and landing CMS. Trusted for: operating platform content, billing verification, and user management.

## Assets
- A1 Paid learning & exam content: Locked `ModuleChapter` PDFs/bodies/videos above `freeChapterLimit`, locked `Question` prompts/images/options/answer keys/explanations, and unpublished modules or tryouts.
- A2 Entitlement & billing integrity: Separation between full Pro access (`isPremium`) and scoped conditional-free tryout access (`unlockedTryoutIds`), `Order`/`Subscription` state transitions, and paid revenue KPI accuracy (`totalAmount > 0`).
- A3 Participant PII & verification proofs: Password hashes, reset tokens, WhatsApp numbers, domicile addresses, private support `Conversation`/`Message` histories, and uploaded payment receipts or conditional-claim requirement screenshots in `proofs/`.
- A4 Host storage & service availability: Persistent disk space under `STORAGE_LOCAL_DIR`, container memory during PDF byte-range streaming and image/PDF uploads, and PostgreSQL/rate-limit capacity.

## Wanted
- W1 A visitor, regular participant, or conditional-free participant (P1, P2, P3) reads locked module PDFs/chapters or unlocks unassigned VIP tryouts, full question sets, answer keys, or explanations—including via dual-logic drift or plan/subscription lifecycle changes (`coversAll = false` vs `coversAll = true`, plan deactivation/deletion, or direct admin grants). Where: S2, S3, S4, S5, S6. Why: core 0%-paid-content-leakage goal in `fiturtyoutfree.md` and `README.md`.
- W2 A visitor or participant (P1–P4) accesses, overwrites, or deletes another participant's uploaded payment receipt, conditional-claim requirement screenshot, order/invoice record, or private chat thread. Where: S4, S5, S7. Why: proof files and support chats hold personal identity and financial/social verification data (`fiturtyoutfree.md` Phase 1.2) (assumed).
- W3 Dual conditional-free claim and checkout paths (billing catalog modal, tryout room/catalog modal, and chat attachment auto-binding) desynchronize `Order` verification state, overwrite `proofUrl` across paid (`totalAmount > 0`) and free (`totalAmount = 0`) orders, bypass admin approval, or inflate paid revenue/invoice KPIs with `Rp 0` claims. Where: S3, S4, S6, S7. Why: billing & KPI integrity requirement in `fiturtyoutfree.md` Phase 3–4.
- W4 A participant (P2–P4) manipulates CAT tryout scoring, submits answers to locked questions, bypasses server `deadlineAt` timer enforcement, or mutates another user's `TryoutAttempt`. Where: S3. Why: preserves exam simulation integrity and passing-grade results (assumed).
- W5 An unauthenticated caller or participant (P1–P4) escalates role to `ADMIN`, bypasses `isBanned` or `tokenVersion` session revocation, takes over an account via OAuth linking/password reset, or triggers an open redirect. Where: S1, S6. Why: protects administrative control plane and user accounts (assumed).
- W6 Arbitrary file write/read, MIME/magic-byte spoofing, stored XSS, SSRF, or path traversal through `/api/upload`, `/uploads/[folder]/[filename]`, storage deletion helpers, or user/admin content rendering. Where: S2, S3, S5, S6, S7. Why: uploaded files reside on the container's persistent VPS volume (assumed).

## Not wanted
<!-- No owner-closed vulnerability classes have been recorded yet. Add N1..Nn after owners review their first triage decisions. -->

## Validation
- V1 Every finding must identify the acting principal (P1–P5), the reachable entry point (Route Handler or `"use server"` action), the exact source path across trust boundaries, and the concrete unauthorized read, state mutation, entitlement escalation, or resource effect.
- V2 Any finding involving conditional-free tryouts or Pro entitlements must trace both access keys in `src/lib/auth-guard.ts` (`isPremium` vs `unlockedTryoutIds`) and `src/lib/subscription-access.ts` (`PRO_SUBSCRIPTION_WHERE`, `isProSubscriptionRecord`, `hasFullTryoutAccess`) through to the consuming page, action, or API route.
- V3 Static checks in this repository are `npx tsc --noEmit` and `npm run lint`; any dynamic reproduction in a sandboxed audit must use offline dummy principals and local storage fixtures without probing production or external Supabase endpoints.

## Surfaces
### S1 Authentication, Session, Middleware & Profile
- paths: `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/app/api/auth/**`, `src/app/actions/auth-actions.ts`, `src/app/actions/profile-actions.ts`, `src/app/login/**`, `src/app/register/**`, `src/app/forgot-password/**`, `src/app/reset-password/**`, `src/app/onboarding/**`, `src/app/dashboard/profile/**`, `src/components/auth-shell.tsx`, `src/components/*form*.tsx`, `src/components/profile-completion-modal.tsx`, `src/components/sign-out-button.tsx`, `src/lib/auth-guard.ts`, `src/lib/password.ts`, `src/lib/email.ts`, `src/lib/mailer.ts`, `src/lib/rate-limit.ts`, `src/types/**`
- reached by: P1, P2, P3, P4, P5
- input: credentials, OAuth callbacks, password-reset tokens, `callbackUrl` / `nextPath` parameters, profile onboarding fields, and session cookies.
- invariants:
  - I1 Failed password logins increment `failedLoginAttempts` and lock the account (`lockedUntil`) for 15 minutes after 5 failures, gated by IP and email rate limits. Enforced: `src/auth.ts` `authorize`, `src/app/actions/auth-actions.ts` `loginWithCredentialsAction`.
  - I2 JWT callbacks re-verify `isBanned`, `role`, and `tokenVersion` against PostgreSQL every 3 minutes (`REFRESH_MS`), and verified Google OAuth sign-in clears unverified pre-registered password hashes while incrementing `tokenVersion`. Enforced: `src/auth.ts` `callbacks.jwt`, `events.signIn`.
  - I3 Post-auth and onboarding redirect targets allow only single-slash relative paths (`/` without `//` or `/\`). Enforced: `src/app/actions/auth-actions.ts` `sanitizeCallbackPath`, `src/app/actions/profile-actions.ts` `saveProfileAction`.
- sinks: `prisma.user` credential/role updates, `VerificationToken` lookup, password reset email dispatch, HTTP redirects, and JWT session issuance.

### S2 Protected Modules & PDF Streaming
- paths: `src/app/dashboard/modules/**`, `src/app/api/modules/**`, `src/app/actions/module-actions.ts`, `src/components/modules/**`, `src/lib/pdf-chapter-parser.ts`
- reached by: P2, P3, P4, P5
- input: module `slug`, `chapterId`, HTTP `Range` headers, `?resolve=1` query parameter, and admin module/chapter form payloads.
- invariants:
  - I4 Server-rendered module pages strip `body`, `pdfUrl`, and `videoUrl` on chapters beyond `freeChapterLimit` unless `user.isPremium` is true (`unlockedTryoutIds` grants no module access). Enforced: `src/app/dashboard/modules/[slug]/page.tsx` `ModuleDetailPage`.
  - I5 Module PDF streaming authenticates the session, rejects banned accounts, checks `PRO_SUBSCRIPTION_WHERE` when `displayOrder > freeChapterLimit`, validates `isTrustedStorageUrl`, and caps byte-range reads to `MAX_RANGE_CHUNK_BYTES` (2 MB). Enforced: `src/app/api/modules/chapters/[chapterId]/pdf/route.ts` `GET`.
- sinks: local filesystem byte-range reads (`fs.open` / `createReadStream`), short-lived Supabase signed read URLs, and `prisma.module` / `prisma.moduleChapter` mutations.

### S3 CAT Tryouts, Conditional-Free Gate & Scoring
- paths: `src/app/dashboard/tryouts/**`, `src/app/actions/tryout-actions.ts`, `src/components/tryouts/**`
- reached by: P2, P3, P4, P5
- input: tryout `slug` / `tryoutId`, search query `q`, `attemptId`, submitted `answers` map (`questionId -> optionId`), conditional-free modal proof submissions, and admin question/tryout payloads.
- invariants:
  - I6 For tryouts linked to any conditional-free plan (`coversAll: false`, whether `isActive` is true or false), `TryoutDetailPage` sets `effectiveFreeLimit = 0` and strips all question prompts, images, and options on the server unless `hasFullTryoutAccess(user, tryout.id)` is true, while offering new claim submissions only when `plan.isActive` is true; `TryoutsListPage` always sends `questions: []` to non-admin clients. Enforced: `src/app/dashboard/tryouts/[slug]/page.tsx` `TryoutDetailPage`, `src/app/dashboard/tryouts/page.tsx` `TryoutsListPage`.
  - I7 `startTryoutAttemptAction` and `submitTryoutAttemptAction` block non-entitled callers on any conditional-free tryout (`coversAll: false`, active or deactivated) or zero-free-limit tryout (`freeQuestionLimit <= 0`), cap null `freeQuestionLimit` fallbacks to `5`, grade only `accessibleQuestions`, withhold `explanation` for non-admin callers when `tryout.showExplanation === false`, and reject submissions past `activeAttempt.deadlineAt` + 30s grace period. Enforced: `src/app/actions/tryout-actions.ts` `startTryoutAttemptAction`, `submitTryoutAttemptAction`.
- sinks: `prisma.tryoutAttempt` / `prisma.attemptAnswer` writes, server-returned `reviewItems` (correct labels, option scores, explanations), and `MathText` / question rendering.

### S4 Participant Billing, Checkout & Conditional-Free Claim
- paths: `src/app/dashboard/billing/**`, `src/app/actions/billing-user-actions.ts`, `src/components/billing/user/**`, `src/components/billing/billing-types.ts`, `src/components/billing/invoice-preview-modal.tsx`, `src/components/billing/order-proof-upload-modal.tsx`, `src/components/billing/participant-billing-placeholder.tsx`, `src/lib/subscription-access.ts`, `src/lib/billing-domain.ts`, `src/lib/billing-server-data.ts`, `src/lib/invoice-pdf.ts`, `src/lib/member-id-card-pdf.ts`, `src/lib/qr-matrix.ts`
- reached by: P2, P3, P4, P5
- input: `planId`, `paymentMethodId`, `proofUrl`, `userNote`, `idempotencyKey`, `orderId`, and `?claim=` query string.
- invariants:
  - I8 `requireAuthUser` computes `isPremium` strictly from `ADMIN` role or `isProSubscriptionRecord` (requiring `planCoversAll === true`), while populating `unlockedTryoutIds` exclusively from active `subscriptions` where `plan.coversAll === false` or `planCoversAll === false` (using snapshotted `Subscription.unlockedTryoutIds` if the promo `Plan` was deleted). Enforced: `src/lib/auth-guard.ts` `requireAuthUser`, `src/lib/subscription-access.ts` `isProSubscriptionRecord`.
  - I9 `claimFreeConditionalPlanAction` rejects `ADMIN` and `isPremium` users, requires an active `coversAll === false` plan, restricts `proofUrl` to existing files under `/uploads/proofs/` owned by the caller (`verifyParticipantOwnsProofUpload`), locks the user row (`FOR UPDATE`), prevents duplicate active/waiting claims per plan, and records an `Order` with `totalAmount = 0` and `status = "WAITING_VERIFICATION"`. Enforced: `src/app/actions/billing-user-actions.ts` `claimFreeConditionalPlanAction`.
  - I10 `checkoutParticipantOrderAction` requires an active `coversAll === true` plan with `price > 0`, completed profile fields, and a `FOR UPDATE` user lock, filtering unfinished-order checks to `totalAmount > 0` so conditional-free claims do not block Pro upgrades; `submitParticipantOrderProofAction` locks the specific target `Order` (`FOR UPDATE`), verifies caller ownership of both the order and the uploaded `proofUrl`, and explicitly binds proof uploads by `orderId`. Enforced: `src/app/actions/billing-user-actions.ts` `checkoutParticipantOrderAction`, `submitParticipantOrderProofAction`.
- sinks: `prisma.order`, `prisma.message`, `prisma.rateLimitBucket`, and orphan proof file deletion (`deleteFileFromStorage`).

### S5 File Upload, Local Storage & Asset Serving
- paths: `src/app/api/upload/**`, `src/app/uploads/**`, `src/lib/storage.ts`, `src/lib/client-upload.ts`
- reached by: P1, P2, P3, P4, P5
- input: multipart `file` and `folder`, JSON `presign-pdf` requests, and `GET /uploads/[folder]/[filename]` path parameters.
- invariants:
  - I11 `POST /api/upload` requires an authenticated non-banned user, restricts `modules` and `banners` uploads to `ADMIN`, enforces rate limits and size caps (4 MB image, 25 MB PDF), validates binary magic bytes, stamps `proofs` filenames with an HMAC owner tag (`p_<hmac>_`), and stores `proofs` only on private local disk or the private `tryout-proofs-private` bucket. Enforced: `src/app/api/upload/route.ts` `POST`, `src/lib/storage.ts` `uploadFileToStorage`, `computeProofOwnerTag`.
  - I12 `GET /uploads/[folder]/[filename]` allowlists `banners`, `modules`, and `proofs`, rejects traversal and non-image extensions (`403` on `.pdf`), sets `X-Content-Type-Options: nosniff`, and for `folder === "proofs"` serves `Cache-Control: private, no-store, max-age=0` only to an active non-banned `ADMIN` or the verified participant owner (`isProofUrlStampedForUser` or own `Order`/`Conversation`). Enforced: `src/app/uploads/[folder]/[filename]/route.ts` `GET`, `src/lib/storage.ts` `isProofUrlStampedForUser`.
- sinks: filesystem writes/reads/unlinks under `STORAGE_LOCAL_DIR` and `public/uploads`, and Supabase Storage REST calls.

### S6 Admin Control Plane: Billing Verification, Plans, Users & CMS
- paths: `src/app/admin/**`, `src/app/actions/billing-admin-actions.ts`, `src/app/actions/user-admin-actions.ts`, `src/app/actions/banner-actions.ts`, `src/app/actions/landing-actions.ts`, `src/app/dashboard/users/**`, `src/app/dashboard/landing/**`, `src/components/billing/admin-billing-shell.tsx`, `src/components/billing/sub-*.tsx`, `src/components/users/**`, `src/components/dashboard/admin/**`, `src/lib/admin-dashboard-data.ts`
- reached by: P5
- input: plan CRUD (`coversAll`, `tryoutIds`, `requirementsText`), `orderId` approve/reject, direct plan grant inputs, user role/ban mutations, and banner/landing JSON configs.
- invariants:
  - I13 All administrative mutations verify `role === "ADMIN"` on the server via `requireAdminUser()` before acting. Enforced: `src/lib/auth-guard.ts` `requireAdminUser`, `src/app/actions/billing-admin-actions.ts` `savePlanAction`.
  - I14 `approveOrderAction` and `grantPlanDirectlyByAdminAction` stamp `planCoversAll` and `unlockedTryoutIds` on `Subscription` creation, lock `orders` and `users` rows (`FOR UPDATE`), stack dates only on paid Pro renewals (`!isFreeConditionalOrder`), and filter revenue/paid-invoice KPIs to `totalAmount > 0`; deleting a `Plan` preserves already-approved `ACTIVE` subscriptions until `endsAt` (with `planCoversAll = false` and `freeQuestionLimit = 0` locked on tryouts of deleted free promos), whereas deleting a `Tryout` terminates access to that tryout for all tiers and revokes any resulting empty free plan. Enforced: `src/app/actions/billing-admin-actions.ts` `approveOrderAction`, `deletePlanAction`, `src/app/actions/tryout-actions.ts` `deleteTryoutAction`.
  - I15 User ban and force-logout actions increment `tokenVersion` to revoke active sessions. Enforced: `src/app/actions/user-admin-actions.ts` `toggleBanUserAction`, `forceLogoutUserDevicesAction`.
- sinks: `prisma.plan`, `prisma.planItem`, `prisma.subscription`, `prisma.order`, `prisma.user`, `prisma.landingConfig`, and storage file deletions.

### S7 Support Chat & Payment/Requirement Proof Inbox
- paths: `src/app/dashboard/chat/**`, `src/app/api/chat/**`, `src/app/actions/chat-actions.ts`, `src/components/chat/**`, `src/lib/chat-server-data.ts`
- reached by: P2, P3, P4, P5
- input: `targetUserId` / `userId`, message `body`, `attachmentUrl`, and inbox deletion requests.
- invariants:
  - I16 Chat send and sync routes bind `PARTICIPANT` callers to their own `user.id`, rate-limit sends, verify participant ownership on `/uploads/proofs/` attachments (`isProofUrlStampedForUser`), and create pure `TEXT` or `IMAGE` messages (`orderId = null`) without mutating order proof state. Enforced: `src/app/actions/chat-actions.ts` `sendChatMessageAction`, `src/app/api/chat/sync/route.ts` `GET`.
  - I17 `deleteAdminChatInboxAction` requires `ADMIN` and protects `proofUrl` files still referenced by pending/waiting orders, paid Pro orders (`totalAmount > 0`), or unexpired conditional-free subscriptions. Enforced: `src/app/actions/chat-actions.ts` `deleteAdminChatInboxAction`.
- sinks: `prisma.conversation`, `prisma.message`, automatic `prisma.order` proof updates, and `deleteFilesFromStorage`.

### S8 Public Landing, Dashboard Shell & Runtime Configuration
- paths: `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/loading.tsx`, `src/app/kebijakan-privasi/**`, `src/app/ketentuan-layanan/**`, `src/app/dashboard/page.tsx`, `src/app/dashboard/layout.tsx`, `src/app/dashboard/loading.tsx`, `src/components/landing/**`, `src/components/dashboard/**`, `src/components/dashboard-shell.tsx`, `src/components/brand-loading-overlay.tsx`, `src/components/confirm-action-modal.tsx`, `src/components/lottie-player.tsx`, `src/lib/landing-defaults.ts`, `src/lib/prisma.ts`, `prisma/schema.prisma`, `prisma.config.ts`, `next.config.ts`, `Dockerfile`, `package.json`
- reached by: P1, P2, P3, P4, P5
- input: public HTTP requests to `/`, authenticated dashboard overview requests, and deployment environment variables.
- invariants:
  - I18 Public landing and participant dashboard queries filter content to `isPublished: true` / `isActive: true` and serialize only summary metadata without locked question bodies or private PDF storage URLs. Enforced: `src/app/page.tsx` `LandingHomePage`, `src/app/dashboard/page.tsx` `DashboardOverviewPage`.
- sinks: server-rendered HTML/RSC payloads, Prisma database pool initialization, and container startup command (`prisma db push`).

## Global invariants
- G1 Protected pages and Server Actions resolve current `role`, `isBanned`, `isPremium`, and `unlockedTryoutIds` from PostgreSQL via `requireAuthUser()` / `requireAdminUser()` instead of trusting client parameters. Enforced: `src/lib/auth-guard.ts` `requireAuthUser`.
- G2 Local upload resolution and storage file deletion reject relative traversal (`..`, `\`) and confine local filesystem paths inside `STORAGE_LOCAL_DIR` or `public/uploads`. Enforced: `src/lib/storage.ts` `isTrustedStorageUrl`, `resolveExistingLocalUploadPath`.
