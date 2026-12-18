from django.core.validators import MinValueValidator
from django.db import models


class Pharmacy(models.Model):
    name = models.CharField(max_length=160)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    phone = models.CharField(max_length=30, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    opening_hours = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "pharmacies"

    def __str__(self):
        return self.name


class Medicine(models.Model):
    name = models.CharField(max_length=160)
    strength = models.CharField(max_length=80, blank=True)
    form = models.CharField(max_length=80, blank=True)

    class Meta:
        ordering = ["name", "strength"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "strength", "form"],
                name="unique_medicine_variant",
            )
        ]

    def __str__(self):
        details = " ".join(part for part in [self.strength, self.form] if part)
        return f"{self.name} {details}".strip()


class Inventory(models.Model):
    pharmacy = models.ForeignKey(
        Pharmacy,
        on_delete=models.CASCADE,
        related_name="inventory_items",
    )
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE,
        related_name="inventory_items",
    )
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(0)])
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["medicine__name"]
        constraints = [
            models.UniqueConstraint(
                fields=["pharmacy", "medicine"],
                name="unique_pharmacy_medicine_stock",
            )
        ]

    def __str__(self):
        return f"{self.medicine} at {self.pharmacy}: {self.quantity}"
