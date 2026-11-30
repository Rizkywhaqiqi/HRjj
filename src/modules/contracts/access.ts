import { PERMISSIONS } from "@/core/rbac/permissions";

/** Contract letters contain salary; use the same access rule as letter queries. */
export function canViewContractSalary(permissions: readonly string[]): boolean {
  return (
    permissions.includes(PERMISSIONS.employeeViewSensitive) ||
    permissions.includes(PERMISSIONS.financeView)
  );
}
