from pathlib import Path

from django.db import migrations

SQL_PATH = Path(__file__).resolve().parents[3] / "db" / "schema_extra.sql"

REVERSE_SQL = """
DROP TRIGGER IF EXISTS trg_schedule_self_conflict ON class_schedule;
DROP TRIGGER IF EXISTS trg_schedule_teacher_conflict ON class_schedule;
DROP TRIGGER IF EXISTS trg_schedule_student_conflict ON class_schedule;
DROP TRIGGER IF EXISTS trg_enrollment_capacity ON enrollment;
DROP TRIGGER IF EXISTS trg_enrollment_same_course ON enrollment;
DROP TRIGGER IF EXISTS trg_enrollment_time_conflict ON enrollment;
DROP TRIGGER IF EXISTS trg_enrollment_retake ON enrollment;
DROP TRIGGER IF EXISTS trg_class_status_guard ON teaching_class;
DROP TRIGGER IF EXISTS trg_class_teacher_conflict ON teaching_class;
DROP TRIGGER IF EXISTS trg_grade_item_match ON grade;
DROP TRIGGER IF EXISTS trg_grade_item_weight ON grade_item;

ALTER TABLE class_schedule DROP CONSTRAINT IF EXISTS ex_class_schedule_room;

DROP FUNCTION IF EXISTS fn_schedule_self_conflict() CASCADE;
DROP FUNCTION IF EXISTS fn_schedule_teacher_conflict() CASCADE;
DROP FUNCTION IF EXISTS fn_schedule_student_conflict() CASCADE;
DROP FUNCTION IF EXISTS fn_enrollment_capacity() CASCADE;
DROP FUNCTION IF EXISTS fn_enrollment_same_course() CASCADE;
DROP FUNCTION IF EXISTS fn_enrollment_time_conflict() CASCADE;
DROP FUNCTION IF EXISTS fn_enrollment_retake() CASCADE;
DROP FUNCTION IF EXISTS fn_class_status_guard() CASCADE;
DROP FUNCTION IF EXISTS fn_class_teacher_conflict() CASCADE;
DROP FUNCTION IF EXISTS fn_grade_item_match() CASCADE;
DROP FUNCTION IF EXISTS fn_grade_item_weight_check() CASCADE;
DROP FUNCTION IF EXISTS fn_select_class(bigint, bigint) CASCADE;
DROP FUNCTION IF EXISTS fn_drop_class(bigint, bigint) CASCADE;

DROP VIEW IF EXISTS v_student_avg_score CASCADE;
DROP VIEW IF EXISTS v_class_score_rank CASCADE;
DROP VIEW IF EXISTS v_student_course_best CASCADE;
DROP VIEW IF EXISTS v_student_semester_course_best CASCADE;
DROP VIEW IF EXISTS v_enrollment_total CASCADE;
DROP VIEW IF EXISTS v_student_timetable CASCADE;
DROP VIEW IF EXISTS v_teacher_timetable CASCADE;
DROP VIEW IF EXISTS v_class_enrollment CASCADE;
DROP VIEW IF EXISTS v_course_enrollment CASCADE;
"""


def load_sql():
    return SQL_PATH.read_text(encoding="utf-8")


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
        ("academics", "0001_initial"),
        ("teaching", "0001_initial"),
        ("enrollment", "0001_initial"),
        ("grades", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(sql=load_sql(), reverse_sql=REVERSE_SQL),
    ]
