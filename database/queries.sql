-- =====================================================================
--  Elexirweb Tech — common queries
--  :placeholders are bound by your backend (PDO, mysql2, etc.)
-- =====================================================================

-- 1. Fetch a student by THIS YEAR's Student ID (e.g. 'SPS2627-0142')
SELECT st.uid, st.admission_no, st.name, st.gender, st.dob, g.name AS guardian_name, g.phone AS guardian_phone,
       e.student_yearly_id, e.roll_no, e.status, e.attendance_pct,
       c.name AS class_name, sec.name AS section_name,
       s.id AS school_id, s.code AS school_code, s.name AS school_name,
       ses.label AS session
FROM student_enrollments e
JOIN students st          ON st.id  = e.student_id
JOIN classes c            ON c.id   = e.class_id
JOIN sections sec         ON sec.id = e.section_id
JOIN schools s            ON s.id   = e.school_id
JOIN academic_sessions ses ON ses.id = e.session_id
LEFT JOIN student_guardians sg ON sg.student_id = st.id AND sg.is_primary = 1
LEFT JOIN guardians g          ON g.id = sg.guardian_id
WHERE e.student_yearly_id = :yearly_id;

-- 2. That year's results (subject-wise, per exam)
SELECT x.name AS exam, sub.name AS subject, r.marks_obtained, r.max_marks, r.grade
FROM student_enrollments e
JOIN exam_results r ON r.enrollment_id = e.id
JOIN exams x        ON x.id = r.exam_id
JOIN subjects sub   ON sub.id = r.subject_id
WHERE e.student_yearly_id = :yearly_id
ORDER BY x.starts_on, sub.name;

-- 3. That year's fees: total, paid, balance
SELECT e.student_yearly_id,
       COALESCE(f.total, 0)                     AS total_fee,
       COALESCE(p.paid, 0)                      AS paid,
       COALESCE(f.total, 0) - COALESCE(p.paid, 0) AS balance
FROM student_enrollments e
LEFT JOIN (SELECT enrollment_id, SUM(amount - concession) AS total FROM student_fees GROUP BY enrollment_id) f ON f.enrollment_id = e.id
LEFT JOIN (SELECT enrollment_id, SUM(amount) AS paid FROM fee_payments GROUP BY enrollment_id) p ON p.enrollment_id = e.id
WHERE e.student_yearly_id = :yearly_id;

-- 4. Every year of one student (all yearly IDs) from the permanent ID
SELECT ses.label AS session, e.student_yearly_id, c.name AS class_name, sec.name AS section_name, e.roll_no, e.status
FROM students st
JOIN student_enrollments e ON e.student_id = st.id
JOIN academic_sessions ses ON ses.id = e.session_id
JOIN classes c  ON c.id = e.class_id
JOIN sections sec ON sec.id = e.section_id
WHERE st.uid = :uid
ORDER BY ses.start_year;

-- 5. Class + section list for a school and session (uses ix_class_section)
SELECT e.student_yearly_id, st.uid, st.name, e.roll_no
FROM student_enrollments e
JOIN students st ON st.id = e.student_id
WHERE e.school_id = :school_id AND e.session_id = :session_id
  AND e.class_id = :class_id AND e.section_id = :section_id
ORDER BY e.roll_no;

-- 6. Class & section strength for a school (school-wise, class-wise, section-wise)
SELECT c.name AS class_name, sec.name AS section_name, COUNT(*) AS students
FROM student_enrollments e
JOIN classes c    ON c.id = e.class_id
JOIN sections sec ON sec.id = e.section_id
WHERE e.school_id = :school_id AND e.session_id = :session_id
GROUP BY c.sort_order, c.name, sec.name
ORDER BY c.sort_order, sec.name;

-- 7. Platform-wide: students per school this session
SELECT s.code, s.name, COUNT(e.id) AS students
FROM schools s
LEFT JOIN student_enrollments e ON e.school_id = s.id AND e.session_id = :session_id
GROUP BY s.id ORDER BY students DESC;

