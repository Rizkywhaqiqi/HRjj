-- REVIEW ONLY. Run by database administrator after 0024/0025 are verified and applied.
-- Inspect SHOW GRANTS FOR 'jojopeople_app'@'%'; before changing grants.
-- Do not execute as a generic migration or against any other user.
-- Aiven global/dynamic grants and role membership must be removed by administrator.
-- The statements below grant only the columns and operations used by the current standalone portal.
-- REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'jojopeople_app'@'%';
-- Verify and remove any residual dynamic privileges or role grants separately before enabling.
GRANT SELECT (id,employee_code,full_name,brand_id,company_id,position_id,location_id,join_date,is_active) ON defaultdb.employees TO 'jojopeople_app'@'%';
GRANT SELECT (id,name) ON defaultdb.brands TO 'jojopeople_app'@'%';
GRANT SELECT (id,name) ON defaultdb.companies TO 'jojopeople_app'@'%';
GRANT SELECT (id,name) ON defaultdb.positions TO 'jojopeople_app'@'%';
GRANT SELECT (id,name) ON defaultdb.locations TO 'jojopeople_app'@'%';
GRANT SELECT (id,name) ON defaultdb.contract_types TO 'jojopeople_app'@'%';
GRANT SELECT (id,employee_id,contract_type_id,start_date,end_date,status) ON defaultdb.contracts TO 'jojopeople_app'@'%';
GRANT SELECT (id,name,is_active) ON defaultdb.leave_types TO 'jojopeople_app'@'%';
GRANT SELECT (id,employee_id,leave_type_id,start_date,end_date,status), INSERT (employee_id,leave_type_id,start_date,end_date,reason) ON defaultdb.leave_requests TO 'jojopeople_app'@'%';
GRANT SELECT, UPDATE (password_hash,activation_hash,activation_expires,failed_attempts,locked_until) ON defaultdb.people_accounts TO 'jojopeople_app'@'%';
GRANT SELECT,INSERT,DELETE ON defaultdb.people_sessions TO 'jojopeople_app'@'%';
GRANT SELECT (id,employee_id,kind,status,description,decision_note,created_at,decided_at),INSERT (employee_id,kind,description,start_date,end_date) ON defaultdb.people_requests TO 'jojopeople_app'@'%';
GRANT SELECT ON defaultdb.people_leave_entitlements TO 'jojopeople_app'@'%';
GRANT SELECT ON defaultdb.people_leave_charges TO 'jojopeople_app'@'%';
GRANT SELECT (id,brand_id,title,body,published_at) ON defaultdb.people_announcements TO 'jojopeople_app'@'%';
GRANT SELECT (id,employee_id,period,gross,deductions,net,published_at,revoked_at) ON defaultdb.people_payslips TO 'jojopeople_app'@'%';
-- Verify actual grants, absence of global privileges, and runtime behavior.
SHOW GRANTS FOR 'jojopeople_app'@'%';
