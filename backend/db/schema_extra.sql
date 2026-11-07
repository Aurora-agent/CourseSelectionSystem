-- ===========================================================================
-- 学生选课与成绩管理系统 —— 高级数据库对象
--
-- 本文件由 Django 迁移 apps/db/migrations/0001_schema_extra.py 通过 RunSQL 执行。
-- 内容与 docs/database.md 第 5、6、7 节一一对应：
--   * 9 个视图
--   * 2 个选课/退课函数
--   * 容量、同学期同课程、三重时间冲突、重修资格、开班条件、成绩项归属、
--     权重和等触发器
--   * 教室冲突 EXCLUDE 约束
-- ===========================================================================

-- 教室冲突 EXCLUDE 约束需要 btree_gist。
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ===========================================================================
-- 5. 视图
-- ===========================================================================

-- 5.1 选课总评：一行一条 status='selected' 的选课。
CREATE OR REPLACE VIEW v_enrollment_total AS
SELECT t.enrollment_id,
       t.student_id,
       t.teaching_class_id,
       t.course_id,
       t.semester_id,
       t.grade_item_count,
       t.graded_item_count,
       t.total_score,
       CASE WHEN t.total_score IS NULL THEN NULL ELSE t.total_score >= 60 END AS is_pass
FROM (
    SELECT e.id AS enrollment_id,
           e.student_id,
           e.teaching_class_id,
           tc.course_id,
           tc.semester_id,
           COUNT(DISTINCT gi.id)::int AS grade_item_count,
           COUNT(DISTINCT g.id)::int AS graded_item_count,
           CASE
               WHEN COUNT(DISTINCT gi.id) > 0
                    AND COUNT(DISTINCT g.id) = COUNT(DISTINCT gi.id)
               THEN ROUND(SUM(g.score * gi.weight / 100.0), 2)
               ELSE NULL::numeric
           END AS total_score
    FROM enrollment e
    JOIN teaching_class tc ON tc.id = e.teaching_class_id
    LEFT JOIN grade_item gi ON gi.teaching_class_id = tc.id
    LEFT JOIN grade g ON g.enrollment_id = e.id AND g.grade_item_id = gi.id
    WHERE e.status = 'selected'
    GROUP BY e.id, e.student_id, e.teaching_class_id, tc.course_id, tc.semester_id
) t;

-- 5.2 学期内课程最高合格成绩。
CREATE OR REPLACE VIEW v_student_semester_course_best AS
SELECT student_id,
       semester_id,
       course_id,
       MAX(total_score) AS best_score
FROM v_enrollment_total
WHERE is_pass IS TRUE
GROUP BY student_id, semester_id, course_id;

-- 5.3 全部学期课程最高合格成绩（重修只算最高一次）。
CREATE OR REPLACE VIEW v_student_course_best AS
SELECT DISTINCT ON (student_id, course_id)
       student_id,
       course_id,
       total_score AS best_score,
       semester_id AS best_semester_id
FROM v_enrollment_total
WHERE is_pass IS TRUE
ORDER BY student_id, course_id, total_score DESC, semester_id DESC;

-- 5.4 学生平均分：学期口径与全部学期口径并集。
CREATE OR REPLACE VIEW v_student_avg_score AS
SELECT student_id,
       semester_id,
       'semester'::text AS scope,
       ROUND(AVG(best_score), 2) AS avg_score,
       COUNT(*)::int AS course_count
FROM v_student_semester_course_best
GROUP BY student_id, semester_id
UNION ALL
SELECT student_id,
       NULL::bigint AS semester_id,
       'all'::text AS scope,
       ROUND(AVG(best_score), 2) AS avg_score,
       COUNT(*)::int AS course_count
FROM v_student_course_best
GROUP BY student_id;

