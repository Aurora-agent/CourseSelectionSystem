from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Q
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db import fetch_all
from apps.common.errors import BusinessError
from apps.common.permissions import IsStudent, IsTeacher
from apps.enrollment.models import Enrollment
from apps.teaching.services import get_teacher_class
from apps.teaching.presenters import course_dict, semester_dict

from .models import Grade, GradeItem


# ---------------------------------------------------------------------------
# 学生端：我的成绩
# ---------------------------------------------------------------------------
class StudentGradesView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student
        enrollments_query = (
            Enrollment.objects.filter(
                student=student, status=Enrollment.Status.SELECTED
            )
            .select_related(
                "teaching_class__course",
                "teaching_class__semester",
                "teaching_class__teacher",
            )
            .prefetch_related("grades", "teaching_class__grade_items")
            .order_by(
                "-teaching_class__semester__academic_year",
                "-teaching_class__semester__term",
                "teaching_class__course__code",
            )
        )
        raw_semester_id = request.query_params.get("semester_id")
        if raw_semester_id not in (None, ""):
            try:
                semester_id = int(raw_semester_id)
            except (TypeError, ValueError):
                raise BusinessError("VALIDATION_ERROR", "semester_id 必须是整数", 400)
            enrollments_query = enrollments_query.filter(
                teaching_class__semester_id=semester_id
            )

        enrollments = list(enrollments_query)
        totals = {
            row["enrollment_id"]: row
            for row in fetch_all(
                """
                SELECT enrollment_id, total_score, is_pass
                FROM v_enrollment_total
                WHERE student_id = %s
                """,
                [student.id],
            )
        }

        groups = []
        group_index = {}
        for enrollment in enrollments:
            teaching_class = enrollment.teaching_class
            semester_id = teaching_class.semester_id
            if semester_id not in group_index:
                group_index[semester_id] = len(groups)
                groups.append(
                    {
                        "semester": semester_dict(teaching_class.semester),
                        "enrollments": [],
                    }
                )

            scores = {
                grade.grade_item_id: grade.score for grade in enrollment.grades.all()
            }
            items = list(teaching_class.grade_items.all())
            total_row = totals.get(enrollment.id) or {}
            total_score = total_row.get("total_score")
            groups[group_index[semester_id]]["enrollments"].append(
                {
                    "enrollment_id": enrollment.id,
                    "teaching_class_id": teaching_class.id,
                    "class_code": teaching_class.class_code,
                    "course": course_dict(teaching_class.course),
                    "teacher_name": (
                        teaching_class.teacher.name
                        if teaching_class.teacher_id
                        else None
                    ),
                    "type": enrollment.type,
                    "status": enrollment.status,
                    "items": [
                        {
                            "name": item.name,
                            "weight": item.weight,
                            "score": scores.get(item.id),
                        }
                        for item in items
                    ],
                    "total_score": total_score,
                    "is_pass": total_row.get("is_pass"),
                    "graded": total_score is not None,
                }
            )
        return Response(groups)


# ---------------------------------------------------------------------------
# 教师端：成绩项
# ---------------------------------------------------------------------------
def _parse_decimal(value, field_name):
    try:
        number = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise BusinessError("VALIDATION_ERROR", f"{field_name} 必须是数字", 400)
    if not number.is_finite():
        raise BusinessError("VALIDATION_ERROR", f"{field_name} 必须是有限数字", 400)
    return number.quantize(Decimal("0.01"))


