-- Additive ESS tables; deploy only after explicit migration approval.
CREATE TABLE IF NOT EXISTS people_accounts (
 employee_id INT PRIMARY KEY,
 password_hash VARCHAR(255) NULL,
 activation_hash CHAR(64) NULL UNIQUE,
 activation_expires DATETIME NULL,
 failed_attempts INT NOT NULL DEFAULT 0,
 locked_until DATETIME NULL,
 FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS people_sessions (
 token_hash CHAR(64) PRIMARY KEY,
 employee_id INT NOT NULL,
 expires_at DATETIME NOT NULL,
 INDEX (employee_id),
 FOREIGN KEY (employee_id) REFERENCES people_accounts(employee_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS people_requests (
 id INT AUTO_INCREMENT PRIMARY KEY,
 employee_id INT NOT NULL,
 kind ENUM('PROFILE','LETTER','LEAVE') NOT NULL,
 description VARCHAR(1000) NOT NULL,
 start_date DATE NULL,
 end_date DATE NULL,
 status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
 decision_note VARCHAR(500) NULL,
 decided_by INT NULL,
 decided_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX (employee_id,id),
 INDEX (status,id),
 FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
 FOREIGN KEY (decided_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
INSERT IGNORE INTO permissions(code,module,description) VALUES
('people.manage','people','Aktivasi akun ESS'),
('people.decide','people','Memeriksa pengajuan ESS');
INSERT IGNORE INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r CROSS JOIN permissions p WHERE r.name='Super Admin' AND p.code IN ('people.manage','people.decide');
