import path from "node:path";
import fs from "node:fs";
import ts from "typescript";
// Test-only copies of the real page JSX; all reads use dummy fixtures and never a database.
const dir = "src/app/responsive-check";
fs.mkdirSync(dir + "/[screen]", { recursive: true });
const user = {
  id: 1,
  name: "Nama Pengguna Pengujian Dengan Nama Panjang",
  email: "dummy@example.test",
  roleId: 1,
  roleName: "Administrator HR",
  scopeAll: true,
  sessionVersion: 0,
  brandIds: [],
  permissions: [],
};
const employee = {
  id: 1,
  employee_id: 1,
  employee_code: "JOJO-TEST-0001",
  full_name: "NamaKaryawanPanjangTanpaSpasi".repeat(3),
  company_name: "CV Perusahaan Dengan Nama Panjang",
  brand_name: "JOJO",
  position_name: "Supervisor operasional",
  division_name: "Operasional",
  location_name: "LokasiKaryawan".repeat(5),
  is_active: 1,
};
const contract = {
  ...employee,
  contract_type_id: 1,
  contract_type_name: "PKWT 2 bulan",
  start_date: "2026-11-01",
  end_date: "2026-12-31",
  base_salary: "4000000",
  status: "RUNNING",
  letter_id: null,
  days_remaining: 7,
};
fs.writeFileSync(
  dir + "/data.ts",
  `import { PERMISSIONS } from '@/core/rbac/permissions'; export const user = {...${JSON.stringify(user)},permissions:Object.values(PERMISSIONS)}; export const employees=${JSON.stringify([employee])};export const contracts=${JSON.stringify([contract])};export const types=[{id:1,name:'PKWT',default_months:2,is_permanent:0,is_active:1}];`,
);
fs.writeFileSync(
  dir + "/actions.ts",
  '"use server"; export async function pendingAction() { await new Promise(resolve => setTimeout(resolve, 800)); }',
);
fs.writeFileSync(
  dir + "/ready.tsx",
  '\"use client\"; import {useEffect} from "react";export default function Ready(){useEffect(()=>{document.documentElement.dataset.fixtureReady="true";return ()=>{delete document.documentElement.dataset.fixtureReady;};},[]);return null;}',
);
const calls = {
  listEmployees: "Promise.resolve({employees:fixtureEmployees.map(e=>({...e,service_months:12,is_profile_complete:1,division_name:'Operasional',join_date:'2026-01-01'})),total:50,active:49,inactive:1})",
  countIncompleteEmployees: "Promise.resolve(3)",
  listPositionOptions: "Promise.resolve([{id:1,name:'Staff Outlet',parentId:1}])",
  listBrands: "Promise.resolve([{id:1,code:'JOJO',name:'JOJO',description:'Brand dummy',is_active:1}])",
  listCompanies: "Promise.resolve([{id:1,brand_id:1,brand_name:'JOJO',name:'CV Dummy',is_active:1,address:null,phone:null,email:null,npwp:null,nib:null}])",
  listDivisions: "Promise.resolve([{id:1,name:'Operasional',is_active:1}])",
  listPositions: "Promise.resolve([{id:1,name:'Staff Outlet',division_id:1,division_name:'Operasional',is_active:1}])",
  listRoleOptions: "Promise.resolve([{id:1,name:'HR Administrator'}])",
  listUsers: "Promise.resolve({users:[{id:1,name:fixtureUser.name,email:'dummy@example.test',role_id:1,role_name:'HR Administrator',is_active:1,scope_all:1,last_login_at:null}],total:1,brandNames:new Map([[1,['JOJO']]]),brandIds:new Map([[1,[1]]])})",
  listRolesWithCounts: "Promise.resolve([{id:1,name:'HR Administrator',description:'Peran dummy',isSystem:false,userCount:1,permissionCount:1}])",
  listPermissionCatalog: "Promise.resolve([{id:1,code:'employee.view',module:'employees',description:'Melihat karyawan'}])",
  listRolePermissionMap: "Promise.resolve(new Map([[1,[1]]]))",
  listFeatureFlags: "Promise.resolve([{feature_key:'employees',label:'Modul Karyawan',is_enabled:1},{feature_key:'reports',label:'Laporan HR',is_enabled:0}])",
  getDataQuality: "Promise.resolve({duplicateRows:[{id:1,employee_code:'DUP-1',full_name:'NamaKaryawanPanjang'.repeat(6),birth_date:'1990-01-01',group_key:'DUMMY',is_active:1,brand_name:'JOJO',company_name:'CV Dummy',location_name:'Outlet Dummy'},{id:2,employee_code:'DUP-2',full_name:'NamaKaryawanPanjang'.repeat(6),birth_date:'1990-01-01',group_key:'DUMMY',is_active:0,brand_name:'JOJO',company_name:'CV Dummy',location_name:'Outlet Dummy'}],inactiveAssignments:[{id:3,employee_code:'CLOSED-1',full_name:'Nama Karyawan',brand_name:'JLY',company_name:'CV Dummy',location_name:'Outlet Nonaktif'}],initialCorrectionCount:3,initialHistoryConflicts:0})",
  requirePermission: "Promise.resolve(fixtureUser)",
  requireFeatureEnabled: "Promise.resolve()",
  isFeatureEnabled: "Promise.resolve(true)",
  listSalaryChanges:
    "Promise.resolve({rows:[{...fixtureEmployees[0],id:9,employee_id:1,amount:'1900000',effective_date:'2026-11-01',status:'PENDING',requester:'Admin HR',decider:null}],total:60,page:3})",
  financeEmployee:
    "Promise.resolve({employee:{...fixtureEmployees[0],ready:0,join_date:'2020-01-01'},changes:[{id:9,amount:'2100000',effective_date:'2027-01-01',reason:'Penyesuaian gaji tahunan yang menunggu pemeriksaan.',status:'PENDING',requested_by:2,requested_at:'2026-11-27',requester:'Admin HR'}],placements:[{effective_date:'2026-11-27',company_name:'CV Dummy',brand_name:'JOJO',position_name:'Staff',location_name:'Outlet Dummy',reason:'Penempatan awal'}],current:{amount:'1900000',effective_date:'2026-11-01'},future:[{id:10,amount:'2200000',effective_date:'2027-02-01'}]})",
  financeDirectory:
    "Promise.resolve({rows:[{...fixtureEmployees[0],amount:'1900000',future_amount:'2100000',future_date:'2027-01-01',employment_type:'Tetap',pending:1,changed:1,ready:0,verified:0}],total:60,page:3,period:{month:'2026-11',start:'2026-11-01',end:'2026-11-30'},summary:{total:60,incomplete:5,unverified:10,pending:3,changed:2}})",
  countContracts: "Promise.resolve(60)",
  listFinanceEmployees:
    "Promise.resolve({rows:fixtureEmployees,total:60,page:3})",
  listContracts: "Promise.resolve(fixtureContracts)",
  listContractTypes: "Promise.resolve(fixtureTypes)",
  listExitReasons: "Promise.resolve([{id:1,name:'Habis kontrak'}])",
  getContractEmployeeContext: "Promise.resolve(fixtureEmployees[0])",
  listLetterEmployees: "Promise.resolve(fixtureEmployees)",
  employeeReportSummary: "Promise.resolve({total:150,active:140,inactive:10})",
  listEmployeeReport: "Promise.resolve(fixtureEmployees)",
  listBrandOptions: "Promise.resolve([{id:1,name:'JOJO'}])",
  listCompanyOptions:
    "Promise.resolve([{id:1,name:'CV Dummy',parentId:1},{id:2,name:'CV Brand Lain',parentId:2}])",
  listDivisionOptions: "Promise.resolve([{id:1,name:'Operasional'}])",
  listLocations: "Promise.resolve([{id:1,name:'Lokasi dummy',brand_id:1,brand_name:'JOJO',company_id:1,company_name:'CV Dummy',is_active:1,city:null,address:null}])",
  listAuditEntityTypes: "Promise.resolve(['employee'])",
  listAuditLogs:
    "Promise.resolve({total:60,rows:[{id:1,user_name:fixtureUser.name,action:'employee.update',entity_type:'employee',entity_id:1,created_at:'2026-11-27T01:00:00Z',details:'DetailTanpaSpasi'.repeat(60)}]})",
  listLetters:
    "Promise.resolve([{id:1,letter_number:'JOJO/CV1/CONTRACT/2026/0001',type:'CONTRACT',full_name:fixtureEmployees[0].full_name,issued_date:'2026-11-27',metadata:null}])",
  getLetterContractDefaults: "Promise.resolve(null)",
};
for (const screen of [
  "dashboard",
  "finance",
  "finance/requests",
  "finance/history",
  "finance/employees/[id]",
  "contracts",
  "employees",
  "employees/new",
  "employees/import",
  "master-data",
  "settings/users",
  "settings/roles",
  "settings/feature-flags",
  "reports",
  "reports/data-quality",
  "letters",
  "settings/audit-logs",
]) {
  const p = "src/app/(hr)/" + screen + "/page.tsx";
  let s = fs
    .readFileSync(p, "utf8")
    .replace(
      'import FinanceOverview from "./finance-overview";',
      "const FinanceOverview = () => null;",
    );
  let source = ts.createSourceFile(
      p,
      s,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    ),
    edits = [];
  function walk(n) {
    if (
      ts.isJsxExpression(n) &&
      n.expression &&
      [
        "requestSalaryAction",
        "decideSalaryAction",
        "verifyEmployeeAction",
        "createContractAction",
        "decideContractAction",
        "createLetterAction",
      ].includes(n.expression.getText(source)) ||
      (ts.isJsxExpression(n) && n.expression && ts.isJsxAttribute(n.parent) && /action$/i.test(n.parent.name.getText(source)) && /Action$/.test(n.expression.getText(source)))
    ) {
      edits.push([
        n.expression.getStart(source),
        n.expression.end,
        "pendingAction",
      ]);
      return;
    }
    if (
      ts.isCallExpression(n) &&
      n.expression.getText(source) === "queryRows"
    ) {
      const type = n.typeArguments?.[0]?.getText(source);
      edits.push([
        n.getStart(source),
        n.end,
        type === "Summary"
          ? "Promise.resolve([{total:60,active:58,inactive:2}])"
          : "Promise.resolve([])",
      ]);
      return;
    }
    if (ts.isCallExpression(n) && calls[n.expression.getText(source)]) {
      edits.push([
        n.getStart(source),
        n.end,
        calls[n.expression.getText(source)],
      ]);
      return;
    }
    ts.forEachChild(n, walk);
  }
  walk(source);
  for (const [a, b, t] of edits.sort((a, b) => b[0] - a[0]))
    s = s.slice(0, a) + t + s.slice(b);
  s = s
    .replace(
      'from "./report-pagination"',
      'from "@/app/(hr)/reports/report-pagination"',
    )
    .replace(
      'from "./letter-composer"',
      'from "@/app/(hr)/letters/letter-composer"',
    );
  s = s.replace(
    'from "../salary-list"',
    'from "@/app/(hr)/finance/salary-list"',
  );
  s = s.replace(
    'from "./organization-filters"',
    'from "@/app/(hr)/finance/organization-filters"',
  );
  s = s.replace('action="/finance"','action="/responsive-check/finance"').replace('action="/reports"','action="/responsive-check/reports"');
  s = s.replace(
    'from "./finance-directory"',
    'from "@/app/(hr)/dashboard/finance-directory"',
  );
  s = s.replace(/from (["'])(\.\.?\/[^"']+)\1/g,(_all,quote,relative)=>`from ${quote}@/${path.posix.normalize(path.posix.join(path.posix.dirname(p),relative)).slice(4)}${quote}`);
  s =
    'import {pendingAction} from "./actions";\nimport {user as fixtureUser,employees as fixtureEmployees,contracts as fixtureContracts,types as fixtureTypes} from "./data";\n' +
    s;
  fs.writeFileSync(dir + "/" + screen.replaceAll("/", "-") + ".tsx", s);
}
fs.writeFileSync(dir+"/outlets.tsx", `import EmployeeForm from '@/app/(hr)/employees/employee-form';import {pendingAction} from './actions';
export default function Outlets(){return <EmployeeForm action={pendingAction} brands={[{id:1,name:'Jojo'},{id:2,name:'JLY'}]} companies={[{id:1,name:'CV Natura',parentId:1},{id:2,name:'CV Multi',parentId:1},{id:3,name:'CV JLY',parentId:2}]} divisions={[]} positions={[]} locations={[{id:1,name:'JOJO AYANI',brand_id:1,company_id:2},{id:2,name:'JOJO MERDEKA',brand_id:1,company_id:1},{id:3,name:'JLY MERDEKA',brand_id:2,company_id:3},{id:4,name:'OUTLET BELUM DIATUR',brand_id:1,company_id:null}]} canViewSensitive={false}/>}`);
fs.writeFileSync(dir+"/master-outlet.tsx", `import OutletForm from '@/app/(hr)/master-data/outlet-form';import {pendingAction} from './actions';
export default function MasterOutlet(){return <OutletForm action={pendingAction} brands={[{id:1,name:'Jojo'},{id:2,name:'JLY'}]} companies={[{id:1,name:'CV Natura',brand_id:1,is_active:1},{id:2,name:'CV Multi',brand_id:1,is_active:1},{id:3,name:'CV JLY',brand_id:2,is_active:1}]}/>}`);
fs.writeFileSync(
  dir + "/[screen]/page.tsx",
  `import { connection } from 'next/server'; import { AppShell } from '@/components/layout/app-shell'; import WorkspaceTemplate from '@/app/(hr)/template'; import {user} from '../data'; import Ready from '../ready';import Employees from '../employees';import EmployeeNew from '../employees-new';import EmployeeImport from '../employees-import';import MasterData from '../master-data';import SettingsUsers from '../settings-users';import SettingsRoles from '../settings-roles';import Modules from '../settings-feature-flags';import DataQuality from '../reports-data-quality';import MasterOutlet from '../master-outlet';import Outlets from '../outlets';import Dashboard from '../dashboard';import Finance from '../finance';import Requests from '../finance-requests';import History from '../finance-history';import FinanceDetail from '../finance-employees-[id]';import Contracts from '../contracts';import Reports from '../reports';import Letters from '../letters';import Audit from '../settings-audit-logs';import {NAV_SECTIONS} from '@/core/module-registry';
export const instant=false;
export default async function Page({params}:{params:Promise<{screen:string}>}){await connection();const {screen}=await params;const Page=({employees:Employees,'employee-new':EmployeeNew,'employee-import':EmployeeImport,'master-data':MasterData,'settings-users':SettingsUsers,'settings-roles':SettingsRoles,modules:Modules,'single-nav':Reports,'data-quality':DataQuality,'master-outlet':MasterOutlet,outlets:Outlets,dashboard:Dashboard,finance:Finance,'finance-requests':Requests,'finance-history':History,'finance-detail':FinanceDetail,contracts:Contracts,reports:Reports,letters:Letters,audit:Audit} as const)[screen as 'contracts']??Contracts;return <AppShell user={user} sections={(screen==='single-nav'?NAV_SECTIONS.filter(s=>s.label==='Laporan').map(s=>({...s,items:s.items.filter(i=>i.href==='/reports')})):NAV_SECTIONS).map(s=>({...s,items:s.items.map(i=>({...i,href:({'/dashboard':'/responsive-check/dashboard','/contracts':'/responsive-check/contracts','/finance':'/responsive-check/finance','/finance/requests':'/responsive-check/finance-requests','/finance/history':'/responsive-check/finance-history','/reports':'/responsive-check/reports','/reports/data-quality':'/responsive-check/data-quality','/employees':'/responsive-check/employees','/master-data':'/responsive-check/master-data','/settings/users':'/responsive-check/settings-users','/settings/roles':'/responsive-check/settings-roles','/settings/feature-flags':'/responsive-check/modules','/letters':'/responsive-check/letters','/settings/audit-logs':'/responsive-check/audit'} as Record<string,string>)[i.href]??('/responsive-check/contracts?nav='+encodeURIComponent(i.label))}))}))}><WorkspaceTemplate key={screen}><Ready/><Page params={Promise.resolve({id:'1'})} searchParams={Promise.resolve({page:'3'})}/></WorkspaceTemplate></AppShell>}`,
);
