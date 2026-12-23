import { sql } from "drizzle-orm";
import { check, integer, numeric, pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";

export const pharmacies = pgTable("pharmacies", {
  id: serial().primaryKey(),
  name: text().notNull(),
  address: text().notNull(),
  city: text().notNull(),
  phone: text().notNull().default(""),
  latitude: numeric({ precision: 9, scale: 6 }).notNull(),
  longitude: numeric({ precision: 9, scale: 6 }).notNull(),
  openingHours: text("opening_hours").notNull().default(""),
});

export const medicines = pgTable("medicines", {
  id: serial().primaryKey(),
  name: text().notNull(),
  strength: text().notNull().default(""),
  form: text().notNull().default(""),
}, (table) => [unique().on(table.name, table.strength, table.form)]);

export const inventory = pgTable("inventory", {
  pharmacyId: integer("pharmacy_id").notNull().references(() => pharmacies.id),
  medicineId: integer("medicine_id").notNull().references(() => medicines.id),
  quantity: integer().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique().on(table.pharmacyId, table.medicineId),
  check("inventory_quantity_nonnegative", sql`${table.quantity} >= 0`),
]);
