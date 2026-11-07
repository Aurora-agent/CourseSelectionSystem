from apps.common.errors import BusinessError

from .models import Semester


def resolve_semester(raw_semester_id):
    """解析 semester_id；不传时使用当前学期。"""
    if raw_semester_id not in (None, ""):
        try:
            semester_id = int(raw_semester_id)
        except (TypeError, ValueError):
            raise BusinessError(
                "VALIDATION_ERROR", "semester_id 必须是整数", 400
            )
        semester = Semester.objects.filter(pk=semester_id).first()
        if semester is None:
            raise BusinessError("NOT_FOUND", "学期不存在", 404)
        return semester

    semester = Semester.objects.filter(is_current=True).first()
    if semester is None:
        raise BusinessError("VALIDATION_ERROR", "未设置当前学期", 400)
    return semester
