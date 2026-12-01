-- =====================================================================
--  ESTATEHUB REAL ESTATE CRM — COMPLETE MYSQL / MARIADB SCHEMA + SEED
--  Compatible with XAMPP phpMyAdmin (MariaDB 10.4+ / MySQL 8+)
--  Import: phpMyAdmin > Import > choose this file > Go
--  Default logins:
--    superadmin@estatehub.com / Admin@123   (SUPER_ADMIN)
--    admin@estatehub.com      / Admin@123   (ADMIN)
--    rahul@estatehub.com      / Agent@123   (SALES_AGENT)
--    priya@estatehub.com      / Agent@123   (SALES_AGENT)
--    arjun@estatehub.com      / Agent@123   (SALES_AGENT)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS real_estate_crm
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE real_estate_crm;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS deal_transactions;
DROP TABLE IF EXISTS deals;
DROP TABLE IF EXISTS site_visits;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS follow_ups;
DROP TABLE IF EXISTS lead_history;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS leads;
DROP TABLE IF EXISTS property_images;
DROP TABLE IF EXISTS properties;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS app_settings;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. ROLES
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(40) NOT NULL,
  description  VARCHAR(255) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. USERS (authentication accounts)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name           VARCHAR(120) NOT NULL,
  email               VARCHAR(150) NOT NULL,
  password            VARCHAR(100) NOT NULL COMMENT 'BCrypt hash',
  phone               VARCHAR(20) NULL,
  avatar              VARCHAR(255) NULL,
  role_id             BIGINT UNSIGNED NOT NULL,
  status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE, INACTIVE',
  reset_token         VARCHAR(120) NULL,
  reset_token_expiry  DATETIME NULL,
  last_login_at       DATETIME NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_role (role_id),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. EMPLOYEES
