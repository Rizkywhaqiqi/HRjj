-- Authorized initial-data correction: CV follows verified outlet ownership.
CREATE TABLE IF NOT EXISTS outlet_aliases (
 alias_location_id INT NOT NULL PRIMARY KEY,
 canonical_location_id INT NOT NULL,
 source_version VARCHAR(40) NOT NULL,
 old_is_active BOOLEAN NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_outlet_alias_target(canonical_location_id),
 FOREIGN KEY(alias_location_id) REFERENCES locations(id) ON DELETE RESTRICT,
 FOREIGN KEY(canonical_location_id) REFERENCES locations(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS employee_initial_reconciliation (
 batch VARCHAR(40) NOT NULL,
 employee_id INT NOT NULL,
 old_company_id INT NULL,
 old_brand_id INT NOT NULL,
 old_location_id INT NOT NULL,
 new_company_id INT NOT NULL,
 new_brand_id INT NOT NULL,
 new_location_id INT NOT NULL,
 old_verification JSON NULL,
 placement_id INT NULL,
 reason VARCHAR(500) NOT NULL,
 corrected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(batch,employee_id),
 FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
