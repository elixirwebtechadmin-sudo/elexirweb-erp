-- =====================================================================
--  Elexirweb Tech — Multi-school ERP database (MySQL 8 / MariaDB 10.6+)
--
--  Every school's data is separated by school_id.
--  Students have:
--    • students.uid            permanent ID for life           e.g. EWT000123
--    • students.admission_no   permanent within the school     e.g. SPS/2024/0142
--    • student_enrollments.student_yearly_id
--                              NEW every session               e.g. SPS2627-0142
--  Results, fees and attendance hang off the enrollment, so one yearly ID
--  fetches everything for that year, and the permanent uid fetches every year.
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- Platform level (super admin)
-- ---------------------------------------------------------------------
CREATE TABLE plans (
  id            SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(40)  NOT NULL UNIQUE,              -- Basic, Standard, Premium, Enterprise
  annual_price  DECIMAL(12,2) NOT NULL,
  student_limit INT UNSIGNED NULL
) ENGINE=InnoDB;

CREATE TABLE academic_sessions (
  id          SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label       CHAR(9)  NOT NULL UNIQUE,                    -- '2026-2027'
  start_year  SMALLINT NOT NULL UNIQUE,                    -- 2026
  short_code  CHAR(4)  NOT NULL UNIQUE,                    -- '2627' (used inside yearly student IDs)
  is_current  TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE schools (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code                VARCHAR(6)   NOT NULL UNIQUE,        -- 'SPS'  (prefix of every yearly student ID)
  slug                VARCHAR(80)  NOT NULL UNIQUE,        -- 'sunrise-public-school' (login link + custom folder name)
  name                VARCHAR(150) NOT NULL,
  city                VARCHAR(80)  NOT NULL,
  address             VARCHAR(255) NULL,
  phone               VARCHAR(20)  NULL,
  admin_email         VARCHAR(150) NULL,
  logo_url            VARCHAR(255) NULL,                   -- shown on the school's own login page
  brand_color         CHAR(7)      NOT NULL DEFAULT '#7A4F00',
  tagline             VARCHAR(150) NULL,
  plan_id             SMALLINT UNSIGNED NOT NULL,
  session_start_month TINYINT UNSIGNED NOT NULL,           -- 1-12; session ends the month before, 12 months later
  joined_on           DATE NOT NULL,
  status              ENUM('Active','Suspended') NOT NULL DEFAULT 'Active',
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_start_month CHECK (session_start_month BETWEEN 1 AND 12),
  FOREIGN KEY (plan_id) REFERENCES plans(id)
) ENGINE=InnoDB;

CREATE TABLE school_history (                              -- start-month / plan / status changes
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id  INT UNSIGNED NOT NULL,
  note       VARCHAR(255) NOT NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id),
  INDEX ix_school (school_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE subscription_receipts (                       -- auto-generated on the 1st of each school's start month
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receipt_no    VARCHAR(20) NOT NULL UNIQUE,               -- 'EWT/26-27/0004'
  school_id     INT UNSIGNED NOT NULL,
  session_id    SMALLINT UNSIGNED NOT NULL,
  plan_id       SMALLINT UNSIGNED NOT NULL,
  period_start  DATE NOT NULL,
  period_end    DATE NOT NULL,
  months        TINYINT UNSIGNED NOT NULL,
  kind          ENUM('Annual','Pro-rata','Adjustment') NOT NULL,
  amount        DECIMAL(12,2) NOT NULL,
  tax           DECIMAL(12,2) NOT NULL,
  total         DECIMAL(12,2) NOT NULL,
  issued_on     DATE NOT NULL,
  due_on        DATE NOT NULL,
  paid_on       DATE NULL,
  payment_mode  VARCHAR(20) NULL,
  reference     VARCHAR(60) NULL,
  FOREIGN KEY (school_id)  REFERENCES schools(id),
  FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  FOREIGN KEY (plan_id)    REFERENCES plans(id),
  UNIQUE KEY uq_school_period (school_id, period_start),   -- never bill the same period twice
  INDEX ix_due (paid_on, due_on)
) ENGINE=InnoDB;

-- Module types and per-school Default / Custom choice
CREATE TABLE module_types (
  id         SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  module_key VARCHAR(40)  NOT NULL UNIQUE,                 -- 'exam'  → modules/exam/index.html
  name       VARCHAR(80)  NOT NULL,
  description VARCHAR(255) NULL,
  built_in   TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE school_modules (
  school_id  INT UNSIGNED NOT NULL,
  module_id  SMALLINT UNSIGNED NOT NULL,
  mode       ENUM('default','custom') NOT NULL DEFAULT 'default', -- custom → schools/{slug}/{module_key}/index.html
  enabled    TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (school_id, module_id),
  FOREIGN KEY (school_id) REFERENCES schools(id),
  FOREIGN KEY (module_id) REFERENCES module_types(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Users, roles, permissions (platform team AND school staff/parents)
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id        SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_key  VARCHAR(40) NOT NULL UNIQUE,                   -- super_admin, accounts, bde, telecaller, support, school_admin, teacher, parent, student
  name      VARCHAR(60) NOT NULL,
  scope     ENUM('platform','school') NOT NULL
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
  role_id    SMALLINT UNSIGNED NOT NULL,
  module     VARCHAR(40) NOT NULL,                         -- overview, schools, sessions, receipts, students, leads, modules, users …
  can_view   TINYINT(1) NOT NULL DEFAULT 0,
  can_create TINYINT(1) NOT NULL DEFAULT 0,
  can_edit   TINYINT(1) NOT NULL DEFAULT 0,
  can_delete TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, module),
  FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id     INT UNSIGNED NULL,                         -- NULL = platform team (super admin, BDE, telecaller…)
  role_id       SMALLINT UNSIGNED NOT NULL,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NULL,
  phone         VARCHAR(20)  NULL,
  student_id    BIGINT UNSIGNED NULL,                      -- for parent / student logins
  password_hash VARCHAR(255) NOT NULL,
  status        ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  last_login_at DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id),
  FOREIGN KEY (role_id)   REFERENCES roles(id),
  UNIQUE KEY uq_school_email (school_id, email),
  UNIQUE KEY uq_school_phone (school_id, phone)
) ENGINE=InnoDB;

-- Leads for BDE / telecaller
CREATE TABLE leads (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_name  VARCHAR(150) NOT NULL,
  contact_name VARCHAR(120) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  email        VARCHAR(150) NULL,
  city         VARCHAR(80)  NOT NULL,
  students     INT UNSIGNED NULL,
  source       VARCHAR(30)  NOT NULL,
  plan_id      SMALLINT UNSIGNED NULL,
  owner_id     INT UNSIGNED NOT NULL,                      -- BDE / telecaller (users.id)
  stage        ENUM('New','Contacted','Demo Scheduled','Proposal Sent','Negotiation','Won','Lost') NOT NULL DEFAULT 'New',
  follow_up_on DATE NULL,
  school_id    INT UNSIGNED NULL,                          -- set when the lead is onboarded as a school
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id)  REFERENCES users(id),
  FOREIGN KEY (school_id) REFERENCES schools(id),
  INDEX ix_owner_stage (owner_id, stage),
  INDEX ix_followup (follow_up_on)
) ENGINE=InnoDB;

CREATE TABLE lead_notes (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lead_id    INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NOT NULL,
  note       VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- School level: classes, sections, students (all keyed by school_id)
-- ---------------------------------------------------------------------
CREATE TABLE classes (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id  INT UNSIGNED NOT NULL,
  name       VARCHAR(20) NOT NULL,                         -- 'Nursery', '1' … '12'
  sort_order TINYINT NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id),
  UNIQUE KEY uq_class (school_id, name)
) ENGINE=InnoDB;

CREATE TABLE sections (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id  INT UNSIGNED NOT NULL,
  class_id   INT UNSIGNED NOT NULL,
  name       VARCHAR(10) NOT NULL,                         -- 'A', 'B'
  capacity   SMALLINT UNSIGNED NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id),
  FOREIGN KEY (class_id)  REFERENCES classes(id),
  UNIQUE KEY uq_section (class_id, name),
  INDEX ix_school (school_id)
) ENGINE=InnoDB;

