
from django.db import transaction
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .models import (
    SiteSetting,
    HeroSlide,
    AboutSection,
    Ministry,
    Leader,
    SermonSeries,
    Sermon,
    SermonInsight,
    MediaStream,
    DocumentCategory,
    Document,
    Event,
    GalleryAlbum,
    GalleryImage,
    GallerySubmission,
    PhotoTag,
    Announcement,
)

from .serializers import (
    SiteSettingSerializer,
    HeroSlideSerializer,
    AboutSectionSerializer,
    MinistrySerializer,
    LeaderSerializer,
    SermonSeriesSerializer,
    SermonSerializer,
    SermonInsightSerializer,
    MediaStreamSerializer,
    DocumentCategorySerializer,
    DocumentSerializer,
    EventSerializer,
    GalleryAlbumSerializer,
    GalleryImageSerializer,
    GallerySubmissionSerializer,
    PhotoTagSerializer,
    AnnouncementSerializer,
)


class AdminModelViewSet(viewsets.ModelViewSet):
    """
    Base viewset for all Media Admin management operations.

    Only authenticated Django staff users can access these endpoints.
    SessionAuthentication also enforces CSRF protection on unsafe requests.
    """

    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAdminUser]


class SiteSettingAdminViewSet(AdminModelViewSet):
    queryset = SiteSetting.objects.all()
    serializer_class = SiteSettingSerializer


class HeroSlideAdminViewSet(AdminModelViewSet):
    queryset = HeroSlide.objects.all()
    serializer_class = HeroSlideSerializer


class AboutSectionAdminViewSet(AdminModelViewSet):
    queryset = AboutSection.objects.all()
    serializer_class = AboutSectionSerializer


class MinistryAdminViewSet(AdminModelViewSet):
    queryset = Ministry.objects.all()
    serializer_class = MinistrySerializer


class LeaderAdminViewSet(AdminModelViewSet):
    queryset = Leader.objects.select_related("ministry").all()
    serializer_class = LeaderSerializer


class SermonSeriesAdminViewSet(AdminModelViewSet):
    queryset = SermonSeries.objects.all()
    serializer_class = SermonSeriesSerializer


class SermonAdminViewSet(AdminModelViewSet):
    queryset = Sermon.objects.select_related("series").all()
    serializer_class = SermonSerializer


class SermonInsightAdminViewSet(AdminModelViewSet):
    queryset = SermonInsight.objects.select_related("sermon").all()
    serializer_class = SermonInsightSerializer


class MediaStreamAdminViewSet(AdminModelViewSet):
    queryset = MediaStream.objects.all()
    serializer_class = MediaStreamSerializer


class DocumentCategoryAdminViewSet(AdminModelViewSet):
    queryset = DocumentCategory.objects.all()
    serializer_class = DocumentCategorySerializer


class DocumentAdminViewSet(AdminModelViewSet):
    queryset = Document.objects.select_related("category").all()
    serializer_class = DocumentSerializer


class EventAdminViewSet(AdminModelViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer


class GalleryAlbumAdminViewSet(AdminModelViewSet):
    queryset = GalleryAlbum.objects.all()
    serializer_class = GalleryAlbumSerializer


class GalleryImageAdminViewSet(AdminModelViewSet):
    queryset = GalleryImage.objects.select_related("album").all()
    serializer_class = GalleryImageSerializer


class GallerySubmissionAdminViewSet(AdminModelViewSet):
    queryset = GallerySubmission.objects.select_related("album").all()
    serializer_class = GallerySubmissionSerializer

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        """
        Approve a visitor submission and publish it in its album.
        """
        with transaction.atomic():
            submission = self.get_object()

            if submission.status == "approved":
                return Response(
                    {
                        "detail": "This submission has already been approved."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if submission.status == "rejected":
                return Response(
                    {
                        "detail": "A rejected submission cannot be approved."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            GalleryImage.objects.create(
                album=submission.album,
                image=submission.image.name,
                caption=submission.caption,
                uploaded_by=submission.name,
                is_published=True,
            )

            submission.status = "approved"
            submission.reviewed_at = timezone.now()
            submission.save(
                update_fields=["status", "reviewed_at"]
            )

        return Response({
            "detail": "Gallery submission approved and published.",
            "submission": self.get_serializer(submission).data,
        })

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        """
        Reject a visitor submission without publishing it.
        """
        submission = self.get_object()

        if submission.status == "approved":
            return Response(
                {
                    "detail": "An approved submission cannot be rejected."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if submission.status == "rejected":
            return Response(
                {
                    "detail": "This submission has already been rejected."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        submission.status = "rejected"
        submission.reviewed_at = timezone.now()
        submission.save(
            update_fields=["status", "reviewed_at"]
        )

        return Response({
            "detail": "Gallery submission rejected.",
            "submission": self.get_serializer(submission).data,
        })


class PhotoTagAdminViewSet(AdminModelViewSet):
    queryset = PhotoTag.objects.all()
    serializer_class = PhotoTagSerializer


class AnnouncementAdminViewSet(AdminModelViewSet):
    queryset = Announcement.objects.all()
    serializer_class = AnnouncementSerializer
