-- User confirmed JOJO X JLY SUWIGNYO belongs to JLY on 2026-11-30.
-- Correct master ownership only. Employee records and their historical snapshots are unchanged.
INSERT INTO locations(brand_id,name)
SELECT b.id,'JOJO X JLY SUWIGNYO' FROM brands b WHERE b.code='JLY'
AND NOT EXISTS (SELECT 1 FROM locations WHERE UPPER(REGEXP_REPLACE(name,'[^A-Za-z0-9]',''))='JOJOXJLYSUWIGNYO');
UPDATE locations l JOIN brands b ON b.code='JLY' SET l.brand_id=b.id
WHERE UPPER(REGEXP_REPLACE(l.name,'[^A-Za-z0-9]',''))='JOJOXJLYSUWIGNYO';
INSERT INTO outlet_companies(location_id,company_id)
SELECT l.id,c.id FROM locations l JOIN brands b ON b.id=l.brand_id AND b.code='JLY'
JOIN companies c ON c.brand_id=b.id AND c.name='CV Rasa Manis Nusantara'
WHERE UPPER(REGEXP_REPLACE(l.name,'[^A-Za-z0-9]',''))='JOJOXJLYSUWIGNYO'
ON DUPLICATE KEY UPDATE company_id=VALUES(company_id);

-- Outlet closed on 2026-09-30 according to the supplied recap.
-- This does not deactivate employees or remove historical records.
UPDATE locations l JOIN brands b ON b.id=l.brand_id AND b.code='JLY'
SET l.is_active=0 WHERE UPPER(REGEXP_REPLACE(l.name,'[^A-Za-z0-9]',''))='JLYMEGAMALL';

-- Backfill spelling-only aliases within the same brand, only if ownership is unambiguous.
-- No fuzzy matching and no override of existing admin mappings.
INSERT INTO outlet_companies(location_id,company_id)
SELECT l.id, owners.company_id FROM locations l
JOIN (
 SELECT canonical.brand_id,
 UPPER(REGEXP_REPLACE(REPLACE(REPLACE(UPPER(canonical.name),'SALT BREAD',''),'SALTBREAD',''),'[^A-Z0-9]','')) normalized_name,
 MIN(oc.company_id) company_id
 FROM locations canonical JOIN outlet_companies oc ON oc.location_id=canonical.id
 GROUP BY canonical.brand_id, normalized_name HAVING COUNT(DISTINCT oc.company_id)=1
) owners ON owners.brand_id=l.brand_id
AND owners.normalized_name=UPPER(REGEXP_REPLACE(REPLACE(REPLACE(UPPER(l.name),'SALT BREAD',''),'SALTBREAD',''),'[^A-Z0-9]',''))
LEFT JOIN outlet_companies existing ON existing.location_id=l.id
WHERE existing.location_id IS NULL;
