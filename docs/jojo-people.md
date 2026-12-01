# JOJO People — HR administration

HRjj owns employee master data and ESS migrations. Employee login, password validation, sessions, PWA assets and self-service routes live in the separate jojopeople repository. HRjj only issues one-time activation tokens and manages employee requests, leave entitlements, announcements and verified payslip publication/revocation.

The admin module is disabled by default. Follow [the rollout checklist](jojo-people-rollout.md) before enabling. HR decisions on profile and letter requests do not automatically modify employee data or issue letters. Leave uses existing leave tables with explicit entitlements and charges; no inferred balances. Split cross-year requests. Reconcile legacy uncharged approvals. Manual payslip publication is not automatic HRenter integration. Brand scope and permission checks remain mandatory. Full authenticated E2E tests remain pending.
