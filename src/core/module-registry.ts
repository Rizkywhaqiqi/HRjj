import { navigationAccess } from "./navigation";
import { PERMISSIONS, type PermissionCode } from "./rbac/permissions";
import { isFeatureEnabled } from "./rbac/guard";

export type NavIconName =
  | "dashboard"
  | "briefcase"
  | "building"
  | "users"
  | "shield"
  | "toggle"
  | "history"
  | "file"
  | "wallet"
  | "map"
  | "chart"
  | "check";

export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly icon: NavIconName;
  readonly permission: PermissionCode;
  readonly featureKey?: string;
  readonly requiredPermissions?: readonly PermissionCode[];
}

export interface NavSection {
  readonly label: string;
  readonly standalone?: boolean;
  readonly items: readonly NavItem[];
}

/**
 * Single source for navigation, permissions, and feature gating. Only modules
 * that are actually implemented are listed here.
 */
export const NAV_SECTIONS: readonly NavSection[] = [
  {
    label: "Dashboard",
    standalone: true,
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: "dashboard",
        permission: PERMISSIONS.dashboardView,
      },
    ],
  },
  {
    label: "Administrasi HR",
    items: [
      {
        label: "Data Karyawan",
        href: "/employees",
        icon: "users",
        permission: PERMISSIONS.employeeView,
        featureKey: "employees",
      },
      {
        label: "Kontrak & Pengingat",
        href: "/contracts",
        icon: "file",
        permission: PERMISSIONS.contractView,
        featureKey: "contracts",
      },
      {
        label: "Surat & Riwayat",
        href: "/letters",
        icon: "file",
        permission: PERMISSIONS.letterView,
        featureKey: "letters",
      },
    ],
  },
  {
    label: "JOJO People",
    items: process.env.PEOPLE_ENABLED === "true" ? [
      { label: "Aktivasi akun", href: "/people-admin/accounts", icon: "users", permission: PERMISSIONS.peopleManage },
      { label: "Approval Center", href: "/people-admin", icon: "check", permission: PERMISSIONS.peopleDecide },
      { label: "Pengajuan cuti", href: "/people-admin/leave", icon: "check", permission: PERMISSIONS.peopleDecide },
      { label: "Hak cuti", href: "/people-admin/entitlements", icon: "file", permission: PERMISSIONS.peopleManage },
      { label: "Pengumuman", href: "/people-admin/announcements", icon: "file", permission: PERMISSIONS.peopleManage },
      { label: "Publikasi slip gaji", href: "/people-admin/payslips", icon: "wallet", permission: PERMISSIONS.financeApprove, requiredPermissions: [PERMISSIONS.financeView] },
    ] : [
      { label: "Status persiapan", href: "/people-admin/status", icon: "users", permission: PERMISSIONS.featureFlagManage },
    ],
  },
  {
    label: "Keuangan",
    items: [
      {
        label: "Data Gaji Karyawan",
        href: "/finance",
        icon: "wallet",
        permission: PERMISSIONS.financeView,
        featureKey: "employees",
      },
      {
        label: "Pengajuan Perubahan Gaji",
        href: "/finance/requests",
        icon: "wallet",
        permission: PERMISSIONS.financeView,
        featureKey: "employees",
      },
      {
        label: "Riwayat Perubahan Gaji",
        href: "/finance/history",
        icon: "history",
        permission: PERMISSIONS.financeView,
        featureKey: "employees",
      },
    ],
  },
  {
    label: "Laporan",
    items: [
      {
        label: "Laporan Karyawan",
        href: "/reports",
        icon: "chart",
        permission: PERMISSIONS.reportView,
        featureKey: "reports",
      },
      {
        label: "Pemeriksaan Data",
        href: "/reports/data-quality",
        icon: "check",
        permission: PERMISSIONS.reportView,
        requiredPermissions: [PERMISSIONS.employeeView,PERMISSIONS.employeeViewPrivateFields],
        featureKey: "reports",
      },
    ],
  },
  {
    label: "Master Data",
    items: [
      {
        label: "Semua Master Data",
        href: "/master-data",
        icon: "building",
        permission: PERMISSIONS.masterDataView,
      },
      {
        label: "Brand & CV",
        href: "/master-data?section=organisation",
        icon: "building",
        permission: PERMISSIONS.masterDataView,
      },
      {
        label: "Jabatan & Divisi",
        href: "/master-data?section=positions",
        icon: "briefcase",
        permission: PERMISSIONS.masterDataView,
      },
      {
        label: "Outlet & CV",
        href: "/master-data?section=locations",
        icon: "map",
        permission: PERMISSIONS.masterDataView,
      },
      {
        label: "Kontrak & Alasan Keluar",
        href: "/master-data?section=references",
        icon: "history",
        permission: PERMISSIONS.masterDataView,
      },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      {
        label: "Pengguna Internal",
        href: "/settings/users",
        icon: "users",
        permission: PERMISSIONS.userView,
      },
      {
        label: "Peran & Izin",
        href: "/settings/roles",
        icon: "shield",
        permission: PERMISSIONS.roleView,
      },
      {
        label: "Modul Aplikasi",
        href: "/settings/feature-flags",
        icon: "toggle",
        permission: PERMISSIONS.featureFlagManage,
      },
      {
        label: "Riwayat Aktivitas",
        href: "/settings/audit-logs",
        icon: "history",
        permission: PERMISSIONS.auditView,
      },
    ],
  },
];

export interface FeatureFlagDefinition {
  key: string;
  label: string;
  description: string;
}

export const FEATURE_FLAGS: readonly FeatureFlagDefinition[] = [
  {
    key: "employees",
    label: "Modul Karyawan",
    description: "Menu dan data karyawan internal.",
  },
  {
    key: "contracts",
    label: "Modul Kontrak",
    description: "Kontrak kerja, perpanjangan, dan pengingat.",
  },
  {
    key: "letters",
    label: "Modul Surat",
    description:
      "Generator surat SP, SKK, kontrak, NDA, dan surat masih bekerja.",
  },
  {
    key: "reports",
    label: "Laporan HR",
    description: "Rekap dan ekspor laporan HR.",
  },
];

/** Filters navigation with the permissions loaded into the session. */
export async function visibleNavSections(
  permissions: readonly string[],
): Promise<NavSection[]> {
  const sections = await Promise.all(
    NAV_SECTIONS.map(async (section) => {
      const items = await Promise.all(
        section.items.map(async (item) => {
          if (!navigationAccess(permissions,item)) return null;
          if (item.featureKey && !(await isFeatureEnabled(item.featureKey)))
            return null;
          return item;
        }),
      );
      return {
        label: section.label,
        standalone: section.standalone,
        items: items.filter((item): item is NavItem => item !== null),
      };
    }),
  );
  return sections.filter((section) => section.items.length > 0);
}
