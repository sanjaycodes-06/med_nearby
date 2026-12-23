CREATE TABLE "inventory" (
	"pharmacy_id" integer NOT NULL,
	"medicine_id" integer NOT NULL,
	"quantity" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_pharmacy_id_medicine_id_unique" UNIQUE("pharmacy_id","medicine_id"),
	CONSTRAINT "inventory_quantity_nonnegative" CHECK ("quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "medicines" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"strength" text DEFAULT '' NOT NULL,
	"form" text DEFAULT '' NOT NULL,
	CONSTRAINT "medicines_name_strength_form_unique" UNIQUE("name","strength","form")
);
--> statement-breakpoint
CREATE TABLE "pharmacies" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"latitude" numeric(9,6) NOT NULL,
	"longitude" numeric(9,6) NOT NULL,
	"opening_hours" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_pharmacy_id_pharmacies_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id");--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_medicine_id_medicines_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id");