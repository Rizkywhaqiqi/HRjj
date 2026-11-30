import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesNavigation} from '../src/core/navigation';
test('navigation matches child pages without matching similarly named routes',()=>{
 assert.equal(matchesNavigation('/finance','/finance/employees/1',''),true);
 assert.equal(matchesNavigation('/employees','/employees/new',''),true);
 assert.equal(matchesNavigation('/employees','/employees-other',''),false);
});
test('master menu selection requires its query section and tolerates flash messages',()=>{
 assert.equal(matchesNavigation('/master-data?section=organisation','/master-data','section=organisation&ok=Saved'),true);
 assert.equal(matchesNavigation('/master-data?section=positions','/master-data','section=organisation'),false);
 assert.equal(matchesNavigation('/master-data?section=positions','/master-data',''),false);
 assert.equal(matchesNavigation('/master-data','/master-data','section=positions'),true);
});


import {activeNavigationItem,navigationAccess,pageContext} from '../src/core/navigation';
import type {NavSection} from '../src/core/module-registry';
test('only the most specific destination is selected and private review requires every permission',()=>{
 const items=[{href:'/reports'},{href:'/reports/data-quality'}];
 assert.equal(activeNavigationItem(items,'/reports/data-quality','')?.href,'/reports/data-quality');
 const item={permission:'report.view',requiredPermissions:['employee.view','employee.view_private_fields']};
 assert.equal(navigationAccess(['report.view'],item),false);
 assert.equal(navigationAccess(['report.view','employee.view','employee.view_private_fields'],item),true);
});
test('page context names child actions without turning groups into destination links',()=>{
 const sections:NavSection[]=[{label:'Administrasi HR',items:[{href:'/employees',label:'Data Karyawan',icon:'users',permission:'employee.view'}]}];
 const context=pageContext(sections,'/employees/import','');
 assert.equal(context.section,'Administrasi HR');assert.equal(context.item?.href,'/employees');assert.equal(context.child,'Import karyawan');
 assert.equal(pageContext(sections,'/employees/99','').child,'Detail karyawan');
});
