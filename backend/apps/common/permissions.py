from rest_framework.permissions import BasePermission


class IsStudent(BasePermission):
    message = "仅学生账号可访问该接口"

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "student")


class IsTeacher(BasePermission):
    message = "仅教师账号可访问该接口"

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "teacher")