-- 5.5 班内成绩排名。
CREATE OR REPLACE VIEW v_class_score_rank AS
SELECT et.teaching_class_id,
       et.student_id,
       s.student_no,
       s.name AS student_name,
       et.total_score,
       RANK() OVER (
           PARTITION BY et.teaching_class_id
           ORDER BY et.total_score DESC
       ) AS rank_no
FROM v_enrollment_total et
JOIN student s ON s.id = et.student_id
WHERE et.total_score IS NOT NULL;

-- 5.6 学生课表：一行一个排课时段。
CREATE OR REPLACE VIEW v_student_timetable AS
SELECT e.student_id,
       e.id AS enrollment_id,
       tc.semester_id,
       tc.id AS teaching_class_id,
       tc.class_code,
       c.code AS course_code,
       c.name AS course_name,
       t.name AS teacher_name,
       cs.weekday,
       cs.period_start,
       cs.period_end,
       cs.week_start,
       cs.week_end,
       cr.building || '-' || cr.room_no AS classroom
FROM enrollment e
JOIN teaching_class tc ON tc.id = e.teaching_class_id
JOIN course c ON c.id = tc.course_id
LEFT JOIN teacher t ON t.id = tc.teacher_id
JOIN class_schedule cs ON cs.teaching_class_id = tc.id
JOIN classroom cr ON cr.id = cs.classroom_id
WHERE e.status = 'selected';

-- 5.7 教师课表。
CREATE OR REPLACE VIEW v_teacher_timetable AS
SELECT tc.teacher_id,
       tc.semester_id,
       tc.id AS teaching_class_id,
       tc.class_code,
       c.code AS course_code,
       c.name AS course_name,
       cs.weekday,
       cs.period_start,
       cs.period_end,
       cs.week_start,
       cs.week_end,
       cr.building || '-' || cr.room_no AS classroom
FROM teaching_class tc
JOIN course c ON c.id = tc.course_id
JOIN class_schedule cs ON cs.teaching_class_id = tc.id
JOIN classroom cr ON cr.id = cs.classroom_id
WHERE tc.teacher_id IS NOT NULL;

-- 5.8 教学班选课人数与余量。
CREATE OR REPLACE VIEW v_class_enrollment AS
SELECT tc.id AS teaching_class_id,
       tc.class_code,
       tc.course_id,
       tc.semester_id,
       tc.capacity,
       COUNT(e.id) FILTER (WHERE e.status = 'selected')::int AS selected_count,
       (tc.capacity - COUNT(e.id) FILTER (WHERE e.status = 'selected'))::int AS remaining,
       tc.status
FROM teaching_class tc
LEFT JOIN enrollment e ON e.teaching_class_id = tc.id
GROUP BY tc.id;

-- 5.9 课程选课人数（按学期）。
CREATE OR REPLACE VIEW v_course_enrollment AS
SELECT c.id AS course_id,
       c.code AS course_code,
       c.name AS course_name,
       tc.semester_id,
       COUNT(DISTINCT tc.id)::int AS class_count,
       COUNT(e.id) FILTER (WHERE e.status = 'selected')::int AS selected_count
FROM course c
JOIN teaching_class tc ON tc.course_id = c.id
LEFT JOIN enrollment e ON e.teaching_class_id = tc.id
GROUP BY c.id, tc.semester_id;

-- ===========================================================================
-- 6. 函数
-- ===========================================================================

-- 6.1 选课唯一写入路径。
CREATE OR REPLACE FUNCTION fn_select_class(
    p_student_id bigint,
    p_teaching_class_id bigint
) RETURNS bigint
LANGUAGE plpgsql
AS $$
DECLARE
    v_class          teaching_class%ROWTYPE;
    v_student        student%ROWTYPE;
    v_selected_count integer;
    v_best_score     numeric;
    v_type           varchar(10) := 'normal';
    v_enrollment_id  bigint;
