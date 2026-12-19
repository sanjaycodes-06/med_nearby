from django.contrib import admin
from django.urls import path
from django.views.generic import TemplateView

from pharmacies.views import MedicineListView, PharmacyListView, api_root, health_check


urlpatterns = [
    path("", TemplateView.as_view(template_name="index.html"), name="home"),
    path("admin/", admin.site.urls),
    path("api/", api_root, name="api-root"),
    path("api/health/", health_check, name="health-check"),
    path("api/medicines/", MedicineListView.as_view(), name="medicine-list"),
    path("api/pharmacies/", PharmacyListView.as_view(), name="pharmacy-list"),
]
