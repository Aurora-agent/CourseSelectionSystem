"""统一的业务错误对象、数据库异常解析与 DRF 异常响应。

数据库函数/触发器约定用 ``CODE|中文说明`` 作为异常消息，例如
``CLASS_FULL|教学班已满``。本模块把 PostgreSQL 异常转换成
``{code, message, detail}`` 形式的接口响应。
"""

from django.db import Error as DjangoDBError
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler


STATUS_BY_CODE = {
    "CLASS_NOT_OPEN": 409,
    "SELECT_WINDOW_CLOSED": 409,
    "DUPLICATE_CLASS": 409,
    "SAME_COURSE_SELECTED": 409,
    "CLASS_FULL": 409,
    "TIME_CONFLICT": 409,
    "ALREADY_PASSED": 409,
    "STUDENT_INACTIVE": 409,
    "DROP_WINDOW_CLOSED": 409,
    "CLASS_NOT_READY": 409,
    "CLASS_HAS_ENROLLMENTS": 409,
    "CAPACITY_BELOW_ENROLLED": 409,
    "TEACHER_CONFLICT": 409,
    "ROOM_CONFLICT": 409,
    "NOT_ENROLLED": 404,
    "NOT_FOUND": 404,
    "GRADE_ITEM_MISMATCH": 400,
    "WEIGHT_SUM_INVALID": 400,
    "SCORE_OUT_OF_RANGE": 400,
    "VALIDATION_ERROR": 400,
}

MESSAGES = {
    "CLASS_NOT_OPEN": "教学班未开放选课",
    "SELECT_WINDOW_CLOSED": "不在选课窗口内",
    "DUPLICATE_CLASS": "已选该教学班",
    "SAME_COURSE_SELECTED": "同一学期只能选择同一课程的一个教学班",
    "CLASS_FULL": "教学班已满",
    "TIME_CONFLICT": "与已选课程时间冲突",
    "ALREADY_PASSED": "该课程已合格，不能重修",
    "STUDENT_INACTIVE": "学生已停用",
    "NOT_ENROLLED": "未选修该教学班",
    "DROP_WINDOW_CLOSED": "已超过退课截止时间",
    "CLASS_NOT_READY": "教学班开班条件不满足",
    "CLASS_HAS_ENROLLMENTS": "教学班已有选课记录",
    "CAPACITY_BELOW_ENROLLED": "容量不能低于已选人数",
    "TEACHER_CONFLICT": "教师排课冲突",
    "ROOM_CONFLICT": "教室排课冲突",
    "GRADE_ITEM_MISMATCH": "成绩项不属于该选课的教学班",
    "WEIGHT_SUM_INVALID": "成绩项权重之和必须为 100",
    "SCORE_OUT_OF_RANGE": "分数必须在 0–100 之间",
    "VALIDATION_ERROR": "参数校验失败",
    "PERMISSION_DENIED": "权限不足",
    "INVALID_CREDENTIALS": "用户名或密码错误",
    "ACCOUNT_INACTIVE": "账号已停用",
    "TOKEN_INVALID": "登录凭证无效",
    "TOKEN_EXPIRED": "登录凭证已过期",
    "NOT_FOUND": "资源不存在",
}


def error_payload(code, message=None, detail=None):
    return {
        "code": code,
        "message": message or MESSAGES.get(code, "请求失败"),
        "detail": detail or {},
    }


class BusinessError(APIException):
    """业务层主动抛出的错误。"""

    def __init__(self, code, message=None, status_code=None, detail=None):
        self.code = code
        self.status_code = status_code or STATUS_BY_CODE.get(code, 400)
        self.detail = error_payload(code, message, detail)
        super().__init__(self.detail)


def _find_pg_error(exc):
    """穿透 Django 的包装异常，找到底层的 psycopg2 异常。"""
    current = exc
    seen = set()
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        if hasattr(current, "pgcode") or hasattr(current, "diag"):
            return current
        current = getattr(current, "__cause__", None) or getattr(
            current, "__context__", None
        )
    return None


