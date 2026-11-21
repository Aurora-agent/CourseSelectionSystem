-- ===========================================================================
-- 答辩/报告用查询（对应 docs/functional-list.md 的 Q01–Q09）
--
-- 在 psql 中执行：
--   \i backend/db/demo_queries.sql
-- 或直接复制单条 SQL。演示数据由 seed_demo 生成。
-- ===========================================================================

-- Q01 查询某学生本学期所选的教学班（多表连接）
SELECT tc.class_code,
       c.code AS course_code,
       c.name AS course_name,
       t.name AS teacher_name,
       s.academic_year,
       s.term,
       e.type,
       e.status
FROM enrollment e
JOIN teaching_class tc ON tc.id = e.teaching_class_id
JOIN course c ON c.id = tc.course_id
JOIN semester s ON s.id = tc.semester_id
LEFT JOIN teacher t ON t.id = tc.teacher_id
WHERE e.student_id = (SELECT id FROM student WHERE student_no = '2024001')
  AND e.status = 'selected'
  AND s.is_current
ORDER BY c.code;

-- Q02 查询某教师本学期承担的教学班及课程
SELECT tc.class_code,
       c.code AS course_code,
       c.name AS course_name,
       tc.capacity,
       tc.status,
       COUNT(e.id) FILTER (WHERE e.status = 'selected') AS selected_count
FROM teaching_class tc
JOIN course c ON c.id = tc.course_id
JOIN semester s ON s.id = tc.semester_id
LEFT JOIN enrollment e ON e.teaching_class_id = tc.id
WHERE tc.teacher_id = (SELECT id FROM teacher WHERE teacher_no = 'T001')
  AND s.is_current
GROUP BY tc.id, c.code, c.name
ORDER BY c.code, tc.class_code;

-- Q03 统计每门课程 / 每个教学班的选课人数
SELECT *
FROM v_class_enrollment
WHERE semester_id = (SELECT id FROM semester WHERE is_current)
ORDER BY class_code;

SELECT *
FROM v_course_enrollment
WHERE semester_id = (SELECT id FROM semester WHERE is_current)
ORDER BY course_code;

-- Q04 查询平均成绩排名前 10 的学生（只统计最高合格总评）
SELECT s.student_no,
       s.name,
       a.avg_score,
       a.course_count
FROM v_student_avg_score a
JOIN student s ON s.id = a.student_id
WHERE a.scope = 'all'
ORDER BY a.avg_score DESC, s.student_no
LIMIT 10;

-- Q05 查询某学生本学期课表（按周次过滤）
SELECT teaching_class_id,
       class_code,
       course_code,
       course_name,
       teacher_name,
       weekday,
       period_start,
       period_end,
       week_start,
       week_end,
       classroom
FROM v_student_timetable
WHERE student_id = (SELECT id FROM student WHERE student_no = '2024001')
  AND semester_id = (SELECT id FROM semester WHERE is_current)
  AND week_start <= 3
  AND week_end >= 3
ORDER BY weekday, period_start;

-- Q06 查询某教学班成绩名单与总评/班内排名
SELECT student_no,
       student_name,
       total_score,
       rank_no
FROM v_class_score_rank
WHERE teaching_class_id = (
    SELECT id FROM teaching_class WHERE class_code = '2026F-301038010-01'
)
ORDER BY rank_no;

-- Q07 查询某学生全部修读历史（含重修）
SELECT s.academic_year,
       s.term,
       c.code AS course_code,
       c.name AS course_name,
       tc.class_code,
       e.type,
       e.status,
       et.total_score,
       et.is_pass
FROM enrollment e
JOIN teaching_class tc ON tc.id = e.teaching_class_id
JOIN course c ON c.id = tc.course_id
JOIN semester s ON s.id = tc.semester_id
LEFT JOIN v_enrollment_total et ON et.enrollment_id = e.id
WHERE e.student_id = (SELECT id FROM student WHERE student_no = '2024001')
ORDER BY s.academic_year DESC, s.term DESC, c.code;

-- Q08 查询教师课表（按周次过滤）
SELECT semester_id,
       teaching_class_id,
       class_code,
       course_code,
       course_name,
       weekday,
       period_start,
       period_end,
       week_start,
       week_end,
       classroom
FROM v_teacher_timetable
WHERE teacher_id = (SELECT id FROM teacher WHERE teacher_no = 'T001')
  AND semester_id = (SELECT id FROM semester WHERE is_current)
  AND week_start <= 3
  AND week_end >= 3
ORDER BY weekday, period_start;

-- Q09 查询课程 / 教学班余量
SELECT class_code, capacity, selected_count, remaining, status
FROM v_class_enrollment
WHERE semester_id = (SELECT id FROM semester WHERE is_current)
ORDER BY remaining, class_code;

-- ===========================================================================
-- EXPLAIN 示例（报告中的索引效果）
-- ===========================================================================
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT * FROM enrollment
-- WHERE student_id = (SELECT id FROM student WHERE student_no = '2024001')
--   AND status = 'selected';

-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT * FROM grade WHERE enrollment_id = 1;

-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT * FROM class_schedule WHERE teaching_class_id = 2;

-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT * FROM class_schedule
-- WHERE weekday = 1 AND period_start <= 2 AND period_end >= 1;
