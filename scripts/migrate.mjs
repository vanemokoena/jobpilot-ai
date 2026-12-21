import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set. Add it to .env.local."); process.exit(1); }
const sql = neon(process.env.DATABASE_URL);
for (const stmt of readFileSync("db/schema.sql", "utf8").split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) await sql.query(stmt);
console.log("Database tables are ready.");
