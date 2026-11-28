// Creates the database table. Run once: node --env-file=.env.local scripts/db-setup.mjs
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const sql = neon(process.env.DATABASE_URL);
await sql.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
console.log("players table ready");
