from django.core.management.base import BaseCommand

from pharmacies.models import Inventory, Medicine, Pharmacy


class Command(BaseCommand):
    help = "Create sample pharmacies and medicine availability around San Francisco."

    def handle(self, *args, **options):
        pharmacy_data = [
            {
                "name": "Harbor Community Pharmacy",
                "address": "280 Battery Street",
                "city": "San Francisco",
                "phone": "(415) 555-0141",
                "latitude": 37.7952,
                "longitude": -122.4008,
                "opening_hours": "Daily, 8:00 AM - 8:00 PM",
            },
            {
                "name": "Civic Center Pharmacy",
                "address": "550 Grove Street",
                "city": "San Francisco",
                "phone": "(415) 555-0182",
                "latitude": 37.7786,
                "longitude": -122.4165,
                "opening_hours": "Mon-Sat, 9:00 AM - 7:00 PM",
            },
            {
                "name": "Sunset Health Pharmacy",
                "address": "1400 Irving Street",
                "city": "San Francisco",
                "phone": "(415) 555-0163",
                "latitude": 37.7637,
                "longitude": -122.4731,
                "opening_hours": "Daily, 9:00 AM - 6:00 PM",
            },
        ]
        pharmacies = {
            item["name"]: Pharmacy.objects.update_or_create(
                name=item["name"],
                defaults=item,
            )[0]
            for item in pharmacy_data
        }

        medicine_data = [
            ("Paracetamol", "500 mg", "Tablet"),
            ("Ibuprofen", "200 mg", "Tablet"),
            ("Cetirizine", "10 mg", "Tablet"),
            ("Amoxicillin", "500 mg", "Capsule"),
        ]
        medicines = {
            name: Medicine.objects.update_or_create(
                name=name,
                strength=strength,
                form=form,
                defaults={},
            )[0]
            for name, strength, form in medicine_data
        }

        stock = {
            "Harbor Community Pharmacy": {
                "Paracetamol": 42,
                "Ibuprofen": 18,
                "Cetirizine": 0,
                "Amoxicillin": 12,
            },
            "Civic Center Pharmacy": {
                "Paracetamol": 8,
                "Ibuprofen": 0,
                "Cetirizine": 25,
                "Amoxicillin": 6,
            },
            "Sunset Health Pharmacy": {
                "Paracetamol": 0,
                "Ibuprofen": 31,
                "Cetirizine": 14,
                "Amoxicillin": 0,
            },
        }
        for pharmacy_name, medicine_quantities in stock.items():
            for medicine_name, quantity in medicine_quantities.items():
                Inventory.objects.update_or_create(
                    pharmacy=pharmacies[pharmacy_name],
                    medicine=medicines[medicine_name],
                    defaults={"quantity": quantity},
                )

        self.stdout.write(self.style.SUCCESS("Demo pharmacy data is ready."))