BEGIN
    -- 先锁教学班（容量），再锁学生（串行化同一学生的并发选课）。
    SELECT * INTO v_class
    FROM teaching_class
    WHERE id = p_teaching_class_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND|教学班不存在';
    END IF;

    SELECT * INTO v_student
    FROM student
    WHERE id = p_student_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND|学生不存在';
    END IF;

    IF NOT v_student.is_active THEN
        RAISE EXCEPTION 'STUDENT_INACTIVE|学生已停用';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM account a
        WHERE a.student_id = p_student_id AND a.is_active
    ) THEN
        RAISE EXCEPTION 'STUDENT_INACTIVE|学生账号已停用';
    END IF;

    IF v_class.status <> 'open' THEN
        RAISE EXCEPTION 'CLASS_NOT_OPEN|教学班未开放选课';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM semester s
        WHERE s.id = v_class.semester_id
          AND now() >= s.select_start
          AND now() <= s.select_end
    ) THEN
        RAISE EXCEPTION 'SELECT_WINDOW_CLOSED|不在选课窗口内';
    END IF;

    IF EXISTS (
        SELECT 1 FROM enrollment e
        WHERE e.student_id = p_student_id
          AND e.teaching_class_id = p_teaching_class_id
          AND e.status = 'selected'
    ) THEN
        RAISE EXCEPTION 'DUPLICATE_CLASS|已选该教学班';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM enrollment e
        JOIN teaching_class tc ON tc.id = e.teaching_class_id
        WHERE e.student_id = p_student_id
          AND e.status = 'selected'
          AND tc.semester_id = v_class.semester_id
          AND tc.course_id = v_class.course_id
          AND tc.id <> p_teaching_class_id
    ) THEN
        RAISE EXCEPTION 'SAME_COURSE_SELECTED|同一学期已选该课程其他教学班';
    END IF;

    SELECT COUNT(*) INTO v_selected_count
    FROM enrollment
    WHERE teaching_class_id = p_teaching_class_id AND status = 'selected';
    IF v_selected_count >= v_class.capacity THEN
        RAISE EXCEPTION 'CLASS_FULL|教学班已满';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM class_schedule ns
        JOIN class_schedule os
          ON os.weekday = ns.weekday
         AND int4range(os.period_start::int, os.period_end::int + 1)
             && int4range(ns.period_start::int, ns.period_end::int + 1)
         AND int4range(os.week_start::int, os.week_end::int + 1)
             && int4range(ns.week_start::int, ns.week_end::int + 1)
        JOIN enrollment e
          ON e.teaching_class_id = os.teaching_class_id
         AND e.status = 'selected'
        JOIN teaching_class otc ON otc.id = e.teaching_class_id
        WHERE ns.teaching_class_id = p_teaching_class_id
          AND e.student_id = p_student_id
          AND otc.semester_id = v_class.semester_id
          AND e.teaching_class_id <> p_teaching_class_id
    ) THEN
        RAISE EXCEPTION 'TIME_CONFLICT|与已选课程时间冲突';
    END IF;

    -- 重修资格：历史最高合格总评 >= 60 拒绝；有不及格完整总评则标记重修。
    SELECT MAX(total_score) INTO v_best_score
    FROM v_enrollment_total
    WHERE student_id = p_student_id
      AND course_id = v_class.course_id
      AND total_score IS NOT NULL;

    IF v_best_score IS NOT NULL THEN
        IF v_best_score >= 60 THEN
            RAISE EXCEPTION 'ALREADY_PASSED|该课程已合格，不能重修';
        ELSE
            v_type := 'retake';
        END IF;
    ELSE
        v_type := 'normal';
    END IF;

    INSERT INTO enrollment (
        student_id, teaching_class_id, status, type, selected_at, dropped_at
    ) VALUES (
        p_student_id, p_teaching_class_id, 'selected', v_type, now(), NULL
    )
    RETURNING id INTO v_enrollment_id;

    RETURN v_enrollment_id;
END;
$$;

