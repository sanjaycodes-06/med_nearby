from rest_framework import serializers

from .models import Inventory, Medicine, Pharmacy


class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = ["id", "name", "strength", "form"]


class InventorySerializer(serializers.ModelSerializer):
    medicine = MedicineSerializer(read_only=True)

    class Meta:
        model = Inventory
        fields = ["medicine", "quantity", "updated_at"]


class PharmacySerializer(serializers.ModelSerializer):
    inventory = serializers.SerializerMethodField()
    distance_km = serializers.FloatField(read_only=True, allow_null=True)

    class Meta:
        model = Pharmacy
        fields = [
            "id",
            "name",
            "address",
            "city",
            "phone",
            "latitude",
            "longitude",
            "opening_hours",
            "distance_km",
            "inventory",
        ]

    def get_inventory(self, pharmacy):
        matching_inventory = getattr(pharmacy, "matching_inventory", None)
        if matching_inventory is None:
            matching_inventory = pharmacy.inventory_items.select_related("medicine").all()
        return InventorySerializer(matching_inventory, many=True).data
