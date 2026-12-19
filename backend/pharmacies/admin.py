from django.contrib import admin

from .models import Inventory, Medicine, Pharmacy


@admin.register(Pharmacy)
class PharmacyAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "phone")
    search_fields = ("name", "address", "city")


@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = ("name", "strength", "form")
    search_fields = ("name", "strength", "form")


@admin.register(Inventory)
class InventoryAdmin(admin.ModelAdmin):
    list_display = ("pharmacy", "medicine", "quantity", "updated_at")
    list_filter = ("pharmacy", "medicine")
    search_fields = ("pharmacy__name", "medicine__name")
