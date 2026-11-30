import type {Connection,RowDataPacket} from "mysql2/promise";
import {queryRows,type SqlParams} from "@/core/db";
import {directBrandScope} from "@/core/rbac/scope";
import type {SessionUser} from "@/types/database";

export async function getDataQuality(actor:SessionUser,connection?:Connection) {
 const scope=directBrandScope(actor,"e.brand_id");
 async function read(sql:string,params:SqlParams){if(connection){const [rows]=await connection.execute<RowDataPacket[]>(sql,params);return rows;}return queryRows<RowDataPacket>(sql,params);}
 const duplicateRows=await read(
  `WITH scoped_employees AS (
    SELECT e.id,e.employee_code,e.full_name,e.birth_date,e.is_active,b.name brand_name,c.name company_name,l.name location_name
    FROM employees e LEFT JOIN brands b ON b.id=e.brand_id LEFT JOIN companies c ON c.id=e.company_id LEFT JOIN locations l ON l.id=e.location_id
    WHERE ${scope.clause}
   ), candidates AS (
    SELECT CONVERT(UPPER(TRIM(full_name)) USING utf8mb4) COLLATE utf8mb4_unicode_ci group_key,birth_date
    FROM scoped_employees WHERE birth_date IS NOT NULL GROUP BY group_key,birth_date HAVING COUNT(*)>1
   )
   SELECT v.id,v.employee_code,v.full_name,DATE_FORMAT(v.birth_date,'%Y-%m-%d') birth_date,v.is_active,v.brand_name,v.company_name,v.location_name,g.group_key
   FROM scoped_employees v JOIN candidates g ON CONVERT(UPPER(TRIM(v.full_name)) USING utf8mb4) COLLATE utf8mb4_unicode_ci=g.group_key AND v.birth_date=g.birth_date
   ORDER BY g.group_key,v.birth_date,v.id LIMIT 200`,scope.params);
 const inactiveAssignments=await read(
  `SELECT e.id,e.employee_code,e.full_name,b.name brand_name,c.name company_name,l.name location_name
   FROM employees e JOIN locations l ON l.id=e.location_id LEFT JOIN brands b ON b.id=e.brand_id LEFT JOIN companies c ON c.id=e.company_id
   WHERE e.is_active=1 AND l.is_active=0 AND ${scope.clause} ORDER BY l.name,e.full_name,e.id LIMIT 100`,scope.params);
 const check=await read(
  `SELECT COUNT(*) records,SUM(IF(h.id IS NULL OR h.employee_id<>a.employee_id
      OR NOT(h.company_id <=> a.new_company_id) OR h.brand_id<>a.new_brand_id OR h.location_id<>a.new_location_id
      OR CONVERT(h.reason USING utf8mb4) COLLATE utf8mb4_unicode_ci<>CONVERT(a.reason USING utf8mb4) COLLATE utf8mb4_unicode_ci,1,0)) conflicts
   FROM employee_initial_reconciliation a JOIN employees e ON e.id=a.employee_id LEFT JOIN employee_placements h ON h.id=a.placement_id
   WHERE a.batch='initial-cv-20261130' AND ${scope.clause}`,scope.params);
 return {duplicateRows,inactiveAssignments,initialHistoryConflicts:Number(check[0]?.conflicts??0),initialCorrectionCount:Number(check[0]?.records??0)};
}
