from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class AccountManager(BaseUserManager):
    """自定义账号管理器，使用 username + password。"""

    use_in_migrations = True

    def _create_account(self, username, password, **extra_fields):
        if not username:
            raise ValueError("用户名不能为空")
        account = self.model(username=username, **extra_fields)
        account.set_password(password)
        account.save(using=self._db)
        return account

    def create_user(self, username, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_account(username, password, **extra_fields)

    def create_superuser(self, username, password=None, **extra_fields):
        extra_fields.setdefault("role", Account.Role.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if extra_fields.get("role") != Account.Role.ADMIN:
            raise ValueError("超级管理员角色必须为 admin")
        if extra_fields.get("is_staff") is not True:
            raise ValueError("超级管理员必须 is_staff=True")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("超级管理员必须 is_superuser=True")
        return self._create_account(username, password, **extra_fields)


class Student(models.Model):
    """学生。停用后不能登录/选课，历史数据保留。"""

    class Gender(models.TextChoices):
        MALE = "M", "男"
        FEMALE = "F", "女"
        OTHER = "O", "其他"

    student_no = models.CharField("学号", max_length=20, unique=True)
    name = models.CharField("姓名", max_length=50)
    gender = models.CharField("性别", max_length=1, choices=Gender.choices)
    enrollment_year = models.SmallIntegerField(
        "入学年份", validators=[MinValueValidator(2000), MaxValueValidator(2100)]
    )
    major = models.ForeignKey(
        "academics.Major",
        verbose_name="专业",
        on_delete=models.RESTRICT,
        related_name="students",
        db_column="major_id",
    )
    admin_class = models.CharField("行政班", max_length=50, blank=True, null=True)
    is_active = models.BooleanField("是否启用", default=True)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "student"
        verbose_name = "学生"
        verbose_name_plural = "学生"
        ordering = ["student_no"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(gender__in=["M", "F", "O"]),
                name="ck_student_gender",
            ),
            models.CheckConstraint(
                condition=models.Q(enrollment_year__gte=2000)
                & models.Q(enrollment_year__lte=2100),
                name="ck_student_enrollment_year",
            ),
        ]
        indexes = [
            models.Index(fields=["major"], name="idx_student_major"),
            models.Index(fields=["is_active"], name="idx_student_active"),
        ]

    def __str__(self):
        return f"{self.student_no} {self.name}"


class Teacher(models.Model):
    """教师。停用后不能登录/任课，历史数据保留。"""

    teacher_no = models.CharField("工号", max_length=20, unique=True)
    name = models.CharField("姓名", max_length=50)
    title = models.CharField("职称", max_length=50, blank=True, null=True)
    department = models.ForeignKey(
        "academics.Department",
        verbose_name="所属院系",
        on_delete=models.RESTRICT,
        related_name="teachers",
        db_column="department_id",
    )
    is_active = models.BooleanField("是否启用", default=True)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "teacher"
        verbose_name = "教师"
        verbose_name_plural = "教师"
        ordering = ["teacher_no"]
        indexes = [
            models.Index(fields=["department"], name="idx_teacher_department"),
            models.Index(fields=["is_active"], name="idx_teacher_active"),
        ]

    def __str__(self):
        return f"{self.teacher_no} {self.name}"


class Account(AbstractBaseUser, PermissionsMixin):
    """统一登录账号。学生/教师账号必须绑定对应实体。"""

    class Role(models.TextChoices):
        STUDENT = "student", "学生"
        TEACHER = "teacher", "教师"
        ADMIN = "admin", "管理员"

    username = models.CharField("用户名", max_length=50, unique=True)
    role = models.CharField("角色", max_length=10, choices=Role.choices)
    student = models.OneToOneField(
        Student,
        verbose_name="学生",
        on_delete=models.RESTRICT,
        related_name="account",
        db_column="student_id",
        blank=True,
        null=True,
    )
    teacher = models.OneToOneField(
        Teacher,
        verbose_name="教师",
        on_delete=models.RESTRICT,
        related_name="account",
        db_column="teacher_id",
        blank=True,
        null=True,
    )
    is_active = models.BooleanField("是否启用", default=True)
    is_staff = models.BooleanField("可进入管理后台", default=False)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    objects = AccountManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = []

    class Meta:
        db_table = "account"
        verbose_name = "账号"
        verbose_name_plural = "账号"
        ordering = ["username"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(
                        role="student",
                        student__isnull=False,
                        teacher__isnull=True,
                    )
                    | models.Q(
                        role="teacher",
                        teacher__isnull=False,
                        student__isnull=True,
                    )
                    | models.Q(
                        role="admin",
                        student__isnull=True,
                        teacher__isnull=True,
                    )
                ),
                name="ck_account_role_binding",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(role="admin", is_staff=True)
                    | models.Q(role__in=["student", "teacher"], is_staff=False)
                ),
                name="ck_account_role_staff",
            ),
        ]

    def __str__(self):
        return self.username

    @property
    def display_name(self):
        if self.student_id:
            return self.student.name
        if self.teacher_id:
            return self.teacher.name
        return self.username
