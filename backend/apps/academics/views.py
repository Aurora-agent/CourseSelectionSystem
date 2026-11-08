from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Department, Period, Semester


class MetaView(APIView):
    """前端基础字典：院系、学期、节次。"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "departments": [
                    {"id": department.id, "code": department.code, "name": department.name}
                    for department in Department.objects.all()
                ],
                "semesters": [
                    {
                        "id": semester.id,
                        "academic_year": semester.academic_year,
                        "term": semester.term,
                        "term_name": "秋季" if semester.term == 1 else "春季",
                        "is_current": semester.is_current,
                        "select_start": timezone.localtime(semester.select_start).isoformat(),
                        "select_end": timezone.localtime(semester.select_end).isoformat(),
                        "drop_deadline": timezone.localtime(semester.drop_deadline).isoformat(),
                    }
                    for semester in Semester.objects.all()
                ],
                "periods": [
                    {
                        "period_no": period.period_no,
                        "start_time": period.start_time.strftime("%H:%M"),
                        "end_time": period.end_time.strftime("%H:%M"),
                    }
                    for period in Period.objects.all()
                ],
            }
        )
