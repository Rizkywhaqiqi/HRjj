# JOJO internal UI

Reference: JOJO People member interface, main commit d6021da. HRjj uses the same red primary (#b91c1c), slate background (#f8fafc), ink (#0f172a), white cards, thin borders, 12px controls, 16px cards and 24px dashboard banner. Existing responsive admin sidebar and data tables are retained. Red indicates primary actions and active navigation; semantic success, warning and danger colors remain distinct. No change to RBAC, actions, SQL, forms or print layout. Use shared UI primitives and brand tokens for new screens. This is the HRjj shared visual foundation, not a full page-by-page visual audit.

## High-contrast form standard

Use a 1px slate-700 (#334155) control border and slate-800 (#1e293b) panel border, 8px input corners and 12px panel corners. White fill, dark labels and visible red focus. Preserve semantic error and disabled states. Screen styles only for native forms; do not alter print templates.