CREATE TABLE students (                                    -- one row per child, for life
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid           CHAR(9)  NOT NULL UNIQUE,                  -- 'EWT000123'  permanent, platform-wide
  school_id     INT UNSIGNED NOT NULL,
  admission_no  VARCHAR(20) NOT NULL,                      -- 'SPS/2024/0142' permanent within the school
  name          VARCHAR(120) NOT NULL,
  gender        ENUM('Male','Female','Other') NOT NULL,
  dob           DATE NOT NULL,
  guardian_name VARCHAR(120) NULL,
  guardian_phone VARCHAR(20) NULL,
  admitted_on   DATE NOT NULL,
  status        ENUM('Active','Left','Alumni') NOT NULL DEFAULT 'Active',
  FOREIGN KEY (school_id) REFERENCES schools(id),
  UNIQUE KEY uq_admission (school_id, admission_no),
  INDEX ix_school_name (school_id, name)
) ENGINE=InnoDB;

CREATE TABLE student_enrollments (                         -- one row per student per session
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_yearly_id VARCHAR(16) NOT NULL UNIQUE,           -- 'SPS2627-0142'  NEW every session
  student_id        BIGINT UNSIGNED NOT NULL,
  school_id         INT UNSIGNED NOT NULL,
  session_id        SMALLINT UNSIGNED NOT NULL,
  class_id          INT UNSIGNED NOT NULL,
  section_id        INT UNSIGNED NOT NULL,
  roll_no           SMALLINT UNSIGNED NOT NULL,
  status            ENUM('Studying','Promoted','Detained','Passed out','Left') NOT NULL DEFAULT 'Studying',
  attendance_pct    DECIMAL(5,2) NULL,                     -- cached; real data in attendance
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (school_id)  REFERENCES schools(id),
  FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  FOREIGN KEY (class_id)   REFERENCES classes(id),
  FOREIGN KEY (section_id) REFERENCES sections(id),
  UNIQUE KEY uq_student_session (student_id, session_id),  -- one class per student per year
  UNIQUE KEY uq_roll (school_id, session_id, section_id, roll_no),
  INDEX ix_class_section (school_id, session_id, class_id, section_id)
) ENGINE=InnoDB;