class TeacherGradeItemView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        items = teaching_class.grade_items.all()
        return Response(
            {
                "items": [
                    {
                        "id": item.id,
                        "name": item.name,
                        "weight": item.weight,
                        "sort_order": item.sort_order,
                    }
                    for item in items
                ]
            }
        )

    def put(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        raw_items = request.data.get("items")
        if not isinstance(raw_items, list) or not raw_items:
            raise BusinessError(
                "VALIDATION_ERROR", "items 必须是非空数组", 400
            )

        prepared = []
        names = set()
        total_weight = Decimal("0.00")
        for index, raw in enumerate(raw_items):
            if not isinstance(raw, dict):
                raise BusinessError("VALIDATION_ERROR", "成绩项格式不正确", 400)
            name = str(raw.get("name", "")).strip()
            if not name:
                raise BusinessError("VALIDATION_ERROR", "成绩项名称不能为空", 400)
            if len(name) > 50:
                raise BusinessError(
                    "VALIDATION_ERROR", "成绩项名称不能超过 50 个字符", 400
                )
            if name in names:
                raise BusinessError("VALIDATION_ERROR", "成绩项名称不能重复", 400)
            names.add(name)

            weight = _parse_decimal(raw.get("weight"), "weight")
            if weight <= 0 or weight > 100:
                raise BusinessError(
                    "VALIDATION_ERROR", "权重必须大于 0 且不超过 100", 400
                )
            total_weight += weight

            try:
                sort_order = int(raw.get("sort_order", index))
            except (TypeError, ValueError):
                raise BusinessError(
                    "VALIDATION_ERROR", "sort_order 必须是整数", 400
                )
            prepared.append(
                GradeItem(
                    teaching_class=teaching_class,
                    name=name,
                    weight=weight,
                    sort_order=sort_order,
                )
            )

        if total_weight != Decimal("100.00"):
            raise BusinessError(
                "WEIGHT_SUM_INVALID",
                f"成绩项权重之和必须为 100（当前 {total_weight}）",
                400,
            )

        if Grade.objects.filter(
            grade_item__teaching_class=teaching_class
        ).exists():
            raise BusinessError(
                "VALIDATION_ERROR", "该教学班已录入成绩，不能重新配置成绩项", 400
            )

        with transaction.atomic():
            GradeItem.objects.filter(teaching_class=teaching_class).delete()
            GradeItem.objects.bulk_create(prepared)

        items = list(teaching_class.grade_items.all())
        return Response(
            {
                "items": [
                    {
                        "id": item.id,
                        "name": item.name,
                        "weight": item.weight,
                        "sort_order": item.sort_order,
                    }
                    for item in items
                ]
            }
        )


# ---------------------------------------------------------------------------
# 教师端：成绩矩阵与批量录入
# ---------------------------------------------------------------------------
def _class_grade_context(teaching_class):
    enrollments = list(
        teaching_class.enrollments.filter(
            status=Enrollment.Status.SELECTED
        ).select_related("student")
    )
    items = list(teaching_class.grade_items.all())
    grades = Grade.objects.filter(
        grade_item__teaching_class=teaching_class,
        enrollment__status=Enrollment.Status.SELECTED,
    ).values("enrollment_id", "grade_item_id", "score")
    score_map = {
        (row["enrollment_id"], row["grade_item_id"]): row["score"] for row in grades
    }
    totals = {
        row["enrollment_id"]: row
        for row in fetch_all(
            """
            SELECT enrollment_id, total_score, is_pass
            FROM v_enrollment_total
            WHERE teaching_class_id = %s
            """,
            [teaching_class.id],
        )
    }
    return enrollments, items, score_map, totals


class TeacherGradeMatrixView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        enrollments, items, score_map, totals = _class_grade_context(teaching_class)
        students = []
        for enrollment in sorted(
            enrollments, key=lambda e: e.student.student_no
        ):
            total_row = totals.get(enrollment.id) or {}
            students.append(
                {
                    "student_id": enrollment.student_id,
                    "student_no": enrollment.student.student_no,
                    "name": enrollment.student.name,
                    "scores": {
                        str(item.id): score_map.get((enrollment.id, item.id))
                        for item in items
                    },
                    "total_score": total_row.get("total_score"),
                    "is_pass": total_row.get("is_pass"),
                }
            )
        return Response(
            {
                "teaching_class_id": teaching_class.id,
                "grade_items": [
                    {"id": item.id, "name": item.name, "weight": item.weight}
                    for item in items
                ],
                "students": students,
            }
        )

    def put(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        raw_grades = request.data.get("grades")
        if not isinstance(raw_grades, list) or not raw_grades:
            raise BusinessError("VALIDATION_ERROR", "grades 必须是非空数组", 400)

        items = {
            item.id: item for item in teaching_class.grade_items.all()
        }
        if not items:
            raise BusinessError(
                "VALIDATION_ERROR", "请先配置成绩项", 400
            )
        enrollments = {
            enrollment.student_id: enrollment
            for enrollment in teaching_class.enrollments.filter(
                status=Enrollment.Status.SELECTED
            )
        }

        prepared = []
        for raw in raw_grades:
            if not isinstance(raw, dict):
                raise BusinessError("VALIDATION_ERROR", "成绩格式不正确", 400)
            try:
                student_id = int(raw.get("student_id"))
                grade_item_id = int(raw.get("grade_item_id"))
            except (TypeError, ValueError):
                raise BusinessError(
                    "VALIDATION_ERROR", "student_id / grade_item_id 必须是整数", 400
                )

            if grade_item_id not in items:
                raise BusinessError(
                    "GRADE_ITEM_MISMATCH", "成绩项不属于该教学班", 400
                )
            if student_id not in enrollments:
                raise BusinessError(
                    "VALIDATION_ERROR", "该学生未选中此教学班", 400
                )

            score = _parse_decimal(raw.get("score"), "score")
            if score < 0 or score > 100:
                raise BusinessError("SCORE_OUT_OF_RANGE", status_code=400)

            prepared.append(
                (enrollments[student_id], items[grade_item_id], score)
            )

        with transaction.atomic():
            for enrollment, grade_item, score in prepared:
                Grade.objects.update_or_create(
                    enrollment=enrollment,
                    grade_item=grade_item,
                    defaults={"score": score, "updated_by": request.user},
                )

        totals = {
            row["enrollment_id"]: row
            for row in fetch_all(
                """
                SELECT enrollment_id, total_score, is_pass
                FROM v_enrollment_total
                WHERE teaching_class_id = %s
                """,
                [teaching_class.id],
            )
        }
        students = [
            {
                "student_id": enrollment.student_id,
                "total_score": (totals.get(enrollment.id) or {}).get("total_score"),
                "is_pass": (totals.get(enrollment.id) or {}).get("is_pass"),
            }
            for enrollment in enrollments.values()
        ]
        students.sort(key=lambda row: row["student_id"])
        return Response({"updated": len(prepared), "students": students})


# ---------------------------------------------------------------------------
# 教师端：班级统计与排名
# ---------------------------------------------------------------------------
class TeacherClassStatsView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request, pk):
        teaching_class = get_teacher_class(request.user, pk)
        selected_count = teaching_class.enrollments.filter(
            status=Enrollment.Status.SELECTED
        ).count()

        ranks = fetch_all(
            """
            SELECT student_id, student_no, student_name, total_score, rank_no
            FROM v_class_score_rank
            WHERE teaching_class_id = %s
            ORDER BY rank_no, student_no
            """,
            [teaching_class.id],
        )
        graded_scores = [row["total_score"] for row in ranks]
        graded_count = len(graded_scores)

        average_score = None
        pass_rate = None
        if graded_scores:
            average_score = (
                sum(graded_scores) / Decimal(graded_count)
            ).quantize(Decimal("0.01"))
            pass_count = sum(1 for score in graded_scores if score >= 60)
            pass_rate = round(pass_count / graded_count, 4)

        bands = [
            ("90-100", 90, 100),
            ("80-89", 80, 89.99),
            ("70-79", 70, 79.99),
            ("60-69", 60, 69.99),
            ("0-59", 0, 59.99),
        ]
        distribution = []
        for label, low, high in bands:
            count = sum(
                1
                for score in graded_scores
                if Decimal(str(low)) <= score <= Decimal(str(high))
            )
            distribution.append({"range": label, "count": count})

        return Response(
            {
                "teaching_class_id": teaching_class.id,
                "selected_count": selected_count,
                "graded_count": graded_count,
                "average_score": average_score,
                "pass_rate": pass_rate,
                "distribution": distribution,
                "ranks": ranks,
            }
        )
