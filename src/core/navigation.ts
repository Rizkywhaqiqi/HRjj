import type { NavSection } from "./module-registry";
/** Matches paths and the query keys required by a menu item. */
export function matchesNavigation(href:string,pathname:string,search:string):boolean {
 const [path,query]=href.split('?');
 if(pathname!==path&&!pathname.startsWith(path+'/'))return false;
 const current=new URLSearchParams(search);
 return [...new URLSearchParams(query??'')].every(([key,value])=>current.get(key)===value);
}

export function activeNavigationItem<T extends {href:string}>(items:readonly T[],pathname:string,search:string):T|undefined {
 return items.filter(item=>matchesNavigation(item.href,pathname,search)).sort((a,b)=>b.href.length-a.href.length)[0];
}
export function navigationAccess(permissions:readonly string[],item:{permission:string;requiredPermissions?:readonly string[]}) {
 return permissions.includes(item.permission)&&(item.requiredPermissions??[]).every(p=>permissions.includes(p));
}
export function pageContext(sections:readonly NavSection[],pathname:string,search:string) {
 const item=activeNavigationItem(sections.flatMap(s=>s.items),pathname,search);
 const section=sections.find(s=>s.items.some(i=>i.href===item?.href));
 const child=pathname==='/employees/new'?'Tambah karyawan':pathname==='/employees/import'?'Import karyawan':
  /^\/employees\/\d+$/.test(pathname)?'Detail karyawan':/^\/finance\/employees\/\d+$/.test(pathname)?'Detail gaji karyawan':
  /^\/letters\/\d+\/preview$/.test(pathname)?'Pratinjau surat':undefined;
 return {section:section?.label??(pathname==='/ganti-password'?'Akun':'Ruang kerja'),item,child};
}
