INSERT INTO pharmacies (name, address, city, phone, latitude, longitude, opening_hours)
VALUES
  ('Harbor Community Pharmacy', '280 Battery Street', 'San Francisco', '(415) 555-0141', 37.7952, -122.4008, 'Daily, 8:00 AM - 8:00 PM'),
  ('Civic Center Pharmacy', '550 Grove Street', 'San Francisco', '(415) 555-0182', 37.7786, -122.4165, 'Mon-Sat, 9:00 AM - 7:00 PM'),
  ('Sunset Health Pharmacy', '1400 Irving Street', 'San Francisco', '(415) 555-0163', 37.7637, -122.4731, 'Daily, 9:00 AM - 6:00 PM');
--> statement-breakpoint
INSERT INTO medicines (name, strength, form)
VALUES
  ('Paracetamol', '500 mg', 'Tablet'),
  ('Ibuprofen', '200 mg', 'Tablet'),
  ('Cetirizine', '10 mg', 'Tablet'),
  ('Amoxicillin', '500 mg', 'Capsule');
--> statement-breakpoint
INSERT INTO inventory (pharmacy_id, medicine_id, quantity)
SELECT pharmacies.id, medicines.id, sample.quantity
FROM (VALUES
  ('Harbor Community Pharmacy', 'Paracetamol', 42),
  ('Harbor Community Pharmacy', 'Ibuprofen', 18),
  ('Harbor Community Pharmacy', 'Cetirizine', 0),
  ('Harbor Community Pharmacy', 'Amoxicillin', 12),
  ('Civic Center Pharmacy', 'Paracetamol', 8),
  ('Civic Center Pharmacy', 'Ibuprofen', 0),
  ('Civic Center Pharmacy', 'Cetirizine', 25),
  ('Civic Center Pharmacy', 'Amoxicillin', 6),
  ('Sunset Health Pharmacy', 'Paracetamol', 0),
  ('Sunset Health Pharmacy', 'Ibuprofen', 31),
  ('Sunset Health Pharmacy', 'Cetirizine', 14),
  ('Sunset Health Pharmacy', 'Amoxicillin', 0)
) AS sample(pharmacy_name, medicine_name, quantity)
JOIN pharmacies ON pharmacies.name = sample.pharmacy_name
JOIN medicines ON medicines.name = sample.medicine_name;
