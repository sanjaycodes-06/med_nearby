import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema.js";

function connect() {
  return drizzle({ schema });
}

let db: ReturnType<typeof connect>;

export function getDb() {
  return (db ??= connect());
}
