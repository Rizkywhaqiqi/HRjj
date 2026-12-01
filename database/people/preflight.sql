-- Read-only metadata. Run against defaultdb, not db_jojogrp.
SELECT DATABASE() AS selected_database;
SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND (
 (TABLE_NAME IN ('employees','brands','companies','positions','locations','contracts','contract_types','leave_types','leave_requests','users','roles','permissions','role_permissions') AND COLUMN_NAME IN ('id','employee_id','brand_id','company_id','position_id','location_id','employee_code','full_name','join_date','is_active','contract_type_id','start_date','end_date','status','code','module','description','role_id','permission_id','name'))
 OR (TABLE_NAME LIKE 'people\\_%')
)
ORDER BY TABLE_NAME,ORDINAL_POSITION;
SELECT version FROM schema_migrations ORDER BY version;
