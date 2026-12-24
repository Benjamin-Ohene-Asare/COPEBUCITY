
import json

from django.contrib.auth import (
    authenticate,
    get_user_model,
    login,
    logout,
)
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import (
    csrf_protect,
    ensure_csrf_cookie,
)
from django.views.decorators.http import require_GET, require_POST


@ensure_csrf_cookie
@require_GET
def csrf_token(request):
    """
    Generate a CSRF token and return it to the frontend.
    """
    return JsonResponse({
        "detail": "CSRF token generated.",
        "csrfToken": get_token(request),
    })


@csrf_protect
@require_POST
def admin_login(request):
    """
    Authenticate an existing Django staff user.
    Accepts either username or email.
    """
    try:
        data = json.loads(request.body or "{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"detail": "Invalid request data."},
            status=400,
        )

    username_or_email = str(
        data.get("username", "")
    ).strip()

    password = data.get("password", "")

    if not username_or_email or not password:
        return JsonResponse(
            {"detail": "Enter your username and password."},
            status=400,
        )

    User = get_user_model()
    username_field = User.USERNAME_FIELD
    login_value = username_or_email

    if "@" in username_or_email:
        user_record = User.objects.filter(
            email__iexact=username_or_email
        ).first()

        if user_record:
            login_value = getattr(
                user_record,
                username_field,
            )

    user = authenticate(
        request,
        username=login_value,
        password=password,
    )

    if (
        user is None
        or not user.is_active
        or not user.is_staff
    ):
        return JsonResponse(
            {
                "detail": (
                    "Invalid login details or administrator "
                    "access denied."
                )
            },
            status=401,
        )

    login(request, user)

    return JsonResponse({
        "authenticated": True,
        "user": {
            "username": user.get_username(),
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,
        },
    })


@require_GET
def admin_status(request):
    """
    Check whether the current browser session belongs to a staff user.
    """
    if (
        not request.user.is_authenticated
        or not request.user.is_staff
    ):
        return JsonResponse(
            {"authenticated": False},
            status=401,
        )

    return JsonResponse({
        "authenticated": True,
        "user": {
            "username": request.user.get_username(),
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
        },
    })


@csrf_protect
@require_POST
def admin_logout(request):
    """
    End the current Django session.
    """
    logout(request)

    return JsonResponse({
        "authenticated": False,
        "detail": "Logged out successfully.",
    })