-- 8. Create a new yearly Student ID safely (run inside a transaction)
--    Result looks like  SPS2627-0142  =  school code + session short code + '-' + 4-digit sequence
START TRANSACTION;
INSERT INTO id_sequences (school_id, session_id, last_seq) VALUES (:school_id, :session_id, 0)
  ON DUPLICATE KEY UPDATE last_seq = last_seq;
SELECT last_seq FROM id_sequences WHERE school_id = :school_id AND session_id = :session_id FOR UPDATE;
UPDATE id_sequences SET last_seq = last_seq + 1 WHERE school_id = :school_id AND session_id = :session_id;
SELECT CONCAT(s.code, ses.short_code, '-', LPAD(q.last_seq, 4, '0')) AS student_yearly_id
FROM id_sequences q
JOIN schools s ON s.id = q.school_id
JOIN academic_sessions ses ON ses.id = q.session_id
WHERE q.school_id = :school_id AND q.session_id = :session_id;
-- then INSERT INTO student_enrollments (...) using that ID
COMMIT;

-- 9. Promote a school to the next session (classes 1-9 move up; class 10 passes out)
--    Your backend loops over the rows below, creates a new yearly ID (query 8) for each,
--    and inserts a new student_enrollments row in :next_session_id.
SELECT e.id, e.student_id, e.section_id, c.sort_order
FROM student_enrollments e JOIN classes c ON c.id = e.class_id
WHERE e.school_id = :school_id AND e.session_id = :session_id AND e.status = 'Studying'
ORDER BY c.sort_order, e.section_id, e.roll_no;

-- 10. Which page should a module open for this school?  (Default vs Custom)
SELECT CASE WHEN sm.mode = 'custom'
            THEN CONCAT('schools/', s.slug, '/', m.module_key, '/index.html')
            ELSE CONCAT('modules/', m.module_key, '/index.html') END AS page_path
FROM schools s
JOIN module_types m ON m.module_key = :module_key
LEFT JOIN school_modules sm ON sm.school_id = s.id AND sm.module_id = m.id
WHERE s.id = :school_id;

-- 11. School login page data (logo, name, colour) by its web name
SELECT id, code, name, city, address, logo_url, brand_color, tagline, status
FROM schools WHERE slug = :slug;

-- 12. Price of one billing cycle for a school (before GST)
SELECT s.name, p.name AS package, s.billing_cycle, pc.months, pc.adjust_pct,
       CASE p.pricing_type
         WHEN 'fixed' THEN p.annual_price
         ELSE p.rate_per_student * GREATEST(
                IF(s.student_basis = 'enrolled',
                   (SELECT COUNT(*) FROM student_enrollments e WHERE e.school_id = s.id AND e.session_id = :session_id),
                   s.contracted_students),
                p.min_students)
       END AS annual_price,
       ROUND(CASE p.pricing_type
         WHEN 'fixed' THEN p.annual_price
         ELSE p.rate_per_student * GREATEST(
                IF(s.student_basis = 'enrolled',
                   (SELECT COUNT(*) FROM student_enrollments e WHERE e.school_id = s.id AND e.session_id = :session_id),
                   s.contracted_students),
                p.min_students)
       END * pc.months / 12 * (1 + pc.adjust_pct / 100)) AS amount_per_cycle
FROM schools s
JOIN packages p        ON p.id = s.package_id
JOIN package_cycles pc ON pc.package_id = p.id AND pc.billing_cycle = s.billing_cycle
WHERE s.id = :school_id;

-- 13. Schools whose billing cycle starts today (daily job creates their receipts)
--     A cycle starts every pc.months months from the school's session start month.
SELECT s.id, s.name, s.billing_cycle
FROM schools s
JOIN package_cycles pc ON pc.package_id = s.package_id AND pc.billing_cycle = s.billing_cycle
LEFT JOIN subscription_receipts r ON r.school_id = s.id AND r.period_start = CURDATE()
WHERE s.status = 'Active'
  AND DAY(CURDATE()) = 1
  AND MOD(MONTH(CURDATE()) - s.session_start_month + 12, pc.months) = 0
  AND r.id IS NULL;