-- 6.2 退课唯一写入路径。
CREATE OR REPLACE FUNCTION fn_drop_class(
    p_student_id bigint,
    p_teaching_class_id bigint
) RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_enrollment enrollment%ROWTYPE;
    v_deadline   timestamptz;
BEGIN
    SELECT * INTO v_enrollment
    FROM enrollment
    WHERE student_id = p_student_id
      AND teaching_class_id = p_teaching_class_id
      AND status = 'selected'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_ENROLLED|未选修该教学班';
    END IF;

    SELECT s.drop_deadline INTO v_deadline
    FROM teaching_class tc
    JOIN semester s ON s.id = tc.semester_id
    WHERE tc.id = p_teaching_class_id;

    IF now() > v_deadline THEN
        RAISE EXCEPTION 'DROP_WINDOW_CLOSED|已超过退课截止时间';
    END IF;

    UPDATE enrollment
    SET status = 'dropped', dropped_at = now()
    WHERE id = v_enrollment.id;
END;
$$;

-- ===========================================================================
-- 7. 触发器与硬约束
-- ===========================================================================

-- 7.1 同一教学班的两条排课不能在同一星期、节次区间和周次区间上重叠。
CREATE OR REPLACE FUNCTION fn_schedule_self_conflict() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM class_schedule s
        WHERE s.teaching_class_id = NEW.teaching_class_id
          AND s.id IS DISTINCT FROM NEW.id
          AND s.weekday = NEW.weekday
          AND int4range(s.period_start::int, s.period_end::int + 1)
              && int4range(NEW.period_start::int, NEW.period_end::int + 1)
          AND int4range(s.week_start::int, s.week_end::int + 1)
              && int4range(NEW.week_start::int, NEW.week_end::int + 1)
    ) THEN
        RAISE EXCEPTION 'TIME_CONFLICT|同一教学班的排课时间重叠';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedule_self_conflict ON class_schedule;
CREATE TRIGGER trg_schedule_self_conflict
BEFORE INSERT OR UPDATE ON class_schedule
FOR EACH ROW EXECUTE FUNCTION fn_schedule_self_conflict();

-- 7.2 教师同一学期不能有两个时间重叠的教学班（忽略 cancelled）。
CREATE OR REPLACE FUNCTION fn_schedule_teacher_conflict() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_teacher  bigint;
    v_semester bigint;
    v_status   varchar(10);
BEGIN
    SELECT tc.teacher_id, tc.semester_id, tc.status
      INTO v_teacher, v_semester, v_status
    FROM teaching_class tc
    WHERE tc.id = NEW.teaching_class_id;

    IF v_status = 'cancelled' OR v_teacher IS NULL THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM class_schedule os
        JOIN teaching_class otc ON otc.id = os.teaching_class_id
        WHERE otc.teacher_id = v_teacher
          AND otc.semester_id = v_semester
          AND otc.status <> 'cancelled'
          AND otc.id <> NEW.teaching_class_id
          AND os.weekday = NEW.weekday
          AND int4range(os.period_start::int, os.period_end::int + 1)
              && int4range(NEW.period_start::int, NEW.period_end::int + 1)
          AND int4range(os.week_start::int, os.week_end::int + 1)
              && int4range(NEW.week_start::int, NEW.week_end::int + 1)
    ) THEN
        RAISE EXCEPTION 'TEACHER_CONFLICT|教师在该时段已有其他教学班';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedule_teacher_conflict ON class_schedule;
CREATE TRIGGER trg_schedule_teacher_conflict
BEFORE INSERT OR UPDATE ON class_schedule
FOR EACH ROW EXECUTE FUNCTION fn_schedule_teacher_conflict();

-- 7.3 教学班已有学生选课时，修改排课不能导致这些学生与其他课程冲突。
CREATE OR REPLACE FUNCTION fn_schedule_student_conflict() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_semester bigint;
    v_status   varchar(10);
