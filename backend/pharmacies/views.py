import math

from django.db.models import Prefetch, Q
from django.urls import reverse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import api_view

from .models import Inventory, Medicine, Pharmacy
from .serializers import MedicineSerializer, PharmacySerializer


MAX_RADIUS_KM = 100


@api_view(["GET"])
def api_root(request):
    return Response(
        {
            "name": "Pharmacy API",
            "endpoints": {
                "health": reverse("health-check"),
                "medicines": reverse("medicine-list"),
                "pharmacies": reverse("pharmacy-list"),
            },
        }
    )


def parse_coordinate(params, name, minimum, maximum):
    raw_value = params.get(name)
    if raw_value is None:
        return None
    try:
        value = float(raw_value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be a number.")
    if not minimum <= value <= maximum:
        raise ValueError(f"{name} must be between {minimum} and {maximum}.")
    return value


def distance_in_km(latitude_a, longitude_a, latitude_b, longitude_b):
    earth_radius_km = 6371.0
    lat_a, lat_b = math.radians(latitude_a), math.radians(latitude_b)
    lat_delta = math.radians(latitude_b - latitude_a)
    lon_delta = math.radians(longitude_b - longitude_a)
    haversine = (
        math.sin(lat_delta / 2) ** 2
        + math.cos(lat_a) * math.cos(lat_b) * math.sin(lon_delta / 2) ** 2
    )
    return 2 * earth_radius_km * math.asin(min(1.0, math.sqrt(haversine)))


@api_view(["GET"])
def health_check(request):
    return Response({"status": "ok"})


class MedicineListView(APIView):
    def get(self, request):
        query = request.query_params.get("q", "").strip()
        medicines = Medicine.objects.filter(inventory_items__quantity__gt=0)
        if query:
            medicines = medicines.filter(
                Q(name__icontains=query)
                | Q(strength__icontains=query)
                | Q(form__icontains=query)
            )
        medicines = medicines.distinct().order_by("name", "strength", "form")
        return Response(MedicineSerializer(medicines, many=True).data)


class PharmacyListView(APIView):
    def get(self, request):
        medicine_query = request.query_params.get("medicine", "").strip()
        medicine_id = request.query_params.get("medicine_id")
        if not medicine_query:
            return Response(
                {"medicine": "Enter a medicine name to search."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            latitude = parse_coordinate(request.query_params, "lat", -90, 90)
            longitude = parse_coordinate(request.query_params, "lng", -180, 180)
            radius_km = float(request.query_params.get("radius_km", "25"))
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (latitude is None) != (longitude is None):
            return Response(
                {"detail": "Provide both lat and lng, or neither."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not math.isfinite(radius_km) or not 0 < radius_km <= MAX_RADIUS_KM:
            return Response(
                {"radius_km": f"Choose a radius greater than 0 and at most {MAX_RADIUS_KM} km."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if medicine_id is not None:
            try:
                medicine_id = int(medicine_id)
            except (TypeError, ValueError):
                return Response(
                    {"medicine_id": "medicine_id must be a valid medicine ID."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            matching_medicine = Q(medicine_id=medicine_id)
        else:
            matching_medicine = (
                Q(medicine__name__icontains=medicine_query)
                | Q(medicine__strength__icontains=medicine_query)
                | Q(medicine__form__icontains=medicine_query)
            )
        inventory_query = Inventory.objects.filter(
            matching_medicine,
            quantity__gt=0,
        ).select_related("medicine")
        pharmacies = Pharmacy.objects.filter(
            inventory_items__in=inventory_query,
        ).distinct().prefetch_related(
            Prefetch(
                "inventory_items",
                queryset=inventory_query,
                to_attr="matching_inventory",
            )
        )

        results = list(pharmacies)
        for pharmacy in results:
            pharmacy.distance_km = None
            if latitude is not None:
                pharmacy.distance_km = distance_in_km(
                    latitude,
                    longitude,
                    float(pharmacy.latitude),
                    float(pharmacy.longitude),
                )
        if latitude is not None:
            results = [
                pharmacy
                for pharmacy in results
                if pharmacy.distance_km <= radius_km
            ]
            results.sort(key=lambda pharmacy: pharmacy.distance_km)
        else:
            results.sort(key=lambda pharmacy: pharmacy.name.lower())

        return Response(PharmacySerializer(results, many=True).data)
