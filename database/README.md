# Database: Elexirweb Tech multi-school ERP

- `schema.sql`: the MySQL 8 / MariaDB tables, with indexes and starter data
- `queries.sql`: ready-to-use queries (fetch a student by yearly ID, results, fees, class/section lists, ID generation, module routing, receipt job)

```bash
mysql -u root -p -e "CREATE DATABASE ewt_erp CHARACTER SET utf8mb4"
mysql -u root -p ewt_erp < database/schema.sql
```

## How the IDs work

| ID | Example | Changes? | Where |
|---|---|---|---|
| School code | `SPS` | Never (super admin sets it) | `schools.code` |
| School web name | `sunrise-public-school` | Rarely | `schools.slug`: login link and custom folder name |
| Permanent student ID | `EWT000123` | Never, for life | `students.uid` |
| Admission number | `SPS/2024/0142` | Never | `students.admission_no` |
| **Yearly Student ID** | `SPS2627-0142` | **New every session** | `student_enrollments.student_yearly_id` |

The yearly ID is the school code, then the session short code (`2627`), then a 4-digit number from `id_sequences`. It is unique across the whole platform.

Results, fees and attendance are linked to the **enrollment** (one student in one session). So:
- the **yearly ID** fetches that year's class, section, results and fees (queries 1–3)
- the **permanent ID** fetches every year (query 4)

All school data carries `school_id`. Class and section lists use the index `(school_id, session_id, class_id, section_id)`.

## Tables

```mermaid
erDiagram
  schools ||--o{ classes : has
  classes ||--o{ sections : has
  schools ||--o{ students : admits
  students ||--o{ student_enrollments : "one per session"
  academic_sessions ||--o{ student_enrollments : in
  sections ||--o{ student_enrollments : "sits in"
  student_enrollments ||--o{ exam_results : gets
  exams ||--o{ exam_results : for
  subjects ||--o{ exam_results : in
  student_enrollments ||--o{ student_fees : owes
  student_enrollments ||--o{ fee_payments : pays
  student_enrollments ||--o{ attendance : marks
  schools ||--o{ subscription_receipts : billed
  packages ||--o{ schools : "billed on"
  packages ||--o{ package_cycles : allows
  academic_sessions ||--o{ subscription_receipts : for
  schools ||--o{ school_modules : sets
  module_types ||--o{ school_modules : "default or custom"
  roles ||--o{ users : has
  roles ||--o{ role_permissions : allows
  schools ||--o{ users : "staff, parents"
  users ||--o{ schools : "super admin onboards"
  schools ||--o{ guardians : has
  users |o--o| guardians : "parent login"
  guardians ||--o{ student_guardians : "is parent of"
  students ||--o{ student_guardians : "has guardians"
  schools ||--o{ school_sessions : "activates"
  users ||--o{ leads : owns
  leads ||--o{ lead_notes : has

  schools { int id PK  varchar code UK  varchar slug UK  varchar logo_url  tinyint session_start_month }
  students { bigint id PK  char uid UK  int school_id FK  varchar admission_no }
  users { int id PK  int school_id FK "NULL = platform"  smallint role_id FK  int created_by FK }
  guardians { bigint id PK  int school_id FK  int user_id FK "parent login"  varchar phone }
  student_guardians { bigint student_id PK  bigint guardian_id PK  enum relation  tinyint is_primary }
  student_enrollments { bigint id PK  varchar student_yearly_id UK  bigint student_id FK  int school_id FK  smallint session_id FK  int class_id FK  int section_id FK  smallint roll_no }
  module_types { smallint id PK  varchar module_key UK }
  school_modules { int school_id PK  smallint module_id PK  enum mode }
```

## Super admin → school admin → parents

| Level | Who | How it is stored | What they can see |
|---|---|---|---|
| 1. Platform | Super admin, accounts, BDE, telecaller, support | `users.school_id IS NULL`, role scope `platform` | Every school (filtered by role permissions) |
| 2. School | School admin, teachers, accountant | `users.school_id = <school>`, role scope `school` | Only rows with their `school_id` |
| 3. Family | Parents / guardians (and students) | `guardians` (school-scoped) with `user_id` → parent login; `student_guardians` links them to children | Only children linked in `student_guardians` |

- **Who created whom:** `schools.created_by` → the super admin/BDE who onboarded the school; `users.created_by` → the super admin who created the school admin, or the school admin who created a parent login; `guardians.created_by` → the school admin who added the parent.
- **Siblings and two parents:** one guardian can link to many students, and one student to many guardians (`relation`, `is_primary` for fee/notice contact, `can_pickup`, `gets_alerts`).
- **Parents without the app:** a guardian with `user_id = NULL` is still a contact; giving them a login just creates a `users` row with the `parent` role and fills `user_id`.
- **Access checks:** school users always filter by their `school_id`; parent requests always pass query 17 first. See queries 16–19.

## Billing (packages and cycles)

- `packages`: either **fixed** (`annual_price`, optional `student_limit`) or **per_student** (`rate_per_student`, `min_students`).
- `package_cycles`: the cycles each package allows (monthly 1, quarterly 3, half-yearly 6, yearly 12 months), with a % discount or extra charge for each.
- `schools.billing_cycle`, `student_basis` (`contract` uses `contracted_students`; `enrolled` counts that session's enrollments) and `package_id`.
- `subscription_receipts` keeps how each amount was worked out (students, rate, yearly price, adjustment), so changing a package never changes old receipts.

`amount = yearly price × months ÷ 12 × (1 + adjust_pct ÷ 100)`, then GST is added. See queries 12 and 13.

## Module routing (Default vs Custom)

`school_modules.mode = 'custom'` sends that school to `schools/{slug}/{module_key}/index.html`. Otherwise it goes to `modules/{module_key}/index.html` (query 10).

## School login pages

Each school's page is `login/school.html?s={slug}`. To give it a shorter address on your own server, use a rewrite rule.

Apache (`.htaccess`):
```apache
RewriteEngine On
RewriteRule ^([a-z0-9-]+)/login/?$ login/school.html?s=$1 [L,QSA]
```

nginx:
```nginx
location ~ ^/([a-z0-9-]+)/login/?$ { rewrite ^/([a-z0-9-]+)/login/?$ /login/school.html?s=$1 last; }
```

Then `https://your-domain/sunrise-public-school/login` opens Sunrise Public School's own login page.