def _pg_message(pg_error):
    diag = getattr(pg_error, "diag", None)
    primary = getattr(diag, "message_primary", None) if diag else None
    if primary:
        return primary.strip()
    return str(pg_error).strip()


def _constraint_name(pg_error):
    diag = getattr(pg_error, "diag", None)
    return getattr(diag, "constraint_name", None) if diag else None


def db_error_response(exc):
    """把数据库异常映射成接口错误响应。"""
    pg_error = _find_pg_error(exc)
    message = _pg_message(pg_error) if pg_error else str(exc)
    pgcode = getattr(pg_error, "pgcode", None) if pg_error else None

    # 函数/触发器主动 RAISE 的 CODE|中文说明
    if "|" in message:
        code, human = message.split("|", 1)
        code = code.strip()
        if code in STATUS_BY_CODE or code.isupper():
            return Response(
                error_payload(code, human.strip()),
                status=STATUS_BY_CODE.get(code, 409),
            )

    if pgcode == "23P01":  # exclusion_violation
        return Response(
            error_payload("ROOM_CONFLICT", "同一教室在同一时间已有排课"),
            status=409,
        )

    if pgcode == "23505":  # unique_violation
        constraint = _constraint_name(pg_error) or ""
        if "uq_enrollment_selected" in constraint:
            return Response(error_payload("DUPLICATE_CLASS"), status=409)
        return Response(
            error_payload("VALIDATION_ERROR", "数据重复，违反唯一性约束", {"constraint": constraint}),
            status=400,
        )

    if pgcode == "23514":  # check_violation
        constraint = _constraint_name(pg_error) or ""
        if "score" in constraint:
            return Response(error_payload("SCORE_OUT_OF_RANGE"), status=400)
        return Response(
            error_payload("VALIDATION_ERROR", "数据不符合数据库约束", {"constraint": constraint}),
            status=400,
        )

    if pgcode == "23503":  # foreign_key_violation
        return Response(
            error_payload("VALIDATION_ERROR", "存在关联数据，无法完成该操作"),
            status=400,
        )

    if pgcode == "23502":  # not_null_violation
        return Response(
            error_payload("VALIDATION_ERROR", "必填字段不能为空"), status=400
        )

    if pgcode in ("40001", "40P01"):
        return Response(
            error_payload("VALIDATION_ERROR", "并发冲突，请重试", {"pgcode": pgcode}),
            status=409,
        )

    return Response(
        error_payload(
            "DATABASE_ERROR",
            "数据库操作失败",
            {"pgcode": pgcode, "message": message},
        ),
        status=500,
    )


def api_exception_handler(exc, context):
    """DRF 全局异常处理器：统一响应结构。"""
    if isinstance(exc, BusinessError):
        return Response(exc.detail, status=exc.status_code)

    if isinstance(exc, DjangoDBError):
        return db_error_response(exc)

    response = drf_exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, ValidationError):
        return Response(
            error_payload("VALIDATION_ERROR", "参数校验失败", response.data),
            status=400,
        )
    if isinstance(exc, AuthenticationFailed):
        return Response(error_payload("INVALID_CREDENTIALS"), status=401)
    if isinstance(exc, NotAuthenticated):
        return Response(error_payload("TOKEN_INVALID"), status=401)
    if isinstance(exc, PermissionDenied):
        return Response(error_payload("PERMISSION_DENIED"), status=403)
    if isinstance(exc, NotFound):
        return Response(error_payload("NOT_FOUND"), status=404)

    code = getattr(exc, "default_code", "VALIDATION_ERROR")
    if response.status_code == 401:
        code = "TOKEN_INVALID"
    elif response.status_code == 403:
        code = "PERMISSION_DENIED"
    elif response.status_code == 404:
        code = "NOT_FOUND"
    elif response.status_code == 405:
        code = "METHOD_NOT_ALLOWED"
    elif response.status_code < 500:
        code = "VALIDATION_ERROR"

    return Response(
        error_payload(code, MESSAGES.get(code), response.data),
        status=response.status_code,
    )