-- Generates yearly IDs safely: one counter per school per session
CREATE TABLE id_sequences (
  school_id  INT UNSIGNED NOT NULL,
  session_id SMALLINT UNSIGNED NOT NULL,
  last_seq   INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (school_id, session_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Results
-- ---------------------------------------------------------------------
CREATE TABLE subjects (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id INT UNSIGNED NOT NULL,
  name      VARCHAR(60) NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id),
  UNIQUE KEY uq_subject (school_id, name)
) ENGINE=InnoDB;

CREATE TABLE exams (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id  INT UNSIGNED NOT NULL,
  session_id SMALLINT UNSIGNED NOT NULL,
  name       VARCHAR(60) NOT NULL,                         -- 'Mid-term', 'Final'
  weight_pct DECIMAL(5,2) NULL,
  starts_on  DATE NULL,
  FOREIGN KEY (school_id)  REFERENCES schools(id),
  FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  UNIQUE KEY uq_exam (school_id, session_id, name)
) ENGINE=InnoDB;

CREATE TABLE exam_results (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id  BIGINT UNSIGNED NOT NULL,
  exam_id        INT UNSIGNED NOT NULL,
  subject_id     INT UNSIGNED NOT NULL,
  marks_obtained DECIMAL(5,2) NOT NULL,
  max_marks      DECIMAL(5,2) NOT NULL DEFAULT 100,
  grade          VARCHAR(3) NULL,
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id),
  FOREIGN KEY (exam_id)       REFERENCES exams(id),
  FOREIGN KEY (subject_id)    REFERENCES subjects(id),
  UNIQUE KEY uq_result (enrollment_id, exam_id, subject_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Fees
-- ---------------------------------------------------------------------
CREATE TABLE fee_heads (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id INT UNSIGNED NOT NULL,
  name      VARCHAR(60) NOT NULL,                          -- Tuition, Transport, Activities …
  FOREIGN KEY (school_id) REFERENCES schools(id),
  UNIQUE KEY uq_head (school_id, name)
) ENGINE=InnoDB;

CREATE TABLE fee_structure (                               -- class-wise fee for a session
  school_id   INT UNSIGNED NOT NULL,
  session_id  SMALLINT UNSIGNED NOT NULL,
  class_id    INT UNSIGNED NOT NULL,
  fee_head_id INT UNSIGNED NOT NULL,
  amount      DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (school_id, session_id, class_id, fee_head_id),
  FOREIGN KEY (class_id)    REFERENCES classes(id),
  FOREIGN KEY (fee_head_id) REFERENCES fee_heads(id)
) ENGINE=InnoDB;

CREATE TABLE student_fees (                                -- what each student owes this year
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  fee_head_id   INT UNSIGNED NOT NULL,
  amount        DECIMAL(10,2) NOT NULL,
  concession    DECIMAL(10,2) NOT NULL DEFAULT 0,
  due_on        DATE NOT NULL,
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id),
  FOREIGN KEY (fee_head_id)   REFERENCES fee_heads(id),
  UNIQUE KEY uq_fee (enrollment_id, fee_head_id, due_on)
) ENGINE=InnoDB;

CREATE TABLE fee_payments (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receipt_no    VARCHAR(24) NOT NULL,
  school_id     INT UNSIGNED NOT NULL,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  amount        DECIMAL(10,2) NOT NULL,
  paid_on       DATE NOT NULL,
  mode          VARCHAR(20) NOT NULL,
  reference     VARCHAR(60) NULL,
  FOREIGN KEY (school_id)     REFERENCES schools(id),
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id),
  UNIQUE KEY uq_receipt (school_id, receipt_no),
  INDEX ix_enrollment (enrollment_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Attendance
-- ---------------------------------------------------------------------
CREATE TABLE attendance (
  enrollment_id BIGINT UNSIGNED NOT NULL,
  att_date      DATE NOT NULL,
  status        ENUM('P','A','L','H') NOT NULL,            -- present, absent, leave, holiday
  PRIMARY KEY (enrollment_id, att_date),
  FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Starter data
-- ---------------------------------------------------------------------
INSERT INTO plans (name, annual_price, student_limit) VALUES
 ('Basic', 24999, 300), ('Standard', 59999, 1000), ('Premium', 119999, 3000), ('Enterprise', 249999, NULL);

INSERT INTO module_types (module_key, name, description, built_in) VALUES
 ('attendance','Attendance','Daily student and staff attendance',1),
 ('exam','Exam Management','Exam schedule, marks entry, report cards',1),
 ('fees','Fee Management','Fee structure, collection and receipts',1),
 ('timetable','Timetable','Class and teacher timetables',1),
 ('library','Library','Books, issue and return',1),
 ('transport','Transport','Routes, vehicles, bus attendance',1),
 ('hostel','Hostel','Rooms and allocation',1),
 ('communication','Communication','SMS, notices, WhatsApp',1);

INSERT INTO roles (role_key, name, scope) VALUES
 ('super_admin','Super Admin','platform'), ('accounts','Accounts','platform'), ('bde','BDE','platform'),
 ('telecaller','Telecaller','platform'), ('support','Support','platform'),
 ('school_admin','School Admin','school'), ('teacher','Teacher','school'), ('parent','Parent','school'), ('student','Student','school');
