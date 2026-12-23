import type { Config } from "@netlify/functions";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb } from "../../db/index.js";
import { inventory, medicines, pharmacies } from "../../db/schema.js";

const maxRadiusKm = 100;
const medicineFields = {
  id: medicines.id,
  name: medicines.name,
  strength: medicines.strength,
  form: medicines.form,
};

function matchesMedicine(query: string) {
  return sql`(
    strpos(lower(${medicines.name}), lower(${query})) > 0
    or strpos(lower(${medicines.strength}), lower(${query})) > 0
    or strpos(lower(${medicines.form}), lower(${query})) > 0
  )`;
}

async function listMedicines(params: URLSearchParams) {
  const query = params.get("q")?.trim();
  return getDb()
    .selectDistinct(medicineFields)
    .from(medicines)
    .innerJoin(inventory, eq(inventory.medicineId, medicines.id))
    .where(and(gt(inventory.quantity, 0), query ? matchesMedicine(query) : undefined))
    .orderBy(medicines.name, medicines.strength, medicines.form);
}

class InvalidSearch extends Error {}

function numberParam(raw: string, name: string) {
  const value = raw.trim();
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
    throw new InvalidSearch(`${name} must be a number.`);
  }
  return Number(value);
}

function coordinate(params: URLSearchParams, name: string, max: number) {
  const raw = params.get(name);
  if (raw === null) return null;
  const value = numberParam(raw, name);
  if (value < -max || value > max) {
    throw new InvalidSearch(`${name} must be between ${-max} and ${max}.`);
  }
  return value;
}

function distanceKm(lat: number, lng: number, pharmacyLat: number, pharmacyLng: number) {
  const radians = Math.PI / 180;
  const haversine = Math.sin((pharmacyLat - lat) * radians / 2) ** 2
    + Math.cos(lat * radians) * Math.cos(pharmacyLat * radians)
    * Math.sin((pharmacyLng - lng) * radians / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

async function searchPharmacies(params: URLSearchParams) {
  const query = params.get("medicine")?.trim();
  if (!query) throw new InvalidSearch("Enter a medicine name to search.");

  const lat = coordinate(params, "lat", 90);
  const lng = coordinate(params, "lng", 180);
  if ((lat === null) !== (lng === null)) {
    throw new InvalidSearch("Provide both lat and lng, or neither.");
  }

  const radius = numberParam(params.get("radius_km") ?? "25", "radius_km");
  if (radius <= 0 || radius > maxRadiusKm) {
    throw new InvalidSearch(`Choose a radius greater than 0 and at most ${maxRadiusKm} km.`);
  }

  const rawId = params.get("medicine_id")?.trim();
  const id = rawId === undefined ? null : Number(rawId);
  if (rawId !== undefined && (!/^[+-]?\d+$/.test(rawId) || !Number.isSafeInteger(id))) {
    throw new InvalidSearch("medicine_id must be a valid medicine ID.");
  }
  if (id !== null && (id < 1 || id > 2147483647)) return [];

  const rows = await getDb()
    .select({
      pharmacy: {
        id: pharmacies.id,
        name: pharmacies.name,
        address: pharmacies.address,
        city: pharmacies.city,
        phone: pharmacies.phone,
        latitude: pharmacies.latitude,
        longitude: pharmacies.longitude,
        opening_hours: pharmacies.openingHours,
      },
      item: { quantity: inventory.quantity, updated_at: inventory.updatedAt },
      medicine: medicineFields,
    })
    .from(inventory)
    .innerJoin(pharmacies, eq(inventory.pharmacyId, pharmacies.id))
    .innerJoin(medicines, eq(inventory.medicineId, medicines.id))
    .where(and(gt(inventory.quantity, 0), id === null ? matchesMedicine(query) : eq(medicines.id, id)))
    .orderBy(medicines.name, medicines.strength, medicines.form);

  type StockRow = (typeof rows)[number];
  type PharmacyResult = StockRow["pharmacy"] & {
    distance_km: number | null;
    inventory: Array<StockRow["item"] & { medicine: StockRow["medicine"] }>;
  };
  const results = new Map<number, PharmacyResult>();
  for (const { pharmacy, item, medicine } of rows) {
    let result = results.get(pharmacy.id);
    if (!result) {
      const distance = lat === null || lng === null
        ? null
        : distanceKm(lat, lng, Number(pharmacy.latitude), Number(pharmacy.longitude));
      result = { ...pharmacy, distance_km: distance, inventory: [] };
      results.set(pharmacy.id, result);
    }
    result.inventory.push({ ...item, medicine });
  }

  return [...results.values()]
    .filter(({ distance_km }) => distance_km === null || distance_km <= radius)
    .sort((a, b) => a.distance_km === null || b.distance_km === null
      ? a.name.localeCompare(b.name, "en", { sensitivity: "base" })
      : a.distance_km - b.distance_km);
}

export default async function pharmacyApi(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json({ detail: "Method not allowed." }, {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const { pathname, searchParams } = new URL(request.url);
  try {
    switch (pathname.replace(/\/$/, "")) {
      case "/api":
        return Response.json({
          name: "Pharmacy API",
          endpoints: {
            health: "/api/health/",
            medicines: "/api/medicines/",
            pharmacies: "/api/pharmacies/",
          },
        });
      case "/api/health":
        return Response.json({ status: "ok" });
      case "/api/medicines":
        return Response.json(await listMedicines(searchParams));
      case "/api/pharmacies":
        return Response.json(await searchPharmacies(searchParams));
      default:
        return Response.json({ detail: "API endpoint not found." }, { status: 404 });
    }
  } catch (error) {
    if (error instanceof InvalidSearch) {
      return Response.json({ detail: error.message }, { status: 400 });
    }
    console.error("Pharmacy catalog request failed.");
    return Response.json({ detail: "Medicine search is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}

export const config: Config = { path: ["/api", "/api/*"] };
