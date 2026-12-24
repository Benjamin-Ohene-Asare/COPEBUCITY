
from rest_framework.routers import DefaultRouter

from .admin_views import (
    SiteSettingAdminViewSet,
    HeroSlideAdminViewSet,
    AboutSectionAdminViewSet,
    MinistryAdminViewSet,
    LeaderAdminViewSet,
    SermonSeriesAdminViewSet,
    SermonAdminViewSet,
    SermonInsightAdminViewSet,
    MediaStreamAdminViewSet,
    DocumentCategoryAdminViewSet,
    DocumentAdminViewSet,
    EventAdminViewSet,
    GalleryAlbumAdminViewSet,
    GalleryImageAdminViewSet,
    GallerySubmissionAdminViewSet,
    PhotoTagAdminViewSet,
    AnnouncementAdminViewSet,
)


router = DefaultRouter()

router.register(
    "site-settings",
    SiteSettingAdminViewSet,
    basename="admin-site-settings",
)

router.register(
    "hero-slides",
    HeroSlideAdminViewSet,
    basename="admin-hero-slides",
)

router.register(
    "about",
    AboutSectionAdminViewSet,
    basename="admin-about",
)

router.register(
    "ministries",
    MinistryAdminViewSet,
    basename="admin-ministries",
)

router.register(
    "leaders",
    LeaderAdminViewSet,
    basename="admin-leaders",
)

router.register(
    "sermon-series",
    SermonSeriesAdminViewSet,
    basename="admin-sermon-series",
)

router.register(
    "sermons",
    SermonAdminViewSet,
    basename="admin-sermons",
)

router.register(
    "sermon-insights",
    SermonInsightAdminViewSet,
    basename="admin-sermon-insights",
)

router.register(
    "streams",
    MediaStreamAdminViewSet,
    basename="admin-streams",
)

router.register(
    "document-categories",
    DocumentCategoryAdminViewSet,
    basename="admin-document-categories",
)

router.register(
    "documents",
    DocumentAdminViewSet,
    basename="admin-documents",
)

router.register(
    "events",
    EventAdminViewSet,
    basename="admin-events",
)

router.register(
    "gallery",
    GalleryAlbumAdminViewSet,
    basename="admin-gallery",
)

router.register(
    "gallery-images",
    GalleryImageAdminViewSet,
    basename="admin-gallery-images",
)

router.register(
    "gallery-submissions",
    GallerySubmissionAdminViewSet,
    basename="admin-gallery-submissions",
)

router.register(
    "photo-tags",
    PhotoTagAdminViewSet,
    basename="admin-photo-tags",
)

router.register(
    "announcements",
    AnnouncementAdminViewSet,
    basename="admin-announcements",
)


urlpatterns = router.urls
