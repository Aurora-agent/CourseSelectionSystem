from django.db.models import Count, Q
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.services import resolve_semester
from apps.common.db import fetch_all
from apps.common.errors import BusinessError
from apps.common.pagination import StandardPagination
from apps.common.permissions import IsTeacher
from apps.enrollment.models import Enrollment

from .models import TeachingClass
from .presenters import class_dict
from .services import get_teacher_class


class TeacherClassListView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request):
        queryset = (
            TeachingClass.objects.filter(teacher=request.user.teacher)
            .select_related("course", "semester", "teacher")
            .prefetch_related("schedules__classroom")
        )

        raw_semester_id = request.query_params.get("semester_id")
        if raw_semester_id not in (None, ""):
            queryset = queryset.filter(semester=resolve_semester(raw_semester_id))

        queryset = queryset.annotate(
            selected_count_annotated=Count(
                "enrollments",
                filter=Q(enrollments__status=Enrollment.Status.SELECTED),
                distinct=True,
            )
        ).order_by("-semester__academic_year", "-semester__term", "class_code")

        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        payload = [
            class_dict(
                teaching_class,
                selected_count=teaching_class.selected_count_annotated,
            )
            for teaching_class in page
        ]
        return paginator.get_paginated_response(payload)


class TeacherClassDetailView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        selected_count = teaching_class.enrollments.filter(
            status=Enrollment.Status.SELECTED
        ).count()
        return Response(
            class_dict(teaching_class, selected_count=selected_count, detail=True)
        )


class TeacherStudentListView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        enrollments = (
            teaching_class.enrollments.filter(
                status=Enrollment.Status.SELECTED
            )
            .select_related("student__major")
            .order_by("student__student_no")
        )
        students = [
            {
                "student_id": enrollment.student_id,
                "student_no": enrollment.student.student_no,
                "name": enrollment.student.name,
                "major_name": enrollment.student.major.name,
                "admin_class": enrollment.student.admin_class,
            }
            for enrollment in enrollments
        ]
        return Response(
            {"teaching_class_id": teaching_class.id, "students": students}
        )


class TeacherTimetableView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request):
        raw_semester_id = request.query_params.get("semester_id")
        semester = (
            resolve_semester(raw_semester_id)
            if raw_semester_id not in (None, "")
            else None
        )

        week = request.query_params.get("week")
        week_number = None
        if week not in (None, ""):
            try:
                week_number = int(week)
            except (TypeError, ValueError):
                raise BusinessError("VALIDATION_ERROR", "week 必须是整数", 400)
            if not 1 <= week_number <= 20:
                raise BusinessError("VALIDATION_ERROR", "week 必须在 1–20 之间", 400)

        sql = """
            SELECT semester_id,
                   teaching_class_id,
                   class_code,
                   course_code,
                   course_name,
                   weekday,
                   period_start,
                   period_end,
                   week_start,
                   week_end,
                   classroom
            FROM v_teacher_timetable
            WHERE teacher_id = %s
        """
        params = [request.user.teacher_id]
        if semester is not None:
            sql += " AND semester_id = %s"
            params.append(semester.id)
        if week_number is not None:
            sql += " AND week_start <= %s AND week_end >= %s"
            params.extend([week_number, week_number])
        sql += " ORDER BY semester_id DESC, weekday, period_start, week_start"

        return Response(
            {
                "semester_id": semester.id if semester else None,
                "week": week_number,
                "slots": fetch_all(sql, params),
            }
        )
