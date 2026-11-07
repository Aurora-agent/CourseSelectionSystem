from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.common.errors import BusinessError

from .models import Account


def user_payload(account):
    return {
        "id": account.id,
        "username": account.username,
        "role": account.role,
        "display_name": account.display_name,
        "student_id": account.student_id,
        "teacher_id": account.teacher_id,
    }


def profile_payload(account):
    if account.role == Account.Role.STUDENT and account.student_id:
        student = account.student
        return {
            "student_no": student.student_no,
            "name": student.name,
            "gender": student.gender,
            "enrollment_year": student.enrollment_year,
            "major_name": student.major.name,
            "department_name": student.major.department.name,
            "admin_class": student.admin_class,
        }
    if account.role == Account.Role.TEACHER and account.teacher_id:
        teacher = account.teacher
        return {
            "teacher_no": teacher.teacher_no,
            "name": teacher.name,
            "title": teacher.title,
            "department_name": teacher.department.name,
        }
    return {}


class LoginSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["display_name"] = user.display_name
        token["student_id"] = user.student_id
        token["teacher_id"] = user.teacher_id
        return token

    def validate(self, attrs):
        username = attrs.get(self.username_field)
        password = attrs.get("password")
        account = Account.objects.filter(username=username).first()

        # 账号/学生/教师停用时返回明确的 ACCOUNT_INACTIVE，而不是笼统的密码错误。
        if account and account.check_password(password):
            if not account.is_active:
                raise BusinessError("ACCOUNT_INACTIVE", status_code=403)
            if account.role == Account.Role.STUDENT and account.student_id:
                if not account.student.is_active:
                    raise BusinessError("ACCOUNT_INACTIVE", "学生已停用", 403)
            if account.role == Account.Role.TEACHER and account.teacher_id:
                if not account.teacher.is_active:
                    raise BusinessError("ACCOUNT_INACTIVE", "教师已停用", 403)

        data = super().validate(attrs)
        data["user"] = user_payload(self.user)
        return data