BEGIN
    SELECT tc.semester_id, tc.status
      INTO v_semester, v_status
    FROM teaching_class tc
    WHERE tc.id = NEW.teaching_class_id;

    IF v_status = 'cancelled' THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM enrollment e
        JOIN class_schedule os ON os.teaching_class_id = e.teaching_class_id
        JOIN teaching_class otc ON otc.id = e.teaching_class_id
        WHERE e.status = 'selected'
          AND e.teaching_class_id <> NEW.teaching_class_id
          AND otc.semester_id = v_semester
          AND e.student_id IN (
              SELECT e2.student_id
              FROM enrollment e2
              WHERE e2.teaching_class_id = NEW.teaching_class_id
                AND e2.status = 'selected'
          )
          AND os.weekday = NEW.weekday
          AND int4range(os.period_start::int, os.period_end::int + 1)
              && int4range(NEW.period_start::int, NEW.period_end::int + 1)
          AND int4range(os.week_start::int, os.week_end::int + 1)
              && int4range(NEW.week_start::int, NEW.week_end::int + 1)
    ) THEN
        RAISE EXCEPTION 'TIME_CONFLICT|修改排课会导致已选学生时间冲突';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedule_student_conflict ON class_schedule;
CREATE TRIGGER trg_schedule_student_conflict
BEFORE INSERT OR UPDATE ON class_schedule
FOR EACH ROW EXECUTE FUNCTION fn_schedule_student_conflict();

-- 7.4 选课容量兜底（锁定教学班行，防止并发超容量）。
CREATE OR REPLACE FUNCTION fn_enrollment_capacity() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_capacity integer;
    v_count    integer;
BEGIN
    IF NEW.status = 'selected' THEN
        SELECT capacity INTO v_capacity
        FROM teaching_class
        WHERE id = NEW.teaching_class_id
        FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'NOT_FOUND|教学班不存在';
        END IF;

        SELECT COUNT(*) INTO v_count
        FROM enrollment
        WHERE teaching_class_id = NEW.teaching_class_id
          AND status = 'selected'
          AND id IS DISTINCT FROM NEW.id;

        IF v_count >= v_capacity THEN
            RAISE EXCEPTION 'CLASS_FULL|教学班已满';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enrollment_capacity ON enrollment;
CREATE TRIGGER trg_enrollment_capacity
BEFORE INSERT OR UPDATE OF status ON enrollment
FOR EACH ROW EXECUTE FUNCTION fn_enrollment_capacity();

-- 7.5 同一学生同一学期同一课程只能有一个 selected 教学班。
CREATE OR REPLACE FUNCTION fn_enrollment_same_course() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'selected' AND EXISTS (
        SELECT 1
        FROM enrollment e
        JOIN teaching_class etc ON etc.id = e.teaching_class_id
        JOIN teaching_class ntc ON ntc.id = NEW.teaching_class_id
        WHERE e.student_id = NEW.student_id
          AND e.status = 'selected'
          AND e.id IS DISTINCT FROM NEW.id
          AND etc.semester_id = ntc.semester_id
          AND etc.course_id = ntc.course_id
    ) THEN
        RAISE EXCEPTION 'SAME_COURSE_SELECTED|同一学期只能选择同一课程的一个教学班';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enrollment_same_course ON enrollment;
CREATE TRIGGER trg_enrollment_same_course
BEFORE INSERT OR UPDATE OF status ON enrollment
FOR EACH ROW EXECUTE FUNCTION fn_enrollment_same_course();

