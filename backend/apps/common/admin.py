from django.contrib import messages
from django.db import DatabaseError
from django.http import HttpResponseRedirect

from .errors import _find_pg_error, _pg_message


class DatabaseErrorAdminMixin:
    """把数据库约束异常转成 Admin 消息，而不是 500 页面。

    数据库触发器/EXCLUDE/CHECK 仍然是最终保障；这里只负责把
    ``CODE|中文说明`` 展示给管理员。
    """

    def changeform_view(self, request, object_id=None, form_url="", extra_context=None):
        try:
            return super().changeform_view(
                request, object_id, form_url, extra_context
            )
        except DatabaseError as exc:
            pg_error = _find_pg_error(exc)
            message = _pg_message(pg_error) if pg_error else str(exc)
            code, separator, human = message.partition("|")
            if separator:
                display = f"{code}：{human.strip()}"
            else:
                display = f"数据库约束拒绝了本次操作：{message}"
            messages.error(request, display)
            return HttpResponseRedirect(request.path)
