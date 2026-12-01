# HRIS hardening rollout (review required)
Do not merge or deploy until approved. Existing production data must not be mutated.
- Preview is fail-closed for DB/R2 unless HR_PREVIEW_ISOLATED=true. Provision a separate database/user and R2 bucket with synthetic data and separate auth/encryption keys before setting this flag. Verify credentials independently; the flag is an operator attestation, not proof of isolation.
- Set hosted DB_SSL_MODE=verify-ca with Aiven CA before deployment. Test TLS using staging credentials. Never rotate the existing field encryption key blindly.
- Verify R2 r2.dev and custom public domains disabled; inspect bucket-scoped token permissions. Back up database and R2 independently and perform isolated restore test.
- Switch repository visibility to private only with owner approval; inspect secret scan results and rotate confirmed exposed credentials. Avoid posting secrets in PR.
- Use Node 24 in Vercel settings; build no longer runs migrations. Before release verify schema_migrations and run the existing guarded finance migration explicitly in an approved production job (VERCEL_ENV=production, VERCEL_GIT_COMMIT_REF=main). Do not seed production.
- Historical letters now use issuing company brand scope; scoped users cannot access legacy letters without an issuing company. Confirm business policy before release.
- Audit DB using aggregate read-only queries: compare employee brand with company brand; validate outlet-company mapping; identify missing initial placement, conflicting latest placement, duplicate non-null NIK hash and overlapping contracts. Never auto-delete or merge employees.
- Approval workflow is NOT implemented in this patch: contract creation/renewal currently mutates contract state atomically with letter creation; design deferred contract activation, separate approver permission, state transitions, and issuance gating together before changing it.
- Remaining: dashboard/report profiling, full visual regression and cross-role integration tests. Existing CI uses disposable MySQL and dummy data.