-- 7.6 学生时间冲突兜底。
CREATE OR REPLACE FUNCTION fn_enrollment_time_conflict() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'selected' AND EXISTS (
        SELECT 1
        FROM enrollment e
        JOIN class_schedule os ON os.teaching_class_id = e.teaching_class_id
        JOIN class_schedule ns ON ns.teaching_class_id = NEW.teaching_class_id
        JOIN teaching_class otc ON otc.id = e.teaching_class_id
        JOIN teaching_class ntc ON ntc.id = NEW.teaching_class_id
        WHERE e.student_id = NEW.student_id
          AND e.status = 'selected'
          AND e.id IS DISTINCT FROM NEW.id
          AND e.teaching_class_id <> NEW.teaching_class_id
          AND otc.semester_id = ntc.semester_id
          AND os.weekday = ns.weekday
          AND int4range(os.period_start::int, os.period_end::int + 1)
              && int4range(ns.period_start::int, ns.period_end::int + 1)
          AND int4range(os.week_start::int, os.week_end::int + 1)
              && int4range(ns.week_start::int, ns.week_end::int + 1)
    ) THEN
        RAISE EXCEPTION 'TIME_CONFLICT|与已选课程时间冲突';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enrollment_time_conflict ON enrollment;
CREATE TRIGGER trg_enrollment_time_conflict
BEFORE INSERT OR UPDATE OF status ON enrollment
FOR EACH ROW EXECUTE FUNCTION fn_enrollment_time_conflict();

-- 7.7 重修资格兜底：已合格拒绝；有不及格完整总评则标记 retake。
CREATE OR REPLACE FUNCTION fn_enrollment_retake() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_course_id  bigint;
    v_best_score numeric;
BEGIN
    IF NEW.status = 'selected' THEN
        SELECT tc.course_id INTO v_course_id
        FROM teaching_class tc
        WHERE tc.id = NEW.teaching_class_id;

        SELECT MAX(total_score) INTO v_best_score
        FROM v_enrollment_total
        WHERE student_id = NEW.student_id
          AND course_id = v_course_id
          AND total_score IS NOT NULL;

        IF v_best_score IS NULL THEN
            NEW.type := 'normal';
        ELSIF v_best_score >= 60 THEN
            RAISE EXCEPTION 'ALREADY_PASSED|该课程已合格，不能重修';
        ELSE
            NEW.type := 'retake';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enrollment_retake ON enrollment;
CREATE TRIGGER trg_enrollment_retake
BEFORE INSERT OR UPDATE OF status ON enrollment
FOR EACH ROW EXECUTE FUNCTION fn_enrollment_retake();

-- 7.8 教学班状态与容量保护。
CREATE OR REPLACE FUNCTION fn_class_status_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_selected integer;
BEGIN
    IF NEW.status = 'open' THEN
        IF NEW.teacher_id IS NULL THEN
            RAISE EXCEPTION 'CLASS_NOT_READY|教学班缺少主讲教师';
        END IF;
        IF TG_OP = 'INSERT' THEN
            RAISE EXCEPTION 'CLASS_NOT_READY|请先保存为草稿并配置排课，再置为开放';
        END IF;
        IF NOT EXISTS (
            SELECT 1 FROM class_schedule WHERE teaching_class_id = NEW.id
        ) THEN
            RAISE EXCEPTION 'CLASS_NOT_READY|教学班缺少排课';
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        SELECT COUNT(*) INTO v_selected
        FROM enrollment
        WHERE teaching_class_id = NEW.id AND status = 'selected';

        IF v_selected > 0 THEN
            IF NEW.status IN ('closed', 'cancelled') THEN
                RAISE EXCEPTION 'CLASS_HAS_ENROLLMENTS|教学班已有选课记录，不能关闭或取消';
            END IF;
            IF NEW.capacity < v_selected THEN
                RAISE EXCEPTION 'CAPACITY_BELOW_ENROLLED|容量不能低于已选人数';
            END IF;
            IF NEW.course_id <> OLD.course_id OR NEW.semester_id <> OLD.semester_id THEN
                RAISE EXCEPTION 'CLASS_HAS_ENROLLMENTS|教学班已有选课记录，不能修改课程或学期';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_class_status_guard ON teaching_class;
