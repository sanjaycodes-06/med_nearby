from django.test import TestCase
from rest_framework.test import APIClient

from .models import Inventory, Medicine, Pharmacy


class PharmacySearchApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.medicine = Medicine.objects.create(
            name="Paracetamol",
            strength="500 mg",
            form="Tablet",
        )
        self.nearby_pharmacy = Pharmacy.objects.create(
            name="Nearby Pharmacy",
            address="1 Main Street",
            city="Sample City",
            latitude=37.770000,
            longitude=-122.420000,
        )
        self.far_pharmacy = Pharmacy.objects.create(
            name="Far Pharmacy",
            address="2 Main Street",
            city="Sample City",
            latitude=37.900000,
            longitude=-122.420000,
        )
        Inventory.objects.create(
            pharmacy=self.nearby_pharmacy,
            medicine=self.medicine,
            quantity=12,
        )
        Inventory.objects.create(
            pharmacy=self.far_pharmacy,
            medicine=self.medicine,
            quantity=5,
        )

    def test_homepage_serves_the_frontend(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="root"')
        self.assertContains(response, "/static/frontend/assets/")

    def test_api_root_lists_available_endpoints(self):
        response = self.client.get("/api/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["endpoints"],
            {
                "health": "/api/health/",
                "medicines": "/api/medicines/",
                "pharmacies": "/api/pharmacies/",
            },
        )

    def test_search_returns_only_pharmacies_with_stock(self):
        response = self.client.get(
            "/api/pharmacies/",
            {"medicine": "paracetamol"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item["name"] for item in response.data},
            {"Nearby Pharmacy", "Far Pharmacy"},
        )
        stock_by_pharmacy = {
            item["name"]: item["inventory"][0]["quantity"]
            for item in response.data
        }
        self.assertEqual(stock_by_pharmacy["Nearby Pharmacy"], 12)

    def test_search_by_medicine_id_matches_selected_variant(self):
        other_variant = Medicine.objects.create(
            name="Paracetamol",
            strength="250 mg",
            form="Tablet",
        )
        Inventory.objects.create(
            pharmacy=self.nearby_pharmacy,
            medicine=other_variant,
            quantity=3,
        )

        response = self.client.get(
            "/api/pharmacies/",
            {
                "medicine": self.medicine.name,
                "medicine_id": self.medicine.id,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        self.assertTrue(
            all(
                item["medicine"]["id"] == self.medicine.id
                for pharmacy in response.data
                for item in pharmacy["inventory"]
            )
        )

    def test_search_with_location_limits_radius_and_sorts_nearest_first(self):
        response = self.client.get(
            "/api/pharmacies/",
            {
                "medicine": "paracetamol",
                "lat": "37.77",
                "lng": "-122.42",
                "radius_km": "10",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["name"] for item in response.data], ["Nearby Pharmacy"])
        self.assertEqual(response.data[0]["distance_km"], 0)

    def test_search_rejects_unpaired_coordinates(self):
        response = self.client.get(
            "/api/pharmacies/",
            {"medicine": "paracetamol", "lat": "37.77"},
        )

        self.assertEqual(response.status_code, 400)
