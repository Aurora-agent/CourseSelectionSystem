from apps.common.errors import BusinessError

from .models import TeachingClass


def get_teacher_class(user, pk):
    """取教学班并做对象级权限校验。"""
    teaching_class = (
        TeachingClass.objects.select_related("course", "semester", "teacher")
        .prefetch_related("schedules__classroom")
        .filter(pk=pk)
        .first()
    )
    if teaching_class is None:
        raise BusinessError("NOT_FOUND", "教学班不存在", 404)
    if teaching_class.teacher_id != user.teacher_id:
        raise BusinessError("PERMISSION_DENIED", "只能访问自己的教学班", 403)
    return teaching_class