CREATE TRIGGER trg_class_status_guard
BEFORE INSERT OR UPDATE ON teaching_class
FOR EACH ROW EXECUTE FUNCTION fn_class_status_guard();

-- 7.9 教师被分配到两个时间重叠的教学班时拒绝。
CREATE OR REPLACE FUNCTION fn_class_teacher_conflict() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.teacher_id IS NOT NULL
       AND NEW.status <> 'cancelled'
       AND EXISTS (
           SELECT 1
           FROM teaching_class otc
           JOIN class_schedule os ON os.teaching_class_id = otc.id
           JOIN class_schedule ns ON ns.teaching_class_id = NEW.id
           WHERE otc.teacher_id = NEW.teacher_id
             AND otc.semester_id = NEW.semester_id
             AND otc.status <> 'cancelled'
             AND otc.id <> NEW.id
             AND os.weekday = ns.weekday
             AND int4range(os.period_start::int, os.period_end::int + 1)
                 && int4range(ns.period_start::int, ns.period_end::int + 1)
             AND int4range(os.week_start::int, os.week_end::int + 1)
                 && int4range(ns.week_start::int, ns.week_end::int + 1)
       ) THEN
        RAISE EXCEPTION 'TEACHER_CONFLICT|教师在该时段已有其他教学班';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_class_teacher_conflict ON teaching_class;
CREATE TRIGGER trg_class_teacher_conflict
BEFORE INSERT OR UPDATE OF teacher_id ON teaching_class
FOR EACH ROW EXECUTE FUNCTION fn_class_teacher_conflict();

-- 7.10 成绩项必须属于选课所在的教学班。
CREATE OR REPLACE FUNCTION fn_grade_item_match() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_item_class   bigint;
    v_enroll_class bigint;
BEGIN
    SELECT gi.teaching_class_id INTO v_item_class
    FROM grade_item gi
    WHERE gi.id = NEW.grade_item_id;

    SELECT e.teaching_class_id INTO v_enroll_class
    FROM enrollment e
    WHERE e.id = NEW.enrollment_id;

    IF v_item_class IS DISTINCT FROM v_enroll_class THEN
        RAISE EXCEPTION 'GRADE_ITEM_MISMATCH|成绩项不属于该选课的教学班';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grade_item_match ON grade;
CREATE TRIGGER trg_grade_item_match
BEFORE INSERT OR UPDATE ON grade
FOR EACH ROW EXECUTE FUNCTION fn_grade_item_match();

-- 7.11 成绩项权重和必须为 100（事务提交时校验）。
CREATE OR REPLACE FUNCTION fn_grade_item_weight_check() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_class     bigint;
    v_total     numeric;
    v_item_count integer;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_class := OLD.teaching_class_id;
    ELSE
        v_class := NEW.teaching_class_id;
    END IF;

    SELECT COALESCE(SUM(weight), 0), COUNT(*)
      INTO v_total, v_item_count
    FROM grade_item
    WHERE teaching_class_id = v_class;

    IF v_item_count > 0 AND v_total <> 100 THEN
        RAISE EXCEPTION 'WEIGHT_SUM_INVALID|成绩项权重之和必须为 100（当前 %）', v_total;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_grade_item_weight ON grade_item;
CREATE CONSTRAINT TRIGGER trg_grade_item_weight
AFTER INSERT OR UPDATE OR DELETE ON grade_item
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION fn_grade_item_weight_check();

-- 7.12 教室冲突：同一教室、同一天、节次区间重叠、周次区间重叠即拒绝。
ALTER TABLE class_schedule DROP CONSTRAINT IF EXISTS ex_class_schedule_room;
ALTER TABLE class_schedule
ADD CONSTRAINT ex_class_schedule_room
EXCLUDE USING gist (
    classroom_id WITH =,
    weekday WITH =,
    int4range(period_start::int, period_end::int + 1) WITH &&,
    int4range(week_start::int, week_end::int + 1) WITH &&
);
