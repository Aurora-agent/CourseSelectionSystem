from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.permissions import IsStudent, IsTeacher

from .models import Account
from .serializers import LoginSerializer, profile_payload, user_payload


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = LoginSerializer


class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        account = (
            Account.objects.select_related(
                "student__major__department", "teacher__department"
            )
            .filter(pk=request.user.pk)
            .first()
        )
        data = user_payload(account)
        data["profile"] = profile_payload(account)
        return Response(data)


class StudentProfileView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        account = Account.objects.select_related(
            "student__major__department"
        ).get(pk=request.user.pk)
        return Response(profile_payload(account))


class TeacherProfileView(APIView):
    permission_classes = [IsTeacher]

    def get(self, request):
        account = Account.objects.select_related("teacher__department").get(
            pk=request.user.pk
        )
        return Response(profile_payload(account))