-- ---------------------------------------------------------------------
CREATE TABLE employees (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_code     VARCHAR(30) NOT NULL,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(150) NOT NULL,
  phone             VARCHAR(20) NOT NULL,
  designation       VARCHAR(80) NOT NULL,
  department        VARCHAR(80) NOT NULL,
  date_of_birth     DATE NULL,
  date_of_joining   DATE NOT NULL,
  address           VARCHAR(300) NULL,
  salary            DECIMAL(12,2) NULL,
  status            VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE, INACTIVE',
  user_id           BIGINT UNSIGNED NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_employees_code (employee_code),
  UNIQUE KEY uk_employees_email (email),
  UNIQUE KEY uk_employees_user (user_id),
  KEY idx_employees_status (status),
  KEY idx_employees_department (department),
  CONSTRAINT fk_employees_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. PROPERTIES
-- ---------------------------------------------------------------------
CREATE TABLE properties (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_code         VARCHAR(30) NOT NULL,
  title                 VARCHAR(200) NOT NULL,
  property_type         VARCHAR(40) NOT NULL,
  listing_type          VARCHAR(20) NOT NULL COMMENT 'SALE, RENT',
  description           TEXT NULL,
  price                 DECIMAL(15,2) NOT NULL,
  negotiable_price      DECIMAL(15,2) NULL,
  bedrooms              INT NULL,
  bathrooms             INT NULL,
  built_up_area         DECIMAL(10,2) NULL COMMENT 'sq.ft',
  land_area             DECIMAL(12,2) NULL COMMENT 'sq.ft',
  facing_direction      VARCHAR(30) NULL,
  property_age          INT NULL COMMENT 'years',
  furnishing_status     VARCHAR(30) NULL,
  address               VARCHAR(400) NOT NULL,
  city                  VARCHAR(80) NOT NULL,
  state                 VARCHAR(80) NOT NULL,
  pincode               VARCHAR(10) NOT NULL,
  google_maps_location  VARCHAR(500) NULL,
  status                VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' COMMENT 'AVAILABLE, RESERVED, SOLD, RENTED, INACTIVE',
  created_by            BIGINT UNSIGNED NULL,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_properties_code (property_code),
  KEY idx_properties_city (city),
  KEY idx_properties_type (property_type),
  KEY idx_properties_status (status),
  KEY idx_properties_listing (listing_type),
  KEY idx_properties_price (price),
  KEY idx_properties_created (created_at),
  CONSTRAINT fk_properties_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. PROPERTY IMAGES
-- ---------------------------------------------------------------------
CREATE TABLE property_images (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id  BIGINT UNSIGNED NOT NULL,
  image_url    VARCHAR(500) NOT NULL,
  is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_property_images_property (property_id),
  CONSTRAINT fk_property_images_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. LEADS
-- ---------------------------------------------------------------------
CREATE TABLE leads (
  id                       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_code                VARCHAR(30) NOT NULL,
  customer_name            VARCHAR(120) NOT NULL,
  email                    VARCHAR(150) NULL,
  phone                    VARCHAR(20) NOT NULL,
  alternative_phone        VARCHAR(20) NULL,
  interested_property_id   BIGINT UNSIGNED NULL,
  property_type            VARCHAR(40) NULL,
  budget                   DECIMAL(15,2) NULL,
  preferred_location       VARCHAR(150) NULL,
  lead_source              VARCHAR(30) NOT NULL DEFAULT 'WEBSITE',
  assigned_agent_id        BIGINT UNSIGNED NULL,
  status                   VARCHAR(30) NOT NULL DEFAULT 'NEW' COMMENT 'NEW, CONTACTED, INTERESTED, SITE_VISIT_SCHEDULED, NEGOTIATION, CONVERTED, LOST',
  priority                 VARCHAR(10) NOT NULL DEFAULT 'MEDIUM' COMMENT 'HIGH, MEDIUM, LOW',
  follow_up_date           DATE NULL,
  notes                    TEXT NULL,
  created_by               BIGINT UNSIGNED NULL,
  created_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_leads_code (lead_code),
  KEY idx_leads_status (status),
  KEY idx_leads_source (lead_source),
  KEY idx_leads_priority (priority),
  KEY idx_leads_agent (assigned_agent_id),
  KEY idx_leads_created (created_at),
  KEY idx_leads_followup (follow_up_date),
  CONSTRAINT fk_leads_property FOREIGN KEY (interested_property_id) REFERENCES properties (id) ON DELETE SET NULL,
  CONSTRAINT fk_leads_agent FOREIGN KEY (assigned_agent_id) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_leads_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. LEAD HISTORY
-- ---------------------------------------------------------------------
CREATE TABLE lead_history (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_id      BIGINT UNSIGNED NOT NULL,
  status       VARCHAR(30) NOT NULL,
  remarks      VARCHAR(500) NULL,
  changed_by   BIGINT UNSIGNED NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lead_history_lead (lead_id),
  CONSTRAINT fk_lead_history_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE CASCADE,
  CONSTRAINT fk_lead_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. CUSTOMERS
-- ---------------------------------------------------------------------
CREATE TABLE customers (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_code          VARCHAR(30) NOT NULL,
  full_name              VARCHAR(120) NOT NULL,
  email                  VARCHAR(150) NULL,
  phone                  VARCHAR(20) NOT NULL,
  address                VARCHAR(300) NULL,
  city                   VARCHAR(80) NULL,
  customer_type          VARCHAR(20) NOT NULL DEFAULT 'BUYER' COMMENT 'BUYER, SELLER, TENANT, LANDLORD',
  interested_property_id BIGINT UNSIGNED NULL,
  budget                 DECIMAL(15,2) NULL,
  assigned_agent_id      BIGINT UNSIGNED NULL,
  status                 VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE, INACTIVE, CONVERTED',
  notes                  TEXT NULL,
  lead_id                BIGINT UNSIGNED NULL,
  created_by             BIGINT UNSIGNED NULL,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customers_code (customer_code),
  KEY idx_customers_phone (phone),
  KEY idx_customers_type (customer_type),
  KEY idx_customers_agent (assigned_agent_id),
  KEY idx_customers_city (city),
  CONSTRAINT fk_customers_property FOREIGN KEY (interested_property_id) REFERENCES properties (id) ON DELETE SET NULL,
  CONSTRAINT fk_customers_agent FOREIGN KEY (assigned_agent_id) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_customers_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE SET NULL,
  CONSTRAINT fk_customers_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. FOLLOW-UPS
-- ---------------------------------------------------------------------
CREATE TABLE follow_ups (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(180) NOT NULL,
  description   TEXT NULL,
  lead_id       BIGINT UNSIGNED NULL,
  customer_id   BIGINT UNSIGNED NULL,
  property_id   BIGINT UNSIGNED NULL,
  assigned_to   BIGINT UNSIGNED NULL,
  follow_up_date DATETIME NOT NULL,
  follow_up_type VARCHAR(30) NOT NULL DEFAULT 'CALL' COMMENT 'CALL, MEETING, SITE_VISIT, EMAIL, WHATSAPP',
  status        VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING, IN_PROGRESS, COMPLETED, CANCELLED',
  reminder      BOOLEAN NOT NULL DEFAULT TRUE,
  outcome       VARCHAR(500) NULL,
  created_by    BIGINT UNSIGNED NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_followups_date (follow_up_date),
  KEY idx_followups_status (status),
  KEY idx_followups_agent (assigned_to),
  KEY idx_followups_lead (lead_id),
  CONSTRAINT fk_followups_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_agent FOREIGN KEY (assigned_to) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. TASKS
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(180) NOT NULL,
  description  TEXT NULL,
  assigned_to  BIGINT UNSIGNED NULL,
  due_date     DATETIME NOT NULL,
  priority     VARCHAR(10) NOT NULL DEFAULT 'MEDIUM' COMMENT 'HIGH, MEDIUM, LOW',
  status       VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING, IN_PROGRESS, COMPLETED, CANCELLED',
  created_by   BIGINT UNSIGNED NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_status (status),
  KEY idx_tasks_due (due_date),
  KEY idx_tasks_agent (assigned_to),
  CONSTRAINT fk_tasks_agent FOREIGN KEY (assigned_to) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. SITE VISITS
-- ---------------------------------------------------------------------
CREATE TABLE site_visits (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  visit_code    VARCHAR(30) NOT NULL,
  customer_id   BIGINT UNSIGNED NOT NULL,
  property_id   BIGINT UNSIGNED NOT NULL,
  agent_id      BIGINT UNSIGNED NULL,
  visit_date    DATETIME NOT NULL,
  remarks       TEXT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' COMMENT 'SCHEDULED, COMPLETED, CANCELLED, RESCHEDULED',
  feedback      TEXT NULL,
  rating        INT NULL COMMENT '1-5',
  created_by    BIGINT UNSIGNED NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_site_visits_code (visit_code),
  KEY idx_visits_date (visit_date),
  KEY idx_visits_status (status),
  KEY idx_visits_customer (customer_id),
  KEY idx_visits_agent (agent_id),
  CONSTRAINT fk_visits_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT fk_visits_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE,
  CONSTRAINT fk_visits_agent FOREIGN KEY (agent_id) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_visits_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. DEALS
-- ---------------------------------------------------------------------
CREATE TABLE deals (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  deal_code           VARCHAR(30) NOT NULL,
  title               VARCHAR(180) NOT NULL,
  customer_id         BIGINT UNSIGNED NOT NULL,
  property_id         BIGINT UNSIGNED NOT NULL,
  agent_id            BIGINT UNSIGNED NULL,
  deal_value          DECIMAL(15,2) NOT NULL,
  advance_payment     DECIMAL(15,2) NOT NULL DEFAULT 0,
  remaining_amount    DECIMAL(15,2) NOT NULL DEFAULT 0,
  status              VARCHAR(20) NOT NULL DEFAULT 'NEW' COMMENT 'NEW, NEGOTIATION, AGREEMENT, CLOSED_WON, CLOSED_LOST',
  expected_close_date DATE NULL,
  closed_date         DATE NULL,
  notes               TEXT NULL,
  created_by          BIGINT UNSIGNED NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_deals_code (deal_code),
  KEY idx_deals_status (status),
  KEY idx_deals_customer (customer_id),
  KEY idx_deals_property (property_id),
  KEY idx_deals_agent (agent_id),
  KEY idx_deals_closed (closed_date),
  CONSTRAINT fk_deals_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_deals_property FOREIGN KEY (property_id) REFERENCES properties (id),
  CONSTRAINT fk_deals_agent FOREIGN KEY (agent_id) REFERENCES employees (id) ON DELETE SET NULL,
  CONSTRAINT fk_deals_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 13. DEAL TRANSACTIONS
-- ---------------------------------------------------------------------
CREATE TABLE deal_transactions (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  deal_id           BIGINT UNSIGNED NOT NULL,
  amount            DECIMAL(15,2) NOT NULL,
  transaction_type  VARCHAR(30) NOT NULL COMMENT 'ADVANCE, INSTALLMENT, FINAL, REFUND',
  payment_mode      VARCHAR(30) NOT NULL DEFAULT 'BANK_TRANSFER',
  transaction_date  DATE NOT NULL,
  reference_no      VARCHAR(80) NULL,
  notes             VARCHAR(300) NULL,
  created_by        BIGINT UNSIGNED NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_transactions_deal (deal_id),
  KEY idx_transactions_date (transaction_date),
  CONSTRAINT fk_transactions_deal FOREIGN KEY (deal_id) REFERENCES deals (id) ON DELETE CASCADE,
  CONSTRAINT fk_transactions_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 14. NOTIFICATIONS
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NULL,
  title           VARCHAR(180) NOT NULL,
  message         VARCHAR(500) NOT NULL,
  type            VARCHAR(30) NOT NULL DEFAULT 'INFO' COMMENT 'LEAD, FOLLOW_UP, SITE_VISIT, TASK, DEAL, INFO',
  reference_type  VARCHAR(30) NULL,
  reference_id    BIGINT UNSIGNED NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user (user_id),
  KEY idx_notifications_read (is_read),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 15. ACTIVITY LOGS
-- ---------------------------------------------------------------------
CREATE TABLE activity_logs (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      BIGINT UNSIGNED NULL,
  action       VARCHAR(30) NOT NULL COMMENT 'CREATE, UPDATE, DELETE, LOGIN, STATUS_CHANGE',
  entity_type  VARCHAR(40) NOT NULL,
  entity_id    BIGINT UNSIGNED NULL,
  description  VARCHAR(500) NOT NULL,
  ip_address   VARCHAR(45) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_user (user_id),
  KEY idx_logs_entity (entity_type, entity_id),
  KEY idx_logs_created (created_at),
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 16. APP SETTINGS
-- ---------------------------------------------------------------------
CREATE TABLE app_settings (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  setting_key    VARCHAR(80) NOT NULL,
  setting_value  VARCHAR(500) NOT NULL,
  description    VARCHAR(255) NULL,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_settings_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
--  SEED DATA
-- =====================================================================

INSERT INTO roles (id, name, description) VALUES
(1, 'SUPER_ADMIN', 'Full system access, settings and user administration'),
(2, 'ADMIN', 'Manage properties, employees, leads, customers and reports'),
(3, 'SALES_AGENT', 'Handle assigned leads, follow-ups, visits and deals');

INSERT INTO users (id, full_name, email, password, phone, role_id, status, created_at) VALUES
(1, 'Vikram Raj',   'superadmin@estatehub.com', '$2a$10$28BAVhyv0HmflKclt4B6jOxBOTHdVvz2I3ioz05E9j7eqjRpPbhwa', '+91 98400 11001', 1, 'ACTIVE', '2026-01-02 09:00:00'),
(2, 'Nisha Menon',  'admin@estatehub.com',      '$2a$10$28BAVhyv0HmflKclt4B6jOxBOTHdVvz2I3ioz05E9j7eqjRpPbhwa', '+91 98400 11002', 2, 'ACTIVE', '2026-01-03 09:00:00'),
(3, 'Rahul Verma',  'rahul@estatehub.com',      '$2a$10$LfW/oX9OVUQZy/iRxWMJM.iMjIjbtxZVS2NlIFThdj27bNwvyJtNy', '+91 98400 11003', 3, 'ACTIVE', '2026-01-05 09:00:00'),
(4, 'Priya Sharma', 'priya@estatehub.com',      '$2a$10$LfW/oX9OVUQZy/iRxWMJM.iMjIjbtxZVS2NlIFThdj27bNwvyJtNy', '+91 98400 11004', 3, 'ACTIVE', '2026-01-05 09:00:00'),
(5, 'Arjun Nair',   'arjun@estatehub.com',      '$2a$10$LfW/oX9OVUQZy/iRxWMJM.iMjIjbtxZVS2NlIFThdj27bNwvyJtNy', '+91 98400 11005', 3, 'ACTIVE', '2026-02-10 09:00:00');

INSERT INTO employees (id, employee_code, full_name, email, phone, designation, department, date_of_birth, date_of_joining, address, salary, status, user_id) VALUES
(1, 'EMP-001', 'Nisha Menon',  'admin@estatehub.com',      '+91 98400 11002', 'Sales Manager',        'Sales',      '1990-06-14', '2023-03-01', '12/4 Anna Nagar, Chennai',        95000.00, 'ACTIVE', 2),
(2, 'EMP-002', 'Rahul Verma',  'rahul@estatehub.com',      '+91 98400 11003', 'Senior Sales Agent',   'Sales',      '1994-11-02', '2023-07-15', '5/2 Velachery, Chennai',          58000.00, 'ACTIVE', 3),
(3, 'EMP-003', 'Priya Sharma', 'priya@estatehub.com',      '+91 98400 11004', 'Sales Agent',          'Sales',      '1996-02-21', '2024-01-10', '8/9 Adyar, Chennai',              52000.00, 'ACTIVE', 4),
(4, 'EMP-004', 'Arjun Nair',   'arjun@estatehub.com',      '+91 98400 11005', 'Sales Agent',          'Sales',      '1997-09-30', '2024-06-01', '21 Besant Nagar, Chennai',        48000.00, 'ACTIVE', 5),
(5, 'EMP-005', 'Kavya Iyer',   'kavya@estatehub.com',      '+91 98400 11006', 'Marketing Executive',  'Marketing',  '1998-04-18', '2024-09-12', '33 T Nagar, Chennai',             45000.00, 'ACTIVE', NULL),
(6, 'EMP-006', 'Suresh Kumar', 'suresh@estatehub.com',     '+91 98400 11007', 'Property Manager',     'Operations', '1988-12-05', '2023-05-20', '17 Guindy, Chennai',              50000.00, 'ACTIVE', NULL);

INSERT INTO app_settings (setting_key, setting_value, description) VALUES
('company_name',    'EstateHub Realty',                         'Company display name'),
('company_email',   'hello@estatehub.com',                      'Primary contact email'),
('company_phone',   '+91 44 4000 9000',                         'Primary contact phone'),
('company_address', 'Level 6, Crown Plaza, Anna Salai, Chennai', 'Head office address'),
('currency',        'INR',                                      'Billing currency'),
('date_format',     'DD-MM-YYYY',                               'Preferred date format'),
('lead_sla_hours',  '24',                                       'Hours allowed to first contact a new lead'),
('maintenance_mode','false',                                    'Disable write operations when true');

-- PROPERTIES ---------------------------------------------------------
INSERT INTO properties (id, property_code, title, property_type, listing_type, description, price, negotiable_price, bedrooms, bathrooms, built_up_area, land_area, facing_direction, property_age, furnishing_status, address, city, state, pincode, google_maps_location, status, created_by, created_at) VALUES
(1, 'PR-2026-001', 'Skyline 3BHK Premium Apartment', 'APARTMENT', 'SALE', 'Bright east-facing 3BHK on the 9th floor with a wide balcony, modular kitchen and covered parking. Located in the heart of Anna Nagar with schools, malls and metro within 1 km.', 9850000.00, 9500000.00, 3, 2, 1680.00, 2100.00, 'East', 3, 'SEMI_FURNISHED', '9B, Skyline Residency, 2nd Avenue, Anna Nagar West', 'Chennai', 'Tamil Nadu', '600040', 'https://maps.google.com/?q=Anna+Nagar+Chennai', 'AVAILABLE', 2, '2026-01-08 10:15:00'),
(2, 'PR-2026-002', 'Palm Grove Luxury Villa', 'VILLA', 'SALE', 'A private 4BHK villa with landscaped garden, plunge pool and double-height living room on a 6,000 sq.ft plot just 400 metres from ECR beach.', 24500000.00, 23800000.00, 4, 4, 4200.00, 6000.00, 'North-East', 2, 'FURNISHED', '24, Palm Grove Avenue, Injambakkam, ECR', 'Chennai', 'Tamil Nadu', '600115', 'https://maps.google.com/?q=Injambakkam+ECR+Chennai', 'SOLD', 2, '2026-01-12 11:30:00'),
(3, 'PR-2026-003', 'Urban Nest 2BHK Apartment', 'APARTMENT', 'SALE', 'Vaastu-compliant 2BHK in a gated community with clubhouse, gym and children''s play area. Excellent rental potential near the IT corridor.', 6850000.00, 6600000.00, 2, 2, 1120.00, 1400.00, 'West', 5, 'UNFURNISHED', 'C-704, Urban Nest, 100 Feet Road, Velachery', 'Chennai', 'Tamil Nadu', '600042', 'https://maps.google.com/?q=Velachery+Chennai', 'AVAILABLE', 2, '2026-01-19 14:00:00'),
(4, 'PR-2026-004', 'Green Acres Residential Plot', 'RESIDENTIAL_LAND', 'SALE', 'DTCP-approved 2,400 sq.ft corner plot in a fast developing residential layout with wide 40-feet roads, water and electricity connections.', 4200000.00, 4000000.00, NULL, NULL, NULL, 2400.00, 'East', 0, NULL, 'Plot 18, Green Acres Layout, Saravanampatti', 'Coimbatore', 'Tamil Nadu', '641035', 'https://maps.google.com/?q=Saravanampatti+Coimbatore', 'AVAILABLE', 2, '2026-02-02 09:45:00'),
(5, 'PR-2026-005', 'Lotus Commercial Space', 'COMMERCIAL', 'RENT', 'Prime 2,800 sq.ft commercial space on the first floor in RS Puram main road. Ideal for showroom or clinic with dedicated parking for 6 cars.', 145000.00, 140000.00, NULL, 3, 2800.00, NULL, 'South', 6, 'UNFURNISHED', '2nd Floor, Lotus Towers, DB Road, RS Puram', 'Coimbatore', 'Tamil Nadu', '641002', 'https://maps.google.com/?q=RS+Puram+Coimbatore', 'RENTED', 2, '2026-02-08 15:20:00'),
(6, 'PR-2026-006', 'Marina Heights 4BHK Penthouse', 'APARTMENT', 'SALE', 'Sea-facing duplex penthouse with private terrace, imported marble flooring, home automation and two covered car parks in Besant Nagar.', 38500000.00, 37500000.00, 4, 5, 3650.00, 4200.00, 'East', 1, 'FURNISHED', 'PH-2, Marina Heights, 6th Avenue, Besant Nagar', 'Chennai', 'Tamil Nadu', '600090', 'https://maps.google.com/?q=Besant+Nagar+Chennai', 'RESERVED', 1, '2026-02-14 12:00:00'),
(7, 'PR-2026-007', 'Sunrise Independent House', 'INDEPENDENT_HOUSE', 'SALE', 'Spacious 3BHK independent house with a 2-car garage, open terrace and separate servant quarters in a quiet residential street of KK Nagar.', 8200000.00, 7900000.00, 3, 3, 2100.00, 1800.00, 'North', 8, 'SEMI_FURNISHED', '42, Sunrise Street, KK Nagar', 'Madurai', 'Tamil Nadu', '625020', 'https://maps.google.com/?q=KK+Nagar+Madurai', 'AVAILABLE', 2, '2026-02-21 10:10:00'),
(8, 'PR-2026-008', 'Tech Park Office Suite', 'OFFICE_SPACE', 'RENT', 'Fully fitted 3,600 sq.ft plug-and-play office in Whitefield with 40 workstations, two cabins, conference room and seamless metro access.', 265000.00, 255000.00, NULL, 2, 3600.00, NULL, 'West', 4, 'FURNISHED', '5th Floor, Tech Park One, Whitefield Main Road', 'Bangalore', 'Karnataka', '560066', 'https://maps.google.com/?q=Whitefield+Bangalore', 'RENTED', 2, '2026-03-03 16:30:00'),
(9, 'PR-2026-009', 'Lakeview Premium Villa', 'VILLA', 'SALE', 'Contemporary 4BHK villa overlooking the lake in Gachibowli. Features an elevator, home theatre room, modular kitchen and 24x7 security.', 31500000.00, 30500000.00, 4, 5, 3900.00, 5400.00, 'North-East', 2, 'SEMI_FURNISHED', '14, Lakeview Enclave, Financial District, Gachibowli', 'Hyderabad', 'Telangana', '500032', 'https://maps.google.com/?q=Gachibowli+Hyderabad', 'AVAILABLE', 1, '2026-03-11 11:00:00'),
(10, 'PR-2026-010', 'Serene 2BHK Apartment', 'APARTMENT', 'SALE', 'Well-maintained 2BHK in HSR Layout with ample natural light, covered parking and a 15-minute commute to Electronic City offices.', 7800000.00, 7500000.00, 2, 2, 1180.00, 1350.00, 'South-East', 6, 'SEMI_FURNISHED', 'B-302, Serene Woods, 27th Main, HSR Layout', 'Bangalore', 'Karnataka', '560102', 'https://maps.google.com/?q=HSR+Layout+Bangalore', 'SOLD', 2, '2026-03-19 10:00:00'),
(11, 'PR-2026-011', 'Royal Orchid Farm Land', 'AGRICULTURAL_LAND', 'SALE', 'Fertile 1.5 acre farm land with borewell, farm house and 60 mango trees. Clear patta, road access and excellent long-term appreciation.', 9500000.00, 9200000.00, NULL, NULL, NULL, 65340.00, 'East', 0, NULL, 'Survey 88/2, Royal Orchid Farms, Shamirpet', 'Hyderabad', 'Telangana', '500078', 'https://maps.google.com/?q=Shamirpet+Hyderabad', 'AVAILABLE', 2, '2026-03-26 09:20:00'),
(12, 'PR-2026-012', 'Metro Shop on T Nagar Main Road', 'SHOP', 'RENT', 'High-footfall 650 sq.ft retail shop on the ground floor of a busy commercial building, suitable for branded retail or food outlet.', 95000.00, 90000.00, NULL, 1, 650.00, NULL, 'West', 10, 'UNFURNISHED', 'Shop 3, Metro Plaza, Usman Road, T Nagar', 'Chennai', 'Tamil Nadu', '600017', 'https://maps.google.com/?q=T+Nagar+Chennai', 'RENTED', 2, '2026-04-02 13:40:00'),
(13, 'PR-2026-013', 'Emerald 3BHK Apartment', 'APARTMENT', 'SALE', 'Newly constructed 3BHK apartment in Peelamedu with premium fittings, two balconies, kids play area and 100% power backup.', 7900000.00, 7650000.00, 3, 2, 1520.00, 1800.00, 'East', 1, 'UNFURNISHED', 'A-501, Emerald Heights, Hope College Road, Peelamedu', 'Coimbatore', 'Tamil Nadu', '641004', 'https://maps.google.com/?q=Peelamedu+Coimbatore', 'AVAILABLE', 2, '2026-04-09 11:15:00'),
(14, 'PR-2026-014', 'Stonebridge Signature Villa', 'VILLA', 'SALE', 'Elegant 4BHK villa in a boutique gated community in Sarjapur with clubhouse, swimming pool and tree-lined avenues.', 27800000.00, 27000000.00, 4, 4, 3450.00, 4800.00, 'North', 3, 'SEMI_FURNISHED', 'Villa 7, Stonebridge Enclave, Sarjapur Road', 'Bangalore', 'Karnataka', '562125', 'https://maps.google.com/?q=Sarjapur+Bangalore', 'RESERVED', 1, '2026-04-18 15:00:00'),
(15, 'PR-2026-015', 'Hillview Residential Plot', 'RESIDENTIAL_LAND', 'SALE', 'Panoramic hill-view 1,800 sq.ft plot in a gated layout near Othakadai with black-top roads and underground drainage.', 3100000.00, 2950000.00, NULL, NULL, NULL, 1800.00, 'North-East', 0, NULL, 'Plot 27, Hillview Nagar, Othakadai', 'Madurai', 'Tamil Nadu', '625107', 'https://maps.google.com/?q=Othakadai+Madurai', 'AVAILABLE', 2, '2026-04-25 09:30:00'),
(16, 'PR-2026-016', 'Grand Central Office Floor', 'OFFICE_SPACE', 'SALE', 'Entire 8th floor office space of 5,200 sq.ft in Guindy with 60 workstations, 4 cabins and dedicated lift access. Perfect for corporate HQ.', 34500000.00, 33500000.00, NULL, 4, 5200.00, NULL, 'South', 5, 'UNFURNISHED', '8th Floor, Grand Central Tower, Guindy Industrial Estate', 'Chennai', 'Tamil Nadu', '600032', 'https://maps.google.com/?q=Guindy+Chennai', 'AVAILABLE', 1, '2026-05-06 10:45:00'),
(17, 'PR-2026-017', 'Cozy 1BHK Rental Apartment', 'APARTMENT', 'RENT', 'Compact and bright 1BHK near Tambaram railway station, ideal for working professionals. Includes wardrobe, geyser and covered parking.', 16000.00, 15000.00, 1, 1, 620.00, 800.00, 'East', 7, 'SEMI_FURNISHED', '12/5, Cozy Homes, West Tambaram', 'Chennai', 'Tamil Nadu', '600045', 'https://maps.google.com/?q=Tambaram+Chennai', 'RENTED', 2, '2026-05-14 14:20:00'),
(18, 'PR-2026-018', 'Palm Springs 3BHK Apartment', 'APARTMENT', 'SALE', 'Premium 3BHK in Kondapur with clubhouse, swimming pool, indoor games and uninterrupted power backup. Close to Hitech City.', 11200000.00, 10800000.00, 3, 3, 1740.00, 2050.00, 'South-East', 4, 'FURNISHED', 'D-1801, Palm Springs, Botanical Garden Road, Kondapur', 'Hyderabad', 'Telangana', '500084', 'https://maps.google.com/?q=Kondapur+Hyderabad', 'SOLD', 2, '2026-05-22 11:30:00'),
(19, 'PR-2026-019', 'Heritage Row House', 'INDEPENDENT_HOUSE', 'SALE', 'Charming 3BHK row house with traditional courtyard, wooden accents and a private terrace in the well-connected Anna Nagar area.', 9450000.00, 9100000.00, 3, 3, 1950.00, 1600.00, 'West', 12, 'SEMI_FURNISHED', '9, Heritage Row, Anna Nagar, K Pudur', 'Madurai', 'Tamil Nadu', '625007', 'https://maps.google.com/?q=K+Pudur+Madurai', 'AVAILABLE', 2, '2026-06-04 10:00:00'),
(20, 'PR-2026-020', 'Coastal Land Parcel', 'RESIDENTIAL_LAND', 'SALE', 'Rare 4,000 sq.ft coastal plot with sea view, 2 km from ECR, approved for residential construction with clear title and patta.', 18500000.00, 17900000.00, NULL, NULL, NULL, 4000.00, 'East', 0, NULL, 'Plot 4, Coastal Grove, Near Uthandi, ECR', 'Chennai', 'Tamil Nadu', '600119', 'https://maps.google.com/?q=Uthandi+ECR+Chennai', 'AVAILABLE', 1, '2026-06-17 09:40:00'),
(21, 'PR-2026-021', 'Nova Business Center', 'COMMERCIAL', 'SALE', 'Two-floor commercial building of 6,000 sq.ft in Gandhipuram with 18 covered parking slots, lift and 100% power backup. High rental yield.', 19800000.00, 19200000.00, NULL, 4, 6000.00, NULL, 'North', 8, 'UNFURNISHED', 'Nova Business Center, 100 Feet Road, Gandhipuram', 'Coimbatore', 'Tamil Nadu', '641012', 'https://maps.google.com/?q=Gandhipuram+Coimbatore', 'RESERVED', 1, '2026-07-03 12:30:00'),
(22, 'PR-2026-022', 'Aspen 2BHK Apartment', 'APARTMENT', 'SALE', 'Value-for-money 2BHK in Electronic City Phase 1 with gym, clubhouse and shuttle service. Ideal first home or rental investment.', 6400000.00, 6200000.00, 2, 2, 1050.00, 1250.00, 'North-West', 5, 'UNFURNISHED', 'C-1104, Aspen Greens, Electronic City Phase 1', 'Bangalore', 'Karnataka', '560100', 'https://maps.google.com/?q=Electronic+City+Bangalore', 'SOLD', 2, '2026-07-21 15:10:00'),
(23, 'PR-2026-023', 'Maple Woods Garden Villa', 'VILLA', 'SALE', 'Exquisite 4BHK villa with private garden, sun deck and premium Italian marble flooring in a quiet gated community off ECR.', 26500000.00, 25800000.00, 4, 4, 3600.00, 5000.00, 'East', 1, 'SEMI_FURNISHED', 'Villa 12, Maple Woods, Injambakkam', 'Chennai', 'Tamil Nadu', '600115', 'https://maps.google.com/?q=Maple+Woods+Injambakkam', 'AVAILABLE', 1, '2026-09-08 11:00:00'),
(24, 'PR-2026-024', 'Orchid 3BHK Smart Home', 'APARTMENT', 'SALE', 'Smart 3BHK apartment in Madhapur with app-controlled lighting, EV charging point, rooftop lounge and concierge services.', 13800000.00, 13400000.00, 3, 3, 1610.00, 1900.00, 'South', 2, 'FURNISHED', 'A-1204, Orchid Heights, Madhapur', 'Hyderabad', 'Telangana', '500081', 'https://maps.google.com/?q=Madhapur+Hyderabad', 'INACTIVE', 1, '2026-10-15 10:25:00');

INSERT INTO property_images (property_id, image_url, is_primary) VALUES
(1, '/uploads/properties/property-1.jpg', TRUE), (1, '/uploads/properties/property-4.jpg', FALSE),
(2, '/uploads/properties/property-2.jpg', TRUE), (2, '/uploads/properties/property-5.jpg', FALSE),
(3, '/uploads/properties/property-3.jpg', TRUE), (3, '/uploads/properties/property-6.jpg', FALSE),
(4, '/uploads/properties/property-8.jpg', TRUE),
(5, '/uploads/properties/property-5.jpg', TRUE),
(6, '/uploads/properties/property-4.jpg', TRUE), (6, '/uploads/properties/property-9.jpg', FALSE),
(7, '/uploads/properties/property-7.jpg', TRUE),
(8, '/uploads/properties/property-6.jpg', TRUE),
(9, '/uploads/properties/property-9.jpg', TRUE), (9, '/uploads/properties/property-10.jpg', FALSE),
(10, '/uploads/properties/property-10.jpg', TRUE),
(11, '/uploads/properties/property-11.jpg', TRUE),
(12, '/uploads/properties/property-12.jpg', TRUE),
(13, '/uploads/properties/property-3.jpg', TRUE),
(14, '/uploads/properties/property-2.jpg', TRUE), (14, '/uploads/properties/property-7.jpg', FALSE),
(15, '/uploads/properties/property-8.jpg', TRUE),
(16, '/uploads/properties/property-6.jpg', TRUE),
(17, '/uploads/properties/property-5.jpg', TRUE),
(18, '/uploads/properties/property-1.jpg', TRUE),
(19, '/uploads/properties/property-7.jpg', TRUE),
(20, '/uploads/properties/property-9.jpg', TRUE),
(21, '/uploads/properties/property-12.jpg', TRUE),
(22, '/uploads/properties/property-3.jpg', TRUE),
(23, '/uploads/properties/property-10.jpg', TRUE), (23, '/uploads/properties/property-2.jpg', FALSE),
(24, '/uploads/properties/property-4.jpg', TRUE);

-- LEADS --------------------------------------------------------------
INSERT INTO leads (id, lead_code, customer_name, email, phone, alternative_phone, interested_property_id, property_type, budget, preferred_location, lead_source, assigned_agent_id, status, priority, follow_up_date, notes, created_by, created_at) VALUES
(1,  'LD-2026-001', 'Ashwin Kumar',    'ashwin.kumar@gmail.com',    '+91 98765 43201', '+91 91234 56701', 1,  'APARTMENT',         9500000.00,  'Anna Nagar, Chennai',       'WEBSITE',    2, 'CONVERTED',            'HIGH',   '2026-03-02', 'Wants sea-facing or east-facing unit with covered parking.', 3, '2026-01-06 09:30:00'),
(2,  'LD-2026-002', 'Meera Krishnan',   'meera.k@gmail.com',         '+91 98765 43202', NULL,              3,  'APARTMENT',         7000000.00,  'Velachery, Chennai',        'FACEBOOK',   3, 'CONVERTED',            'HIGH',   '2026-03-14', 'First-time buyer, home loan pre-approved with HDFC.', 2, '2026-01-15 11:00:00'),
(3,  'LD-2026-003', 'Rohit Shetty',     'rohit.shetty@outlook.com',  '+91 98765 43203', NULL,              6,  'APARTMENT',         38000000.00, 'Besant Nagar, Chennai',     'REFERRAL',   2, 'NEGOTIATION',          'HIGH',   '2026-12-05', 'Serious buyer, requested a second visit with family.', 2, '2026-01-22 14:15:00'),
(4,  'LD-2026-004', 'Lakshmi Narayanan','lakshmi.n@gmail.com',       '+91 98765 43204', NULL,              4,  'RESIDENTIAL_LAND',  4500000.00,  'Saravanampatti, Coimbatore','WEBSITE',    4, 'CONVERTED',            'MEDIUM', '2026-03-25', 'Looking for DTCP approved plot for construction next year.', 3, '2026-02-05 10:00:00'),
(5,  'LD-2026-005', 'Deepak Malhotra',  'deepak.m@yahoo.com',        '+91 98765 43205', '+91 90000 12345', 8,  'OFFICE_SPACE',      280000.00,   'Whitefield, Bangalore',     'GOOGLE_ADS', 2, 'CONVERTED',            'HIGH',   '2026-04-02', 'Needs plug-and-play office for 35 seats by April.', 2, '2026-02-12 16:40:00'),
(6,  'LD-2026-006', 'Sneha Reddy',      'sneha.reddy@gmail.com',     '+91 98765 43206', NULL,              9,  'VILLA',             32000000.00, 'Gachibowli, Hyderabad',     'REFERRAL',   3, 'SITE_VISIT_SCHEDULED', 'HIGH',   '2026-12-03', 'NRI client, prefers a villa with lift and lake view.', 2, '2026-02-26 09:10:00'),
(7,  'LD-2026-007', 'Vignesh Raman',    'vignesh.r@gmail.com',       '+91 98765 43207', NULL,              7,  'INDEPENDENT_HOUSE', 8500000.00,  'KK Nagar, Madurai',         'WALK_IN',    4, 'CONTACTED',            'MEDIUM', '2026-12-08', 'Relocating from Chennai, needs 3BHK with parking.', 3, '2026-03-04 11:20:00'),
(8,  'LD-2026-008', 'Farhana Begum',    'farhana.b@gmail.com',       '+91 98765 43208', NULL,              5,  'COMMERCIAL',        150000.00,   'RS Puram, Coimbatore',      'PHONE_CALL', 3, 'LOST',                 'LOW',    NULL,         'Lease budget below market rate, chose another property.', 2, '2026-03-13 15:00:00'),
(9,  'LD-2026-009', 'Karthik Subramani','karthik.s@gmail.com',       '+91 98765 43209', NULL,              10, 'APARTMENT',         8000000.00,  'HSR Layout, Bangalore',     'WEBSITE',    2, 'CONVERTED',            'HIGH',   '2026-05-10', 'Wants to close before school admission deadline.', 3, '2026-03-24 09:45:00'),
(10, 'LD-2026-010', 'Ananya Iyer',      'ananya.iyer@gmail.com',     '+91 98765 43210', NULL,              13, 'APARTMENT',         8000000.00,  'Peelamedu, Coimbatore',     'INSTAGRAM',  4, 'INTERESTED',           'MEDIUM', '2026-12-10', 'Liked the sample flat, discussing payment schedule.', 2, '2026-04-02 13:10:00'),
(11, 'LD-2026-011', 'Sameer Khan',      'sameer.khan@gmail.com',     '+91 98765 43211', NULL,              14, 'VILLA',             28000000.00, 'Sarjapur, Bangalore',       'GOOGLE_ADS', 3, 'NEGOTIATION',          'HIGH',   '2026-12-06', 'Offered 2.65 Cr, awaiting developer approval.', 2, '2026-04-11 10:30:00'),
(12, 'LD-2026-012', 'Divya Balaji',     'divya.balaji@gmail.com',    '+91 98765 43212', NULL,              16, 'OFFICE_SPACE',      35000000.00, 'Guindy, Chennai',           'REFERRAL',   2, 'INTERESTED',           'HIGH',   '2026-12-12', 'Corporate requirement, board approval in progress.', 1, '2026-04-21 16:00:00'),
(13, 'LD-2026-013', 'Naveen Prasad',    'naveen.p@gmail.com',        '+91 98765 43213', NULL,              17, 'APARTMENT',         17000.00,    'Tambaram, Chennai',         'WALK_IN',    4, 'CONVERTED',            'LOW',    '2026-06-01', 'Immediate move-in required, 11-month lease.', 3, '2026-05-03 09:00:00'),
(14, 'LD-2026-014', 'Ritika Jain',      'ritika.jain@gmail.com',     '+91 98765 43214', '+91 98800 44556', 18, 'APARTMENT',         11200000.00, 'Kondapur, Hyderabad',       'FACEBOOK',   3, 'CONVERTED',            'HIGH',   '2026-06-15', 'Loved the clubhouse, wants corner unit.', 2, '2026-05-09 11:50:00'),
(15, 'LD-2026-015', 'Manoj Pillai',     'manoj.pillai@gmail.com',    '+91 98765 43215', NULL,              19, 'INDEPENDENT_HOUSE', 9500000.00,  'Anna Nagar, Madurai',       'WEBSITE',    2, 'CONTACTED',            'MEDIUM', '2026-12-15', 'Comparing two row houses, wants a structural report.', 3, '2026-05-19 14:25:00'),
(16, 'LD-2026-016', 'Hema Ramesh',      'hema.ramesh@gmail.com',     '+91 98765 43216', NULL,              20, 'RESIDENTIAL_LAND',  19000000.00, 'ECR, Chennai',              'REFERRAL',   4, 'NEW',                  'HIGH',   '2026-12-04', 'Wants clear-title coastal plot for a weekend home.', 2, '2026-06-02 10:05:00'),
(17, 'LD-2026-017', 'Gopal Krishnan',   'gopal.k@gmail.com',         '+91 98765 43217', NULL,              21, 'COMMERCIAL',        20000000.00, 'Gandhipuram, Coimbatore',   'PHONE_CALL', 2, 'SITE_VISIT_SCHEDULED', 'MEDIUM', '2026-12-09', 'Investor looking for high rental yield commercial asset.', 2, '2026-06-15 12:00:00'),
(18, 'LD-2026-018', 'Sara Thomas',      'sara.thomas@gmail.com',     '+91 98765 43218', NULL,              22, 'APARTMENT',         6500000.00,  'Electronic City, Bangalore','INSTAGRAM',  3, 'CONVERTED',            'MEDIUM', '2026-08-01', 'First home, needs bank valuation support.', 3, '2026-06-26 09:30:00'),
(19, 'LD-2026-019', 'Aravind Raj',      'aravind.raj@gmail.com',     '+91 98765 43219', NULL,              NULL,'VILLA',             27000000.00, 'ECR, Chennai',              'GOOGLE_ADS', 2, 'NEW',                  'MEDIUM', '2026-12-11', 'Looking for 4BHK villa within 30 km of Adyar.', 1, '2026-07-07 15:40:00'),
(20, 'LD-2026-020', 'Bhavani Shankar',  'bhavani.s@gmail.com',       '+91 98765 43220', NULL,              11, 'AGRICULTURAL_LAND', 9800000.00,  'Shamirpet, Hyderabad',      'WEBSITE',    4, 'INTERESTED',           'LOW',    '2026-12-18', 'Plans to develop a farm house in phases.', 2, '2026-07-19 10:20:00'),
(21, 'LD-2026-021', 'Imran Sheikh',     'imran.sheikh@gmail.com',    '+91 98765 43221', NULL,              12, 'SHOP',              100000.00,   'T Nagar, Chennai',          'WALK_IN',    3, 'CONTACTED',            'MEDIUM', '2026-12-07', 'Needs shop with wide frontage for a bakery brand.', 3, '2026-08-02 11:10:00'),
(22, 'LD-2026-022', 'Pooja Mehta',      'pooja.mehta@gmail.com',     '+91 98765 43222', NULL,              23, 'VILLA',             27000000.00, 'Injambakkam, Chennai',      'REFERRAL',   2, 'SITE_VISIT_SCHEDULED', 'HIGH',   '2026-12-02', 'Very keen, second site visit planned with interior designer.', 2, '2026-08-13 14:00:00'),
(23, 'LD-2026-023', 'Sathish Kumar',    'sathish.k@gmail.com',       '+91 98765 43223', NULL,              NULL,'APARTMENT',         9000000.00,  'Chennai',                   'OTHER',      4, 'LOST',                 'LOW',    NULL,         'Purchased through another broker.', 3, '2026-08-27 09:50:00'),
(24, 'LD-2026-024', 'Anju Varghese',    'anju.varghese@gmail.com',   '+91 98765 43224', NULL,              24, 'APARTMENT',         14000000.00, 'Madhapur, Hyderabad',       'INSTAGRAM',  3, 'NEW',                  'MEDIUM', '2026-12-14', 'Enquiry from Instagram campaign, needs floor plans.', 2, '2026-09-04 16:20:00'),
(25, 'LD-2026-025', 'Mohammed Faiz',    'mohd.faiz@gmail.com',       '+91 98765 43225', NULL,              15, 'RESIDENTIAL_LAND',  3200000.00,  'Othakadai, Madurai',        'FACEBOOK',   4, 'INTERESTED',           'LOW',    '2026-12-20', 'Comparing 1,800 and 2,400 sq.ft plots.', 2, '2026-09-16 10:40:00'),
(26, 'LD-2026-026', 'Shruthi Rao',      'shruthi.rao@gmail.com',     '+91 98765 43226', NULL,              1,  'APARTMENT',         10000000.00, 'Anna Nagar, Chennai',       'GOOGLE_ADS', 2, 'NEW',                  'HIGH',   '2026-12-01', 'Hot lead from weekend ad campaign, requested call back.', 1, '2026-09-29 11:30:00'),
(27, 'LD-2026-027', 'Ranjith Menon',    'ranjith.menon@gmail.com',   '+91 98765 43227', NULL,              14, 'VILLA',             27500000.00, 'Sarjapur, Bangalore',       'REFERRAL',   3, 'NEGOTIATION',          'HIGH',   '2026-12-04', 'Counter offer submitted, decision expected this week.', 2, '2026-10-08 15:15:00'),
(28, 'LD-2026-028', 'Varsha Nair',      'varsha.nair@gmail.com',     '+91 98765 43228', NULL,              NULL,'COMMERCIAL',        16000000.00, 'Coimbatore',                'WEBSITE',    4, 'CONTACTED',            'MEDIUM', '2026-12-13', 'Wants commercial space for a boutique hotel.', 2, '2026-10-21 09:20:00'),
(29, 'LD-2026-029', 'Amit Agarwal',     'amit.agarwal@gmail.com',    '+91 98765 43229', NULL,              9,  'VILLA',             30000000.00, 'Hyderabad',                 'WALK_IN',    3, 'SITE_VISIT_SCHEDULED', 'HIGH',   '2026-12-05', 'Site visit confirmed for Saturday morning.', 1, '2026-11-06 13:50:00'),
(30, 'LD-2026-030', 'Janani Selvam',    'janani.selvam@gmail.com',   '+91 98765 43230', NULL,              13, 'APARTMENT',         7800000.00,  'Peelamedu, Coimbatore',     'PHONE_CALL', 2, 'NEW',                  'MEDIUM', '2026-12-02', 'Walk-in enquiry converted from phone call, first contact pending.', 2, '2026-11-19 10:30:00');

INSERT INTO lead_history (lead_id, status, remarks, changed_by, created_at) VALUES
(1, 'NEW', 'Lead captured from website contact form.', 3, '2026-01-06 09:30:00'),
(1, 'CONTACTED', 'Intro call completed, requirements gathered.', 3, '2026-01-07 11:15:00'),
(1, 'INTERESTED', 'Shortlisted Skyline Residency 3BHK.', 3, '2026-01-12 14:30:00'),
(1, 'SITE_VISIT_SCHEDULED', 'Visit fixed for 18 Jan, 11:00 AM.', 3, '2026-01-15 10:00:00'),
(1, 'CONVERTED', 'Booking advance received, converted to customer.', 3, '2026-01-28 16:45:00'),
(2, 'NEW', 'Facebook lead ad enquiry.', 2, '2026-01-15 11:00:00'),
(2, 'CONTACTED', 'Shared 3 apartment options in Velachery.', 3, '2026-01-17 09:30:00'),
(2, 'SITE_VISIT_SCHEDULED', 'Site visit at Urban Nest on 24 Jan.', 3, '2026-01-20 12:00:00'),
(2, 'NEGOTIATION', 'Requested 2% price reduction.', 3, '2026-01-31 15:20:00'),
(2, 'CONVERTED', 'Deal closed at 67.5 lakhs.', 3, '2026-02-09 11:00:00'),
(3, 'NEW', 'Referral from existing client.', 2, '2026-01-22 14:15:00'),
(3, 'CONTACTED', 'Client currently in Dubai, call scheduled.', 2, '2026-01-25 18:00:00'),
(3, 'INTERESTED', 'Sent penthouse brochure and video walkthrough.', 2, '2026-02-03 10:20:00'),
(3, 'SITE_VISIT_SCHEDULED', 'Family site visit arranged for 15 Feb.', 2, '2026-02-10 14:00:00'),
(3, 'NEGOTIATION', 'Offer of 3.75 Cr under review.', 2, '2026-11-20 11:30:00'),
(6, 'NEW', 'NRI referral lead from partner channel.', 2, '2026-02-26 09:10:00'),
(6, 'CONTACTED', 'WhatsApp call with client completed.', 3, '2026-02-28 20:15:00'),
(6, 'INTERESTED', 'Shared lakeview villa video and floor plan.', 3, '2026-03-03 12:40:00'),
(6, 'SITE_VISIT_SCHEDULED', 'Visit planned during India trip in December.', 3, '2026-11-18 09:00:00'),
(11, 'NEW', 'Google Ads landing page enquiry.', 2, '2026-04-11 10:30:00'),
(11, 'CONTACTED', 'Discussed villa specifications and payment plan.', 3, '2026-04-13 15:00:00'),
(11, 'INTERESTED', 'Client visited Sarjapur villa project.', 3, '2026-04-20 11:30:00'),
(11, 'NEGOTIATION', 'Negotiating at 2.65 Cr, awaiting approval.', 3, '2026-11-25 17:00:00'),
(14, 'NEW', 'Facebook lead with high intent.', 2, '2026-05-09 11:50:00'),
(14, 'CONTACTED', 'Loan eligibility checked with SBI.', 3, '2026-05-12 10:00:00'),
(14, 'CONVERTED', 'Booked D-1801, advance received.', 3, '2026-06-18 16:20:00'),
(16, 'NEW', 'Referral from Hema''s colleague for coastal plot.', 2, '2026-06-02 10:05:00'),
(17, 'NEW', 'Phone enquiry regarding Nova Business Center.', 2, '2026-06-15 12:00:00'),
(17, 'CONTACTED', 'Sent rent roll and property documents.', 2, '2026-06-17 10:30:00'),
(17, 'SITE_VISIT_SCHEDULED', 'Inspection scheduled with client CA.', 2, '2026-11-28 14:40:00'),
(18, 'NEW', 'Instagram DM enquiry.', 3, '2026-06-26 09:30:00'),
(18, 'CONVERTED', 'Closed at 62 lakhs with SBI home loan.', 3, '2026-07-30 15:00:00'),
(22, 'NEW', 'Referral lead from Pooja''s brother.', 2, '2026-08-13 14:00:00'),
(22, 'CONTACTED', 'Shared Maple Woods brochure.', 2, '2026-08-14 11:00:00'),
(22, 'INTERESTED', 'Shortlisted Maple Woods and Stonebridge.', 2, '2026-08-18 17:30:00'),
(22, 'SITE_VISIT_SCHEDULED', 'Second visit scheduled with interior designer.', 2, '2026-11-26 10:00:00'),
(26, 'NEW', 'Weekend ad campaign lead, requested callback.', 1, '2026-09-29 11:30:00'),
(27, 'NEW', 'Referral lead from NRI network.', 2, '2026-10-08 15:15:00'),
(27, 'CONTACTED', 'Discussed counter offer strategy with client.', 3, '2026-10-10 10:00:00'),
(27, 'INTERESTED', 'Client submitted written offer of 2.7 Cr.', 3, '2026-10-15 12:00:00'),
(27, 'NEGOTIATION', 'Awaiting developer response on 2.72 Cr.', 3, '2026-11-27 16:30:00'),
(29, 'NEW', 'Walk-in lead, interested in Lakeview Villa.', 1, '2026-11-06 13:50:00'),
(29, 'CONTACTED', 'Site visit confirmed for Saturday.', 3, '2026-11-09 10:15:00'),
(29, 'SITE_VISIT_SCHEDULED', 'Visit locked for 5 Dec 10:30 AM.', 3, '2026-11-28 12:00:00');

-- CUSTOMERS ----------------------------------------------------------
INSERT INTO customers (id, customer_code, full_name, email, phone, address, city, customer_type, interested_property_id, budget, assigned_agent_id, status, notes, lead_id, created_by, created_at) VALUES
(1, 'CU-2026-001', 'Ashwin Kumar',     'ashwin.kumar@gmail.com',   '+91 98765 43201', '12/3 Shanthi Colony, Anna Nagar',      'Chennai',    'BUYER',    1,  9500000.00,  2, 'ACTIVE', 'Booked Skyline 3BHK, loan sanctioned.', 1, 3, '2026-01-28 16:45:00'),
(2, 'CU-2026-002', 'Meera Krishnan',    'meera.k@gmail.com',        '+91 98765 43202', '44 Lake View Street, Velachery',       'Chennai',    'BUYER',    3,  7000000.00,  3, 'ACTIVE', 'Closed Urban Nest 2BHK with HDFC loan.', 2, 3, '2026-02-09 11:00:00'),
(3, 'CU-2026-003', 'Lakshmi Narayanan', 'lakshmi.n@gmail.com',      '+91 98765 43204', '7 Bharathi Nagar, Saravanampatti',     'Coimbatore', 'BUYER',    4,  4500000.00,  4, 'ACTIVE', 'Plot registered, construction planned in 2027.', 4, 3, '2026-02-20 10:30:00'),
(4, 'CU-2026-004', 'Deepak Malhotra',   'deepak.m@yahoo.com',       '+91 98765 43205', '18 Prestige Shantiniketan, Whitefield', 'Bangalore',  'TENANT',   8,  280000.00,   2, 'ACTIVE', 'Office lease executed for 3 years.', 5, 2, '2026-03-05 14:00:00'),
(5, 'CU-2026-005', 'Karthik Subramani', 'karthik.s@gmail.com',      '+91 98765 43209', '22nd Main Road, HSR Layout',           'Bangalore',  'BUYER',    10, 8000000.00,  2, 'ACTIVE', 'Closed Serene 2BHK, registration done.', 9, 3, '2026-04-15 11:30:00'),
(6, 'CU-2026-006', 'Naveen Prasad',     'naveen.p@gmail.com',       '+91 98765 43213', '5 West Tambaram, Near Railway Station','Chennai',    'TENANT',   17, 17000.00,   4, 'ACTIVE', 'Moved in, 11-month rental agreement.', 13, 3, '2026-05-20 09:45:00'),
(7, 'CU-2026-007', 'Ritika Jain',       'ritika.jain@gmail.com',    '+91 98765 43214', 'Flat 302, Aparna Cyber Life, Kondapur', 'Hyderabad',  'BUYER',    18, 11200000.00, 3, 'ACTIVE', 'Booked Palm Springs D-1801.', 14, 3, '2026-06-18 16:20:00'),
(8, 'CU-2026-008', 'Sara Thomas',       'sara.thomas@gmail.com',    '+91 98765 43218', '12 Aspen Greens, Electronic City',     'Bangalore',  'BUYER',    22, 6500000.00,  3, 'ACTIVE', 'Closed Aspen 2BHK with SBI loan.', 18, 3, '2026-07-30 15:00:00'),
(9, 'CU-2026-009', 'Rohit Shetty',      'rohit.shetty@outlook.com', '+91 98765 43203', '1/4 Poes Garden, Alwarpet',            'Chennai',    'BUYER',    6,  38000000.00, 2, 'ACTIVE', 'Penthouse negotiation in progress.', 3, 2, '2026-11-19 12:00:00'),
(10, 'CU-2026-010', 'Sneha Reddy',      'sneha.reddy@gmail.com',    '+91 98765 43206', '402 Lanco Hills, Manikonda',           'Hyderabad',  'BUYER',    9,  32000000.00, 3, 'ACTIVE', 'NRI client, site visit planned in December.', 6, 2, '2026-11-20 10:00:00'),
(11, 'CU-2026-011', 'Sameer Khan',      'sameer.khan@gmail.com',    '+91 98765 43211', '77 Sobha Diamond, Sarjapur Road',      'Bangalore',  'BUYER',    14, 28000000.00, 3, 'ACTIVE', 'Villa negotiation at final stage.', 11, 2, '2026-11-22 15:30:00'),
(12, 'CU-2026-012', 'Pooja Mehta',      'pooja.mehta@gmail.com',    '+91 98765 43222', '8 Sea Breeze, Injambakkam',            'Chennai',    'BUYER',    23, 27000000.00, 2, 'ACTIVE', 'Second site visit scheduled.', 22, 2, '2026-11-26 10:00:00'),
(13, 'CU-2026-013', 'Farhana Begum',    'farhana.b@gmail.com',      '+91 98765 43208', '14 Race Course Road, RS Puram',        'Coimbatore', 'TENANT',   5,  150000.00,   3, 'INACTIVE','Lost commercial lease requirement.', 8, 2, '2026-03-20 15:00:00'),
(14, 'CU-2026-014', 'Amit Agarwal',     'amit.agarwal@gmail.com',   '+91 98765 43229', '5 Jubilee Hills, Road No. 36',         'Hyderabad',  'BUYER',    9,  30000000.00, 3, 'ACTIVE', 'Site visit confirmed for 5 Dec.', 29, 1, '2026-11-28 12:00:00'),
(15, 'CU-2026-015', 'Ranjith Menon',    'ranjith.menon@gmail.com',  '+91 98765 43227', '21 Sarjapur Main Road, Bangalore',    'Bangalore',  'BUYER',    14, 27500000.00, 3, 'ACTIVE', 'Counter offer submitted on Stonebridge villa.', 27, 2, '2026-11-27 16:30:00');

-- FOLLOW UPS ---------------------------------------------------------
INSERT INTO follow_ups (id, title, description, lead_id, customer_id, property_id, assigned_to, follow_up_date, follow_up_type, status, reminder, outcome, created_by, created_at) VALUES
(1,  'Call Ashwin for loan document collection', 'Collect pending salary slips for HDFC sanction letter.', 1, 1, 1, 2, '2026-02-03 11:00:00', 'CALL', 'COMPLETED', TRUE, 'Documents received, loan sanctioned.', 3, '2026-01-30 09:00:00'),
(2,  'Site visit at Urban Nest', 'Accompany Meera and family for apartment visit.', 2, 2, 3, 3, '2026-01-24 11:00:00', 'SITE_VISIT', 'COMPLETED', TRUE, 'Family approved the 2BHK.', 3, '2026-01-20 12:00:00'),
(3,  'Penthouse price negotiation meeting', 'Discuss 3.75 Cr offer with the builder team.', 3, 9, 6, 2, '2026-12-05 15:00:00', 'MEETING', 'PENDING', TRUE, NULL, 2, '2026-11-20 11:30:00'),
(4,  'Share layout approval documents', 'Send DTCP approval and patta copies to Lakshmi.', 4, 3, 4, 4, '2026-02-25 10:30:00', 'EMAIL', 'COMPLETED', TRUE, 'Documents shared on WhatsApp.', 3, '2026-02-21 09:00:00'),
(5,  'Office lease agreement signing', 'Coordinate final lease agreement with Deepak and legal.', 5, 4, 8, 2, '2026-03-10 16:00:00', 'MEETING', 'COMPLETED', TRUE, 'Lease signed for 3 years.', 2, '2026-03-01 10:00:00'),
(6,  'NRI discovery call - Lakeview Villa', 'Understand budget, timeline and NRI documentation needs.', 6, 10, 9, 3, '2026-12-01 19:00:00', 'CALL', 'PENDING', TRUE, NULL, 2, '2026-11-25 09:30:00'),
(7,  'Follow up on property shortlist', 'Vignesh to confirm between Sunrise and Heritage.', 7, NULL, 7, 4, '2026-12-08 11:00:00', 'CALL', 'PENDING', TRUE, NULL, 3, '2026-11-22 10:00:00'),
(8,  'Send revised quote', 'Share revised price sheet after 2.65 Cr offer.', 11, 11, 14, 3, '2026-12-06 12:00:00', 'EMAIL', 'PENDING', TRUE, NULL, 2, '2026-11-25 17:00:00'),
(9,  'Board approval reminder', 'Divya to update on the board decision for Guindy office.', 12, NULL, 16, 2, '2026-12-12 10:30:00', 'CALL', 'PENDING', TRUE, NULL, 1, '2026-11-24 14:00:00'),
(10, 'Post-visit feedback call', 'Collect feedback after the second Maple Woods visit.', 22, 12, 23, 2, '2026-12-02 17:00:00', 'CALL', 'PENDING', TRUE, NULL, 2, '2026-11-26 10:30:00'),
(11, 'Collect valuation report', 'Follow up with SBI on Aspen apartment valuation.', 18, 8, 22, 3, '2026-07-20 11:00:00', 'CALL', 'COMPLETED', TRUE, 'Valuation received at 63 lakhs.', 3, '2026-07-15 09:00:00'),
(12, 'Past follow up - site visit coordination', 'Confirm villa visit slot with Sneha.', 6, 10, 9, 3, '2026-11-18 09:00:00', 'SITE_VISIT', 'CANCELLED', TRUE, 'Client rescheduled travel to December.', 3, '2026-11-10 10:00:00'),
(13, 'Missing documents reminder', 'Pending PAN and Aadhaar copies for KYC.', 29, 14, 9, 3, '2026-11-27 12:00:00', 'WHATSAPP', 'COMPLETED', TRUE, 'KYC documents received.', 3, '2026-11-24 09:00:00'),
(14, 'Investor inspection with CA', 'Gopal''s CA will inspect Nova Business Center.', 17, NULL, 21, 2, '2026-12-09 15:30:00', 'SITE_VISIT', 'IN_PROGRESS', TRUE, NULL, 2, '2026-11-28 14:40:00'),
(15, 'New lead first contact', 'Call Shruthi within SLA window.', 26, NULL, 1, 2, '2026-12-01 10:00:00', 'CALL', 'PENDING', TRUE, NULL, 1, '2026-11-29 09:30:00'),
(16, 'Site visit confirmation', 'Confirm Saturday visit with Amit.', 29, 14, 9, 3, '2026-12-04 18:00:00', 'CALL', 'PENDING', TRUE, NULL, 1, '2026-11-28 12:00:00'),
(17, 'Share farm land survey map', 'Send survey map and soil report to Bhavani.', 20, NULL, 11, 4, '2026-11-26 11:00:00', 'EMAIL', 'COMPLETED', TRUE, 'Map and report shared, client reviewing.', 2, '2026-11-21 10:00:00'),
(18, 'Overdue - boutique hotel requirement', 'Call Varsha to narrow down commercial options.', 28, NULL, 21, 4, '2026-11-29 16:00:00', 'CALL', 'PENDING', TRUE, NULL, 2, '2026-11-24 11:00:00');

-- TASKS -------------------------------------------------------------
INSERT INTO tasks (id, title, description, assigned_to, due_date, priority, status, created_by, created_at) VALUES
(1,  'Prepare November sales report', 'Consolidate closed deals and pending pipeline for management review.', 1, '2026-12-02 17:00:00', 'HIGH',   'IN_PROGRESS', 1, '2026-11-27 09:00:00'),
(2,  'Verify property documents for PR-2026-023', 'Validate patta, EC and approval drawings for Maple Woods villa.', 6, '2026-12-03 12:00:00', 'HIGH',   'PENDING', 2, '2026-11-25 10:00:00'),
(3,  'Update photography for new listings', 'Coordinate shoot for 3 new Coimbatore apartments.', 5, '2026-12-06 15:00:00', 'MEDIUM', 'PENDING', 2, '2026-11-26 11:00:00'),
(4,  'Call back all website leads', 'Contact 8 unassigned website leads within 24 hours.', 2, '2026-12-01 18:00:00', 'HIGH',   'IN_PROGRESS', 2, '2026-11-29 09:00:00'),
(5,  'Upload signed lease agreement', 'Scan and upload the executed T Nagar shop lease.', 3, '2026-11-28 17:00:00', 'MEDIUM', 'COMPLETED', 2, '2026-11-20 10:00:00'),
(6,  'Follow up on outstanding payment', 'Remaining 15 lakh due from Palm Springs buyer.', 3, '2026-12-07 11:00:00', 'HIGH',   'PENDING', 2, '2026-11-26 14:00:00'),
(7,  'Prepare market comparison sheet', 'Compare villa pricing across ECR and Sarjapur for NRI clients.', 4, '2026-12-10 17:00:00', 'LOW',    'PENDING', 2, '2026-11-28 10:00:00'),
(8,  'Facebook campaign review', 'Review lead quality and cost per lead for November campaign.', 5, '2026-11-30 16:00:00', 'MEDIUM', 'COMPLETED', 1, '2026-11-24 11:00:00'),
(9,  'Site visit logistics for Saturday', 'Arrange cab and property access for 5 December visits.', 4, '2026-12-04 18:00:00', 'MEDIUM', 'PENDING', 3, '2026-11-29 12:00:00'),
(10, 'Re-engage inactive customers', 'Call 12 inactive customers with new matching inventory.', 2, '2026-12-15 17:00:00', 'LOW',    'PENDING', 2, '2026-11-30 09:00:00'),
(11, 'Quarterly GST reconciliation', 'Reconcile brokerage invoices for Q3 with accounts.', 1, '2026-11-25 17:00:00', 'MEDIUM', 'CANCELLED', 1, '2026-11-15 10:00:00'),
(12, 'Update Google Business listings', 'Refresh office hours and photos for all branches.', 5, '2026-12-08 12:00:00', 'LOW',    'PENDING', 2, '2026-11-27 15:00:00');

-- SITE VISITS --------------------------------------------------------
INSERT INTO site_visits (id, visit_code, customer_id, property_id, agent_id, visit_date, remarks, status, feedback, rating, created_by, created_at) VALUES
(1,  'SV-2026-001', 1,  1,  2, '2026-01-18 11:00:00', 'Customer visited with spouse, liked the balcony view.', 'COMPLETED', 'Very impressed with locality and ventilation.', 5, 3, '2026-01-15 10:00:00'),
(2,  'SV-2026-002', 2,  3,  3, '2026-01-24 11:00:00', 'Family visit, checked clubhouse and parking.', 'COMPLETED', 'Approved the apartment, asked for price negotiation.', 4, 3, '2026-01-20 12:00:00'),
(3,  'SV-2026-003', 9,  6,  2, '2026-02-15 16:00:00', 'Penthouse visit with family and architect.', 'COMPLETED', 'Loved the terrace, evaluating Vastu alignment.', 5, 2, '2026-02-10 14:00:00'),
(4,  'SV-2026-004', 4,  8,  2, '2026-02-25 11:30:00', 'Office space inspection with Deepak''s admin team.', 'COMPLETED', 'Layout suits 40 seats, negotiated rent.', 4, 2, '2026-02-20 09:00:00'),
(5,  'SV-2026-005', 3,  4,  4, '2026-03-02 10:00:00', 'Plot inspection with family, verified boundaries.', 'COMPLETED', 'Satisfied with road access and approvals.', 4, 3, '2026-02-25 10:00:00'),
(6,  'SV-2026-006', 5,  10, 2, '2026-04-05 15:00:00', 'Second visit with interior designer.', 'COMPLETED', 'Finalised paint and furnishing plan.', 5, 3, '2026-04-01 11:00:00'),
(7,  'SV-2026-007', 6,  17, 4, '2026-05-15 17:00:00', 'Tenant visit before signing rental agreement.', 'COMPLETED', 'Happy with proximity to railway station.', 4, 3, '2026-05-12 09:00:00'),
(8,  'SV-2026-008', 7,  18, 3, '2026-05-30 11:00:00', 'Customer visited with family, checked amenities.', 'COMPLETED', 'Requested corner unit availability.', 5, 3, '2026-05-25 10:00:00'),
(9,  'SV-2026-009', 10, 9,  3, '2026-12-06 11:00:00', 'NRI client visit during India trip.', 'SCHEDULED', NULL, NULL, 2, '2026-11-20 10:00:00'),
(10, 'SV-2026-010', 12, 23, 2, '2026-12-03 16:30:00', 'Second visit with interior designer.', 'SCHEDULED', NULL, NULL, 2, '2026-11-26 10:00:00'),
(11, 'SV-2026-011', 14, 9,  3, '2026-12-05 10:30:00', 'Site visit confirmed by Amit.', 'SCHEDULED', NULL, NULL, 1, '2026-11-28 12:00:00'),
(12, 'SV-2026-012', 11, 14, 3, '2026-11-28 15:00:00', 'Villa visit rescheduled at client request.', 'RESCHEDULED', 'Client travelling, new date to be confirmed.', NULL, 2, '2026-11-22 10:00:00'),
(13, 'SV-2026-013', 8,  22, 3, '2026-07-12 11:00:00', 'First home visit with parents.', 'COMPLETED', 'Approved, proceeded with loan formalities.', 5, 3, '2026-07-08 09:00:00'),
(14, 'SV-2026-014', 13, 5,  3, '2026-03-18 12:00:00', 'Commercial space inspection for boutique.', 'CANCELLED', 'Client found a smaller space within budget.', NULL, 2, '2026-03-15 10:00:00');

-- DEALS -------------------------------------------------------------
INSERT INTO deals (id, deal_code, title, customer_id, property_id, agent_id, deal_value, advance_payment, remaining_amount, status, expected_close_date, closed_date, notes, created_by, created_at) VALUES
(1,  'DL-2026-001', 'Skyline 3BHK — Ashwin Kumar',   1,  1,  2, 9700000.00,  2000000.00, 7700000.00,  'CLOSED_WON',  '2026-02-15', '2026-02-12', 'Loan sanctioned by HDFC, registration completed.', 3, '2026-01-28 16:45:00'),
(2,  'DL-2026-002', 'Urban Nest 2BHK — Meera Krishnan', 2, 3, 3, 6750000.00, 1500000.00, 5250000.00, 'CLOSED_WON', '2026-02-25', '2026-02-22', 'Closed after 2% negotiation, registration done.', 3, '2026-02-09 11:00:00'),
(3,  'DL-2026-003', 'Serene 2BHK — Karthik Subramani', 5, 10, 2, 7650000.00, 1500000.00, 6150000.00, 'CLOSED_WON', '2026-05-05', '2026-05-04', 'SBI home loan, registration completed.', 3, '2026-04-15 11:30:00'),
(4,  'DL-2026-004', 'Aspen 2BHK — Sara Thomas',       8,  22, 3, 6300000.00, 1000000.00, 5300000.00, 'CLOSED_WON', '2026-08-10', '2026-08-08', 'First home purchase, SBI loan disbursed.', 3, '2026-07-30 15:00:00'),
(5,  'DL-2026-005', 'Marina Heights Penthouse — Rohit Shetty', 9, 6, 2, 38000000.00, 0.00, 38000000.00, 'NEGOTIATION', '2026-12-20', NULL, 'Offer 3.75 Cr under builder review.', 2, '2026-11-19 12:00:00'),
(6,  'DL-2026-006', 'Stonebridge Villa — Sameer Khan', 11, 14, 3, 28000000.00, 2500000.00, 25500000.00, 'AGREEMENT', '2026-12-15', NULL, 'Agreement drafted, registration scheduled.', 2, '2026-11-22 15:30:00'),
(7,  'DL-2026-007', 'Lakeview Villa — Sneha Reddy',   10, 9,  3, 31000000.00, 0.00, 31000000.00, 'NEGOTIATION', '2027-01-10', NULL, 'NRI client, finalising payment structure.', 2, '2026-11-20 10:00:00'),
(8,  'DL-2026-008', 'Maple Woods Villa — Pooja Mehta', 12, 23, 2, 26500000.00, 0.00, 26500000.00, 'NEW', '2026-12-28', NULL, 'Second site visit scheduled before offer.', 2, '2026-11-26 10:00:00'),
(9,  'DL-2026-009', 'Grand Central Office — Divya Balaji', 12, 16, 2, 34000000.00, 3000000.00, 31000000.00, 'AGREEMENT', '2026-12-22', NULL, 'Board approval received, agreement in progress.', 1, '2026-11-24 14:00:00'),
(10, 'DL-2026-010', 'Skyline 3BHK — Shruthi Rao',     9,  1,  2, 9900000.00,  0.00, 9900000.00, 'NEW', '2027-01-15', NULL, 'New enquiry, initial discussion stage.', 1, '2026-11-29 09:30:00'),
(11, 'DL-2026-011', 'Palm Grove Villa — Vikram Shah', 3,  2,  2, 24200000.00, 0.00, 24200000.00, 'CLOSED_LOST', '2026-04-10', '2026-04-05', 'Client chose a property in Bangalore.', 2, '2026-03-01 10:00:00');

INSERT INTO deal_transactions (deal_id, amount, transaction_type, payment_mode, transaction_date, reference_no, notes, created_by) VALUES
(1, 2000000.00, 'ADVANCE',     'BANK_TRANSFER', '2026-01-28', 'HDFC-TXN-889120', 'Booking advance received.', 3),
(1, 6700000.00, 'FINAL',       'BANK_TRANSFER', '2026-02-12', 'HDFC-TXN-891455', 'Balance paid at registration.', 3),
(1, 1000000.00, 'INSTALLMENT', 'CHEQUE',        '2026-02-05', 'CHQ-445122',      'First installment before registration.', 3),
(2, 1500000.00, 'ADVANCE',     'BANK_TRANSFER', '2026-02-09', 'HDFC-TXN-902310', 'Booking advance.', 3),
(2, 5250000.00, 'FINAL',       'BANK_TRANSFER', '2026-02-22', 'HDFC-TXN-905664', 'Loan disbursement and registration.', 3),
(3, 1500000.00, 'ADVANCE',     'UPI',           '2026-04-15', 'UPI-8823441',     'Booking amount.', 3),
(3, 6150000.00, 'FINAL',       'BANK_TRANSFER', '2026-05-04', 'SBI-TXN-772011',  'Home loan disbursal.', 3),
(4, 1000000.00, 'ADVANCE',     'BANK_TRANSFER', '2026-07-30', 'SBI-TXN-889002',  'Booking advance.', 3),
(4, 5300000.00, 'FINAL',       'BANK_TRANSFER', '2026-08-08', 'SBI-TXN-890112',  'Final payment at registration.', 3),
(6, 2500000.00, 'ADVANCE',     'BANK_TRANSFER', '2026-11-24', 'ICICI-TXN-443921','Advance against agreement.', 2),
(9, 3000000.00, 'ADVANCE',     'CHEQUE',        '2026-11-25', 'CHQ-771209',      'Corporate cheque received.', 1);

-- NOTIFICATIONS ------------------------------------------------------
INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id, is_read, created_at) VALUES
(2, 'New high-priority lead', 'Shruthi Rao enquired about PR-2026-001 (Anna Nagar) with a budget of ₹1 Cr.', 'LEAD', 'LEAD', 26, FALSE, '2026-11-29 11:31:00'),
(3, 'Site visit scheduled', 'Amit Agarwal is scheduled to visit Lakeview Premium Villa on 05 Dec at 10:30 AM.', 'SITE_VISIT', 'SITE_VISIT', 11, FALSE, '2026-11-28 12:01:00'),
(2, 'Follow-up due today', 'Call Shruthi Rao for first contact before 10:00 AM.', 'FOLLOW_UP', 'FOLLOW_UP', 15, FALSE, '2026-12-01 08:00:00'),
(2, 'Task assigned', 'You have a new task: Follow up on outstanding payment (due 07 Dec).', 'TASK', 'TASK', 6, FALSE, '2026-11-26 14:02:00'),
(1, 'Deal moved to Agreement', 'DL-2026-009 Grand Central Office moved to AGREEMENT stage.', 'DEAL', 'DEAL', 9, TRUE, '2026-11-25 10:15:00'),
(3, 'Lead assigned to you', 'Anju Varghese (LD-2026-024) has been assigned to you.', 'LEAD', 'LEAD', 24, TRUE, '2026-11-23 09:00:00'),
(2, 'Visit rescheduled', 'Stonebridge Villa visit with Sameer Khan was rescheduled.', 'SITE_VISIT', 'SITE_VISIT', 12, TRUE, '2026-11-22 10:05:00'),
(1, 'New deal created', 'Deal DL-2026-008 for Maple Woods Villa was created by Nisha Menon.', 'DEAL', 'DEAL', 8, TRUE, '2026-11-26 10:01:00'),
(3, 'Follow-up reminder', 'Second Maple Woods site visit feedback call is due on 02 Dec at 5 PM.', 'FOLLOW_UP', 'FOLLOW_UP', 10, FALSE, '2026-11-30 09:00:00'),
(4, 'Overdue follow-up', 'Call Varsha Nair regarding her boutique hotel requirement — overdue since 29 Nov.', 'FOLLOW_UP', 'FOLLOW_UP', 18, FALSE, '2026-11-30 09:05:00'),
(2, 'Property reserved', 'Marina Heights 4BHK Penthouse has been marked RESERVED.', 'INFO', 'PROPERTY', 6, TRUE, '2026-11-21 16:20:00'),
(1, 'New lead from Google Ads', 'Aravind Raj submitted an enquiry for a 4BHK villa on ECR.', 'LEAD', 'LEAD', 19, TRUE, '2026-11-20 15:41:00');

-- ACTIVITY LOGS ------------------------------------------------------
INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, ip_address, created_at) VALUES
(1, 'LOGIN', 'USER', 1, 'Vikram Raj signed in to the CRM.', '127.0.0.1', '2026-11-29 09:02:00'),
(2, 'CREATE', 'LEAD', 30, 'Created lead LD-2026-030 (Janani Selvam).', '127.0.0.1', '2026-11-19 10:30:00'),
(3, 'STATUS_CHANGE', 'LEAD', 29, 'Lead LD-2026-029 moved to SITE_VISIT_SCHEDULED.', '127.0.0.1', '2026-11-28 12:00:00'),
(2, 'CREATE', 'SITE_VISIT', 11, 'Scheduled site visit SV-2026-011 for Amit Agarwal.', '127.0.0.1', '2026-11-28 12:00:30'),
(2, 'CREATE', 'DEAL', 10, 'Created deal DL-2026-010 for Skyline 3BHK.', '127.0.0.1', '2026-11-29 09:30:00'),
(3, 'UPDATE', 'DEAL', 7, 'Updated Lakeview Villa deal payment structure.', '127.0.0.1', '2026-11-27 15:10:00'),
(2, 'UPDATE', 'PROPERTY', 24, 'Marked ORCHID 3BHK Smart Home as INACTIVE.', '127.0.0.1', '2026-11-25 11:00:00'),
(1, 'UPDATE', 'SETTINGS', NULL, 'Updated company contact details.', '127.0.0.1', '2026-11-24 16:30:00'),
(2, 'CREATE', 'FOLLOW_UP', 15, 'Created follow-up for new lead Shruthi Rao.', '127.0.0.1', '2026-11-29 09:31:00'),
(4, 'UPDATE', 'TASK', 9, 'Updated site visit logistics task to PENDING.', '127.0.0.1', '2026-11-29 12:05:00'),
(3, 'CREATE', 'CUSTOMER', 15, 'Converted lead LD-2026-027 into customer CU-2026-015.', '127.0.0.1', '2026-11-27 16:30:00'),
(2, 'UPDATE', 'LEAD', 11, 'Added negotiation note for Sameer Khan.', '127.0.0.1', '2026-11-25 17:00:00'),
(1, 'LOGIN', 'USER', 1, 'Vikram Raj signed in to the CRM.', '127.0.0.1', '2026-11-30 08:45:00'),
(2, 'LOGIN', 'USER', 2, 'Nisha Menon signed in to the CRM.', '127.0.0.1', '2026-11-30 09:10:00'),
(3, 'LOGIN', 'USER', 3, 'Rahul Verma signed in to the CRM.', '127.0.0.1', '2026-11-30 09:20:00');

SET FOREIGN_KEY_CHECKS = 1;

-- End of script. Database ready for the EstateHub Spring Boot API.
