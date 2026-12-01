-- Additive; no employee updates or inferred balances.
CREATE TABLE IF NOT EXISTS people_leave_entitlements (
 employee_id INT NOT NULL, leave_type_id INT NOT NULL, entitlement_year SMALLINT NOT NULL,
 entitled_days DECIMAL(6,2) NOT NULL, PRIMARY KEY(employee_id,leave_type_id,entitlement_year),
 FOREIGN KEY(employee_id) REFERENCES employees(id), FOREIGN KEY(leave_type_id) REFERENCES leave_types(id),
 CHECK(entitled_days>=0)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS people_leave_charges (
 leave_request_id INT PRIMARY KEY, entitlement_year SMALLINT NOT NULL, charged_days DECIMAL(6,2) NOT NULL,
 FOREIGN KEY(leave_request_id) REFERENCES leave_requests(id), CHECK(charged_days>=0)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS people_announcements (
 id INT AUTO_INCREMENT PRIMARY KEY, brand_id INT NULL, title VARCHAR(150) NOT NULL, body VARCHAR(2000) NOT NULL,
 published_by INT NOT NULL, published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(brand_id) REFERENCES brands(id), FOREIGN KEY(published_by) REFERENCES users(id)
) ENGINE=InnoDB;
-- Publication contract: HRenter must explicitly publish final payroll, never derive from salary_changes.
CREATE TABLE IF NOT EXISTS people_payslips (
 id INT AUTO_INCREMENT PRIMARY KEY, employee_id INT NOT NULL, period CHAR(7) NOT NULL,
 gross DECIMAL(15,2) NOT NULL, deductions DECIMAL(15,2) NOT NULL, net DECIMAL(15,2) NOT NULL,
 published_at DATETIME NOT NULL, revoked_at DATETIME NULL,
 UNIQUE(employee_id,period), FOREIGN KEY(employee_id) REFERENCES employees(id),
 CHECK(gross>=0 AND deductions>=0 AND net>=0 AND gross-deductions=net)
) ENGINE=InnoDB;
