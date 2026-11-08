"""教学班相关的只读展示结构，供学生端和教师端复用。"""


def schedule_dict(schedule):
    return {
        "weekday": schedule.weekday,
        "period_start": schedule.period_start,
        "period_end": schedule.period_end,
        "week_start": schedule.week_start,
        "week_end": schedule.week_end,
        "classroom": f"{schedule.classroom.building}-{schedule.classroom.room_no}",
    }


def course_dict(course):
    return {
        "id": course.id,
        "code": course.code,
        "name": course.name,
        "credits": course.credits,
    }


def section_no(class_code):
    """从内部教学班代码中取课序号，例如 2026F-301038010-01 -> 01。"""
    if not class_code:
        return ""
    return class_code.rsplit("-", 1)[-1]


def semester_dict(semester):
    return {
        "id": semester.id,
        "academic_year": semester.academic_year,
        "term": semester.term,
        "term_name": "秋季" if semester.term == 1 else "春季",
        "is_current": semester.is_current,
    }


def class_dict(teaching_class, *, selected_ids=None, selected_count=None, detail=False):
    selected_ids = selected_ids or set()
    if selected_count is None:
        selected_count = getattr(teaching_class, "selected_count_annotated", None)
    if selected_count is None:
        selected_count = teaching_class.enrollments.filter(status="selected").count()

    data = {
        "id": teaching_class.id,
        "class_code": teaching_class.class_code,
        "section_no": section_no(teaching_class.class_code),
        "course": course_dict(teaching_class.course),
        "semester": semester_dict(teaching_class.semester),
        "teacher_name": (
            teaching_class.teacher.name if teaching_class.teacher_id else None
        ),
        "schedule": [
            schedule_dict(schedule) for schedule in teaching_class.schedules.all()
        ],
        "capacity": teaching_class.capacity,
        "selected_count": selected_count,
        "remaining": teaching_class.capacity - selected_count,
        "status": teaching_class.status,
        "selected": teaching_class.id in selected_ids,
    }
    if detail:
        data["description"] = teaching_class.course.description
        data["teacher"] = (
            {
                "id": teaching_class.teacher.id,
                "teacher_no": teaching_class.teacher.teacher_no,
                "name": teaching_class.teacher.name,
                "title": teaching_class.teacher.title,
            }
            if teaching_class.teacher_id
            else None
        )
    return data
