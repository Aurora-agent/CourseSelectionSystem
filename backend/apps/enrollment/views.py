from django.db import transaction
from django.db.models import Count, F, Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.services import resolve_semester
from apps.common.db import call_function, fetch_all
from apps.common.errors import BusinessError
from apps.common.pagination import StandardPagination
from apps.common.permissions import IsStudent
from apps.teaching.models import TeachingClass
from apps.teaching.presenters import class_dict

from .models import Enrollment


TRUE_VALUES = {"1", "true", "yes", "on"}


def _parse_int(value, name, minimum=None, maximum=None):
    if value in (None, ""):
        return None
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise BusinessError("VALIDATION_ERROR", f"{name} 必须是整数", 400)
    if minimum is not None and number < minimum:
        raise BusinessError("VALIDATION_ERROR", f"{name} 不能小于 {minimum}", 400)
    if maximum is not None and number > maximum:
        raise BusinessError("VALIDATION_ERROR", f"{name} 不能大于 {maximum}", 400)
    return number


class StudentClassListView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student
        semester = resolve_semester(request.query_params.get("semester_id"))
        queryset = (
            TeachingClass.objects.filter(status=TeachingClass.Status.OPEN, semester=semester)
            .select_related("course", "semester", "teacher")
            .prefetch_related("schedules__classroom")
        )

        keyword = request.query_params.get("keyword", "").strip()
        if keyword:
            queryset = queryset.filter(
                Q(course__name__icontains=keyword) | Q(course__code__icontains=keyword)
            )

        department_id = _parse_int(
            request.query_params.get("department_id"), "department_id"
        )
        if department_id is not None:
            queryset = queryset.filter(course__department_id=department_id)

        weekday = _parse_int(request.query_params.get("weekday"), "weekday", 1, 5)
        if weekday is not None:
            queryset = queryset.filter(schedules__weekday=weekday)

        period = _parse_int(request.query_params.get("period"), "period", 1, 12)
        if period is not None:
            queryset = queryset.filter(
                schedules__period_start__lte=period,
                schedules__period_end__gte=period,
            )

        queryset = queryset.annotate(
            selected_count_annotated=Count(
                "enrollments",
                filter=Q(enrollments__status=Enrollment.Status.SELECTED),
                distinct=True,
            )
        )

        only_available = request.query_params.get("only_available")
        if only_available and only_available.lower() in TRUE_VALUES:
            queryset = queryset.filter(
                capacity__gt=F("selected_count_annotated")
            )

        queryset = queryset.distinct().order_by("course__code", "class_code")

        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        class_ids = [teaching_class.id for teaching_class in page]
        selected_ids = set(
            Enrollment.objects.filter(
                student=student,
                status=Enrollment.Status.SELECTED,
                teaching_class_id__in=class_ids,
            ).values_list("teaching_class_id", flat=True)
        )
        payload = [
            class_dict(
                teaching_class,
                selected_ids=selected_ids,
                selected_count=teaching_class.selected_count_annotated,
            )
            for teaching_class in page
        ]
        return paginator.get_paginated_response(payload)


class StudentClassDetailView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, pk):
        student = request.user.student
        teaching_class = (
            TeachingClass.objects.filter(
                pk=pk, status=TeachingClass.Status.OPEN
            )
            .select_related("course", "semester", "teacher")
            .prefetch_related("schedules__classroom")
            .first()
        )
        if teaching_class is None:
            raise BusinessError("NOT_FOUND", "教学班不存在或未开放", 404)

        selected_count = teaching_class.enrollments.filter(
            status=Enrollment.Status.SELECTED
        ).count()
        selected = Enrollment.objects.filter(
            student=student,
            teaching_class=teaching_class,
            status=Enrollment.Status.SELECTED,
        ).exists()
        return Response(
            class_dict(
                teaching_class,
                selected_ids={teaching_class.id} if selected else set(),
                selected_count=selected_count,
                detail=True,
            )
        )


class StudentSelectView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        with transaction.atomic():
            enrollment_id = call_function(
                "SELECT fn_select_class(%s, %s)",
                [request.user.student_id, pk],
            )
        return Response(
            {"enrollment_id": enrollment_id, "teaching_class_id": pk},
            status=status.HTTP_201_CREATED,
        )


class StudentDropView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        with transaction.atomic():
            call_function(
                "SELECT fn_drop_class(%s, %s)",
                [request.user.student_id, pk],
            )
        return Response({"teaching_class_id": pk, "status": "dropped"})


class StudentTimetableView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        semester = resolve_semester(request.query_params.get("semester_id"))
        week = _parse_int(request.query_params.get("week"), "week", 1, 20)

        sql = """
            SELECT teaching_class_id,
                   class_code,
                   course_code,
                   course_name,
                   teacher_name,
                   weekday,
                   period_start,
                   period_end,
                   week_start,
                   week_end,
                   classroom
            FROM v_student_timetable
            WHERE student_id = %s AND semester_id = %s
        """
        params = [request.user.student_id, semester.id]
        if week is not None:
            sql += " AND week_start <= %s AND week_end >= %s"
            params.extend([week, week])
        sql += " ORDER BY weekday, period_start, week_start, course_code"

        return Response(
            {
                "semester_id": semester.id,
                "week": week,
                "slots": fetch_all(sql, params),
            }
        )