-- 14. School configuration: active sessions and the class/section matrix for one session
SELECT s.label, ss.is_active, ss.activated_on
FROM school_sessions ss JOIN academic_sessions s ON s.id = ss.session_id
WHERE ss.school_id = 1 ORDER BY s.start_year DESC;

SELECT c.name AS class_name, sec.name AS section, sc.is_active AS class_on, xs.is_active AS section_on,
       COALESCE(xs.capacity, sec.capacity) AS capacity,
       (SELECT COUNT(*) FROM student_enrollments e
         WHERE e.school_id = 1 AND e.session_id = 3 AND e.section_id = sec.id) AS students
FROM classes c
JOIN sections sec              ON sec.class_id = c.id
LEFT JOIN session_classes sc   ON sc.class_id = c.id    AND sc.school_id = 1 AND sc.session_id = 3
LEFT JOIN session_sections xs  ON xs.section_id = sec.id AND xs.school_id = 1 AND xs.session_id = 3
WHERE c.school_id = 1
ORDER BY c.sort_order, sec.name;

-- 15. Activate a new session for a school, copying last session's running classes/sections
INSERT INTO school_sessions (school_id, session_id, is_active, activated_on) VALUES (1, 4, 1, CURDATE())
  ON DUPLICATE KEY UPDATE is_active = 1, activated_on = CURDATE(), deactivated_on = NULL;
INSERT IGNORE INTO session_classes (school_id, session_id, class_id, is_active)
  SELECT school_id, 4, class_id, is_active FROM session_classes WHERE school_id = 1 AND session_id = 3;
INSERT IGNORE INTO session_sections (school_id, session_id, section_id, is_active, capacity)
  SELECT school_id, 4, section_id, is_active, capacity FROM session_sections WHERE school_id = 1 AND session_id = 3;


-- 16. Parent login: all children of the logged-in parent (siblings), with this year's class
SELECT st.uid, st.name, c.name AS class_name, sec.name AS section, e.student_yearly_id, sg.relation
FROM guardians g
JOIN student_guardians sg       ON sg.guardian_id = g.id
JOIN students st                ON st.id = sg.student_id
LEFT JOIN student_enrollments e ON e.student_id = st.id
                               AND e.session_id = (SELECT id FROM academic_sessions WHERE is_current = 1)
LEFT JOIN classes c             ON c.id = e.class_id
LEFT JOIN sections sec          ON sec.id = e.section_id
WHERE g.user_id = :user_id;

-- 17. Can this parent see this student? (check on every parent API call)
SELECT 1 FROM guardians g JOIN student_guardians sg ON sg.guardian_id = g.id
WHERE g.user_id = :user_id AND sg.student_id = :student_id;

-- 18. School admin: parents of the school, with children count and app access
SELECT g.name, g.phone, COUNT(sg.student_id) AS children, (g.user_id IS NOT NULL) AS has_login
FROM guardians g LEFT JOIN student_guardians sg ON sg.guardian_id = g.id
WHERE g.school_id = :school_id
GROUP BY g.id ORDER BY g.name;

-- 19. Super admin: the whole chain per school (admins, parents, students, parent logins)
SELECT s.code, s.name, cu.name AS onboarded_by,
       (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id
         WHERE u.school_id = s.id AND r.role_key = 'school_admin')           AS admins,
       (SELECT COUNT(*) FROM guardians g WHERE g.school_id = s.id)           AS parents,
       (SELECT COUNT(*) FROM guardians g WHERE g.school_id = s.id AND g.user_id IS NOT NULL) AS parent_logins,
       (SELECT COUNT(*) FROM students st WHERE st.school_id = s.id AND st.status = 'Active') AS students
FROM schools s LEFT JOIN users cu ON cu.id = s.created_by
ORDER BY s.code;
